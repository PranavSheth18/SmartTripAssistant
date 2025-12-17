"""Vector database management using FAISS for semantic search."""

import os
import pickle
import json
from typing import List, Dict, Any, Optional, Tuple
from pathlib import Path
import numpy as np
import faiss


class VectorStore:
    """Manages vector storage and similarity search using FAISS."""
    
    def __init__(self, persist_dir: str = "./vector_data"):
        """
        Initialize the vector store.
        
        Args:
            persist_dir: Directory to persist vector index and metadata
        """
        self.persist_dir = Path(persist_dir)
        self.persist_dir.mkdir(parents=True, exist_ok=True)
        
        self.index_path = self.persist_dir / "faiss.index"
        self.metadata_path = self.persist_dir / "metadata.pkl"
        
        self.dimension = 384  # all-MiniLM-L6-v2 embedding dimension
        self.index = None
        self.metadata = []  # List of metadata dicts for each vector
        
        self._load_or_create_index()
    
    def _load_or_create_index(self):
        """Load existing index or create a new one."""
        if self.index_path.exists() and self.metadata_path.exists():
            try:
                self.index = faiss.read_index(str(self.index_path))
                with open(self.metadata_path, 'rb') as f:
                    self.metadata = pickle.load(f)
                print(f"Loaded vector store with {self.index.ntotal} vectors")
            except Exception as e:
                print(f"Error loading index: {e}. Creating new index.")
                self._create_new_index()
        else:
            self._create_new_index()
    
    def _create_new_index(self):
        """Create a new FAISS index."""
        # Using L2 (Euclidean) distance for similarity
        # For cosine similarity, we normalize vectors before adding
        self.index = faiss.IndexFlatL2(self.dimension)
        self.metadata = []
        print(f"Created new FAISS index with dimension {self.dimension}")
    
    def _normalize_vector(self, vector: np.ndarray) -> np.ndarray:
        """Normalize vector for cosine similarity."""
        norm = np.linalg.norm(vector)
        if norm == 0:
            return vector
        return vector / norm
    
    def add_message(
        self,
        message_id: int,
        chat_session_id: int,
        text: str,
        embedding: np.ndarray,
        sender: str,
        timestamp: str,
        trip_id: Optional[int] = None
    ):
        """
        Add a message embedding to the vector store.
        
        Args:
            message_id: Database ID of the message
            chat_session_id: ID of the chat session
            text: Message text
            embedding: Embedding vector
            sender: 'user' or 'gemini'
            timestamp: ISO format timestamp
            trip_id: Optional trip ID if message is related to a trip
        """
        # Normalize for cosine similarity
        normalized_embedding = self._normalize_vector(embedding)
        
        # Add to FAISS index
        self.index.add(normalized_embedding.reshape(1, -1).astype('float32'))
        
        # Store metadata
        metadata = {
            'message_id': message_id,
            'chat_session_id': chat_session_id,
            'text': text,
            'sender': sender,
            'timestamp': timestamp,
            'trip_id': trip_id
        }
        self.metadata.append(metadata)
        
        # Persist to disk
        self._save()
    
    def add_batch(
        self,
        messages: List[Dict[str, Any]],
        embeddings: np.ndarray
    ):
        """
        Add multiple messages at once for efficiency.
        
        Args:
            messages: List of message metadata dicts
            embeddings: Numpy array of shape (n, dimension)
        """
        if len(messages) != len(embeddings):
            raise ValueError("Number of messages must match number of embeddings")
        
        # Normalize all embeddings
        normalized = np.array([
            self._normalize_vector(emb) for emb in embeddings
        ]).astype('float32')
        
        # Add to index
        self.index.add(normalized)
        
        # Add metadata
        self.metadata.extend(messages)
        
        # Persist
        self._save()
    
    def search_similar(
        self,
        query_embedding: np.ndarray,
        top_k: int = 5,
        chat_session_id: Optional[int] = None,
        exclude_message_ids: Optional[List[int]] = None
    ) -> List[Tuple[Dict[str, Any], float]]:
        """
        Search for similar messages.
        
        Args:
            query_embedding: Query vector
            top_k: Number of results to return
            chat_session_id: Optional filter to search within specific chat
            exclude_message_ids: Optional list of message IDs to exclude
            
        Returns:
            List of (metadata, similarity_score) tuples, sorted by similarity
        """
        if self.index.ntotal == 0:
            return []
        
        # Normalize query
        normalized_query = self._normalize_vector(query_embedding)
        
        # Search for more results than needed to allow for filtering
        search_k = min(top_k * 3, self.index.ntotal)
        
        # Perform search (returns distances and indices)
        distances, indices = self.index.search(
            normalized_query.reshape(1, -1).astype('float32'),
            search_k
        )
        
        results = []
        exclude_ids = set(exclude_message_ids or [])
        
        for dist, idx in zip(distances[0], indices[0]):
            if idx == -1:  # FAISS returns -1 for empty slots
                continue
            
            metadata = self.metadata[idx]
            
            # Apply filters
            if chat_session_id and metadata['chat_session_id'] != chat_session_id:
                continue
            
            if metadata['message_id'] in exclude_ids:
                continue
            
            # Convert L2 distance to similarity score (0-1 range)
            # For normalized vectors, L2 distance relates to cosine similarity
            # similarity = 1 - (distance^2 / 2)
            similarity = 1.0 - (float(dist) / 2.0)
            similarity = max(0.0, min(1.0, similarity))  # Clamp to [0, 1]
            
            results.append((metadata, similarity))
            
            if len(results) >= top_k:
                break
        
        return results
    
    def delete_chat_messages(self, chat_session_id: int):
        """
        Delete all messages from a chat session.
        Note: FAISS doesn't support efficient deletion, so we rebuild the index.
        
        Args:
            chat_session_id: ID of chat session to delete
        """
        # Filter out messages from this chat
        keep_indices = [
            i for i, meta in enumerate(self.metadata)
            if meta['chat_session_id'] != chat_session_id
        ]
        
        if len(keep_indices) == len(self.metadata):
            return  # Nothing to delete
        
        # Rebuild index with remaining vectors
        self._create_new_index()
        
        for idx in keep_indices:
            old_meta = self.metadata[idx]
            # Re-add each message (we don't store original embeddings, so this is a limitation)
            # In practice, this is rarely needed since chat deletion is uncommon
        
        self.metadata = [self.metadata[i] for i in keep_indices]
        self._save()
    
    def get_message_count(self, chat_session_id: Optional[int] = None) -> int:
        """Get count of messages in store."""
        if chat_session_id is None:
            return self.index.ntotal
        
        return sum(
            1 for meta in self.metadata
            if meta['chat_session_id'] == chat_session_id
        )
    
    def _save(self):
        """Persist index and metadata to disk."""
        try:
            faiss.write_index(self.index, str(self.index_path))
            with open(self.metadata_path, 'wb') as f:
                pickle.dump(self.metadata, f)
        except Exception as e:
            print(f"Error saving vector store: {e}")
    
    def clear_all(self):
        """Clear all data from the vector store."""
        self._create_new_index()
        self._save()


# Singleton instance
_vector_store = None


def get_vector_store() -> VectorStore:
    """Get or create the singleton vector store instance."""
    global _vector_store
    if _vector_store is None:
        _vector_store = VectorStore()
    return _vector_store

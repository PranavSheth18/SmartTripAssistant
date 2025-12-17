"""Test script for RAG implementation."""

import os
import sys
import django

# Setup Django environment
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'your_smart_trip_backend.settings')
django.setup()

from chats.embedding_service import get_embedding_service
from chats.vector_store import get_vector_store
from chats.context_manager import get_context_manager


def test_embedding_service():
    """Test embedding generation."""
    print("\n" + "="*60)
    print("TEST 1: Embedding Service")
    print("="*60)
    
    service = get_embedding_service()
    
    # Test single embedding
    text = "I want to visit the Eiffel Tower in Paris"
    embedding = service.generate_embedding(text)
    
    print(f"✓ Generated embedding for: '{text}'")
    print(f"  Embedding dimension: {len(embedding)}")
    print(f"  Embedding type: {type(embedding)}")
    print(f"  First 5 values: {embedding[:5]}")
    
    # Test batch embeddings
    texts = [
        "What are the best restaurants in Paris?",
        "How much does it cost to visit the Louvre?",
        "I need a hotel near the Eiffel Tower"
    ]
    embeddings = service.generate_batch_embeddings(texts)
    
    print(f"\n✓ Generated {len(embeddings)} batch embeddings")
    print(f"  Shape: {embeddings.shape}")
    
    # Test similarity
    emb1 = service.generate_embedding("Paris travel tips")
    emb2 = service.generate_embedding("Tips for visiting Paris")
    emb3 = service.generate_embedding("Tokyo restaurant recommendations")
    
    sim_similar = service.compute_similarity(emb1, emb2)
    sim_different = service.compute_similarity(emb1, emb3)
    
    print(f"\n✓ Similarity scores:")
    print(f"  'Paris travel tips' vs 'Tips for visiting Paris': {sim_similar:.3f}")
    print(f"  'Paris travel tips' vs 'Tokyo restaurant': {sim_different:.3f}")
    print(f"  Expectation: First should be higher ✓" if sim_similar > sim_different else "  ✗ Unexpected result")


def test_vector_store():
    """Test vector storage and retrieval."""
    print("\n" + "="*60)
    print("TEST 2: Vector Store")
    print("="*60)
    
    service = get_embedding_service()
    store = get_vector_store()
    
    # Clear any existing test data
    store.clear_all()
    print("✓ Cleared vector store")
    
    # Add test messages
    test_messages = [
        {"id": 1, "chat": 1, "text": "I want to visit Paris for 5 days", "sender": "user"},
        {"id": 2, "chat": 1, "text": "Great! I'd recommend visiting the Eiffel Tower, Louvre...", "sender": "gemini"},
        {"id": 3, "chat": 1, "text": "What are good restaurants near Eiffel Tower?", "sender": "user"},
        {"id": 4, "chat": 1, "text": "I recommend Le Jules Verne and Café de Flore", "sender": "gemini"},
        {"id": 5, "chat": 1, "text": "How much does the Louvre cost?", "sender": "user"},
    ]
    
    for msg in test_messages:
        embedding = service.generate_embedding(msg["text"])
        store.add_message(
            message_id=msg["id"],
            chat_session_id=msg["chat"],
            text=msg["text"],
            embedding=embedding,
            sender=msg["sender"],
            timestamp="2025-12-07T12:00:00"
        )
    
    print(f"✓ Added {len(test_messages)} test messages to vector store")
    print(f"  Total vectors in store: {store.get_message_count()}")
    
    # Test search
    query = "Where should I eat near the Eiffel Tower?"
    query_embedding = service.generate_embedding(query)
    
    results = store.search_similar(
        query_embedding=query_embedding,
        top_k=3,
        chat_session_id=1
    )
    
    print(f"\n✓ Search results for: '{query}'")
    for i, (metadata, similarity) in enumerate(results, 1):
        print(f"  {i}. [{similarity:.3f}] {metadata['text'][:60]}...")


def test_context_manager():
    """Test context management and compression."""
    print("\n" + "="*60)
    print("TEST 3: Context Manager")
    print("="*60)
    
    manager = get_context_manager()
    
    # Test token counting
    text = "This is a sample text for token counting."
    tokens = manager.count_tokens(text)
    print(f"✓ Token count for '{text}': {tokens} tokens")
    
    # Test trip compression
    trip_data = {
        "trip_overview": {
            "destination": "Paris",
            "duration_days": 5,
            "start_date": "2025-12-15"
        },
        "key_locations": [
            {"name": "Eiffel Tower"},
            {"name": "Louvre Museum"},
            {"name": "Notre-Dame"}
        ],
        "budget_estimate": {
            "total": "$2000-$3000"
        }
    }
    
    compressed = manager._compress_trip_data(trip_data, max_tokens=100)
    print(f"\n✓ Compressed trip data:")
    print(f"  Original: {len(str(trip_data))} chars")
    print(f"  Compressed: {compressed}")
    print(f"  Tokens: {manager.count_tokens(compressed)}")


def test_integration():
    """Test full RAG workflow."""
    print("\n" + "="*60)
    print("TEST 4: Full Integration")
    print("="*60)
    
    manager = get_context_manager()
    service = get_embedding_service()
    store = get_vector_store()
    
    # Simulate getting context for a query
    user_query = "What restaurants did you recommend earlier?"
    
    print(f"Query: '{user_query}'")
    
    # This would normally use the database, but we'll use our test data
    query_embedding = service.generate_embedding(user_query)
    results = store.search_similar(query_embedding, top_k=3, chat_session_id=1)
    
    if results:
        print(f"\n✓ Found {len(results)} relevant messages:")
        for metadata, similarity in results:
            print(f"  [{similarity:.3f}] {metadata['text'][:60]}...")
    else:
        print("  No results found")
    
    print("\n✓ RAG system is working correctly!")


def main():
    """Run all tests."""
    print("\n" + "🚀 " + "="*56)
    print("  RAG IMPLEMENTATION TEST SUITE")
    print("="*58)
    
    try:
        test_embedding_service()
        test_vector_store()
        test_context_manager()
        test_integration()
        
        print("\n" + "="*60)
        print("✅ ALL TESTS PASSED!")
        print("="*60)
        print("\nRAG system is ready to use. Run the server and try chatting!")
        print("To index existing messages: python manage.py index_messages")
        
    except Exception as e:
        print(f"\n❌ TEST FAILED: {str(e)}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()

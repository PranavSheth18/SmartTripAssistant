"""Django management command to index existing chat messages for RAG."""

from django.core.management.base import BaseCommand
from chats.rag_service import get_rag_service


class Command(BaseCommand):
    help = 'Index existing chat messages for RAG (Retrieval-Augmented Generation)'

    def add_arguments(self, parser):
        parser.add_argument(
            '--chat-id',
            type=int,
            help='Index messages from a specific chat session only',
        )

    def handle(self, *args, **options):
        chat_id = options.get('chat_id')
        
        self.stdout.write('Starting message indexing...')
        
        try:
            rag_service = get_rag_service()
            rag_service.index_existing_messages(chat_session_id=chat_id)
            
            self.stdout.write(
                self.style.SUCCESS('✓ Successfully indexed messages!')
            )
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f'✗ Error indexing messages: {str(e)}')
            )

"""
ASGI config for your_smart_trip_backend project.

It exposes the ASGI callable as a module-level variable named ``application``.
"""

import os

from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "your_smart_trip_backend.settings")

application = get_asgi_application()

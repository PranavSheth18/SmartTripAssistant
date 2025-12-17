"""
WSGI config for your_smart_trip_backend project.

It exposes the WSGI callable as a module-level variable named ``application``.
"""

import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "your_smart_trip_backend.settings")

application = get_wsgi_application()

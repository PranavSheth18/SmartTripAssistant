from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include


def health(_request):
    return JsonResponse({
        "status": "ok",
        "service": "YourSmartTripAssistant API",
        "version": "0.1.0",
    })


urlpatterns = [
    path("admin/", admin.site.urls),
    path("health/", health, name="health"),
    path("api/auth/", include("accounts.urls")),
    path("api/trips/", include("trips.urls")),
    path("api/chats/", include("chats.urls")),
]

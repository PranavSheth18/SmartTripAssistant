from rest_framework.authentication import SessionAuthentication


class CsrfExemptSessionAuthentication(SessionAuthentication):
    """
    SessionAuthentication that doesn't enforce CSRF for safe methods.
    
    This allows GET, HEAD, OPTIONS requests to work with session authentication
    without requiring a CSRF token, while still requiring CSRF for unsafe methods
    (POST, PUT, PATCH, DELETE).
    """
    
    def enforce_csrf(self, request):
        # Skip CSRF check for safe methods
        if request.method in ('GET', 'HEAD', 'OPTIONS'):
            return
        # For unsafe methods, perform normal CSRF validation
        return super().enforce_csrf(request)

// Generic API helper with CSRF handling for Django sessions

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift() || null;
  return null;
}

async function ensureCSRFToken(): Promise<string | null> {
  let csrf = getCookie('csrftoken');
  if (!csrf) {
    try {
      // A simple GET to the backend will set the csrftoken cookie if CSRF middleware is enabled
      await fetch(`${API_BASE}/health/`, { credentials: 'include' });
      csrf = getCookie('csrftoken');
    } catch (e) {
      // Non-fatal: we will try the request without CSRF, backend may not require it for that endpoint
      // eslint-disable-next-line no-console
      console.error('Failed to prefetch CSRF token', e);
    }
  }
  return csrf;
}

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export async function apiFetch(endpoint: string, init: RequestInit = {}): Promise<Response> {
  const url = `${API_BASE}${endpoint}`;
  const method = (init.method || 'GET').toUpperCase();

  // Merge headers and set sensible defaults
  const headers = new Headers(init.headers || {});

  // Add JSON content type if sending a body and header not explicitly set
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Ensure CSRF token for state-changing methods
  if (UNSAFE_METHODS.has(method)) {
    const csrf = await ensureCSRFToken();
    if (csrf && !headers.has('X-CSRFToken')) {
      headers.set('X-CSRFToken', csrf);
    }
  }

  return fetch(url, {
    ...init,
    method,
    headers,
    credentials: 'include',
  });
}

export { API_BASE };

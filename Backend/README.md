# YourSmartTripAssistant Backend (Django)

This is the Django backend for the YourSmartTripAssistant project. It exposes REST endpoints to support the Next.js frontend.

## Features

- Django 5 + Django REST Framework
- Session-based authentication (no JWT tokens)
- CORS configured for Next.js at http://localhost:3000
- Environment variables via .env
- Health endpoint at /health/
- Complete accounts management: signup, login, logout, change password, current user
- External AI (Gemini) is disabled; trip creation and chats run without third-party AI calls

## Quickstart (Windows PowerShell)

```powershell
# From the Backend directory
cd Backend

# 1) Create and activate a virtual environment
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1

# 2) Install dependencies
pip install -r requirements.txt

# 3) Configure environment
copy .env.example .env
# Then edit .env as needed (SECRET_KEY, allowed origins, etc.)

# 4) Initialize the database
python manage.py migrate

# 5) Run the development server
python manage.py runserver 8000
```

## API Endpoints

### Health Check
- **GET** `/health/`
  - Returns: `{ "status": "ok", "service": "YourSmartTripAssistant API", "version": "0.1.0" }`

### Trips

#### 1. Create Trip from Location (Authenticated)
- **POST** `/api/trips/create-from-location/`
- Requires: Valid session cookie
- Request body (location is JSON so you can include place_id, coords, etc.):
  ```json
  {
    "location": { "name": "Paris", "place_id": "..." },
    "trip_name": "My Paris Adventure", // optional
    "start_date": "2025-12-20",        // optional
    "end_date": "2025-12-27"           // optional
  }
  ```
- Response:
  - **201 Created**: Returns the created trip plus a seeded chat session. No external AI calls are made.
  ```json
  {
    "trip": {
      "id": 1,
      "name": "My Paris Adventure",
      "initial_location_query": "Paris",
      "start_date": "2025-12-20",
      "end_date": "2025-12-27",
      "location": { "name": "Paris", "place_id": "..." },
      "created_at": "2025-10-27T...",
      "updated_at": "2025-10-27T..."
    },
    "chat_session": {
      "id": 3,
      "title": "Planning • My Paris Adventure",
      "trip": 1,
      "created_at": "2025-10-27T...",
      "last_activity_at": "2025-10-27T..."
    }
  }
  ```
  - **400 Bad Request**: Validation errors

#### 2. List Trips (Authenticated)
- **GET** `/api/trips/`
- Returns list of all user's trips

#### 3. Get Trip Details (Authenticated)
- **GET** `/api/trips/<trip_id>/`
- Returns the trip record

#### 4. Update Trip (Authenticated)
- **PUT** `/api/trips/<trip_id>/`

#### 5. Delete Trip (Authenticated)
- **DELETE** `/api/trips/<trip_id>/`

### Authentication & Accounts

#### 1. Signup (Public)
- **POST** `/api/auth/signup/`
- Request body:
  ```json
  {
    "full_name": "Jane Doe",
    "username": "janedoe",
    "email": "jane@example.com",
    "password": "strongpassword123",
    "confirm_password": "strongpassword123"
  }
  ```
- Responses:
  - **201 Created**: `{ "id": 1, "username": "janedoe", "email": "jane@example.com", "full_name": "Jane Doe" }`
  - **400 Bad Request**: Validation errors (username taken, email exists, passwords don't match, etc.)

#### 2. Login (Public)
- **POST** `/api/auth/login/`
- Request body:
  ```json
  {
    "username": "janedoe",
    "password": "strongpassword123"
  }
  ```
- Responses:
  - **200 OK**: `{ "message": "Login successful", "user": { "id": 1, "username": "janedoe", "email": "jane@example.com", "full_name": "Jane Doe" } }`
  - **401 Unauthorized**: `{ "error": "Invalid username or password" }`
  - **400 Bad Request**: Validation errors
- Note: Creates a session cookie that must be sent with subsequent authenticated requests

#### 3. Logout (Authenticated)
- **POST** `/api/auth/logout/`
- Requires: Valid session cookie
- Response:
  - **200 OK**: `{ "message": "Logout successful" }`
  - **401 Unauthorized**: If not authenticated

#### 4. Get Current User (Authenticated)
- **GET** `/api/auth/me/`
- Requires: Valid session cookie
- Response:
  - **200 OK**: `{ "id": 1, "username": "janedoe", "email": "jane@example.com", "full_name": "Jane Doe" }`
  - **401 Unauthorized**: If not authenticated

#### 5. Change Password (Authenticated)
- **POST** `/api/auth/change-password/`
- Requires: Valid session cookie
- Request body:
  ```json
  {
    "old_password": "currentpassword123",
    "new_password": "newstrongpassword456",
    "confirm_new_password": "newstrongpassword456"
  }
  ```
- Responses:
  - **200 OK**: `{ "message": "Password changed successfully" }`
  - **400 Bad Request**: Validation errors (old password incorrect, new passwords don't match, etc.)
  - **401 Unauthorized**: If not authenticated

## Session Authentication

This backend uses Django's built-in session authentication:
- Login creates a session cookie (`sessionid`)
- The frontend must include credentials in requests: `credentials: 'include'` in fetch or `withCredentials: true` in axios
- CSRF token handling:
  - For Next.js, ensure you get and send the CSRF token from cookies
  - Django will set `csrftoken` cookie on first visit
  - Send it back in `X-CSRFToken` header for state-changing requests (POST, PUT, DELETE)
- Session expires based on Django's `SESSION_COOKIE_AGE` (default: 2 weeks)

## Testing with PowerShell

```powershell
# 1. Signup
$signup = @{
  full_name = "Test User"
  username = "testuser"
  email = "test@example.com"
  password = "testpass123"
  confirm_password = "testpass123"
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/auth/signup/" -Method POST -ContentType "application/json" -Body $signup

# 2. Login (save session)
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$login = @{
  username = "testuser"
  password = "testpass123"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/auth/login/" -Method POST -ContentType "application/json" -Body $login -WebSession $session

# 3. Get current user (using saved session)
Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/auth/me/" -Method GET -WebSession $session

# 4. Change password
$changePass = @{
  old_password = "testpass123"
  new_password = "newtestpass456"
  confirm_new_password = "newtestpass456"
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/auth/change-password/" -Method POST -ContentType "application/json" -Body $changePass -WebSession $session

# 5. Logout
Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/auth/logout/" -Method POST -WebSession $session
```

## Notes

- This setup uses Django's built-in User model. The `full_name` is stored in `first_name` for simplicity and can be refactored later to a custom user model or a profile model if needed.
- CSRF is not required for the signup endpoint (`authentication_classes = []`) to simplify cross-origin calls from the Next.js frontend.
- All authenticated endpoints require a valid session cookie.
- Session cookies are httpOnly and secure in production.

## Next steps (optional)

- Add email verification and password reset flows
- Add user profile endpoints
- Switch database to PostgreSQL for production
- Add rate limiting for authentication endpoints

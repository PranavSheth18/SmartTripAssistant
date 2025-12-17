# Your Smart Trip Assistant

A full-stack application for trip planning and travel assistance using Gemini AI, Google Maps, and other Google APIs.

## Project Overview

Your Smart Trip Assistant helps users plan their trips by providing recommendations for places to visit, along with details about each location. The application includes an AI-powered chatbot that can answer travel-related questions, provide recommendations, and help users create an optimal trip itinerary.

### Key Features

- Location discovery with detailed information about places
- AI-powered chatbot to assist with travel planning
- Interactive maps to view locations and routes
- Itinerary planning and management
- User authentication and saved trips

## Tech Stack

### Frontend
- React with TypeScript
- React Router for navigation
- Material UI for components and styling
- Axios for API communication
- Google Maps JavaScript API for maps integration

### Backend
- Django with Django REST Framework
- PostgreSQL database (via Supabase)
- Google Gemini API for AI capabilities
- Google Places API for location data

## Getting Started

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- PostgreSQL (optional, can use SQLite for development)

### Setup Backend

1. Navigate to the Backend directory:
   ```
   cd Backend
   ```

2. Create and activate a virtual environment:
   ```
   python -m venv venv
   .\venv\Scripts\activate  # On Windows
   source venv/bin/activate  # On macOS/Linux
   ```

3. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

4. Configure environment variables:
   - Create a `.env` file based on the provided template
   - Add your Google API keys and database configuration

5. Run migrations:
   ```
   python manage.py migrate
   ```

6. Create a superuser:
   ```
   python manage.py createsuperuser
   ```

7. Run the development server:
   ```
   python manage.py runserver
   ```

### Setup Frontend

1. Navigate to the Frontend directory:
   ```
   cd Frontend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Configure environment variables:
   - Create a `.env` file based on the provided template
   - Add your Google Maps API key

4. Start the development server:
   ```
   npm run dev
   ```

5. Access the application at `http://localhost:5173`

## Testing the Connection

To verify that your React frontend is correctly connected to the Django backend:

1. Make sure both servers are running (Django backend and React frontend)
2. Navigate to `http://localhost:5173/test-connection` in your browser
3. Click on the "Test Backend Connection" button
4. You should see a success message with Django version information

If the connection test fails:
- Check that both servers are running
- Verify that CORS is properly configured in Django
- Ensure the API URL in your React `.env.local` file is correct
- Check the browser console for more detailed error messages

## Environment Variables

### Backend (`.env`)
- `SECRET_KEY`: Django secret key
- `DEBUG`: Set to True for development
- `DATABASE_URL`: PostgreSQL connection URL (optional)
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`: Database credentials (if using PostgreSQL)
- `GOOGLE_API_KEY`: Google API key for Maps and Places APIs
- `GEMINI_API_KEY`: Google Gemini API key

### Frontend (`.env`)
- `VITE_API_BASE_URL`: URL of the backend API (e.g., http://localhost:8000/api)
- `VITE_GOOGLE_MAPS_API_KEY`: Google Maps API key
- `VITE_GEMINI_API_KEY`: Google Gemini API key

## Production Deployment

### Backend
- Host on a VPS provider
- Set up a production web server (Gunicorn + Nginx)
- Configure for HTTPS using Let's Encrypt
- Set `DEBUG=False` and update allowed hosts

### Frontend
- Build the production version: `npm run build`
- Deploy to Vercel or similar static hosting service
- Configure environment variables for production

## Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add some amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a pull request
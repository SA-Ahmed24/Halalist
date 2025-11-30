# Halalist Backend

Django REST API backend for Halalist mobile app.

## Project Structure

```
backend/
├── halalist_backend/     # Main project settings
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
├── accounts/             # User authentication & profiles
├── restaurants/         # Restaurant models & endpoints
├── recommendations/      # AI recommendation engine
├── social/              # Friends & likes
├── preferences/         # User preferences
└── manage.py
```

## Setup

1. Activate virtual environment (from project root):
   ```bash
   source ../venv/bin/activate
   ```

2. Install dependencies:
   ```bash
   pip install -r ../requirements.txt
   ```

3. Run migrations:
   ```bash
   python manage.py migrate
   ```

4. Create superuser:
   ```bash
   python manage.py createsuperuser
   ```

5. Run development server:
   ```bash
   python manage.py runserver
   ```

The API will be available at `http://localhost:8000/`

## API Endpoints

- `/api/auth/` - Authentication
- `/api/users/` - User management
- `/api/restaurants/` - Restaurant data
- `/api/recommendations/` - AI recommendations
- `/api/friends/` - Social features
- `/api/preferences/` - User preferences


# Testing Guide

## Backend Testing

### 1. Start the Django Server

From the `backend/` directory:

```bash
source ../venv/bin/activate
python manage.py runserver
```

The server will start at `http://localhost:8000`

### 2. Test Signup Endpoint

```bash
curl -X POST http://localhost:8000/api/auth/signup/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123",
    "password_confirm": "testpass123",
    "first_name": "Test",
    "last_name": "User"
  }'
```

Expected response:
```json
{
  "user": {
    "id": 1,
    "email": "test@example.com",
    "first_name": "Test",
    "last_name": "User",
    ...
  },
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

### 3. Test Login Endpoint

```bash
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123"
  }'
```

### 4. Test Get User Profile (requires authentication)

First, get the access token from signup/login, then:

```bash
curl -X GET http://localhost:8000/api/users/me/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Frontend Testing

### 1. Start Expo Development Server

From the `halalist-mobile/` directory:

```bash
npm start
```

Then:
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Press `w` for web browser
- Scan QR code with Expo Go app on your phone

### 2. Test Authentication Flow

1. **Signup Flow:**
   - Open the app
   - You should see the Login screen
   - Tap "Sign Up"
   - Fill in the form:
     - First Name: Test
     - Last Name: User
     - Email: test@example.com
     - Password: testpass123
     - Confirm Password: testpass123
   - Tap "Sign Up"
   - Should redirect to Home screen

2. **Login Flow:**
   - If already signed up, logout from Profile screen
   - Enter email and password
   - Tap "Log In"
   - Should redirect to Home screen

3. **Token Persistence:**
   - Close and reopen the app
   - Should stay logged in (no redirect to login)

## Troubleshooting

### Backend Issues

- **Port 8000 already in use:** Change port with `python manage.py runserver 8001`
- **Migration errors:** Run `python manage.py migrate`
- **Import errors:** Make sure virtual environment is activated

### Frontend Issues

- **Cannot connect to backend:** 
  - Make sure backend server is running
  - Check `API_BASE_URL` in `halalist-mobile/utils/constants.ts`
  - For physical device, use your computer's IP address instead of `localhost`
- **CORS errors:** Backend CORS is configured for development, should work automatically

### Testing on Physical Device

1. Find your computer's IP address:
   ```bash
   # macOS/Linux
   ifconfig | grep "inet " | grep -v 127.0.0.1
   
   # Windows
   ipconfig
   ```

2. Update `API_BASE_URL` in `halalist-mobile/utils/constants.ts`:
   ```typescript
   export const API_BASE_URL = 'http://YOUR_IP_ADDRESS:8000/api';
   ```

3. Make sure your phone and computer are on the same WiFi network


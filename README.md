# Halalist - AI-Powered Halal Restaurant Discovery App

Halalist is a mobile application that helps Muslims decide where to eat by providing personalized restaurant recommendations based on user preferences, friends' approvals, and context (cuisine, location, occasion).

## 🎯 Problem Statement

We solve the "hours spent deciding where to eat" problem for Muslims and their friend groups.

## 🚀 Tech Stack

### Backend
- **Framework**: Django 5.0 + Django REST Framework
- **Database**: SQLite (development) / PostgreSQL (production)
- **Authentication**: JWT tokens (Simple JWT)
- **AI Recommendations**: Simple weighted scoring algorithm

### Frontend
- **Framework**: React Native (Expo)
- **Navigation**: Expo Router
- **State Management**: React Context API
- **HTTP Client**: Axios

## 📁 Project Structure

```
Halalist/
├── backend/                 # Django backend
│   ├── accounts/           # User authentication & profiles
│   ├── restaurants/        # Restaurant models & API
│   ├── recommendations/    # AI recommendation engine
│   ├── social/             # Friends & social features
│   └── preferences/        # User preferences
├── halalist-mobile/        # React Native mobile app
│   ├── app/                # Expo Router screens
│   ├── components/         # Reusable components
│   ├── services/           # API service layer
│   └── context/            # Global state management
└── venv/                   # Python virtual environment
```

## 🛠️ Setup Instructions

### Backend Setup

1. **Create and activate virtual environment**:
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. **Install dependencies**:
```bash
cd backend
pip install -r ../requirements.txt
```

3. **Run migrations**:
```bash
python manage.py migrate
```

4. **Create superuser** (optional):
```bash
python create_superuser.py
# Or use: python manage.py createsuperuser
```

5. **Seed sample restaurants**:
```bash
python manage.py seed_restaurants
```

6. **Run development server**:
```bash
python manage.py runserver 0.0.0.0:8000
```

### Frontend Setup

1. **Navigate to mobile directory**:
```bash
cd halalist-mobile
```

2. **Install dependencies**:
```bash
npm install
```

3. **Start Expo development server**:
```bash
npx expo start
```

4. **Configure API URL**:
   - Update `halalist-mobile/utils/constants.ts` with your backend IP address
   - See `IP_ADDRESS_GUIDE.md` for troubleshooting

## 📱 Features

### MVP Features

- ✅ User authentication (Signup/Login with JWT)
- ✅ Onboarding flow for preference setup
- ✅ Restaurant discovery (Home feed, Search/Browse)
- ✅ Restaurant detail pages
- ✅ Like/Unlike restaurants
- ✅ Quick Pick AI recommendations
- ✅ Current mood preferences override
- ✅ Friends system (add friends, see their likes)
- ✅ User profile & preferences management

### AI Recommendation Logic

Simple weighted scoring algorithm:
- **Preference Match** (40%): Cuisine, occasion, price range
- **Friends' Likes** (30%): Restaurants liked by friends
- **Quality/Rating** (20%): Average rating & review count
- **Proximity** (10%): Location-based (simplified for MVP)

## 🎨 Design

### Color Scheme
- **Primary**: Emerald Green (#10B981)
- **Secondary**: Deep Navy (#1E293B)
- **Accent**: Golden Yellow (#FBBF24)
- **Background**: #FAFAF9

## 📝 API Endpoints

### Authentication
- `POST /api/auth/signup/` - User registration
- `POST /api/auth/login/` - User login
- `POST /api/auth/refresh/` - Refresh JWT token
- `GET /api/users/me/` - Get current user profile

### Restaurants
- `GET /api/restaurants/` - List restaurants (with filters)
- `GET /api/restaurants/:id/` - Get restaurant details
- `POST /api/restaurants/:id/like/` - Toggle like

### Recommendations
- `POST /api/recommendations/quick-pick/` - Get AI recommendations

### Social
- `GET /api/friends/` - List friends
- `POST /api/friends/request/` - Send friend request
- `POST /api/friends/accept/:id/` - Accept friend request
- `GET /api/friends/:id/liked-restaurants/` - Get friend's liked restaurants

### Preferences
- `GET /api/preferences/` - Get user preferences
- `POST /api/preferences/update/` - Update preferences

## 🧪 Testing

See `TESTING.md` for detailed testing instructions.

## 📚 Documentation

- `TESTING.md` - Testing guide
- `IP_ADDRESS_GUIDE.md` - Network connectivity troubleshooting
- `QUICK_TEST_GUIDE.md` - Quick testing checklist

## 🚧 Development Status

**Current Version**: MVP v1.0

### Completed
- ✅ Backend API with all MVP endpoints
- ✅ Frontend screens and navigation
- ✅ Authentication system
- ✅ Quick Pick AI recommendations
- ✅ Social features (friends, likes)
- ✅ User preferences system

### Future Enhancements
- [ ] PostgreSQL database migration
- [ ] Advanced ML-based recommendations
- [ ] Push notifications
- [ ] Restaurant reviews & ratings
- [ ] Map integration
- [ ] Restaurant owner dashboard

## 📄 License

Private project - All rights reserved

## 👥 Contributors

Built with ❤️ for the Muslim community


# Halalist Mobile App - Phase 1: Foundation & Auth

## Overview
This is a React Native/Expo mobile application for halal restaurant discovery, built for young Muslims (14-40) in the GTA.

## Project Structure

```
mobile/
├── app/                          # Expo Router app directory
│   ├── _layout.tsx              # Root layout with fonts & AuthProvider
│   ├── index.tsx                # Entry point (redirects auth/home)
│   ├── (auth)/                  # Auth stack (unauthenticated routes)
│   │   ├── _layout.tsx          # Stack navigator
│   │   ├── welcome.tsx          # Welcome/splash screen
│   │   ├── login.tsx            # Login form
│   │   ├── register.tsx         # Registration form
│   │   └── onboarding.tsx       # 4-step onboarding wizard
│   └── (tabs)/                  # Tab navigator (authenticated routes)
│       ├── _layout.tsx          # Bottom tab bar with 5 tabs
│       ├── index.tsx            # Home/Discovery tab (placeholder)
│       ├── quick-pick.tsx       # Quick Pick tab (placeholder)
│       ├── social.tsx           # Social tab (placeholder)
│       ├── groups.tsx           # Groups tab (placeholder)
│       └── profile.tsx          # Profile/Settings tab with logout
│
├── components/
│   └── ui/                      # Reusable UI components
│       ├── Button.tsx           # Primary/secondary/ghost buttons
│       ├── Input.tsx            # Text input with label & validation
│       ├── Chip.tsx             # Selectable chip/tag component
│       └── ProgressDots.tsx     # Step indicator dots
│
├── constants/
│   └── theme.ts                 # Design tokens (colors, fonts, spacing, shadows)
│
├── contexts/
│   └── AuthContext.tsx          # Global auth state management
│
├── services/
│   ├── api.ts                   # Axios instance with JWT interceptors
│   └── auth.ts                  # Auth API functions (login, register, etc.)
│
├── app.json                     # Expo configuration
├── package.json                 # Dependencies
└── tsconfig.json                # TypeScript configuration
```

## Key Features

### Authentication Flow
1. **Welcome Screen** → User entry point with branding
2. **Login/Register** → Email & password authentication
3. **Social Auth** → Google & Apple OAuth (UI ready, backend implementation needed)
4. **Onboarding Wizard** → 4-step preference collection
5. **Protected Routes** → AuthContext guards navigation

### Architecture

#### AuthContext (`contexts/AuthContext.tsx`)
- Global state for `user`, `isAuthenticated`, `isLoading`
- Loads tokens from SecureStore on app launch
- Auto-fetches user profile when authenticated
- Methods: `login`, `register`, `logout`, `updateProfile`, `submitOnboarding`

#### API Service (`services/api.ts`)
- Axios instance with automatic JWT injection
- Auto-refresh token on 401 responses
- Graceful logout on token refresh failure
- Helper methods: `apiGet`, `apiPost`, `apiPut`, `apiPatch`, `apiDelete`

#### Auth Service (`services/auth.ts`)
- Pure functions for all auth operations
- Handles token storage/retrieval via SecureStore
- Base URL: `http://localhost:8000/api/` (configurable)

### Theme System
Built on design tokens with warm luxury aesthetic:
- **Primary**: Saffron `#E8913A`
- **Secondary**: Deep Plum `#2D1B3D`
- **Accent**: Pistachio Green `#7EC8A0`
- **Background**: Warm White `#FAF8F5`

Fonts:
- **Outfit**: Display/headings (bold, modern, geometric)
- **DM Sans**: Body text (clean, readable)

## Getting Started

### Installation
```bash
npm install
```

### Development
```bash
npm start          # Start Expo server
npm run ios        # Run on iOS simulator
npm run android    # Run on Android emulator
```

### Environment Variables
Create `.env` or use `EXPO_PUBLIC_*` prefix for env vars:
```
EXPO_PUBLIC_API_URL=http://localhost:8000/api/
```

## API Integration

### Backend Expectations
The app expects these endpoints:
- `POST /auth/register/` - Register new user
- `POST /auth/login/` - Login with email/password
- `POST /auth/token/refresh/` - Refresh access token
- `GET /auth/profile/` - Fetch current user profile
- `PUT /auth/profile/` - Update user profile
- `POST /auth/onboarding/` - Submit onboarding preferences
- `POST /auth/logout/` - Logout (optional, mainly for cleanup)
- `POST /auth/google/` - Google OAuth
- `POST /auth/apple/` - Apple OAuth

### Response Format
```json
{
  "access": "jwt_token_here",
  "refresh": "refresh_token_here",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "username": "username",
    "firstName": "First",
    "lastName": "Last",
    "avatar": "url"
  }
}
```

## Onboarding Flow

4-step wizard with progress indicator:
1. **Cuisine Preferences** - Select favorite cuisine types
2. **Occasions** - When/why user eats out
3. **Dietary Restrictions** - Specific dietary needs
4. **Budget Range** - Price sensitivity ($, $$, $$$, $$$$)

Users can skip each step; it returns to home tabs after completion.

## TypeScript
- Strict mode enabled
- Full type coverage for all services
- Component props fully typed
- Safe API response handling

## Next Steps (Phase 2+)

- [ ] Implement restaurant discovery/search UI
- [ ] Build restaurant detail pages
- [ ] Add image upload for reviews
- [ ] Implement social features (reviews, ratings)
- [ ] Add map integration for location
- [ ] Build rewards/loyalty system
- [ ] Implement groups/meetup feature
- [ ] Add push notifications

## Notes

- All styling uses React Native StyleSheet (no CSS)
- Responsive design using safe area contexts
- Warm shadows and rounded corners throughout
- Emoji icons used for tabs/buttons (production should use proper icon library)
- Social auth buttons styled but require backend implementation

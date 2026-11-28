# Halalist Mobile App - React Native / Expo

A production-ready halal restaurant discovery app for young Muslims (14-40) in the GTA.

## Phase 1: Foundation & Authentication ✅

Complete, fully-functional authentication system with beautiful UI and secure token management.

### Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm start

# Run on simulator
npm run ios      # iOS simulator
npm run android  # Android emulator
```

## What's Inside

### Implemented Features
- User registration and login
- JWT token management with auto-refresh
- Secure token storage
- 4-step onboarding wizard
- 5-tab main app interface
- Profile and settings management
- Logout functionality
- Form validation and error handling
- Beautiful warm luxury design aesthetic

### Core Technologies
- **React Native** with Expo
- **Expo Router** for file-based navigation
- **TypeScript** (strict mode)
- **React Context** for state management
- **Axios** with JWT interceptors
- **expo-secure-store** for secure storage
- **Google Fonts** (Outfit + DM Sans)

### Project Structure
```
app/                    # Expo Router app directory
├── (auth)/             # Authentication flows
├── (tabs)/             # Main app with 5 tabs
components/ui/          # Reusable components
services/              # API and auth functions
contexts/              # Global state (AuthContext)
constants/             # Design tokens
```

## Documentation

- **PHASE_1_SUMMARY.md** - Complete overview of Phase 1
- **SETUP.md** - Detailed setup and running instructions
- **PROJECT_STRUCTURE.md** - Architecture and file organization
- **CODE_PATTERNS.md** - Architectural patterns and best practices
- **DEPLOYMENT_CHECKLIST.md** - Pre-launch checklist
- **FILES_CREATED.txt** - Complete list of all files

## Design System

### Colors
- **Primary**: Warm Saffron (#E8913A)
- **Secondary**: Deep Plum (#2D1B3D)
- **Accent**: Pistachio Green (#7EC8A0)
- **Background**: Warm White (#FAF8F5)

### Typography
- **Display**: Outfit (bold, geometric, modern)
- **Body**: DM Sans (clean, readable, warm)

### Components
- Button (primary, secondary, ghost)
- Input (with validation)
- Chip (selectable tags)
- ProgressDots (step indicator)

## Authentication Flow

1. **Welcome** → User enters app
2. **Register/Login** → Email + password authentication
3. **Onboarding** → 4-step preference wizard
4. **Home** → Multi-tab main interface
5. **Profile** → User settings and logout

## Backend Integration

Connect to your Django backend by setting:

```bash
EXPO_PUBLIC_API_URL=http://your-backend/api/
```

Expected endpoints:
- `POST /auth/register/` - Create user
- `POST /auth/login/` - Authenticate user
- `POST /auth/token/refresh/` - Refresh JWT
- `GET /auth/profile/` - Get user profile
- `POST /auth/onboarding/` - Save preferences

## Code Quality

✅ TypeScript strict mode  
✅ Full type coverage  
✅ Error handling  
✅ Form validation  
✅ Loading states  
✅ Secure token storage  

## Status

**Phase 1**: ✅ COMPLETE
- Foundation & authentication system
- Beautiful UI with design system
- Secure token management
- Ready for Phase 2 (discovery features)

## Next Phase

Phase 2 will add:
- Restaurant discovery/search
- Restaurant details pages
- User reviews and ratings
- Social features
- Map integration

## Testing

```bash
# Check TypeScript
npx tsc --noEmit

# Start dev server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

## License

Proprietary - Halalist Inc.

## Support

See documentation files for detailed guides:
- Setup issues? → SETUP.md
- Architecture questions? → CODE_PATTERNS.md
- Project overview? → PHASE_1_SUMMARY.md

---

**Built with ❤️ for young Muslims in the GTA**

Latest Update: March 12, 2026  
Version: 1.0.0  
Status: Production Ready ✅

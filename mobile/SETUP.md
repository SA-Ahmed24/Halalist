# Halalist Mobile App - Setup & Running Guide

## Prerequisites
- Node.js 16+ and npm
- Expo CLI (installed via npm)
- iOS Simulator (Mac) or Android Emulator (Windows/Mac/Linux)
- Xcode (for iOS) or Android Studio (for Android)

## Installation

### 1. Install Dependencies
```bash
npm install
```

This installs:
- Expo framework and core packages
- React Native & routing (expo-router)
- Authentication (expo-secure-store)
- Fonts (@expo-google-fonts)
- HTTP client (axios)
- And all other required dependencies

### 2. Start Development Server
```bash
npm start
```

This launches the Expo development server. You'll see a QR code in the terminal.

## Running the App

### Option A: iOS Simulator (Mac only)
```bash
npm run ios
```

This will:
- Build the app for iOS
- Launch the iOS Simulator automatically
- Hot reload on code changes

### Option B: Android Emulator
```bash
npm run android
```

This will:
- Build the app for Android
- Launch Android Emulator (if running)
- Hot reload on code changes

### Option C: Expo Go App (Any Device)
1. Install Expo Go from App Store or Google Play
2. Run `npm start`
3. Scan the QR code with your phone camera
4. Opens in Expo Go automatically

## Environment Configuration

### API Base URL
The app expects your backend at `http://localhost:8000/api/` by default.

To change this, set the environment variable:
```bash
EXPO_PUBLIC_API_URL=https://your-backend-url/api/ npm start
```

Or create an `.env` file:
```
EXPO_PUBLIC_API_URL=https://your-backend-url/api/
```

## Development Workflow

### Making Changes
- Edit any `.tsx` or `.ts` file
- The app will auto-reload (hot reload)
- Check the terminal for any errors

### Testing Auth Flow
1. **Welcome Screen** - Shows on first launch
2. **Register** - Create a new account (backend needed)
3. **Login** - Sign in with existing credentials
4. **Onboarding** - 4-step preference wizard
5. **Home Tabs** - Main app interface after auth

### Debugging

#### View Console Logs
- Terminal shows logs from the app
- Use `console.log()` in your code
- Watch for TypeScript errors in terminal

#### React Native Debugger
- Press `d` in Expo terminal to open debugger menu
- Select "Open Debugger" for more detailed debugging

#### Check TypeScript Issues
```bash
npx tsc --noEmit
```

## File Structure Quick Reference

```
app/
  _layout.tsx              # Root layout, font loading, AuthProvider
  index.tsx                # Entry point (redirects based on auth)
  (auth)/                  # Auth screens (login, register, onboarding)
  (tabs)/                  # Main app tabs (5 tabs after auth)

components/ui/             # Reusable components (Button, Input, Chip, etc.)
contexts/                  # AuthContext - global state
services/                  # API & Auth functions
constants/                 # Theme, colors, fonts, spacing
```

## Common Tasks

### Add a New Screen
1. Create `.tsx` file in appropriate folder
2. Use Expo Router conventions for routing
3. Import components and services as needed

### Add a New Component
1. Create file in `components/ui/`
2. Use StyleSheet for styling
3. Export as default
4. Import where needed

### Change Colors/Theme
Edit `constants/theme.ts` - all colors are centralized there

### Add API Endpoint
1. Create function in `services/auth.ts` (or new service file)
2. Use `apiGet`, `apiPost`, etc. from `services/api.ts`
3. Call from screens or contexts

## Troubleshooting

### App Won't Start
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm start
```

### "Module not found" errors
```bash
# Ensure dependencies are installed
npm install

# Check that all files have correct imports
npx tsc --noEmit
```

### Hot reload not working
- Press `r` in Expo terminal to reload
- Or press `Shift+r` for hard reload
- Restart development server if needed

### Backend connection issues
- Verify backend is running on correct port
- Check `EXPO_PUBLIC_API_URL` is correct
- Use actual IP address (not localhost) when testing on physical device

### TypeScript errors after changes
```bash
# Check for compilation errors
npx tsc --noEmit

# Fix any reported issues
```

## Building for Production

### iOS
```bash
eas build --platform ios
```

### Android
```bash
eas build --platform android
```

Requires EAS CLI (`npm install -g eas-cli`) and Expo account.

## Performance Tips

- Avoid console.log in production code
- Use React.memo for expensive components
- Minimize re-renders with proper state management
- Test with realistic network conditions

## Backend Requirements

The app expects these endpoints. See `PROJECT_STRUCTURE.md` for full API spec:

```
POST   /auth/register/
POST   /auth/login/
GET    /auth/profile/
PUT    /auth/profile/
POST   /auth/onboarding/
POST   /auth/token/refresh/
POST   /auth/logout/
POST   /auth/google/
POST   /auth/apple/
```

## Useful Expo Commands

```bash
npm start           # Start development server
npm run ios         # Run on iOS simulator
npm run android     # Run on Android emulator
npm run web         # Run in web browser
npx tsc --noEmit    # Check TypeScript errors
```

## Need Help?

- Expo Documentation: https://docs.expo.dev
- React Native Docs: https://reactnative.dev
- Expo Router Guide: https://expo.github.io/router

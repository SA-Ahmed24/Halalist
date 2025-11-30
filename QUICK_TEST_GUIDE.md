# Quick Testing Guide - Authentication

## ✅ Setup Complete!

Your backend server is running at: `http://172.20.10.3:8000`

## 📱 Testing on Mobile Device

### Step 1: Make sure your phone and computer are on the same WiFi network

### Step 2: Start the Expo App

From the `halalist-mobile/` directory:

```bash
cd halalist-mobile
npm start
```

### Step 3: Connect Your Phone

1. **Option A: Expo Go App (Recommended)**
   - Install "Expo Go" from App Store (iOS) or Play Store (Android)
   - Scan the QR code shown in the terminal
   - The app will load on your phone

2. **Option B: Development Build**
   - Press `i` for iOS simulator
   - Press `a` for Android emulator

### Step 4: Test Signup

1. You should see the **Login** screen
2. Tap **"Sign Up"** at the bottom
3. Fill in the form:
   - **First Name:** Test
   - **Last Name:** User
   - **Email:** test@example.com (or any email)
   - **Password:** testpass123
   - **Confirm Password:** testpass123
4. Tap **"Sign Up"** button
5. ✅ Should redirect to Home screen (currently shows "Home Screen - Coming soon...")

### Step 5: Test Login

1. Go to **Profile** tab (bottom right)
2. Tap **"Logout"**
3. You should be redirected to Login screen
4. Enter:
   - **Email:** test@example.com (same as signup)
   - **Password:** testpass123
5. Tap **"Log In"** button
6. ✅ Should redirect to Home screen

### Step 6: Test Token Persistence

1. Close the app completely (swipe away from recent apps)
2. Reopen the app
3. ✅ Should still be logged in (no redirect to login screen)

## 🐛 Troubleshooting

### "Network Error" or "Cannot connect to server"
- ✅ Make sure backend server is running: Check terminal for Django server
- ✅ Make sure phone and computer are on same WiFi
- ✅ Check firewall settings (may need to allow port 8000)
- ✅ Try accessing `http://172.20.10.3:8000/admin/` in phone's browser

### "CORS Error"
- Backend CORS is configured for development, should work automatically
- If issues persist, check `backend/halalist_backend/settings.py` CORS settings

### App shows "Home Screen - Coming soon..."
- ✅ This is normal! We haven't built the home screen yet
- The authentication is working if you can see this screen

## 🎯 What to Look For

✅ **Signup works:** Creates account and redirects to home
✅ **Login works:** Authenticates and redirects to home  
✅ **Token persistence:** Stays logged in after app restart
✅ **Logout works:** Clears session and redirects to login
✅ **Form validation:** Shows errors for invalid inputs
✅ **Loading states:** Button shows spinner during API calls

## 📝 Next Steps

Once authentication is confirmed working:
- Phase 2: Restaurant Database
- Phase 3: Onboarding Flow
- Phase 4: Home Feed with Restaurants


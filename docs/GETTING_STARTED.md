# Halalist - Getting Started Guide

This guide walks you through running the Halalist app on your phone using Expo Go.

---

## Prerequisites

Before you begin, make sure you have the following installed on your **computer**:

- **Node.js** (v18 or later) - [nodejs.org](https://nodejs.org)
- **Python 3.12** - [python.org](https://python.org)
- **Git** (optional, for version control)

On your **phone**:

- **Expo Go** app installed from the App Store (iOS) or Google Play (Android)

---

## Step 1: Start the Backend Server

Open a terminal and navigate to the backend directory:

```bash
cd halalist/backend
```

Create and activate a Python virtual environment:

```bash
# macOS / Linux
python3 -m venv venv
source venv/bin/activate

# Windows
python -m venv venv
venv\Scripts\activate
```

Install dependencies:

```bash
pip3 install -r requirements.txt
```

Run database migrations:

```bash
python3 manage.py migrate
```

Create a superuser (optional, for accessing the admin panel):

```bash
python3 manage.py createsuperuser
```

Start the development server. **Important** - bind it to `0.0.0.0` so your phone can connect:

```bash
python3 manage.py runserver 0.0.0.0:8000
```

The backend is now running at `http://<YOUR_COMPUTER_IP>:8000`.

### Finding Your Computer's Local IP Address

You need this so your phone can talk to the backend.

- **macOS**: Open Terminal and run `ifconfig | grep "inet " | grep -v 127.0.0.1`
- **Windows**: Open Command Prompt and run `ipconfig` — look for the IPv4 address under your Wi-Fi adapter
- **Linux**: Run `hostname -I`

It will look something like `192.168.1.XX`. Note this down.

---

## Step 2: Configure the Frontend

Open a **new** terminal (keep the backend running) and navigate to the mobile directory:

```bash
cd halalist/mobile
```

Install Node.js dependencies:

```bash
npm install
```

Set the API URL environment variable so the app points to your backend. Replace `YOUR_IP` with the IP address you found above:

```bash
# macOS / Linux
export EXPO_PUBLIC_API_URL=http://YOUR_IP:8000/api

# Windows (Command Prompt)
set EXPO_PUBLIC_API_URL=http://YOUR_IP:8000/api

# Windows (PowerShell)
$env:EXPO_PUBLIC_API_URL = "http://YOUR_IP:8000/api"
```

For example, if your IP is `192.168.1.42`:

```bash
export EXPO_PUBLIC_API_URL=http://192.168.1.42:8000/api
```

---

## Step 3: Start the Expo Dev Server

From the `halalist/mobile` directory:

```bash
npx expo start
```

This will display a QR code in your terminal along with some options.

---

## Step 4: Open on Your Phone

1. Make sure your **phone and computer are on the same Wi-Fi network**
2. Open the **Expo Go** app on your phone
3. Scan the QR code shown in the terminal
   - **iOS**: Use your phone's Camera app to scan, then tap the Expo Go banner
   - **Android**: Use the "Scan QR Code" button inside Expo Go
4. The app will bundle and load on your phone

The first load takes a minute or two while the JavaScript bundle compiles. Subsequent loads are faster.

---

## Step 5: Create an Account and Explore

1. The app opens on the **Welcome** screen
2. Tap **Get Started** to go through onboarding
3. Register with an email and password
4. Complete your taste preferences (cuisine types, spice level, dietary restrictions, budget)
5. You're in! Explore the tabs: **Discover**, **Quick Pick**, **Social**, **Groups**, **Profile**

---

## Troubleshooting

### "Network Error" or API calls failing

- Confirm your backend is running (`python manage.py runserver 0.0.0.0:8000`)
- Confirm `EXPO_PUBLIC_API_URL` is set correctly with your computer's local IP (not `localhost`)
- Confirm both devices are on the **same Wi-Fi network**
- On Mac, check that your firewall allows incoming connections on port 8000

### QR code not scanning

- Try pressing `s` in the terminal to switch to **Expo Go** mode if it defaulted to development build
- Alternatively, type the URL shown in the terminal directly into Expo Go's URL bar

### "Unable to resolve module" errors

- Run `npm install` again in the `halalist/mobile` directory
- Clear the cache: `npx expo start --clear`

### Fonts not loading

- The app uses Outfit and DM Sans via `@expo-google-fonts`. These download on first launch and require an internet connection

### Slow first load

- This is normal. Expo bundles the entire app on first launch. Subsequent reloads are instant thanks to Fast Refresh

---

## Useful Commands

| Command | Description |
|---|---|
| `npx expo start` | Start the Expo dev server |
| `npx expo start --clear` | Start with a cleared cache |
| `python3 manage.py runserver 0.0.0.0:8000` | Start the Django backend |
| `python3 manage.py test` | Run all backend tests |
| `npx tsc --noEmit` | Check for TypeScript errors |
| `python3 manage.py createsuperuser` | Create an admin account |
| `python3 manage.py migrate` | Apply database migrations |

---

## Project Structure Overview

```
halalist/
  backend/               # Django REST API
    accounts/            # Auth, users, onboarding
    restaurants/         # Restaurant discovery + search
    ai_engine/           # Quick Pick AI scoring
    social/              # Taste Cards, Cravings, Friends
    groups/              # Group outings + RSVP
    billing/             # Bill splitting + OCR
    dashboard/           # B2B restaurant owner analytics
  mobile/                # React Native + Expo
    app/                 # Expo Router file-based screens (31 screens)
      (auth)/            # Welcome, login, register, onboarding
      (tabs)/            # Main tab navigation
      restaurant/        # Restaurant detail + gallery
      social/            # Friends, taste cards, cravings
      group/             # Group management + outings
      outing/            # Outing details + voting
      billing/           # Receipt scan + bill split
      dashboard/         # B2B analytics
    components/          # Reusable UI components
    constants/           # Theme, config, design tokens
    contexts/            # Auth context provider
    services/            # API service layer
    types/               # TypeScript type definitions
```

---

## Next Steps After Testing

Once you've tested the app locally and are ready to move toward production:

1. **Set up PostgreSQL** and update `settings_prod.py` with your database credentials
2. **Get API keys** for Google Places, Google Cloud Vision, Google Sign-In, and Apple Sign-In
3. **Run `eas build`** to create native iOS and Android builds
4. **Deploy the backend** to a cloud provider (Railway, Render, AWS, etc.)
5. **Seed the database** with verified halal restaurants in the GTA
6. **Submit to App Store and Google Play**

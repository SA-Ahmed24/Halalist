# Halalist — Development Plan

## Context

Halalist is an AI-powered halal restaurant discovery app for the GTA's Muslim community. The goal is to build a cross-platform mobile app (iOS + Android) using React Native + Expo with a Django backend, focusing on core consumer features plus a basic B2B restaurant dashboard. The app needs a unique social layer that's distinctly "Halalist" — not an Instagram clone.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React Native, Expo SDK 54, TypeScript, Expo Router (file-based routing) |
| **Backend** | Python 3.12, Django 5.0, Django REST Framework |
| **Database** | SQLite (dev) → PostgreSQL (prod) |
| **Auth** | Django SimpleJWT + Google Sign-In + Apple Sign-In |
| **State** | React Context API + custom hooks |
| **API Client** | Axios with JWT interceptor + auto token refresh |
| **OCR** | Google Cloud Vision API |
| **Maps/Places** | Google Places API, Google Maps SDK |
| **Environment** | Python venv, Node.js |

## Color Theme (Revised Recommendation)

The doc suggested Emerald/Navy/Gold. I recommend a warmer, more appetizing palette better suited for a food-focused app:

| Role | Color | Hex | Rationale |
|------|-------|-----|-----------|
| **Primary** | Warm Saffron | `#E8913A` | Evokes spice, warmth, and appetite — more food-appropriate than emerald |
| **Secondary** | Deep Plum | `#2D1B3D` | Rich, premium feel — distinct from the typical navy used by every other app |
| **Accent** | Pistachio Green | `#7EC8A0` | Fresh, halal-associated green as an accent (not primary) |
| **Background** | Warm White | `#FAF8F5` | Slightly warm off-white, not clinical |
| **Text** | Charcoal | `#1A1A2E` | Soft black for readability |
| **Success/Halal Badge** | Emerald | `#10B981` | Reserved for halal verification badges |

This creates a warmer, more food-centric identity that immediately feels different from competitors.

---

## The Social Layer — "Taste Culture" (Not an Instagram Clone)

The social element is designed around **food decisions and shared eating culture**, not photo-sharing. Here's what makes it unique:

### 1. Taste Cards (Instead of Posts)
- Structured content cards, not free-form posts. Each card has: restaurant name, dish photo, a quick "verdict" (1-3 words like "Life-changing biryani"), star rating, halal type badge, and optional short text.
- Cards are designed for **quick scanning** — the feed is optimized for helping you decide where to eat, not for scrolling endlessly.
- "Would you go back?" toggle — binary yes/no that feeds into recommendations.

### 2. Cravings (Instead of Stories)
- Ephemeral 24-hour content, but food-specific: "I'm craving shawarma right now 🔥"
- Friends can **respond with a restaurant suggestion** directly on the craving — turning it into a mini-recommendation thread.
- Cravings can trigger group outing creation ("3 friends are craving Thai — start a group pick?").

### 3. Flavor Trail (Instead of a Profile Grid)
- Your profile isn't a photo grid — it's a **visual map/timeline** of restaurants you've visited.
- Shows cuisine diversity stats ("You've tried 12 cuisines this year"), a heat map of neighborhoods explored, and your "taste signature" (top 3 cuisines).
- Friends can compare Flavor Trails ("You and Ahmed have 80% taste overlap").

### 4. Group Moments (Instead of Individual Content)
- Outings automatically generate a shared "Moment" card visible to the group and optionally to friends.
- One photo per outing (as per the doc), the receipt summary, and everyone's quick verdict.
- This makes the social content inherently **group-oriented**, not individual-focused.

### 5. Taste Reputation
- Users earn a "Taste Score" based on how often their recommendations are liked/followed by others.
- Top recommenders in each cuisine get a small badge ("Biryani Expert", "Shawarma Scout").
- This gamifies quality recommendations without being a generic leaderboard.

---

## Project Structure

```
halalist/
├── backend/                     # Django project
│   ├── venv/                    # Python virtual environment
│   ├── halalist/                # Django project settings
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── accounts/                # User auth, profiles, onboarding
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── restaurants/             # Restaurant listings, search, halal data
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── ai_engine/               # Quick Pick recommendation engine
│   │   ├── scoring.py           # 6-factor weighted algorithm
│   │   ├── group_scoring.py     # Group consensus algorithm
│   │   └── views.py
│   ├── social/                  # Friend network, taste cards, cravings, flavor trail
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── groups/                  # Groups, outings, group moments
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── billing/                 # Receipt OCR, bill splitting, balances
│   │   ├── models.py
│   │   ├── ocr.py               # Google Cloud Vision integration
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── dashboard/               # B2B restaurant analytics
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── manage.py
│   └── requirements.txt
│
├── mobile/                      # React Native / Expo project
│   ├── app/                     # Expo Router file-based routing
│   │   ├── (auth)/              # Auth screens (login, register, onboarding)
│   │   │   ├── login.tsx
│   │   │   ├── register.tsx
│   │   │   └── onboarding.tsx
│   │   ├── (tabs)/              # Main tab navigation
│   │   │   ├── index.tsx        # Home / Discovery feed
│   │   │   ├── quick-pick.tsx   # AI Quick Pick
│   │   │   ├── social.tsx       # Taste Culture feed
│   │   │   ├── groups.tsx       # Groups & Outings
│   │   │   └── profile.tsx      # Flavor Trail profile
│   │   ├── restaurant/
│   │   │   └── [id].tsx         # Restaurant detail page
│   │   ├── outing/
│   │   │   └── [id].tsx         # Outing detail / bill split
│   │   └── _layout.tsx          # Root layout
│   ├── components/              # Reusable UI components
│   │   ├── ui/                  # Buttons, cards, inputs, badges
│   │   ├── restaurant/          # Restaurant card, halal badge, etc.
│   │   ├── social/              # Taste cards, cravings, flavor trail
│   │   └── groups/              # Group cards, outing timeline
│   ├── contexts/                # React Context providers
│   │   ├── AuthContext.tsx
│   │   ├── UserContext.tsx
│   │   └── ThemeContext.tsx
│   ├── services/                # API service layer
│   │   ├── api.ts               # Axios instance + JWT interceptor
│   │   ├── auth.ts
│   │   ├── restaurants.ts
│   │   ├── social.ts
│   │   ├── groups.ts
│   │   └── billing.ts
│   ├── hooks/                   # Custom React hooks
│   ├── utils/                   # Helpers (haversine, formatting, etc.)
│   ├── constants/               # Theme colors, config
│   │   └── theme.ts
│   ├── assets/                  # Images, fonts, icons
│   ├── app.json                 # Expo config
│   ├── package.json
│   └── tsconfig.json
│
└── README.md
```

---

## Build Phases

### Phase 1: Foundation & Auth (Week 1-2)

**Backend:**
- Set up Django project in venv with DRF
- User model (extend AbstractUser): email, phone, profile_photo, taste_signature, onboarding_complete
- JWT auth with SimpleJWT (access + refresh tokens)
- Google Sign-In and Apple Sign-In endpoints
- Onboarding API (save cuisine prefs, dietary restrictions, price range, dining occasions)

**Frontend:**
- Initialize Expo project with TypeScript + Expo Router
- Theme constants (saffron/plum/pistachio palette)
- Auth flow: Welcome → Login/Register → Social Sign-In → Onboarding wizard (4 steps)
- Axios service with JWT interceptor and auto-refresh
- AuthContext + secure token storage (expo-secure-store)

---

### Phase 2: Restaurant Discovery (Week 3-4)

**Backend:**
- Restaurant model: name, address, lat/lng, cuisine_type, halal_type (enum: hand_slaughter, machine_slaughter, halal_certified, muslim_owned), price_range, hours, photos, google_place_id, rating, is_verified
- Google Places API integration: fetch restaurant base data, enrich with manual halal verification
- Search & filter API: by cuisine, halal type, price, distance (Haversine), keyword
- Restaurant detail endpoint with full info + friend likes + taste cards

**Frontend:**
- Home/Discovery screen: restaurant cards with halal badges, cuisine tags, distance
- Search bar with filter sheet (cuisine, halal type, price, distance radius)
- Restaurant detail page: photos carousel, halal badge, info, hours, map preview, friend likes section
- Halal type badges component (color-coded: green for hand slaughter, blue for certified, etc.)

---

### Phase 3: AI Quick Pick Engine (Week 5-6)

**Backend:**
- Scoring algorithm implementation (6 weighted factors):
  - Preference Match (30%): cosine similarity on cuisine/price/occasion vectors from onboarding + likes
  - Friends' Likes (20%): weighted by recency, count of friend approvals
  - Quality/Rating (15%): normalized Google rating + in-app rating
  - Trending Score (10%): recent like velocity + social buzz signals
  - Outing History (10%): penalty for recently visited, bonus for not-yet-tried
  - Proximity (15%): Haversine distance, normalized to 0-1
- Solo Quick Pick endpoint: takes mood, occasion, cuisine pref, budget → returns top 3 scored restaurants with match explanations
- Group Quick Pick endpoint: aggregates all members' preference vectors → finds highest group consensus → returns results with "3/4 would love this" scores

**Frontend:**
- Quick Pick screen: mood selector (cards with emoji), occasion picker, cuisine preference, budget slider
- Animated "picking" state (swipe-up reveal or slot-machine style)
- Result card: restaurant with match % explanation, "Why this pick" breakdown
- Group Quick Pick: select a group → shows consensus results with member overlap scores

---

### Phase 4: Social Layer — Taste Culture (Week 7-9)

**Backend:**
- Friend system: FriendRequest model (sender, receiver, status), Friend list APIs
- TasteCard model: user, restaurant, dish_photo, verdict (short text), rating, would_go_back (bool), created_at
- Craving model: user, text, cuisine_type, expires_at (24hr), suggestions (linked restaurant suggestions from friends)
- FlavorTrail data: aggregated stats per user (cuisines tried, neighborhoods, taste signature)
- Social feed API: paginated feed of friends' taste cards + cravings, sorted by recency
- Taste Score calculation: based on how often a user's liked restaurants get visited by friends

**Frontend:**
- Social tab with two sections: Feed (taste cards from friends) and Cravings bar (horizontal scroll at top)
- Taste Card component: restaurant photo, verdict badge, rating, halal badge, "would go back" indicator, like button
- Create Taste Card flow: select restaurant → snap/upload dish photo → write verdict → rate → toggle "would go back"
- Craving creation: text input + cuisine tag → posted for 24hrs → friends can suggest restaurants in thread
- Profile / Flavor Trail: visual stats (cuisines pie chart, neighborhood heat map, taste signature), list of taste cards
- Friend management: add friends (search by username/phone), pending requests, friend list
- Taste Compatibility: when viewing a friend's profile, show overlap % and shared favorites

---

### Phase 5: Groups & Outings (Week 10-11)

**Backend:**
- Group model: name, members, photo, created_by
- Outing model: group, restaurant, date, attendees, status (planned/active/completed), group_photo
- Outing flow APIs: create → invite → RSVP → mark active → upload photo → complete
- Group Moment: auto-generated from completed outing (photo + restaurant + attendee verdicts)

**Frontend:**
- Groups tab: list of groups with last outing info
- Group detail: members, outing history timeline, "Plan Outing" button
- Create group: name, select friends, optional photo
- Outing flow: pick restaurant (or use Group Quick Pick) → set date → invite → during outing (photo capture) → after outing (bill split trigger)
- Group Moments: shared cards in social feed showing the group outing summary

---

### Phase 6: Receipt OCR & Bill Splitting (Week 12-13)

**Backend:**
- Receipt model: outing, image, extracted_items (JSON), total, tax, tip
- Google Cloud Vision OCR integration: extract line items + prices from receipt photo
- Bill split logic: equal, by-item, single-payer, treat modes
- Balance model: tracks running debts between users across all outings
- Balance settlement API: mark debt as paid (manual confirmation)

**Frontend:**
- Receipt scan screen: camera capture → OCR processing → editable line items list
- Bill split mode selector: equal / by-item / single-payer / treat
- By-item assignment: drag items to attendees or tap to assign
- Split summary: shows each person's total, who owes whom
- Balances screen (accessible from profile): running balances with each friend, settle button

---

### Phase 7: B2B Restaurant Dashboard (Week 14-15)

**Backend:**
- RestaurantOwner model: linked to Restaurant, with dashboard access credentials
- Dashboard APIs:
  - Traffic overview: daily views, direction clicks, likes, outing bookings (aggregated time series)
  - Dish popularity: ranked dishes from OCR receipt data, with order counts
  - Basic customer demographics: cuisine preferences distribution, visit frequency
- Owner auth: separate login flow for restaurant owners

**Frontend:**
- Dashboard login (separate from consumer app, could be a web view or separate tab)
- Traffic overview: line chart of views/clicks/likes over time
- Dish popularity: ranked bar chart of top dishes
- Customer insights: pie charts for cuisine prefs, visit frequency histogram
- Keep it clean and simple — this is an MVP dashboard

---

### Phase 8: Polish, Testing & Deployment Prep (Week 16-17)

- End-to-end testing of all flows
- Performance optimization (image caching, lazy loading, API pagination)
- Push notification setup (Expo Notifications) for: friend requests, outing invites, craving responses, bill split reminders
- App Store assets: icon, splash screen, screenshots, description
- EAS Build configuration for iOS and Android
- Backend deployment prep: PostgreSQL migration, environment variables, CORS config

---

## Key Data Models (Summary)

| Model | Key Fields |
|-------|-----------|
| **User** | email, username, phone, profile_photo, taste_signature, onboarding_prefs (JSON), taste_score |
| **Restaurant** | name, address, lat, lng, cuisine_type, halal_type, price_range, hours, photos, google_place_id, rating, is_verified |
| **FriendRequest** | sender, receiver, status (pending/accepted/declined) |
| **TasteCard** | user, restaurant, dish_photo, verdict, rating, would_go_back, likes_count |
| **Craving** | user, text, cuisine_type, expires_at |
| **CravingSuggestion** | craving, suggested_by, restaurant |
| **Group** | name, members (M2M), photo, created_by |
| **Outing** | group, restaurant, date, attendees (M2M), status, group_photo |
| **Receipt** | outing, image, items (JSON), total, tax, tip |
| **BillSplit** | receipt, mode, splits (JSON per attendee) |
| **Balance** | from_user, to_user, amount, is_settled |
| **RestaurantOwner** | user, restaurant, subscription_tier |

---

## Verification & Testing Strategy

- **Backend**: Django test suite for each app (models, serializers, views). Focus on AI scoring algorithm correctness and bill split math.
- **Frontend**: Manual testing on iOS simulator + Android emulator via Expo Go during development. Component testing with React Native Testing Library for critical flows.
- **API Integration**: Test all endpoints with Postman/Thunder Client before frontend integration.
- **OCR**: Test with 20+ real receipt photos of varying quality.
- **Auth**: Test full JWT flow including token refresh, Google/Apple sign-in on both platforms.
- **Final**: Full user journey test — register → onboard → discover → quick pick → add friends → create group → plan outing → scan receipt → split bill → check balances.

---

## Setup Commands (for reference)

```bash
# Backend
cd halalist/backend
python3 -m venv venv
source venv/bin/activate
pip install django djangorestframework djangorestframework-simplejwt django-cors-headers Pillow google-cloud-vision psycopg2-binary

# Frontend
cd halalist/mobile
npx create-expo-app@latest . --template blank-typescript
npx expo install expo-router expo-secure-store expo-camera expo-image-picker axios
```

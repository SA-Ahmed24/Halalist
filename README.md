<div align="center">

# 🍽️ Halalist

### *Stop scrolling, start eating.*

**A social, AI-ranked halal restaurant app that helps friend groups decide where to eat, together, in seconds.**

![React Native](https://img.shields.io/badge/React_Native-Expo_54-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Django](https://img.shields.io/badge/Django-5.2-092E20?logo=django&logoColor=white)
![DRF](https://img.shields.io/badge/Django_REST-JWT-A30000?logo=django&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Google Cloud](https://img.shields.io/badge/Google_Cloud-Vision_·_Places-4285F4?logo=googlecloud&logoColor=white)
![Tests](https://img.shields.io/badge/backend_tests-154_passing-2EA44F)

<img src="docs/images/ui-luxe-minimal.png" alt="Halalist UI: Home, Quick Pick and Profile" width="760">

<sub>UI design direction ("Luxe Minimal": warm saffron + plum), see <a href="docs/UI_Design_Options.html">all three explored directions</a></sub>

</div>

---

## The problem

Choosing where to eat halal with friends takes far too long. Existing halal apps are **static directories**: search a map, read a list, and argue in the group chat. They don't help a group actually *decide*, they don't know your taste or your friends', and halal labelling is inconsistent (hand-slaughtered vs. machine vs. certified vs. Muslim-owned).

## What Halalist does

| | |
|---|---|
| ⚡ **Quick Pick (solo)** | Pick a mood (Adventurous, Comfort, Date Night…) and get a ranked shortlist from a **6-factor scoring engine**, with a per-factor breakdown explaining *why* each place was picked. |
| 👥 **Group Quick Pick** | Combines every member's preferences into one recommendation, with a match score per member so nobody gets stuck with food they hate. |
| 🫂 **Social layer** | Friend requests, "taste cards" (share a dish you loved), a friends feed, **taste-compatibility scores** between friends, and "cravings" your friends can answer with suggestions. |
| 📅 **Groups & outings** | Create groups, plan outings, RSVP, and leave a post-meal verdict. Past outings steer future picks away from repeats. |
| 🧾 **Bill splitting** | Scan a receipt (**Google Cloud Vision OCR**), then split equally, by item, single-payer, or "my treat". Running balances track who owes whom. |
| ✅ **Transparent halal labels** | Every restaurant is tagged by halal type (certified, hand-slaughtered, machine, Muslim-owned…), alongside cuisine, price and distance (Haversine). |
| 📊 **Restaurant-owner dashboard** | Owners see views, likes and trends via daily dashboard snapshots, with tiered subscriptions (the B2B side of the product). |

## How Quick Pick ranks restaurants

```mermaid
flowchart LR
    U["User + mood +<br/>location"] --> S{{QuickPickScorer}}
    S --> P["Preference match · 30%<br/>cuisine · price · occasion"]
    S --> F["Friends' likes · 20%<br/>recency-weighted 1.0 / 0.7 / 0.4"]
    S --> Q["Quality · 15%<br/>Google + in-app ratings"]
    S --> D["Proximity · 15%<br/>Haversine distance"]
    S --> T["Trending · 10%<br/>recent like velocity"]
    S --> H["Outing history · 10%<br/>avoid repeats, reward new"]
    P & F & Q & D & T & H --> R["Ranked picks +<br/>score breakdown"]
    R --> G["GroupQuickPickScorer<br/>blends members → per-member match"]
```

## Architecture

```mermaid
flowchart LR
    subgraph Mobile["📱 Expo / React Native (TypeScript)"]
        R[Expo Router · 31 screens] --> C[Auth context<br/>expo-secure-store]
        C --> AX[Axios client<br/>JWT auto-refresh on 401]
    end
    AX -->|REST / JSON| API
    subgraph Backend["🐍 Django 5.2 + DRF"]
        API[SimpleJWT auth] --> A1[accounts]
        API --> A2[restaurants]
        API --> A3[ai_engine]
        API --> A4[social]
        API --> A5[groups]
        API --> A6[billing]
        API --> A7[dashboard]
    end
    A6 --> V[Google Cloud Vision<br/>receipt OCR]
    A2 --> GP[Google Places]
    Backend --> DB[(PostgreSQL<br/>SQLite in dev)]
```

**Engineering notes**

- **7 Django apps, 154 backend tests passing** covering auth, discovery, scoring, social, groups, billing and dashboard.
- **Production-ready settings** (`settings_prod.py`): env-based secrets, HSTS, secure cookies, SSL redirect, rotating logs, and upload limits. See [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).
- **Graceful degradation:** OCR falls back to mock data when Vision credentials aren't configured, so the app runs locally without cloud keys.
- **Typed mobile client:** TypeScript across screens, services and contexts; feature flags via `EXPO_PUBLIC_*` env vars.

## Run it locally

**Backend**

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env                # optional; sensible dev defaults are built in
python manage.py migrate
python seed_restaurants.py          # optional: demo restaurants
python manage.py runserver 0.0.0.0:8000
python manage.py test               # 154 tests
```

**Mobile**

```bash
cd mobile
npm install
cp .env.example .env.local          # set EXPO_PUBLIC_API_URL to your machine's IP:8000
npx expo start                      # scan the QR code with Expo Go
```

More detail: [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) · [backend/API_GUIDE.md](backend/API_GUIDE.md) · [mobile/SETUP.md](mobile/SETUP.md)

## Project history

| Version | What changed |
|---|---|
| **[v1.0](https://github.com/SA-Ahmed24/Halalist/tree/v1.0)** | First MVP: Django + Expo, weighted recommendations, friends & likes, then groups, outings, expense splitting and a restaurant analytics dashboard. |
| **v2 (current `main`)** | Ground-up rebuild in 8 planned phases: redesigned UI system, modular Django apps, solo + group AI Quick Pick with explainable scores, taste cards & compatibility, receipt OCR bill-splitting, owner dashboard, production settings and a 154-test suite. See [docs/DEVELOPMENT_TRACKER.md](docs/DEVELOPMENT_TRACKER.md). |

<details>
<summary><b>Repository structure</b></summary>

```
Halalist/
├── backend/            # Django 5.2 + DRF API
│   ├── accounts/       # Custom user, JWT, onboarding, social sign-in hooks
│   ├── restaurants/    # Restaurants, halal types, likes, photos, nearby search
│   ├── ai_engine/      # QuickPickScorer + GroupQuickPickScorer
│   ├── social/         # Friends, taste cards, compatibility, cravings
│   ├── groups/         # Groups, outings, RSVPs, verdicts
│   ├── billing/        # Receipt OCR, split strategies, balances
│   ├── dashboard/      # Restaurant-owner analytics & subscriptions
│   └── halalist/       # Settings (dev + prod), URLs
├── mobile/             # Expo Router app (TypeScript)
│   ├── app/            # Screens: (auth), (tabs), group, outing, billing, dashboard…
│   ├── components/ · services/ · contexts/ · constants/ · types/
└── docs/               # Plans, tracker, deployment guide, UI design directions
```

</details>

## Author

**Syed Abdullah Ahmed** · [GitHub @SA-Ahmed24](https://github.com/SA-Ahmed24)

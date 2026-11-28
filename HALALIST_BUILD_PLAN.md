# BUILD STATUS: ✅ ALL PHASES COMPLETE

| Phase | Status | Details |
|-------|--------|---------|
| Phase 1: Foundation | ✅ Complete | Design system, auth screens, all tab screens redesigned |
| Phase 2: Groups & Outings | ✅ Complete | Backend app + 5 mobile screens |
| Phase 3: Receipt OCR & Bill Splitting | ✅ Complete | Backend app + 4 mobile screens |
| Phase 4: Restaurant Analytics Dashboard | ✅ Complete | Backend app + 5 dashboard screens |
| Phase 5: AI Recommendations & Polish | ✅ Complete | Enhanced scoring, group pick, trending |

**Total Files Created/Modified:** 106 files (including source files, migrations, and components)

---

# Halalist — Complete App Rebuild Plan

## Context

Halalist is an AI-powered halal restaurant discovery app targeting young, social Muslims (14-40) in the GTA. The current MVP has basic auth, restaurant browsing, a simple recommendation engine, and friend features — but it needs a full rebuild into a polished, launch-ready product with group outings, bill splitting, receipt OCR, financial tracking, and a B2B restaurant analytics dashboard.

The owner (Abd) wants a complete, polished version — not a prototype. He's given creative discretion on UX flows, dashboard design, and feature implementation details.

---

## Phase Overview

| Phase | Focus | Dependencies |
|-------|-------|-------------|
| **Phase 1** | Foundation — Redesigned core screens, improved auth, polished UI system | None | ✅ COMPLETE |
| **Phase 2** | Groups & Outings — Create groups, plan outings, group photo, outing history | Phase 1 | ✅ COMPLETE |
| **Phase 3** | Receipt OCR & Bill Splitting — Scan receipts, split bills 4 ways, financial tracking | Phase 2 | 🔄 IN PROGRESS |
| **Phase 4** | Restaurant Analytics Dashboard (B2B) — In-app dashboard for restaurant owners | Phase 1-3 data |
| **Phase 5** | AI Recommendations Upgrade & Final Polish | All phases |

---

## Phase 1: Foundation — Core App Redesign & Polish

### Why
The current app works but doesn't feel polished or launch-ready. Before adding new features, we need a solid, beautiful foundation. This phase upgrades the design system, improves existing screens, and sets up the architecture for everything that follows.

### Backend Changes

**Files to modify:**
- `/backend/halalist_backend/settings.py` — Add new apps, update config
- `/backend/accounts/models.py` — Add `bio` field, `is_restaurant_owner` boolean
- `/backend/accounts/serializers.py` — Update UserSerializer with new fields
- `/backend/restaurants/models.py` — Add `subscription_tier` field (nullable, for future B2B)
- `/backend/restaurants/views.py` — Add pagination, improve filtering (multi-cuisine, distance sorting)
- `/backend/recommendations/views.py` — Refactor scoring into separate module

**New files:**
- `/backend/recommendations/scoring.py` — Extracted scoring logic (reusable for group picks later)

### Mobile Changes

**Design System Overhaul (`utils/colors.ts`, new `utils/theme.ts`):**
- Keep existing palette: Emerald #10B981, Navy #1E293B, Gold #FBBF24
- Add semantic colors: `debt` (red), `settled` (green), `trending` (orange)
- Add spacing scale (4, 8, 12, 16, 20, 24, 32), border radius tokens, shadow presets
- Add typography scale with consistent sizing

**Screens to redesign (all existing screens get a polish pass):**
- `app/(auth)/login.tsx` — Cleaner layout, better error states
- `app/(auth)/signup.tsx` — Cleaner layout, password strength indicator
- `app/(auth)/onboarding.tsx` — More engaging visuals, smoother transitions
- `app/(tabs)/index.tsx` (Home) — Streamlined feed, better restaurant cards, remove clutter
- `app/(tabs)/search.tsx` — Better filter UI, loading skeletons instead of spinners
- `app/(tabs)/quick-pick.tsx` — Smoother flow, better result cards
- `app/(tabs)/friends.tsx` — Cleaner tabs, better empty states
- `app/(tabs)/profile.tsx` — Cleaner stats, settings section
- `app/restaurant/[id].tsx` — Better photo gallery, clearer halal badges, friends who liked

**New components:**
- `LoadingSkeleton.tsx` — Replace all ActivityIndicators with skeleton placeholders
- `ActionButton.tsx` — Consistent primary/secondary button component
- `SearchBar.tsx` — Reusable search input with filter chips
- `SectionHeader.tsx` — Consistent section headers across screens

**State management:**
- Keep AuthContext
- Add `RestaurantContext` for caching restaurant data across screens
- Update `types/index.ts` with all new types for phases 2-5

---

## Phase 2: Groups & Outings System

### Why
This is the most unique feature of Halalist — turning restaurant discovery into a shared group experience. Groups persist over time, track outings together, and create shared memories.

### Backend — New Django App: `groups`

**New files to create:**
- `/backend/groups/__init__.py`
- `/backend/groups/models.py`
- `/backend/groups/views.py`
- `/backend/groups/serializers.py`
- `/backend/groups/urls.py`
- `/backend/groups/admin.py`

**Models:**

```
Group
  - id (auto)
  - name (CharField, max 100)
  - description (TextField, optional)
  - photo (ImageField, optional)
  - owner (FK → User)
  - created_at, updated_at

GroupMembership (through table)
  - group (FK → Group)
  - user (FK → User)
  - role (CharField: 'owner', 'member')
  - joined_at
  - unique_together: [group, user]

Outing
  - id (auto)
  - group (FK → Group)
  - restaurant (FK → Restaurant)
  - title (CharField, max 200)
  - description (TextField, optional)
  - outing_date (DateTimeField)
  - photo (ImageField, optional — one photo per outing)
  - status (CharField: 'planned', 'active', 'completed', 'cancelled')
  - created_by (FK → User)
  - created_at, updated_at

OutingAttendee (through table)
  - outing (FK → Outing)
  - user (FK → User)
  - unique_together: [outing, user]
```

**Endpoints:**

| Method | URL | Purpose |
|--------|-----|---------|
| GET | `/api/groups/` | List user's groups |
| POST | `/api/groups/` | Create group |
| GET | `/api/groups/<id>/` | Group detail + members + recent outings |
| PUT | `/api/groups/<id>/` | Update group (owner only) |
| DELETE | `/api/groups/<id>/` | Delete group (owner only) |
| POST | `/api/groups/<id>/members/` | Add member(s) by user_id |
| DELETE | `/api/groups/<id>/members/<user_id>/` | Remove member |
| GET | `/api/groups/<id>/outings/` | List group's outings |
| POST | `/api/outings/` | Create outing (requires group_id) |
| GET | `/api/outings/<id>/` | Outing detail + attendees |
| PUT | `/api/outings/<id>/` | Update outing |
| POST | `/api/outings/<id>/photo/` | Upload outing photo |
| POST | `/api/outings/<id>/complete/` | Mark outing as completed |
| GET | `/api/outings/history/` | User's full outing history across all groups |

### Mobile — New Screens & Components

**Navigation update:**
- Replace 5-tab layout with: Home, Search, QuickPick (center FAB), Groups, Profile
- Groups replaces Friends tab (friends list moves into Profile or Groups screen)

**New screens:**
- `app/(tabs)/groups.tsx` — Groups list with FAB to create new group
- `app/groups/[id].tsx` — Group detail: members, outing history, create outing button
- `app/groups/create.tsx` — Create group modal (name, add friends from friend list)
- `app/outings/[id].tsx` — Outing detail: restaurant info, attendees, photo, link to bill
- `app/outings/create.tsx` — Create outing: pick restaurant, set date, add attendees

**New components:**
- `GroupCard.tsx` — Group name, member avatars (max 5 + overflow), last outing date
- `OutingCard.tsx` — Restaurant name, date, attendee count, status badge, photo thumbnail
- `MemberRow.tsx` — Avatar + name + role badge, with remove button for owner
- `AddMembersModal.tsx` — Search/select friends to add to group
- `OutingPhotoCapture.tsx` — Camera + gallery picker for the one group photo

**New service:**
- `services/groups.ts` — All group & outing API calls

**New context:**
- `context/GroupContext.tsx` — Selected group, outings cache, group list cache

---

## Phase 3: Receipt OCR & Bill Splitting

### Why
This closes the loop on the outing experience. After eating, users scan the receipt, the app extracts items and prices, and they split the bill using one of 4 methods. Financial tracking across outings prevents the "who paid last time?" arguments.

### Backend — New Django App: `expenses`

**New files:**
- `/backend/expenses/__init__.py`
- `/backend/expenses/models.py`
- `/backend/expenses/views.py`
- `/backend/expenses/serializers.py`
- `/backend/expenses/urls.py`
- `/backend/expenses/admin.py`
- `/backend/services/ocr.py` — OCR integration utility

**Models:**

```
Receipt
  - id (auto)
  - outing (OneToOne → Outing)
  - uploaded_by (FK → User)
  - image (ImageField)
  - raw_text (TextField, OCR output)
  - items (JSONField) — [{name, price, quantity}]
  - subtotal (DecimalField)
  - tax (DecimalField)
  - tip (DecimalField, optional)
  - total (DecimalField)
  - ocr_confidence (FloatField, 0-1)
  - created_at

BillSplit
  - id (auto)
  - outing (OneToOne → Outing)
  - receipt (FK → Receipt, nullable)
  - split_mode: 'equal' | 'by_item' | 'single_payer' | 'treat'
  - payer (FK → User — who actually paid the bill)
  - total_amount (DecimalField)
  - created_by (FK → User)
  - created_at

BillItem (only used for 'by_item' mode)
  - id (auto)
  - bill_split (FK → BillSplit)
  - name (CharField)
  - price (DecimalField)
  - assigned_to (FK → User)

Payment (tracks debts and settlements)
  - id (auto)
  - bill_split (FK → BillSplit)
  - from_user (FK → User — debtor)
  - to_user (FK → User — creditor)
  - amount (DecimalField)
  - is_settled (BooleanField, default=False)
  - settled_at (DateTimeField, nullable)
  - created_at
```

**OCR approach:**
- Primary: Google Cloud Vision API (best receipt accuracy)
- Fallback: Manual item entry if OCR fails or API key not configured
- Implementation in `/backend/services/ocr.py`:
  - Upload image → call Vision API → extract text → parse line items
  - Use regex patterns to identify item names and prices from receipt text
  - Return structured JSON with confidence score

**Endpoints:**

| Method | URL | Purpose |
|--------|-----|---------|
| POST | `/api/expenses/receipts/` | Upload receipt photo + run OCR |
| GET | `/api/expenses/receipts/<outing_id>/` | Get receipt for outing |
| PUT | `/api/expenses/receipts/<id>/` | Edit extracted items (manual correction) |
| POST | `/api/expenses/bills/` | Create bill split |
| GET | `/api/expenses/bills/<id>/` | Bill details + items + payments |
| PUT | `/api/expenses/bills/<id>/` | Update split mode or items |
| POST | `/api/expenses/bills/<id>/items/` | Assign items to users (by_item mode) |
| POST | `/api/expenses/payments/<id>/settle/` | Mark payment as settled |
| GET | `/api/expenses/balances/` | All unsettled balances for current user |
| GET | `/api/expenses/balances/<user_id>/` | Balance between current user and specific user |
| GET | `/api/expenses/history/` | Full payment history |

### Mobile — New Screens & Components

**New screens:**
- `app/outings/[id]/receipt.tsx` — Camera/gallery to capture receipt, OCR processing, review extracted items
- `app/outings/[id]/split.tsx` — Choose split mode, assign items (if by_item), see who owes what
- `app/expenses/index.tsx` — Balances overview (accessible from Profile or Groups)
- `app/expenses/[userId].tsx` — Detailed balance history between you and one person

**New components:**
- `ReceiptScanner.tsx` — Camera UI + upload + loading state during OCR
- `ReceiptItemList.tsx` — Editable list of extracted items with prices
- `SplitModeSelector.tsx` — 4 visual cards for choosing split mode
- `ItemAssigner.tsx` — Drag/tap items to assign to attendees (by_item mode)
- `BalanceCard.tsx` — Shows "You owe X" or "X owes you" with amount
- `PaymentRow.tsx` — Individual transaction with settle button
- `SettleAnimation.tsx` — Celebration when all debts settled

**New dependencies (mobile):**
- `expo-camera` — For receipt capture
- `expo-image-picker` — Gallery access

**New service:**
- `services/expenses.ts` — All receipt, bill, payment API calls

**New context:**
- `context/ExpenseContext.tsx` — Balances cache, current bill state

---

## Phase 4: Restaurant Analytics Dashboard (B2B)

### Why
This is the revenue engine — restaurant owners pay $300-500/month for insights. The dashboard must be compelling enough to justify that cost. It shows traffic, popular dishes, customer demographics, and social media trends.

### Backend — New Django App: `analytics`

**New files:**
- `/backend/analytics/__init__.py`
- `/backend/analytics/models.py`
- `/backend/analytics/views.py`
- `/backend/analytics/serializers.py`
- `/backend/analytics/urls.py`
- `/backend/analytics/admin.py`
- `/backend/analytics/signals.py` — Auto-track events
- `/backend/services/trends.py` — Social media trend scraping

**Model additions to existing apps:**
- `accounts/models.py` — Add `is_restaurant_owner` (BooleanField) to User
- `restaurants/models.py` — Add `owner` (FK → User, nullable), `subscription_tier` (CharField: 'basic'|'premium'|null)

**New models:**

```
RestaurantEvent (tracks all user interactions)
  - id (auto)
  - restaurant (FK → Restaurant)
  - event_type: 'view' | 'direction_click' | 'like' | 'unlike' | 'outing' | 'search_appear'
  - user (FK → User, nullable — anonymous views possible)
  - metadata (JSONField, optional — extra context)
  - created_at
  - Indexed on: [restaurant, event_type, created_at]

DailyMetric (pre-aggregated daily stats)
  - restaurant (FK → Restaurant)
  - date (DateField)
  - views (IntegerField)
  - direction_clicks (IntegerField)
  - likes_gained (IntegerField)
  - likes_lost (IntegerField)
  - outings (IntegerField)
  - unique_visitors (IntegerField)
  - unique_together: [restaurant, date]

DishInsight (from receipt OCR data)
  - restaurant (FK → Restaurant)
  - dish_name (CharField)
  - order_count (IntegerField)
  - total_revenue (DecimalField)
  - last_ordered (DateTimeField)
  - avg_group_size (FloatField)

TrendAlert
  - id (auto)
  - restaurant (FK → Restaurant, nullable — can be market-wide)
  - keyword (CharField — e.g., "dubai chocolate")
  - trend_type: 'rising' | 'falling' | 'stable' | 'mixed'
  - mention_count (IntegerField)
  - sentiment_score (FloatField, -1 to 1)
  - source (CharField: 'twitter', 'tiktok', 'instagram', 'google_trends')
  - captured_at (DateTimeField)
```

**Event tracking integration:**
- Add signal handlers in `analytics/signals.py` that fire on:
  - Restaurant detail view → log 'view' event
  - Like toggle → log 'like'/'unlike' event
  - Outing created → log 'outing' event
  - Direction click (new endpoint) → log 'direction_click' event
- Management command: `aggregate_daily_metrics` — runs nightly, computes DailyMetric from events
- Management command: `fetch_trends` — calls social media APIs, populates TrendAlert

**Social media trends approach:**
- Use web scraping or API calls to search for food-related trending terms
- Parse Google Trends data for restaurant/cuisine keywords in target city
- Store results in TrendAlert model
- Surface to restaurant owners as actionable insights

**Endpoints:**

| Method | URL | Auth | Purpose |
|--------|-----|------|---------|
| GET | `/api/analytics/dashboard/` | Owner | Overview: all restaurants' key metrics |
| GET | `/api/analytics/restaurants/<id>/overview/` | Owner | Single restaurant summary |
| GET | `/api/analytics/restaurants/<id>/metrics/?from=&to=` | Owner | Time-series daily metrics |
| GET | `/api/analytics/restaurants/<id>/dishes/` | Owner | Dish popularity ranking |
| GET | `/api/analytics/restaurants/<id>/demographics/` | Owner | Aggregated user demographics |
| GET | `/api/analytics/restaurants/<id>/trends/` | Owner | Social media trend alerts |
| POST | `/api/analytics/events/` | Any auth'd | Log an event (view, click, etc.) |
| POST | `/api/restaurants/<id>/direction-click/` | Any auth'd | Log direction click |

**Custom permission:** `IsRestaurantOwner` — checks `user.is_restaurant_owner` and verifies they own the requested restaurant.

### Mobile — Dashboard Screens

**Conditional rendering:** Dashboard tab only appears if `user.is_restaurant_owner === true`

**New screens:**
- `app/dashboard/index.tsx` — Overview: 4 metric cards (views, clicks, likes, outings), 7-day sparkline chart, top dishes, latest trend alerts
- `app/dashboard/metrics.tsx` — Detailed time-series charts with date range picker
- `app/dashboard/dishes.tsx` — Dish ranking list with order counts and revenue
- `app/dashboard/trends.tsx` — Trend alerts with sentiment badges (rising/falling/mixed)
- `app/dashboard/demographics.tsx` — Customer profile: cuisine preferences, price range, age distribution

**New components:**
- `MetricCard.tsx` — Big number + percentage change + sparkline
- `SparklineChart.tsx` — Small inline chart (using react-native-svg)
- `LineChart.tsx` — Full time-series chart with date picker
- `DishRankRow.tsx` — Dish name, order count, trend arrow
- `TrendAlertCard.tsx` — Keyword, sentiment badge, source icon, mention count
- `DemographicBar.tsx` — Horizontal bar chart for distributions

**New dependency (mobile):**
- `react-native-svg` — For chart rendering
- `victory-native` or custom SVG charts

**New service:**
- `services/analytics.ts` — All analytics API calls

---

## Phase 5: AI Recommendations Upgrade & Final Polish

### Why
With all the data from groups, outings, receipts, and analytics, the recommendation engine can become much smarter. This phase also does the final polish pass to make everything launch-ready.

### Backend Changes

**File to modify:** `/backend/recommendations/scoring.py`

**Enhanced scoring algorithm:**
1. **Preference Match (30%)** — Same as current but refined
2. **Friends' Likes (20%)** — Existing, refined with weighting by recency
3. **Quality/Rating (15%)** — Existing
4. **Trending Score (10%)** — New: boost restaurants with rising trend alerts
5. **Outing History (10%)** — New: boost restaurants user hasn't visited, penalize repeats
6. **Proximity (15%)** — Implement actual distance calculation using lat/lng

**New endpoint:**
- `POST /api/recommendations/group-pick/` — Takes `group_id`, gets all members' preferences, finds restaurants with highest group consensus score, returns top 3 with explanation of group fit

### Mobile Changes

**Update `app/(tabs)/quick-pick.tsx`:**
- Add "Group Quick Pick" toggle when user has groups
- Show group member preferences overlap visualization
- Better result cards with trending badges and friend indicators

**Final polish across all screens:**
- Loading skeletons everywhere (no more spinners)
- Smooth page transitions and micro-interactions
- Haptic feedback on all taps
- Empty states with illustrations and CTAs
- Error states with retry buttons
- Pull-to-refresh on all list screens
- Consistent spacing, typography, and shadows
- App icon and splash screen finalized

---

## New Libraries Required

### Backend (add to requirements.txt)
```
google-cloud-vision>=3.0.0    # Receipt OCR (Phase 3)
Pillow>=10.0.0                # Image processing (already have pillow 12.0.0)
```

### Mobile (add to package.json)
```
expo-camera                    # Receipt photo capture (Phase 3)
expo-image-picker              # Gallery access (Phase 2-3)
react-native-svg               # Charts for dashboard (Phase 4)
```

---

## Execution Order (within each phase)

For each phase, the order is:
1. Backend models + migrations
2. Backend serializers
3. Backend views + URLs
4. Backend tests (basic endpoint tests)
5. Mobile types update
6. Mobile service layer
7. Mobile screens + components
8. Mobile integration testing
9. Polish pass

---

## Verification Plan

After each phase:
1. **Backend:** Run `python manage.py test` — all tests pass
2. **Backend:** Manually test each endpoint via curl/httpie
3. **Mobile:** Run on iOS simulator and Android emulator
4. **Mobile:** Test complete user flows end-to-end:
   - Phase 1: Signup → Onboard → Browse → Like → Quick Pick → View Profile
   - Phase 2: Create Group → Add Members → Create Outing → View History
   - Phase 3: Upload Receipt → Review Items → Split Bill → View Balances → Settle
   - Phase 4: Switch to owner account → View Dashboard → Check Metrics → View Trends
   - Phase 5: Quick Pick with group context → Verify trending badges → Full app walkthrough
5. **Cross-check:** Verify data flows correctly between backend and mobile (no type mismatches)

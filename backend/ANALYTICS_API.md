# Analytics API Documentation

## Overview

The Analytics app provides comprehensive restaurant owner dashboards and event tracking for the Halalist backend. It tracks user interactions, aggregates metrics, and provides insights into restaurant performance.

## Database Models

### 1. RestaurantEvent
Tracks all user interactions with restaurants (real-time data).

**Fields:**
- `restaurant` (FK) - Reference to Restaurant
- `event_type` (CharField) - One of: 'view', 'direction_click', 'like', 'unlike', 'outing', 'search_appear'
- `user` (FK, nullable) - Reference to User (null for anonymous events)
- `metadata` (JSONField) - Additional event-specific data
- `created_at` (DateTimeField) - Auto-generated timestamp

**Indexes:**
- `[restaurant, event_type, created_at]`
- `[restaurant, created_at]`
- `[user, created_at]`

**Signals Auto-Triggered On:**
- Like created → 'like' event logged
- Like deleted → 'unlike' event logged
- Outing created → 'outing' event logged

### 2. DailyMetric
Pre-aggregated daily statistics for each restaurant (materialized view).

**Fields:**
- `restaurant` (FK) - Reference to Restaurant
- `date` (DateField) - The date for these metrics
- `views` (IntegerField) - Total views on that day
- `direction_clicks` (IntegerField) - Direction click count
- `likes_gained` (IntegerField) - New likes
- `likes_lost` (IntegerField) - Removed likes
- `outings` (IntegerField) - Outings created
- `unique_visitors` (IntegerField) - Count of unique users who interacted

**Unique Constraint:** `[restaurant, date]`

**Update Method:**
Run `python manage.py aggregate_daily_metrics` daily (or specify a date with `--date YYYY-MM-DD`)

### 3. DishInsight
Aggregated dish-level data extracted from receipt OCR.

**Fields:**
- `restaurant` (FK) - Reference to Restaurant
- `dish_name` (CharField) - Name of the dish
- `order_count` (IntegerField) - Total times ordered
- `total_revenue` (DecimalField) - Total revenue from this dish
- `last_ordered` (DateTimeField) - Most recent order timestamp
- `avg_group_size` (FloatField) - Average group size when dish was ordered

**Unique Constraint:** `[restaurant, dish_name]`

### 4. TrendAlert
Social media and search trend alerts (can be restaurant-specific or market-wide).

**Fields:**
- `restaurant` (FK, nullable) - Reference to Restaurant (null = market-wide trend)
- `keyword` (CharField) - Trend keyword (e.g., "dubai chocolate")
- `trend_type` (CharField) - One of: 'rising', 'falling', 'stable', 'mixed'
- `mention_count` (IntegerField) - Total mentions/searches
- `sentiment_score` (FloatField) - -1 to 1, where 1 is most positive
- `source` (CharField) - One of: 'twitter', 'tiktok', 'instagram', 'google_trends'
- `captured_at` (DateTimeField) - When trend was captured

## API Endpoints

### Authentication
All endpoints except event logging require authentication. Restaurant owner endpoints require `user.is_restaurant_owner = True`.

Base URL: `/api/analytics/`

### 1. Event Logging
**POST** `/api/analytics/events/`
Log an event (accessible to any authenticated user).

**Request Body:**
```json
{
  "restaurant": 1,
  "event_type": "view",
  "metadata": {
    "source": "search_results",
    "device": "mobile"
  }
}
```

**Response:**
```json
{
  "id": 123,
  "restaurant": 1,
  "event_type": "view",
  "user": 5,
  "metadata": {...},
  "created_at": "2026-03-05T10:30:00Z"
}
```

**Note:** `user` is automatically populated from the authenticated request.

---

### 2. Direction Click Event
**POST** `/api/restaurants/<id>/direction-click/`
Log a direction click event when user requests directions.

**Request Body (optional):**
```json
{
  "timestamp": "2026-03-05T10:30:00Z"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Direction click logged successfully",
  "restaurant_id": 1
}
```

---

### 3. Dashboard Overview
**GET** `/api/analytics/dashboard/`
Overview of all restaurants owned by the authenticated user.

**Response:**
```json
{
  "restaurants": [
    {
      "restaurant_id": 1,
      "restaurant_name": "Restaurant A",
      "total_views": 1500,
      "total_direction_clicks": 250,
      "total_likes": 80,
      "total_outings": 15,
      "current_week_views": 350,
      "current_week_direction_clicks": 60,
      "current_week_outings": 3,
      "trending_dishes": [
        {
          "id": 1,
          "restaurant": 1,
          "dish_name": "Grilled Chicken Shawarma",
          "order_count": 45,
          "total_revenue": "450.00",
          "last_ordered": "2026-03-05T09:30:00Z",
          "avg_group_size": 2.3
        }
      ],
      "recent_trends": [
        {
          "id": 1,
          "restaurant": 1,
          "keyword": "dubai chocolate",
          "trend_type": "rising",
          "mention_count": 2345,
          "sentiment_score": 0.85,
          "source": "twitter",
          "captured_at": "2026-03-05T08:00:00Z"
        }
      ]
    }
  ]
}
```

**Permissions:** Restaurant owner only

---

### 4. Single Restaurant Overview
**GET** `/api/analytics/restaurants/<id>/overview/`
Summary for a single restaurant owned by the user.

**Response:**
```json
{
  "restaurant_id": 1,
  "restaurant_name": "Restaurant A",
  "total_views": 1500,
  "total_direction_clicks": 250,
  "total_likes": 80,
  "total_outings": 15,
  "avg_daily_views": 45.5,
  "trending_dishes": [...],
  "recent_trends": [...]
}
```

**Permissions:** User must own the restaurant

---

### 5. Time-Series Metrics
**GET** `/api/analytics/restaurants/<id>/metrics/?from=2026-02-01&to=2026-03-05`
Daily metrics for a restaurant within a date range.

**Query Parameters:**
- `from` (optional) - Start date (YYYY-MM-DD)
- `to` (optional) - End date (YYYY-MM-DD)

**Response:**
```json
[
  {
    "id": 1,
    "restaurant": 1,
    "date": "2026-03-05",
    "views": 45,
    "direction_clicks": 12,
    "likes_gained": 3,
    "likes_lost": 1,
    "outings": 0,
    "unique_visitors": 28
  },
  {
    "id": 2,
    "restaurant": 1,
    "date": "2026-03-04",
    "views": 38,
    "direction_clicks": 8,
    "likes_gained": 2,
    "likes_lost": 0,
    "outings": 1,
    "unique_visitors": 22
  }
]
```

**Permissions:** User must own the restaurant

---

### 6. Dish Popularity
**GET** `/api/analytics/restaurants/<id>/dishes/`
Ranking of dishes by order count (highest first).

**Response:**
```json
[
  {
    "id": 1,
    "restaurant": 1,
    "dish_name": "Grilled Chicken Shawarma",
    "order_count": 45,
    "total_revenue": "450.00",
    "last_ordered": "2026-03-05T09:30:00Z",
    "avg_group_size": 2.3
  },
  {
    "id": 2,
    "restaurant": 1,
    "dish_name": "Falafel Wrap",
    "order_count": 38,
    "total_revenue": "190.00",
    "last_ordered": "2026-03-04T18:45:00Z",
    "avg_group_size": 1.8
  }
]
```

**Permissions:** User must own the restaurant

---

### 7. User Demographics
**GET** `/api/analytics/restaurants/<id>/demographics/`
Aggregated user demographics and visit patterns.

**Response:**
```json
{
  "total_unique_users": 156,
  "return_visitor_ratio": 32.5,
  "peak_visit_day": "Friday",
  "peak_visit_hour": 18,
  "top_event_types": ["view", "like", "direction_click"]
}
```

**Fields Explained:**
- `return_visitor_ratio` - Percentage of users who visited more than once
- `peak_visit_day` - Day of week with most visits
- `peak_visit_hour` - Hour of day (0-23) with most visits
- `top_event_types` - Most common interaction types

**Permissions:** User must own the restaurant

---

### 8. Trend Alerts
**GET** `/api/analytics/restaurants/<id>/trends/`
Social media and search trends relevant to the restaurant.

**Response:**
```json
[
  {
    "id": 1,
    "restaurant": 1,
    "keyword": "dubai chocolate",
    "trend_type": "rising",
    "trend_type_display": "Rising Trend",
    "mention_count": 2345,
    "sentiment_score": 0.85,
    "source": "twitter",
    "source_display": "Twitter/X",
    "captured_at": "2026-03-05T08:00:00Z"
  },
  {
    "id": 2,
    "restaurant": null,
    "keyword": "halal food toronto",
    "trend_type": "stable",
    "trend_type_display": "Stable",
    "mention_count": 5600,
    "sentiment_score": 0.72,
    "source": "google_trends",
    "source_display": "Google Trends",
    "captured_at": "2026-03-04T12:00:00Z"
  }
]
```

**Note:** Includes both restaurant-specific and market-wide trends (when restaurant is null).

**Permissions:** User must own the restaurant

---

## Management Commands

### Aggregate Daily Metrics
Aggregates `RestaurantEvent` records into `DailyMetric` for a specific date (or yesterday by default).

**Usage:**
```bash
# Aggregate for yesterday
python manage.py aggregate_daily_metrics

# Aggregate for specific date
python manage.py aggregate_daily_metrics --date 2026-03-04

# Verbose output
python manage.py aggregate_daily_metrics -v 2
```

**What it does:**
- Counts all events by type for each restaurant on the specified date
- Calculates unique visitor count
- Creates or updates DailyMetric record
- Recommended to run daily via cron job (e.g., 00:05 UTC)

---

## Permissions

### IsRestaurantOwner
Custom permission that checks `user.is_restaurant_owner == True`.

Used for: Dashboard, restaurant-specific views

### IsOwnRestaurantOwner
Permission that checks if user owns a specific restaurant (via `restaurant.owner`).

**Usage Pattern:**
All restaurant-specific endpoints verify ownership and will return 403 Forbidden if user is not the owner.

---

## Signal Integration

The analytics app automatically tracks events via Django signals:

1. **Like Created** → Creates RestaurantEvent with type 'like'
2. **Like Deleted** → Creates RestaurantEvent with type 'unlike'
3. **Outing Created** → Creates RestaurantEvent with type 'outing'

These signals are connected in `analytics.signals` and loaded when the app starts (via `apps.py`).

---

## Integration Examples

### Logging a Restaurant View
Client-side would call when user views a restaurant detail page:
```bash
curl -X POST http://localhost:8000/api/analytics/events/ \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant": 1,
    "event_type": "view",
    "metadata": {"source": "search"}
  }'
```

### Logging a Direction Click
When user clicks "Get Directions":
```bash
curl -X POST http://localhost:8000/api/restaurants/1/direction-click/ \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"timestamp": "2026-03-05T10:30:00Z"}'
```

### Getting Restaurant Overview
Owner views their restaurant dashboard:
```bash
curl http://localhost:8000/api/analytics/restaurants/1/overview/ \
  -H "Authorization: Bearer <token>"
```

---

## Admin Interface

All analytics models are registered in Django admin:
- `/admin/analytics/restaurantevent/`
- `/admin/analytics/dailymetric/`
- `/admin/analytics/dishinsight/`
- `/admin/analytics/trendalert/`

Features:
- List views with filters and search
- Read-only timestamps
- JSON field display for metadata
- Custom list_display fields

---

## Database Performance

### Indexes
- RestaurantEvent: [restaurant, event_type, created_at], [restaurant, created_at], [user, created_at]
- DailyMetric: [restaurant, date], [date]
- DishInsight: [restaurant, dish_name], [restaurant, order_count]
- TrendAlert: [restaurant, captured_at], [keyword, source], [trend_type]

### Recommendations
1. Run `aggregate_daily_metrics` daily to keep DailyMetric up-to-date
2. Archive or partition RestaurantEvent after aggregation (for large-scale apps)
3. Monitor DailyMetric query performance with date ranges
4. Consider caching frequent dashboard queries (Redis)

---

## Future Enhancements

Potential additions:
- Advanced search trend integration (Twitter API, TikTok API)
- Receipt item aggregation into DishInsight (from expenses app)
- Customer retention metrics
- Competitor benchmarking
- Predictive analytics for busy hours
- Export reports (CSV, PDF)
- Custom date range analytics
- Seasonal trend analysis

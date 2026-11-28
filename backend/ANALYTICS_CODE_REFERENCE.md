# Analytics App - Code Reference

Quick reference for key code components in the analytics app.

## Models Quick Reference

### RestaurantEvent
```python
class RestaurantEvent(models.Model):
    restaurant = models.ForeignKey('restaurants.Restaurant', on_delete=models.CASCADE, related_name='events')
    event_type = models.CharField(max_length=20, choices=[
        ('view', 'Restaurant View'),
        ('direction_click', 'Direction Click'),
        ('like', 'Like'),
        ('unlike', 'Unlike'),
        ('outing', 'Outing Created'),
        ('search_appear', 'Search Result Appearance'),
    ])
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
```

### DailyMetric
```python
class DailyMetric(models.Model):
    restaurant = models.ForeignKey('restaurants.Restaurant', on_delete=models.CASCADE)
    date = models.DateField()
    views = models.IntegerField(default=0)
    direction_clicks = models.IntegerField(default=0)
    likes_gained = models.IntegerField(default=0)
    likes_lost = models.IntegerField(default=0)
    outings = models.IntegerField(default=0)
    unique_visitors = models.IntegerField(default=0)

    class Meta:
        unique_together = [['restaurant', 'date']]
```

### DishInsight
```python
class DishInsight(models.Model):
    restaurant = models.ForeignKey('restaurants.Restaurant', on_delete=models.CASCADE)
    dish_name = models.CharField(max_length=255)
    order_count = models.IntegerField(default=0)
    total_revenue = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    last_ordered = models.DateTimeField(null=True, blank=True)
    avg_group_size = models.FloatField(default=0.0)
```

### TrendAlert
```python
class TrendAlert(models.Model):
    restaurant = models.ForeignKey('restaurants.Restaurant', on_delete=models.CASCADE, null=True, blank=True)
    keyword = models.CharField(max_length=255)
    trend_type = models.CharField(max_length=20, choices=[
        ('rising', 'Rising Trend'),
        ('falling', 'Falling Trend'),
        ('stable', 'Stable'),
        ('mixed', 'Mixed Sentiment'),
    ])
    mention_count = models.IntegerField(default=0)
    sentiment_score = models.FloatField(default=0.0)  # -1 to 1
    source = models.CharField(max_length=20, choices=[
        ('twitter', 'Twitter/X'),
        ('tiktok', 'TikTok'),
        ('instagram', 'Instagram'),
        ('google_trends', 'Google Trends'),
    ])
    captured_at = models.DateTimeField(auto_now_add=True)
```

---

## Views Quick Reference

### Dashboard View
```python
class AnalyticsDashboardView(generics.GenericAPIView):
    """GET /api/analytics/dashboard/ - Overview of all owned restaurants"""
    permission_classes = [IsRestaurantOwner]

    def get(self, request):
        owned_restaurants = Restaurant.objects.filter(owner=request.user)
        # Returns aggregated metrics and trends for each owned restaurant
```

### Restaurant Overview
```python
class RestaurantOverviewView(generics.GenericAPIView):
    """GET /api/analytics/restaurants/<id>/overview/ - Single restaurant summary"""
    permission_classes = [IsAuthenticated]

    def get(self, request, restaurant_id):
        restaurant = Restaurant.objects.get(id=restaurant_id)
        # Verify ownership
        if restaurant.owner != request.user:
            self.permission_denied(request)
        # Return overview data
```

### Time-Series Metrics
```python
class MetricsTimeSeriesView(generics.ListAPIView):
    """GET /api/analytics/restaurants/<id>/metrics/?from=&to="""
    serializer_class = DailyMetricSerializer

    def get_queryset(self):
        # Filter by date range from query params
        from_date = self.request.query_params.get('from')  # YYYY-MM-DD
        to_date = self.request.query_params.get('to')      # YYYY-MM-DD
```

### Demographics
```python
class DemographicsView(generics.GenericAPIView):
    """GET /api/analytics/restaurants/<id>/demographics/"""

    def get(self, request, restaurant_id):
        # Calculates:
        # - total_unique_users
        # - return_visitor_ratio (percentage)
        # - peak_visit_day (Monday-Sunday)
        # - peak_visit_hour (0-23)
        # - top_event_types (list)
```

---

## Signals Quick Reference

### Like Tracking
```python
@receiver(post_save, sender=Like)
def track_like_event(sender, instance, created, **kwargs):
    if created:
        RestaurantEvent.objects.create(
            restaurant=instance.restaurant,
            event_type='like',
            user=instance.user,
            metadata={'like_id': instance.id}
        )

@receiver(post_delete, sender=Like)
def track_unlike_event(sender, instance, **kwargs):
    RestaurantEvent.objects.create(
        restaurant=instance.restaurant,
        event_type='unlike',
        user=instance.user,
        metadata={'like_id': instance.id}
    )
```

### Outing Tracking
```python
@receiver(post_save, sender=Outing)
def track_outing_event(sender, instance, created, **kwargs):
    if created:
        RestaurantEvent.objects.create(
            restaurant=instance.restaurant,
            event_type='outing',
            user=instance.created_by,
            metadata={
                'outing_id': instance.id,
                'group_id': instance.group.id,
                'title': instance.title
            }
        )
```

---

## Permissions Quick Reference

### IsRestaurantOwner
```python
class IsRestaurantOwner(BasePermission):
    """Check if user.is_restaurant_owner == True"""

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_restaurant_owner
        )
```

### IsOwnRestaurantOwner
```python
class IsOwnRestaurantOwner(BasePermission):
    """Check if user owns specific restaurant"""

    def has_permission(self, request, view):
        # User must be authenticated and be a restaurant owner
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_restaurant_owner
        )

    def has_object_permission(self, request, view, obj):
        # obj is a Restaurant instance
        return obj.owner == request.user
```

---

## Management Command Quick Reference

### aggregate_daily_metrics
```python
class Command(BaseCommand):
    help = 'Aggregates RestaurantEvent records into DailyMetric'

    def add_arguments(self, parser):
        parser.add_argument('--date', type=str, help='YYYY-MM-DD format')

    def handle(self, *args, **options):
        # Get target date (defaults to yesterday)
        target_date = (timezone.now() - timedelta(days=1)).date()

        # For each restaurant:
        # - Count views, direction_clicks, likes_gained, likes_lost, outings
        # - Calculate unique_visitors
        # - Create/update DailyMetric
```

**Usage:**
```bash
python manage.py aggregate_daily_metrics
python manage.py aggregate_daily_metrics --date 2026-03-04
python manage.py aggregate_daily_metrics -v 2
```

---

## URL Routing Quick Reference

### Main URLs (/api/analytics/)
```python
# In halalist_backend/urls.py
path('api/analytics/', include('analytics.urls')),

# In analytics/urls.py
router = DefaultRouter()
router.register(r'events', RestaurantEventViewSet, basename='event')

urlpatterns = [
    path('', include(router.urls)),  # /api/analytics/events/
    path('dashboard/', AnalyticsDashboardView.as_view()),
    path('restaurants/<int:restaurant_id>/overview/', RestaurantOverviewView.as_view()),
    path('restaurants/<int:restaurant_id>/metrics/', MetricsTimeSeriesView.as_view()),
    path('restaurants/<int:restaurant_id>/dishes/', DishPopularityView.as_view()),
    path('restaurants/<int:restaurant_id>/demographics/', DemographicsView.as_view()),
    path('restaurants/<int:restaurant_id>/trends/', TrendAlertsView.as_view()),
]
```

### Direction Click URL (added to restaurants app)
```python
# In restaurants/urls.py
path('<int:restaurant_id>/direction-click/', direction_click, name='direction-click'),

# In restaurants/views.py
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def direction_click(request, restaurant_id):
    """Log direction click event"""
    restaurant = Restaurant.objects.get(id=restaurant_id)
    RestaurantEvent.objects.create(
        restaurant=restaurant,
        event_type='direction_click',
        user=request.user,
        metadata={'timestamp': str(request.data.get('timestamp', ''))}
    )
    return Response({'success': True}, status=status.HTTP_201_CREATED)
```

---

## Serializers Quick Reference

### RestaurantEventSerializer
```python
class RestaurantEventSerializer(serializers.ModelSerializer):
    event_type_display = serializers.CharField(
        source='get_event_type_display',
        read_only=True
    )

    class Meta:
        model = RestaurantEvent
        fields = ['id', 'restaurant', 'event_type', 'event_type_display',
                  'user', 'metadata', 'created_at']
        read_only_fields = ['id', 'created_at']
```

### DailyMetricSerializer
```python
class DailyMetricSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyMetric
        fields = ['id', 'restaurant', 'date', 'views', 'direction_clicks',
                  'likes_gained', 'likes_lost', 'outings', 'unique_visitors']
```

### DemographicsSerializer
```python
class DemographicsSerializer(serializers.Serializer):
    total_unique_users = serializers.IntegerField()
    return_visitor_ratio = serializers.FloatField()  # percentage
    peak_visit_day = serializers.CharField()  # Monday-Sunday
    peak_visit_hour = serializers.IntegerField()  # 0-23
    top_event_types = serializers.ListField(child=serializers.CharField())
```

---

## Database Indexes

### RestaurantEvent Indexes
```python
indexes = [
    models.Index(fields=['restaurant', 'event_type', 'created_at']),
    models.Index(fields=['restaurant', 'created_at']),
    models.Index(fields=['user', 'created_at']),
]
```

### DailyMetric Indexes
```python
indexes = [
    models.Index(fields=['restaurant', 'date']),
    models.Index(fields=['date']),
]
```

### DishInsight Indexes
```python
indexes = [
    models.Index(fields=['restaurant', 'dish_name']),
    models.Index(fields=['restaurant', 'order_count']),
]
```

### TrendAlert Indexes
```python
indexes = [
    models.Index(fields=['restaurant', 'captured_at']),
    models.Index(fields=['keyword', 'source']),
    models.Index(fields=['trend_type']),
]
```

---

## Admin Registration

```python
@admin.register(RestaurantEvent)
class RestaurantEventAdmin(admin.ModelAdmin):
    list_display = ['id', 'restaurant', 'event_type', 'user', 'created_at']
    list_filter = ['event_type', 'created_at', 'restaurant']
    search_fields = ['restaurant__name', 'user__email']
    readonly_fields = ['created_at', 'id']

@admin.register(DailyMetric)
class DailyMetricAdmin(admin.ModelAdmin):
    list_display = ['id', 'restaurant', 'date', 'views', 'direction_clicks',
                    'likes_gained', 'outings', 'unique_visitors']
    list_filter = ['date', 'restaurant']
    search_fields = ['restaurant__name']

@admin.register(DishInsight)
class DishInsightAdmin(admin.ModelAdmin):
    list_display = ['id', 'restaurant', 'dish_name', 'order_count',
                    'total_revenue', 'last_ordered', 'avg_group_size']
    list_filter = ['restaurant', 'last_ordered']
    search_fields = ['restaurant__name', 'dish_name']

@admin.register(TrendAlert)
class TrendAlertAdmin(admin.ModelAdmin):
    list_display = ['id', 'keyword', 'restaurant', 'trend_type', 'source',
                    'mention_count', 'sentiment_score', 'captured_at']
    list_filter = ['trend_type', 'source', 'captured_at']
    search_fields = ['keyword', 'restaurant__name']
```

---

## Example API Calls

### Log a View Event
```bash
curl -X POST http://localhost:8000/api/analytics/events/ \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant": 1,
    "event_type": "view",
    "metadata": {"source": "search", "device": "mobile"}
  }'
```

### Log a Direction Click
```bash
curl -X POST http://localhost:8000/api/restaurants/1/direction-click/ \
  -H "Authorization: Bearer <owner_token>" \
  -H "Content-Type: application/json" \
  -d '{"timestamp": "2026-03-05T10:30:00Z"}'
```

### Get Dashboard
```bash
curl -X GET http://localhost:8000/api/analytics/dashboard/ \
  -H "Authorization: Bearer <owner_token>"
```

### Get Metrics with Date Range
```bash
curl -X GET "http://localhost:8000/api/analytics/restaurants/1/metrics/?from=2026-02-01&to=2026-03-05" \
  -H "Authorization: Bearer <owner_token>"
```

### Get Demographics
```bash
curl -X GET http://localhost:8000/api/analytics/restaurants/1/demographics/ \
  -H "Authorization: Bearer <owner_token>"
```

---

## Testing Quick Start

### Run Django Tests
```bash
python manage.py test analytics
```

### Check System Health
```bash
python manage.py check
```

### Run Management Command
```bash
python manage.py aggregate_daily_metrics --date 2026-03-04 -v 2
```

### Access Admin
```
http://localhost:8000/admin/analytics/
```

---

## Performance Tips

1. **Index Query Performance**
   - RestaurantEvent queries use [restaurant, event_type, created_at]
   - DailyMetric queries use [restaurant, date]

2. **Aggregation Strategy**
   - Run `aggregate_daily_metrics` daily at 00:05 UTC
   - Consider archiving events older than 1 year

3. **Caching**
   - Cache dashboard results in Redis for 5 minutes
   - Cache demographics for 1 hour

4. **Pagination**
   - Use default pagination (20 items/page) for large datasets
   - Consider cursor-based pagination for events

---

## Future Extensions

### Add Receipt Integration
```python
# In analytics/tasks.py (Celery)
@shared_task
def process_receipt_items(receipt_id):
    receipt = Receipt.objects.get(id=receipt_id)
    for item in receipt.items:
        dish, created = DishInsight.objects.get_or_create(
            restaurant=receipt.outing.restaurant,
            dish_name=item['name']
        )
        dish.order_count += item['quantity']
        dish.total_revenue += Decimal(item['price']) * item['quantity']
        dish.save()
```

### Add Trend API Integration
```python
# In analytics/trending.py
def fetch_twitter_trends(keyword):
    # Use tweepy or twitter-api
    # Update TrendAlert records
    pass

def fetch_google_trends(keyword):
    # Use pytrends or google-trends-api
    # Update TrendAlert records
    pass
```

### Add Email Alerts
```python
# In analytics/notifications.py
def send_trend_alert(restaurant, trend):
    owner = restaurant.owner
    # Send email via Celery task
    send_email.delay(
        recipient=owner.email,
        subject=f"Trending: {trend.keyword}",
        template="trend_alert.html"
    )
```


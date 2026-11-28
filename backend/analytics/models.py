from django.db import models
from django.contrib.auth import get_user_model
from decimal import Decimal

User = get_user_model()


class RestaurantEvent(models.Model):
    """
    Tracks all user interactions with restaurants.
    Used for real-time analytics and aggregation into DailyMetric.
    """
    EVENT_TYPE_CHOICES = [
        ('view', 'Restaurant View'),
        ('direction_click', 'Direction Click'),
        ('like', 'Like'),
        ('unlike', 'Unlike'),
        ('outing', 'Outing Created'),
        ('search_appear', 'Search Result Appearance'),
    ]

    restaurant = models.ForeignKey(
        'restaurants.Restaurant',
        on_delete=models.CASCADE,
        related_name='events'
    )
    event_type = models.CharField(max_length=20, choices=EVENT_TYPE_CHOICES)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='restaurant_events'
    )
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'restaurant_events'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['restaurant', 'event_type', 'created_at']),
            models.Index(fields=['restaurant', 'created_at']),
            models.Index(fields=['user', 'created_at']),
        ]

    def __str__(self):
        user_str = f" by {self.user.email}" if self.user else " (anonymous)"
        return f"{self.get_event_type_display()} for {self.restaurant.name}{user_str}"


class DailyMetric(models.Model):
    """
    Pre-aggregated daily statistics for each restaurant.
    Updated via management command that processes RestaurantEvent records.
    """
    restaurant = models.ForeignKey(
        'restaurants.Restaurant',
        on_delete=models.CASCADE,
        related_name='daily_metrics'
    )
    date = models.DateField()
    views = models.IntegerField(default=0)
    direction_clicks = models.IntegerField(default=0)
    likes_gained = models.IntegerField(default=0)
    likes_lost = models.IntegerField(default=0)
    outings = models.IntegerField(default=0)
    unique_visitors = models.IntegerField(default=0)

    class Meta:
        db_table = 'daily_metrics'
        unique_together = [['restaurant', 'date']]
        ordering = ['-date']
        indexes = [
            models.Index(fields=['restaurant', 'date']),
            models.Index(fields=['date']),
        ]

    def __str__(self):
        return f"{self.restaurant.name} - {self.date}"


class DishInsight(models.Model):
    """
    Aggregated dish-level insights extracted from receipt OCR data.
    Tracks popularity and revenue by dish.
    """
    restaurant = models.ForeignKey(
        'restaurants.Restaurant',
        on_delete=models.CASCADE,
        related_name='dish_insights'
    )
    dish_name = models.CharField(max_length=255)
    order_count = models.IntegerField(default=0)
    total_revenue = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00')
    )
    last_ordered = models.DateTimeField(null=True, blank=True)
    avg_group_size = models.FloatField(default=0.0)

    class Meta:
        db_table = 'dish_insights'
        unique_together = [['restaurant', 'dish_name']]
        ordering = ['-order_count']
        indexes = [
            models.Index(fields=['restaurant', 'dish_name']),
            models.Index(fields=['restaurant', 'order_count']),
        ]

    def __str__(self):
        return f"{self.restaurant.name} - {self.dish_name} ({self.order_count} orders)"


class TrendAlert(models.Model):
    """
    Social media and search trend alerts for restaurants or market-wide trends.
    Can be associated with a specific restaurant or be market-wide (restaurant=null).
    """
    TREND_TYPE_CHOICES = [
        ('rising', 'Rising Trend'),
        ('falling', 'Falling Trend'),
        ('stable', 'Stable'),
        ('mixed', 'Mixed Sentiment'),
    ]

    SOURCE_CHOICES = [
        ('twitter', 'Twitter/X'),
        ('tiktok', 'TikTok'),
        ('instagram', 'Instagram'),
        ('google_trends', 'Google Trends'),
    ]

    restaurant = models.ForeignKey(
        'restaurants.Restaurant',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='trend_alerts'
    )
    keyword = models.CharField(max_length=255)
    trend_type = models.CharField(max_length=20, choices=TREND_TYPE_CHOICES)
    mention_count = models.IntegerField(default=0)
    sentiment_score = models.FloatField(default=0.0)  # Range: -1 to 1
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES)
    captured_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'trend_alerts'
        ordering = ['-captured_at']
        indexes = [
            models.Index(fields=['restaurant', 'captured_at']),
            models.Index(fields=['keyword', 'source']),
            models.Index(fields=['trend_type']),
        ]

    def __str__(self):
        scope = f" for {self.restaurant.name}" if self.restaurant else " (market-wide)"
        return f"{self.keyword} - {self.get_trend_type_display()}{scope}"

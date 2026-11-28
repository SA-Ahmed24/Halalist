from django.db import models
from django.conf import settings
from restaurants.models import Restaurant


class RestaurantOwner(models.Model):
    """Model for restaurant owner information and subscription tier."""
    SUBSCRIPTION_TIER_CHOICES = [
        ('basic', 'Basic - $300/mo'),
        ('premium', 'Premium - $500/mo'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='restaurant_ownership'
    )
    restaurant = models.ForeignKey(
        Restaurant,
        on_delete=models.CASCADE,
        related_name='owners'
    )
    subscription_tier = models.CharField(
        max_length=20,
        choices=SUBSCRIPTION_TIER_CHOICES,
        default='basic'
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'restaurant')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} owns {self.restaurant.name} ({self.subscription_tier})"


class RestaurantView(models.Model):
    """Model for tracking page views and interactions with restaurants."""
    VIEW_TYPE_CHOICES = [
        ('page_view', 'Page View'),
        ('direction_click', 'Direction Click'),
        ('phone_click', 'Phone Click'),
        ('website_click', 'Website Click'),
    ]

    restaurant = models.ForeignKey(
        Restaurant,
        on_delete=models.CASCADE,
        related_name='page_views'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='restaurant_views'
    )
    view_type = models.CharField(
        max_length=20,
        choices=VIEW_TYPE_CHOICES
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['restaurant', 'created_at']),
            models.Index(fields=['restaurant', 'view_type']),
        ]

    def __str__(self):
        return f"{self.restaurant.name} - {self.view_type}"


class DashboardSnapshot(models.Model):
    """Model for daily aggregated metrics for faster dashboard loading."""
    restaurant = models.ForeignKey(
        Restaurant,
        on_delete=models.CASCADE,
        related_name='dashboard_snapshots'
    )
    date = models.DateField()
    total_views = models.IntegerField(default=0)
    direction_clicks = models.IntegerField(default=0)
    phone_clicks = models.IntegerField(default=0)
    likes_count = models.IntegerField(default=0)
    outing_bookings = models.IntegerField(default=0)

    class Meta:
        unique_together = ('restaurant', 'date')
        ordering = ['-date']
        indexes = [
            models.Index(fields=['restaurant', 'date']),
        ]

    def __str__(self):
        return f"{self.restaurant.name} - {self.date}"

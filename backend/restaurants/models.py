from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator, MaxValueValidator

User = get_user_model()


class Restaurant(models.Model):
    """
    Restaurant model with all required fields for halal restaurant discovery
    """
    HALAL_TYPE_CHOICES = [
        ('hand_slaughter', 'Hand Slaughter'),
        ('machine_slaughter', 'Machine Slaughter'),
        ('halal_certified', 'Halal Certified'),
        ('muslim_owned', 'Muslim Owned'),
    ]
    
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=100, default='Toronto')
    province = models.CharField(max_length=50, default='ON')
    postal_code = models.CharField(max_length=10, blank=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    phone_number = models.CharField(max_length=20, blank=True)
    website_url = models.URLField(blank=True)
    
    # Array fields stored as JSON
    cuisine_types = models.JSONField(default=list, help_text="List of cuisine types")
    tags = models.JSONField(default=list, help_text="List of tags")
    photos = models.JSONField(default=list, help_text="List of photo URLs")
    popular_dishes = models.JSONField(
        default=list,
        help_text="List of dicts with 'name' and 'price' keys"
    )
    
    # Halal and pricing
    halal_type = models.CharField(max_length=20, choices=HALAL_TYPE_CHOICES)
    price_range = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(4)],
        help_text="1=$, 2=$$, 3=$$$, 4=$$$$"
    )
    
    # Ratings
    average_rating = models.DecimalField(
        max_digits=3,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0), MaxValueValidator(5)]
    )
    review_count = models.IntegerField(default=0)
    
    # Ownership & B2B
    owner = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='owned_restaurants',
        help_text="Restaurant owner/manager account"
    )
    SUBSCRIPTION_CHOICES = [
        ('basic', 'Basic ($300/mo)'),
        ('premium', 'Premium ($500/mo)'),
    ]
    subscription_tier = models.CharField(
        max_length=10, choices=SUBSCRIPTION_CHOICES,
        null=True, blank=True,
        help_text="Active subscription tier"
    )

    # Metadata
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'restaurants'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['latitude', 'longitude']),
            models.Index(fields=['halal_type']),
            models.Index(fields=['price_range']),
            models.Index(fields=['average_rating']),
        ]
    
    def __str__(self):
        return self.name


class Like(models.Model):
    """
    Like model - tracks which users like which restaurants
    Unique together constraint ensures one like per user-restaurant pair
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='likes')
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='likes')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'likes'
        unique_together = [['user', 'restaurant']]
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'restaurant']),
        ]
    
    def __str__(self):
        return f"{self.user.email} likes {self.restaurant.name}"

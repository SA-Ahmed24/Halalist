from django.db import models
from django.conf import settings


class CuisineType(models.TextChoices):
    MIDDLE_EASTERN = 'middle_eastern', 'Middle Eastern'
    SOUTH_ASIAN = 'south_asian', 'South Asian'
    TURKISH = 'turkish', 'Turkish'
    MEDITERRANEAN = 'mediterranean', 'Mediterranean'
    EAST_ASIAN = 'east_asian', 'East Asian'
    AFRICAN = 'african', 'African'
    MEXICAN = 'mexican', 'Mexican'
    AMERICAN = 'american', 'American'
    ITALIAN = 'italian', 'Italian'
    CARIBBEAN = 'caribbean', 'Caribbean'
    PERSIAN = 'persian', 'Persian'
    AFGHAN = 'afghan', 'Afghan'
    OTHER = 'other', 'Other'


class HalalType(models.TextChoices):
    HAND_SLAUGHTER = 'hand_slaughter', 'Hand Slaughter'
    MACHINE_SLAUGHTER = 'machine_slaughter', 'Machine Slaughter'
    HALAL_CERTIFIED = 'halal_certified', 'Halal Certified'
    MUSLIM_OWNED = 'muslim_owned', 'Muslim Owned'


class PriceRange(models.TextChoices):
    BUDGET = '$', '$'
    MODERATE = '$$', '$$'
    UPSCALE = '$$$', '$$$'
    FINE_DINING = '$$$$', '$$$$'


class Restaurant(models.Model):
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    address = models.CharField(max_length=500)
    city = models.CharField(max_length=100, default='Toronto')
    neighborhood = models.CharField(max_length=100, blank=True)
    latitude = models.FloatField()
    longitude = models.FloatField()
    cuisine_type = models.CharField(max_length=30, choices=CuisineType.choices)
    halal_type = models.CharField(max_length=20, choices=HalalType.choices)
    price_range = models.CharField(max_length=4, choices=PriceRange.choices)
    phone = models.CharField(max_length=20, blank=True)
    website = models.URLField(blank=True)
    hours = models.JSONField(default=dict, blank=True)  # {"monday": {"open": "11:00", "close": "22:00"}, ...}
    google_place_id = models.CharField(max_length=255, blank=True, unique=True, null=True)
    google_rating = models.FloatField(default=0.0)
    in_app_rating = models.FloatField(default=0.0)
    total_ratings = models.IntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    photos = models.JSONField(default=list, blank=True)  # List of photo URLs
    tags = models.JSONField(default=list, blank=True)  # ["family-friendly", "late-night", "outdoor-seating"]
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.get_halal_type_display()})"


class RestaurantLike(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='restaurant_likes')
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='likes')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'restaurant')

    def __str__(self):
        return f"{self.user.email} likes {self.restaurant.name}"


class RestaurantPhoto(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='user_photos')
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    image = models.ImageField(upload_to='restaurant_photos/')
    caption = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from django.contrib.auth import get_user_model

User = get_user_model()


class UserPreferences(models.Model):
    """
    User preferences for personalized recommendations
    """
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='preferences'
    )
    
    # Preferences stored as JSON arrays
    favorite_cuisines = models.JSONField(
        default=list,
        help_text="List of favorite cuisine types"
    )
    dining_occasions = models.JSONField(
        default=list,
        help_text="List of dining occasions (date_night, family, friends, quick_bite)"
    )
    dietary_restrictions = models.JSONField(
        default=list,
        help_text="List of dietary restrictions"
    )
    preferred_halal_types = models.JSONField(
        default=list,
        help_text="List of preferred halal types"
    )
    
    # Price preference (1-4 scale)
    price_preference = models.IntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(4)],
        help_text="Preferred price range: 1=$, 2=$$, 3=$$$, 4=$$$$"
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'user_preferences'
        verbose_name = 'User Preference'
        verbose_name_plural = 'User Preferences'
    
    def __str__(self):
        return f"Preferences for {self.user.email}"

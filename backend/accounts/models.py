from django.contrib.auth.models import AbstractUser
from django.db import models


class CustomUser(AbstractUser):
    """
    Custom user model extending Django's AbstractUser with additional fields
    for Halalist-specific functionality like taste preferences and onboarding state.
    """
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    profile_photo = models.ImageField(upload_to='profiles/', blank=True, null=True)

    # Taste signature: list of top 3 cuisines preferred by user
    taste_signature = models.JSONField(default=list, blank=True)

    # Taste score: numerical representation of user's taste preferences (0.0 - 1.0)
    taste_score = models.FloatField(default=0.0)

    # Onboarding status and preferences
    onboarding_complete = models.BooleanField(default=False)
    onboarding_prefs = models.JSONField(
        default=dict,
        blank=True,
        help_text="Stores onboarding preferences: cuisines, dietary restrictions, price range, occasions"
    )

    # Authentication provider (email, Google, Apple)
    auth_provider = models.CharField(
        max_length=20,
        default='email',
        choices=[
            ('email', 'Email'),
            ('google', 'Google'),
            ('apple', 'Apple'),
        ]
    )

    # Timestamps for tracking account lifecycle
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']

    class Meta:
        verbose_name = 'Custom User'
        verbose_name_plural = 'Custom Users'
        ordering = ['-created_at']

    def __str__(self):
        return self.email

from django.db import models
from django.conf import settings
from django.utils import timezone
from datetime import timedelta


class FriendRequest(models.Model):
    """
    Model for friend requests between users.
    Supports pending, accepted, and declined states.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('declined', 'Declined'),
    ]

    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='sent_friend_requests'
    )
    receiver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='received_friend_requests'
    )
    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default='pending'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('sender', 'receiver')
        ordering = ['-created_at']
        verbose_name_plural = 'Friend Requests'

    def __str__(self):
        return f"{self.sender.email} -> {self.receiver.email} ({self.status})"


class FriendshipManager(models.Manager):
    """Custom manager for Friendship model."""

    def get_friends(self, user):
        """Get all friends of a user."""
        return self.filter(
            models.Q(user1=user) | models.Q(user2=user)
        ).values_list('user1_id', 'user2_id')

    def are_friends(self, user1, user2):
        """Check if two users are friends."""
        return self.filter(
            models.Q(user1=user1, user2=user2) |
            models.Q(user1=user2, user2=user1)
        ).exists()


class Friendship(models.Model):
    """
    Model representing a mutual friendship between two users.
    Created when a friend request is accepted.
    """
    user1 = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='friendships_1'
    )
    user2 = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='friendships_2'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    objects = FriendshipManager()

    class Meta:
        unique_together = ('user1', 'user2')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user1.email} <-> {self.user2.email}"


class TasteCard(models.Model):
    """
    Model representing a structured food review (Taste Card).
    Core social content showcasing a user's dining experience at a restaurant.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='taste_cards'
    )
    restaurant = models.ForeignKey(
        'restaurants.Restaurant',
        on_delete=models.CASCADE,
        related_name='taste_cards'
    )
    dish_photo = models.ImageField(
        upload_to='taste_cards/',
        blank=True,
        null=True
    )
    verdict = models.CharField(
        max_length=200,
        help_text="Short verdict like 'Life-changing biryani'"
    )
    body = models.TextField(blank=True, help_text="Optional longer review text")
    rating = models.FloatField(
        help_text="Rating from 1.0 to 5.0"
    )
    would_go_back = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Taste Cards'

    def __str__(self):
        return f"{self.user.email} - {self.restaurant.name}: {self.verdict}"

    def likes_count(self):
        """Get the number of likes on this taste card."""
        return self.likes.count()


class TasteCardLike(models.Model):
    """
    Model for liking taste cards (social engagement).
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='taste_card_likes'
    )
    taste_card = models.ForeignKey(
        TasteCard,
        on_delete=models.CASCADE,
        related_name='likes'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'taste_card')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} likes {self.taste_card.id}"


class Craving(models.Model):
    """
    Model for ephemeral 24-hour cravings.
    Allows users to express what they're craving, auto-expires after 24 hours.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='cravings'
    )
    text = models.CharField(max_length=200, help_text="Craving description e.g., 'Craving shawarma right now'")
    cuisine_type = models.CharField(max_length=30, blank=True)
    expires_at = models.DateTimeField(help_text="Automatically set to 24 hours from creation")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        """Auto-set expires_at to 24 hours from now if not already set."""
        if not self.expires_at:
            self.expires_at = timezone.now() + timedelta(hours=24)
        super().save(*args, **kwargs)

    def is_expired(self):
        """Check if the craving has expired."""
        return timezone.now() > self.expires_at

    def __str__(self):
        return f"{self.user.email}: {self.text}"


class CravingSuggestion(models.Model):
    """
    Model for suggestions on a craving.
    Friends can suggest restaurants when someone posts a craving.
    """
    craving = models.ForeignKey(
        Craving,
        on_delete=models.CASCADE,
        related_name='suggestions'
    )
    suggested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='craving_suggestions'
    )
    restaurant = models.ForeignKey(
        'restaurants.Restaurant',
        on_delete=models.CASCADE
    )
    note = models.CharField(
        max_length=200,
        blank=True,
        help_text="Optional note about the suggestion"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Craving Suggestions'

    def __str__(self):
        return f"{self.suggested_by.email} suggested {self.restaurant.name} for {self.craving.id}"

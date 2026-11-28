from django.db import models
from django.conf import settings
from restaurants.models import Restaurant


class Group(models.Model):
    """
    Model for user groups for coordinating outings together.
    """
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    photo = models.ImageField(upload_to='groups/', blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='created_groups'
    )
    members = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        related_name='member_groups',
        through='GroupMembership'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} (created by {self.created_by.email})"


class GroupMembership(models.Model):
    """
    Through model for Group membership with roles.
    """
    ROLE_CHOICES = [
        ('admin', 'Admin'),
        ('member', 'Member'),
    ]

    group = models.ForeignKey(
        Group,
        on_delete=models.CASCADE,
        related_name='memberships'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='group_memberships'
    )
    role = models.CharField(
        max_length=10,
        choices=ROLE_CHOICES,
        default='member'
    )
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('group', 'user')
        ordering = ['-joined_at']

    def __str__(self):
        return f"{self.user.email} in {self.group.name} ({self.role})"


class Outing(models.Model):
    """
    Model for a dining outing organized by a group.
    """
    STATUS_CHOICES = [
        ('planned', 'Planned'),
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    group = models.ForeignKey(
        Group,
        on_delete=models.CASCADE,
        related_name='outings'
    )
    restaurant = models.ForeignKey(
        Restaurant,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='outings'
    )
    title = models.CharField(max_length=200)
    date = models.DateTimeField()
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='planned'
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='created_outings'
    )
    group_photo = models.ImageField(
        upload_to='outings/',
        blank=True,
        null=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date']

    def __str__(self):
        return f"{self.title} at {self.restaurant.name if self.restaurant else 'TBD'}"


class OutingRSVP(models.Model):
    """
    Model for RSVP responses to an outing.
    """
    RSVP_CHOICES = [
        ('going', 'Going'),
        ('maybe', 'Maybe'),
        ('not_going', 'Not Going'),
    ]

    outing = models.ForeignKey(
        Outing,
        on_delete=models.CASCADE,
        related_name='rsvps'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='outing_rsvps'
    )
    status = models.CharField(
        max_length=20,
        choices=RSVP_CHOICES,
        default='going'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('outing', 'user')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} - {self.outing.title}: {self.status}"


class OutingVerdict(models.Model):
    """
    Model for user verdicts (reviews) after completing an outing.
    """
    outing = models.ForeignKey(
        Outing,
        on_delete=models.CASCADE,
        related_name='verdicts'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='outing_verdicts'
    )
    verdict = models.CharField(
        max_length=200,
        help_text="Quick verdict text about the outing"
    )
    rating = models.FloatField(
        help_text="Rating from 1.0 to 5.0"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('outing', 'user')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} - {self.outing.title}: {self.verdict}"

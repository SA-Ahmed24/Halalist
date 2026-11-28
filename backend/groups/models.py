from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()


class Group(models.Model):
    """
    Group model - represents a group of users who can plan outings together
    """
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    photo = models.ImageField(upload_to='group_photos/', blank=True, null=True)
    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='owned_groups'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'groups'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['owner']),
        ]

    def __str__(self):
        return self.name


class GroupMembership(models.Model):
    """
    GroupMembership model - tracks users who are members of a group and their role
    """
    ROLE_CHOICES = [
        ('owner', 'Owner'),
        ('member', 'Member'),
    ]

    group = models.ForeignKey(
        Group,
        on_delete=models.CASCADE,
        related_name='memberships'
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='group_memberships'
    )
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='member')
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'group_memberships'
        unique_together = [['group', 'user']]
        ordering = ['-joined_at']
        indexes = [
            models.Index(fields=['group', 'user']),
            models.Index(fields=['user', 'role']),
        ]

    def __str__(self):
        return f"{self.user.email} - {self.group.name} ({self.role})"


class Outing(models.Model):
    """
    Outing model - represents a planned restaurant outing/meetup for a group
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
        'restaurants.Restaurant',
        on_delete=models.CASCADE,
        related_name='outings'
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    outing_date = models.DateTimeField()
    photo = models.ImageField(upload_to='outing_photos/', blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='planned')
    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='created_outings'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'outings'
        ordering = ['-outing_date']
        indexes = [
            models.Index(fields=['group', 'status']),
            models.Index(fields=['outing_date']),
            models.Index(fields=['created_by']),
        ]

    def __str__(self):
        return f"{self.title} - {self.group.name}"


class OutingAttendee(models.Model):
    """
    OutingAttendee model - tracks which users are attending a specific outing
    """
    outing = models.ForeignKey(
        Outing,
        on_delete=models.CASCADE,
        related_name='attendee_records'
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='outing_attendances'
    )
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'outing_attendees'
        unique_together = [['outing', 'user']]
        ordering = ['-joined_at']
        indexes = [
            models.Index(fields=['outing', 'user']),
            models.Index(fields=['user']),
        ]

    def __str__(self):
        return f"{self.user.email} attending {self.outing.title}"

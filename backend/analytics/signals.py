from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.utils import timezone
from restaurants.models import Like
from groups.models import Outing
from .models import RestaurantEvent


@receiver(post_save, sender=Like)
def track_like_event(sender, instance, created, **kwargs):
    """
    Signal handler: When a Like is created, log a 'like' event.
    """
    if created:
        RestaurantEvent.objects.create(
            restaurant=instance.restaurant,
            event_type='like',
            user=instance.user,
            metadata={'like_id': instance.id}
        )


@receiver(post_delete, sender=Like)
def track_unlike_event(sender, instance, **kwargs):
    """
    Signal handler: When a Like is deleted, log an 'unlike' event.
    """
    RestaurantEvent.objects.create(
        restaurant=instance.restaurant,
        event_type='unlike',
        user=instance.user,
        metadata={'like_id': instance.id}
    )


@receiver(post_save, sender=Outing)
def track_outing_event(sender, instance, created, **kwargs):
    """
    Signal handler: When an Outing is created, log an 'outing' event.
    """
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

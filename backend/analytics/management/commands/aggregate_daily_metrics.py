from django.core.management.base import BaseCommand
from django.utils import timezone
from django.db.models import Count, Q
from datetime import datetime, timedelta

from analytics.models import RestaurantEvent, DailyMetric
from restaurants.models import Restaurant


class Command(BaseCommand):
    help = 'Aggregates RestaurantEvent records into DailyMetric for the previous day.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--date',
            type=str,
            help='Date to aggregate metrics for (YYYY-MM-DD format). Defaults to yesterday.',
        )

    def handle(self, *args, **options):
        # Determine the date to aggregate
        if options['date']:
            try:
                target_date = datetime.strptime(options['date'], '%Y-%m-%d').date()
            except ValueError:
                self.stdout.write(
                    self.style.ERROR(f'Invalid date format: {options["date"]}. Use YYYY-MM-DD.')
                )
                return
        else:
            target_date = (timezone.now() - timedelta(days=1)).date()

        self.stdout.write(f'Aggregating metrics for {target_date}...')

        # Get all restaurants
        restaurants = Restaurant.objects.all()

        for restaurant in restaurants:
            # Get all events for this restaurant on the target date
            events = RestaurantEvent.objects.filter(
                restaurant=restaurant,
                created_at__date=target_date
            )

            if not events.exists():
                continue

            # Count event types
            view_count = events.filter(event_type='view').count()
            direction_click_count = events.filter(event_type='direction_click').count()
            likes_gained = events.filter(event_type='like').count()
            likes_lost = events.filter(event_type='unlike').count()
            outing_count = events.filter(event_type='outing').count()

            # Count unique visitors (authenticated users only)
            unique_visitors = events.filter(user__isnull=False).values('user').distinct().count()

            # Create or update DailyMetric
            daily_metric, created = DailyMetric.objects.update_or_create(
                restaurant=restaurant,
                date=target_date,
                defaults={
                    'views': view_count,
                    'direction_clicks': direction_click_count,
                    'likes_gained': likes_gained,
                    'likes_lost': likes_lost,
                    'outings': outing_count,
                    'unique_visitors': unique_visitors,
                }
            )

            action = 'Created' if created else 'Updated'
            self.stdout.write(
                self.style.SUCCESS(
                    f'{action} DailyMetric for {restaurant.name} on {target_date}: '
                    f'{view_count} views, {direction_click_count} direction clicks, '
                    f'{likes_gained} likes gained, {likes_lost} likes lost, '
                    f'{outing_count} outings, {unique_visitors} unique visitors'
                )
            )

        self.stdout.write(self.style.SUCCESS('Metrics aggregation completed successfully.'))

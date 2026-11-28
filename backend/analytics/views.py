from rest_framework import viewsets, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Count, Q, Sum, Avg, F
from datetime import datetime, timedelta
from decimal import Decimal

from .models import RestaurantEvent, DailyMetric, DishInsight, TrendAlert
from .serializers import (
    RestaurantEventSerializer,
    DailyMetricSerializer,
    DishInsightSerializer,
    TrendAlertSerializer,
    DashboardOverviewSerializer,
    RestaurantOverviewSerializer,
    DemographicsSerializer,
)
from .permissions import IsRestaurantOwner, IsOwnRestaurantOwner
from restaurants.models import Restaurant


class RestaurantEventViewSet(viewsets.ModelViewSet):
    """
    ViewSet for logging and retrieving restaurant events.

    POST /api/analytics/events/ - Log an event (any authenticated user)
    """
    queryset = RestaurantEvent.objects.all()
    serializer_class = RestaurantEventSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Allow owners to see only their restaurants' events."""
        if self.request.user.is_restaurant_owner:
            return RestaurantEvent.objects.filter(
                restaurant__owner=self.request.user
            )
        return RestaurantEvent.objects.none()

    def create(self, request, *args, **kwargs):
        """Log a new event."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def perform_create(self, serializer):
        """Attach current user to the event."""
        serializer.save(user=self.request.user)


class AnalyticsDashboardView(generics.GenericAPIView):
    """
    GET /api/analytics/dashboard/ - Overview of all restaurants owned by user.
    Shows key metrics across all owned restaurants.
    """
    permission_classes = [IsRestaurantOwner]
    serializer_class = DashboardOverviewSerializer

    def get(self, request, *args, **kwargs):
        """Get dashboard overview for all owned restaurants."""
        owned_restaurants = Restaurant.objects.filter(owner=request.user)

        if not owned_restaurants.exists():
            return Response(
                {"message": "You don't own any restaurants yet.", "restaurants": []},
                status=status.HTTP_200_OK
            )

        overview_data = []
        today = timezone.now().date()
        week_start = today - timedelta(days=today.weekday())

        for restaurant in owned_restaurants:
            # Calculate total metrics
            total_views = DailyMetric.objects.filter(restaurant=restaurant).aggregate(Sum('views'))['views__sum'] or 0
            total_direction_clicks = DailyMetric.objects.filter(restaurant=restaurant).aggregate(Sum('direction_clicks'))['direction_clicks__sum'] or 0
            total_likes = DailyMetric.objects.filter(restaurant=restaurant).aggregate(Sum('likes_gained'))['likes_gained__sum'] or 0
            total_outings = DailyMetric.objects.filter(restaurant=restaurant).aggregate(Sum('outings'))['outings__sum'] or 0

            # Calculate current week metrics
            week_metrics = DailyMetric.objects.filter(
                restaurant=restaurant,
                date__gte=week_start
            )
            current_week_views = week_metrics.aggregate(Sum('views'))['views__sum'] or 0
            current_week_direction_clicks = week_metrics.aggregate(Sum('direction_clicks'))['direction_clicks__sum'] or 0
            current_week_outings = week_metrics.aggregate(Sum('outings'))['outings__sum'] or 0

            # Get trending dishes
            trending_dishes = DishInsight.objects.filter(
                restaurant=restaurant
            ).order_by('-order_count')[:5]

            # Get recent trends
            recent_trends = TrendAlert.objects.filter(
                Q(restaurant=restaurant) | Q(restaurant__isnull=True)
            ).order_by('-captured_at')[:5]

            overview_data.append({
                'restaurant_id': restaurant.id,
                'restaurant_name': restaurant.name,
                'total_views': total_views,
                'total_direction_clicks': total_direction_clicks,
                'total_likes': total_likes,
                'total_outings': total_outings,
                'current_week_views': current_week_views,
                'current_week_direction_clicks': current_week_direction_clicks,
                'current_week_outings': current_week_outings,
                'trending_dishes': DishInsightSerializer(trending_dishes, many=True).data,
                'recent_trends': TrendAlertSerializer(recent_trends, many=True).data,
            })

        return Response({"restaurants": overview_data}, status=status.HTTP_200_OK)


class RestaurantOverviewView(generics.GenericAPIView):
    """
    GET /api/analytics/restaurants/<id>/overview/ - Single restaurant summary.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = RestaurantOverviewSerializer

    def get_object(self):
        """Get restaurant and check ownership."""
        restaurant = Restaurant.objects.get(id=self.kwargs['restaurant_id'])
        if restaurant.owner != self.request.user:
            self.permission_denied(self.request)
        return restaurant

    def get(self, request, restaurant_id=None, *args, **kwargs):
        """Get overview for a single restaurant."""
        restaurant = self.get_object()

        # Calculate metrics
        total_views = DailyMetric.objects.filter(restaurant=restaurant).aggregate(Sum('views'))['views__sum'] or 0
        total_direction_clicks = DailyMetric.objects.filter(restaurant=restaurant).aggregate(Sum('direction_clicks'))['direction_clicks__sum'] or 0
        total_likes = DailyMetric.objects.filter(restaurant=restaurant).aggregate(Sum('likes_gained'))['likes_gained__sum'] or 0
        total_outings = DailyMetric.objects.filter(restaurant=restaurant).aggregate(Sum('outings'))['outings__sum'] or 0

        # Calculate average daily views
        daily_metrics = DailyMetric.objects.filter(restaurant=restaurant)
        avg_daily_views = 0.0
        if daily_metrics.exists():
            avg_daily_views = daily_metrics.aggregate(Avg('views'))['views__avg'] or 0.0

        # Get trending dishes
        trending_dishes = DishInsight.objects.filter(
            restaurant=restaurant
        ).order_by('-order_count')[:5]

        # Get recent trends
        recent_trends = TrendAlert.objects.filter(
            Q(restaurant=restaurant) | Q(restaurant__isnull=True)
        ).order_by('-captured_at')[:5]

        data = {
            'restaurant_id': restaurant.id,
            'restaurant_name': restaurant.name,
            'total_views': total_views,
            'total_direction_clicks': total_direction_clicks,
            'total_likes': total_likes,
            'total_outings': total_outings,
            'avg_daily_views': avg_daily_views,
            'trending_dishes': DishInsightSerializer(trending_dishes, many=True).data,
            'recent_trends': TrendAlertSerializer(recent_trends, many=True).data,
        }

        return Response(data, status=status.HTTP_200_OK)


class MetricsTimeSeriesView(generics.ListAPIView):
    """
    GET /api/analytics/restaurants/<id>/metrics/?from=&to= - Time-series daily metrics.
    """
    serializer_class = DailyMetricSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Get metrics for a specific restaurant within date range."""
        restaurant_id = self.kwargs['restaurant_id']
        restaurant = Restaurant.objects.get(id=restaurant_id)

        if restaurant.owner != self.request.user:
            self.permission_denied(self.request)

        queryset = DailyMetric.objects.filter(restaurant=restaurant).order_by('-date')

        # Optional date filtering
        from_date = self.request.query_params.get('from')
        to_date = self.request.query_params.get('to')

        if from_date:
            try:
                from_date = datetime.strptime(from_date, '%Y-%m-%d').date()
                queryset = queryset.filter(date__gte=from_date)
            except ValueError:
                pass

        if to_date:
            try:
                to_date = datetime.strptime(to_date, '%Y-%m-%d').date()
                queryset = queryset.filter(date__lte=to_date)
            except ValueError:
                pass

        return queryset


class DishPopularityView(generics.ListAPIView):
    """
    GET /api/analytics/restaurants/<id>/dishes/ - Dish popularity ranking.
    """
    serializer_class = DishInsightSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Get dishes for a specific restaurant."""
        restaurant_id = self.kwargs['restaurant_id']
        restaurant = Restaurant.objects.get(id=restaurant_id)

        if restaurant.owner != self.request.user:
            self.permission_denied(self.request)

        return DishInsight.objects.filter(restaurant=restaurant).order_by('-order_count')


class DemographicsView(generics.GenericAPIView):
    """
    GET /api/analytics/restaurants/<id>/demographics/ - Aggregated user demographics.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = DemographicsSerializer

    def get_object(self):
        """Get restaurant and check ownership."""
        restaurant = Restaurant.objects.get(id=self.kwargs['restaurant_id'])
        if restaurant.owner != self.request.user:
            self.permission_denied(self.request)
        return restaurant

    def get(self, request, restaurant_id=None, *args, **kwargs):
        """Get demographics for a restaurant."""
        restaurant = self.get_object()

        # Calculate demographics
        events = RestaurantEvent.objects.filter(restaurant=restaurant)
        unique_users = events.filter(user__isnull=False).values('user').distinct().count()

        # Calculate return visitor ratio
        user_event_counts = events.filter(user__isnull=False).values('user').annotate(
            count=Count('id')
        )
        return_visitors = sum(1 for entry in user_event_counts if entry['count'] > 1)
        return_visitor_ratio = (return_visitors / unique_users * 100) if unique_users > 0 else 0.0

        # Get peak visit day (0=Monday, 6=Sunday)
        day_counts = {}
        for event in events:
            day = event.created_at.weekday()
            day_counts[day] = day_counts.get(day, 0) + 1

        days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        peak_visit_day = days[max(day_counts, key=day_counts.get)] if day_counts else 'Unknown'

        # Get peak visit hour
        hour_counts = {}
        for event in events:
            hour = event.created_at.hour
            hour_counts[hour] = hour_counts.get(hour, 0) + 1

        peak_visit_hour = max(hour_counts, key=hour_counts.get) if hour_counts else 0

        # Get top event types
        event_type_counts = events.values('event_type').annotate(
            count=Count('id')
        ).order_by('-count')[:5]
        top_event_types = [
            event['event_type'] for event in event_type_counts
        ]

        data = {
            'total_unique_users': unique_users,
            'return_visitor_ratio': return_visitor_ratio,
            'peak_visit_day': peak_visit_day,
            'peak_visit_hour': peak_visit_hour,
            'top_event_types': top_event_types,
        }

        return Response(data, status=status.HTTP_200_OK)


class TrendAlertsView(generics.ListAPIView):
    """
    GET /api/analytics/restaurants/<id>/trends/ - Social media trend alerts.
    """
    serializer_class = TrendAlertSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Get trends for a specific restaurant or market-wide."""
        restaurant_id = self.kwargs['restaurant_id']
        restaurant = Restaurant.objects.get(id=restaurant_id)

        if restaurant.owner != self.request.user:
            self.permission_denied(self.request)

        return TrendAlert.objects.filter(
            Q(restaurant=restaurant) | Q(restaurant__isnull=True)
        ).order_by('-captured_at')

from rest_framework import serializers
from django.db.models import Count, Sum, Q
from django.utils import timezone
from datetime import timedelta
from .models import RestaurantOwner, RestaurantView, DashboardSnapshot
from restaurants.models import Restaurant, RestaurantLike
from billing.models import BillSplit, Receipt
from groups.models import Outing


class RestaurantOwnerSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)

    class Meta:
        model = RestaurantOwner
        fields = ['id', 'user', 'restaurant', 'restaurant_name', 'subscription_tier', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']


class DashboardSnapshotSerializer(serializers.ModelSerializer):
    class Meta:
        model = DashboardSnapshot
        fields = ['date', 'total_views', 'direction_clicks', 'phone_clicks', 'likes_count', 'outing_bookings']


class DailyMetricSerializer(serializers.Serializer):
    """Serializer for daily metrics combining snapshots with real-time data."""
    date = serializers.DateField()
    views = serializers.IntegerField()
    direction_clicks = serializers.IntegerField()
    phone_clicks = serializers.IntegerField()
    website_clicks = serializers.IntegerField()
    likes = serializers.IntegerField()
    outing_bookings = serializers.IntegerField()


class DashboardOverviewSerializer(serializers.Serializer):
    """Serializer for the main dashboard overview."""
    total_views = serializers.IntegerField()
    direction_clicks = serializers.IntegerField()
    total_likes = serializers.IntegerField()
    outing_bookings = serializers.IntegerField()

    # Trend data (compared to previous 30 days)
    views_trend = serializers.FloatField()
    clicks_trend = serializers.FloatField()
    likes_trend = serializers.FloatField()
    bookings_trend = serializers.FloatField()

    # Time series data
    daily_metrics = DailyMetricSerializer(many=True)


class DishPopularitySerializer(serializers.Serializer):
    """Serializer for popular dishes."""
    rank = serializers.IntegerField()
    name = serializers.CharField()
    order_count = serializers.IntegerField()
    total_revenue = serializers.DecimalField(max_digits=10, decimal_places=2)


class DishesOverviewSerializer(serializers.Serializer):
    """Serializer for dishes overview."""
    top_dishes = DishPopularitySerializer(many=True)


class CuisinePreferenceSerializer(serializers.Serializer):
    """Serializer for cuisine preference distribution."""
    cuisine = serializers.CharField()
    count = serializers.IntegerField()
    percentage = serializers.FloatField()


class VisitFrequencySerializer(serializers.Serializer):
    """Serializer for visit frequency distribution."""
    frequency_range = serializers.CharField()
    count = serializers.IntegerField()
    percentage = serializers.FloatField()


class PriceRangePreferenceSerializer(serializers.Serializer):
    """Serializer for price range preference distribution."""
    price_range = serializers.CharField()
    count = serializers.IntegerField()
    percentage = serializers.FloatField()


class CustomerDemographicsSerializer(serializers.Serializer):
    """Serializer for customer demographics."""
    cuisine_preferences = CuisinePreferenceSerializer(many=True)
    visit_frequency = VisitFrequencySerializer(many=True)
    price_preferences = PriceRangePreferenceSerializer(many=True)


class OwnerLoginSerializer(serializers.Serializer):
    """Serializer for owner login."""
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class RestaurantInfoSerializer(serializers.ModelSerializer):
    """Serializer for basic restaurant info in owner context."""
    class Meta:
        model = Restaurant
        fields = ['id', 'name', 'cuisine_type', 'halal_type', 'price_range', 'phone', 'website']

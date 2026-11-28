from rest_framework import serializers
from .models import RestaurantEvent, DailyMetric, DishInsight, TrendAlert
from restaurants.models import Restaurant


class RestaurantEventSerializer(serializers.ModelSerializer):
    event_type_display = serializers.CharField(source='get_event_type_display', read_only=True)

    class Meta:
        model = RestaurantEvent
        fields = ['id', 'restaurant', 'event_type', 'event_type_display', 'user', 'metadata', 'created_at']
        read_only_fields = ['id', 'created_at']


class DailyMetricSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyMetric
        fields = [
            'id', 'restaurant', 'date', 'views', 'direction_clicks',
            'likes_gained', 'likes_lost', 'outings', 'unique_visitors'
        ]
        read_only_fields = ['id']


class DishInsightSerializer(serializers.ModelSerializer):
    class Meta:
        model = DishInsight
        fields = [
            'id', 'restaurant', 'dish_name', 'order_count',
            'total_revenue', 'last_ordered', 'avg_group_size'
        ]
        read_only_fields = ['id']


class TrendAlertSerializer(serializers.ModelSerializer):
    trend_type_display = serializers.CharField(source='get_trend_type_display', read_only=True)
    source_display = serializers.CharField(source='get_source_display', read_only=True)

    class Meta:
        model = TrendAlert
        fields = [
            'id', 'restaurant', 'keyword', 'trend_type', 'trend_type_display',
            'mention_count', 'sentiment_score', 'source', 'source_display', 'captured_at'
        ]
        read_only_fields = ['id', 'captured_at']


class DashboardOverviewSerializer(serializers.Serializer):
    """Serializer for the owner dashboard overview."""
    restaurant_id = serializers.IntegerField()
    restaurant_name = serializers.CharField()
    total_views = serializers.IntegerField()
    total_direction_clicks = serializers.IntegerField()
    total_likes = serializers.IntegerField()
    total_outings = serializers.IntegerField()
    current_week_views = serializers.IntegerField()
    current_week_direction_clicks = serializers.IntegerField()
    current_week_outings = serializers.IntegerField()
    trending_dishes = DishInsightSerializer(many=True, read_only=True)
    recent_trends = TrendAlertSerializer(many=True, read_only=True)


class RestaurantOverviewSerializer(serializers.Serializer):
    """Serializer for single restaurant overview."""
    restaurant_id = serializers.IntegerField()
    restaurant_name = serializers.CharField()
    total_views = serializers.IntegerField()
    total_direction_clicks = serializers.IntegerField()
    total_likes = serializers.IntegerField()
    total_outings = serializers.IntegerField()
    avg_daily_views = serializers.FloatField()
    trending_dishes = DishInsightSerializer(many=True, read_only=True)
    recent_trends = TrendAlertSerializer(many=True, read_only=True)


class DemographicsSerializer(serializers.Serializer):
    """Serializer for user demographics data."""
    total_unique_users = serializers.IntegerField()
    return_visitor_ratio = serializers.FloatField()
    peak_visit_day = serializers.CharField()
    peak_visit_hour = serializers.IntegerField()
    top_event_types = serializers.ListField(child=serializers.CharField())

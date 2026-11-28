from django.contrib import admin
from .models import RestaurantEvent, DailyMetric, DishInsight, TrendAlert


@admin.register(RestaurantEvent)
class RestaurantEventAdmin(admin.ModelAdmin):
    list_display = ['id', 'restaurant', 'event_type', 'user', 'created_at']
    list_filter = ['event_type', 'created_at', 'restaurant']
    search_fields = ['restaurant__name', 'user__email']
    readonly_fields = ['created_at', 'id']
    ordering = ['-created_at']


@admin.register(DailyMetric)
class DailyMetricAdmin(admin.ModelAdmin):
    list_display = ['id', 'restaurant', 'date', 'views', 'direction_clicks', 'likes_gained', 'outings', 'unique_visitors']
    list_filter = ['date', 'restaurant']
    search_fields = ['restaurant__name']
    readonly_fields = ['id']
    ordering = ['-date']


@admin.register(DishInsight)
class DishInsightAdmin(admin.ModelAdmin):
    list_display = ['id', 'restaurant', 'dish_name', 'order_count', 'total_revenue', 'last_ordered', 'avg_group_size']
    list_filter = ['restaurant', 'last_ordered']
    search_fields = ['restaurant__name', 'dish_name']
    readonly_fields = ['id', 'last_ordered']
    ordering = ['-order_count']


@admin.register(TrendAlert)
class TrendAlertAdmin(admin.ModelAdmin):
    list_display = ['id', 'keyword', 'restaurant', 'trend_type', 'source', 'mention_count', 'sentiment_score', 'captured_at']
    list_filter = ['trend_type', 'source', 'captured_at', 'restaurant']
    search_fields = ['keyword', 'restaurant__name']
    readonly_fields = ['captured_at', 'id']
    ordering = ['-captured_at']

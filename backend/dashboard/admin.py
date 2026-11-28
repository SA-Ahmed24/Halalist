from django.contrib import admin
from .models import RestaurantOwner, RestaurantView, DashboardSnapshot


@admin.register(RestaurantOwner)
class RestaurantOwnerAdmin(admin.ModelAdmin):
    list_display = ('user', 'restaurant', 'subscription_tier', 'is_active', 'created_at')
    list_filter = ('subscription_tier', 'is_active', 'created_at')
    search_fields = ('user__email', 'restaurant__name')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(RestaurantView)
class RestaurantViewAdmin(admin.ModelAdmin):
    list_display = ('restaurant', 'view_type', 'user', 'created_at')
    list_filter = ('view_type', 'created_at', 'restaurant')
    search_fields = ('restaurant__name', 'user__email')
    readonly_fields = ('created_at',)


@admin.register(DashboardSnapshot)
class DashboardSnapshotAdmin(admin.ModelAdmin):
    list_display = ('restaurant', 'date', 'total_views', 'direction_clicks', 'outing_bookings')
    list_filter = ('date', 'restaurant')
    search_fields = ('restaurant__name',)
    readonly_fields = ('created_at',) if hasattr(DashboardSnapshot, 'created_at') else ()

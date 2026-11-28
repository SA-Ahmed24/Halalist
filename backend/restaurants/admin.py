from django.contrib import admin
from .models import Restaurant, RestaurantLike, RestaurantPhoto


@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = ['name', 'city', 'neighborhood', 'cuisine_type', 'halal_type', 'price_range', 'is_verified', 'is_active', 'created_at']
    list_filter = ['city', 'neighborhood', 'cuisine_type', 'halal_type', 'price_range', 'is_verified', 'is_active', 'created_at']
    search_fields = ['name', 'description', 'address', 'neighborhood']
    readonly_fields = ['created_at', 'updated_at', 'in_app_rating', 'total_ratings']
    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'description', 'address', 'city', 'neighborhood')
        }),
        ('Location', {
            'fields': ('latitude', 'longitude')
        }),
        ('Cuisine & Halal Information', {
            'fields': ('cuisine_type', 'halal_type', 'price_range', 'tags')
        }),
        ('Contact & Web', {
            'fields': ('phone', 'website', 'hours')
        }),
        ('Google Integration', {
            'fields': ('google_place_id', 'google_rating')
        }),
        ('Ratings & Verification', {
            'fields': ('in_app_rating', 'total_ratings', 'is_verified', 'is_active')
        }),
        ('Media', {
            'fields': ('photos',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    date_hierarchy = 'created_at'
    ordering = ['-created_at']


@admin.register(RestaurantLike)
class RestaurantLikeAdmin(admin.ModelAdmin):
    list_display = ['user', 'restaurant', 'created_at']
    list_filter = ['created_at', 'restaurant']
    search_fields = ['user__email', 'restaurant__name']
    readonly_fields = ['created_at']


@admin.register(RestaurantPhoto)
class RestaurantPhotoAdmin(admin.ModelAdmin):
    list_display = ['restaurant', 'uploaded_by', 'created_at']
    list_filter = ['created_at', 'restaurant']
    search_fields = ['restaurant__name', 'uploaded_by__email']
    readonly_fields = ['created_at']

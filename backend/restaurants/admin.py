from django.contrib import admin
from .models import Restaurant, Like


@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'halal_type', 'price_range', 'average_rating',
        'review_count', 'city', 'is_verified', 'created_at'
    ]
    list_filter = ['halal_type', 'price_range', 'is_verified', 'city', 'created_at']
    search_fields = ['name', 'description', 'address', 'city']
    readonly_fields = ['created_at', 'updated_at', 'average_rating', 'review_count']
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'description', 'is_verified')
        }),
        ('Location', {
            'fields': ('address', 'city', 'province', 'postal_code', 'latitude', 'longitude')
        }),
        ('Contact', {
            'fields': ('phone_number', 'website_url')
        }),
        ('Halal & Pricing', {
            'fields': ('halal_type', 'price_range')
        }),
        ('Cuisine & Tags', {
            'fields': ('cuisine_types', 'tags', 'popular_dishes')
        }),
        ('Media', {
            'fields': ('photos',)
        }),
        ('Ratings', {
            'fields': ('average_rating', 'review_count')
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ['user', 'restaurant', 'created_at']
    list_filter = ['created_at']
    search_fields = ['user__email', 'restaurant__name']
    readonly_fields = ['created_at']

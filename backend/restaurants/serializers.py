from rest_framework import serializers
from django.db.models import Count, Q
from .models import Restaurant, RestaurantLike, RestaurantPhoto


class RestaurantPhotoSerializer(serializers.ModelSerializer):
    uploaded_by_email = serializers.CharField(source='uploaded_by.email', read_only=True)

    class Meta:
        model = RestaurantPhoto
        fields = ['id', 'image', 'caption', 'uploaded_by_email', 'created_at']


class RestaurantListSerializer(serializers.ModelSerializer):
    """
    Compact serializer for list view.
    Includes: id, name, cuisine_type, halal_type, price_range, neighborhood,
    google_rating, in_app_rating, first_photo, distance (if provided),
    likes_count, is_liked (for current user)
    """
    first_photo = serializers.SerializerMethodField()
    likes_count = serializers.IntegerField(source='likes.count', read_only=True)
    is_liked = serializers.SerializerMethodField()
    distance = serializers.FloatField(read_only=True)  # Will be annotated if lat/lng provided

    class Meta:
        model = Restaurant
        fields = [
            'id', 'name', 'cuisine_type', 'halal_type', 'price_range',
            'neighborhood', 'google_rating', 'in_app_rating', 'first_photo',
            'distance', 'likes_count', 'is_liked'
        ]

    def get_first_photo(self, obj):
        if obj.photos and len(obj.photos) > 0:
            return obj.photos[0]
        user_photos = obj.user_photos.all()
        if user_photos.exists():
            return user_photos.first().image.url
        return None

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()
        return False


class RestaurantDetailSerializer(serializers.ModelSerializer):
    """
    Full serializer for detail view.
    Includes all fields plus user_photos, friend_likes, likes_count, is_liked
    """
    user_photos = RestaurantPhotoSerializer(many=True, read_only=True)
    likes_count = serializers.IntegerField(source='likes.count', read_only=True)
    is_liked = serializers.SerializerMethodField()
    friend_likes = serializers.SerializerMethodField()

    class Meta:
        model = Restaurant
        fields = [
            'id', 'name', 'description', 'address', 'city', 'neighborhood',
            'latitude', 'longitude', 'cuisine_type', 'halal_type', 'price_range',
            'phone', 'website', 'hours', 'google_place_id', 'google_rating',
            'in_app_rating', 'total_ratings', 'is_verified', 'is_active',
            'photos', 'tags', 'user_photos', 'likes_count', 'is_liked',
            'friend_likes', 'created_at', 'updated_at'
        ]

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()
        return False

    def get_friend_likes(self, obj):
        """
        Return list of users who liked this restaurant.
        TODO: When social friends model is available, filter for friends only.
        For now, return all users who liked it.
        """
        likes = obj.likes.all().select_related('user')
        return [{'id': like.user.id, 'email': like.user.email} for like in likes]


class RestaurantLikeSerializer(serializers.Serializer):
    """Serializer for like/unlike toggle response"""
    liked = serializers.BooleanField()
    likes_count = serializers.IntegerField()

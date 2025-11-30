from rest_framework import serializers
from django.db.models import Q
from .models import Restaurant, Like
from accounts.serializers import UserSerializer


class RestaurantSerializer(serializers.ModelSerializer):
    """Serializer for Restaurant model"""
    is_liked = serializers.SerializerMethodField()
    friends_who_liked = serializers.SerializerMethodField()
    
    class Meta:
        model = Restaurant
        fields = [
            'id', 'name', 'description', 'address', 'city', 'province', 'postal_code',
            'latitude', 'longitude', 'phone_number', 'website_url',
            'cuisine_types', 'price_range', 'halal_type', 'average_rating',
            'review_count', 'tags', 'photos', 'popular_dishes', 'is_verified',
            'created_at', 'updated_at', 'is_liked', 'friends_who_liked'
        ]
        read_only_fields = ['created_at', 'updated_at', 'average_rating', 'review_count']
    
    def get_is_liked(self, obj):
        """Check if current user has liked this restaurant"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Like.objects.filter(user=request.user, restaurant=obj).exists()
        return False
    
    def get_friends_who_liked(self, obj):
        """Count of friends who liked this restaurant"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            try:
                # Import here to avoid circular dependency
                from social.models import Friendship
                # Get accepted friends
                friends = Friendship.objects.filter(
                    Q(from_user=request.user, status='accepted') |
                    Q(to_user=request.user, status='accepted')
                ).values_list('from_user_id', 'to_user_id')
                
                # Get friend IDs
                friend_ids = []
                for from_id, to_id in friends:
                    if from_id == request.user.id:
                        friend_ids.append(to_id)
                    else:
                        friend_ids.append(from_id)
                
                # Count likes from friends
                return Like.objects.filter(
                    restaurant=obj,
                    user_id__in=friend_ids
                ).count()
            except ImportError:
                # Friendship model doesn't exist yet
                return 0
        return 0


class LikeSerializer(serializers.ModelSerializer):
    """Serializer for Like model"""
    user = UserSerializer(read_only=True)
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    
    class Meta:
        model = Like
        fields = ['id', 'user', 'restaurant', 'restaurant_name', 'created_at']
        read_only_fields = ['user', 'created_at']


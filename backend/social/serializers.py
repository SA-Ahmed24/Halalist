from rest_framework import serializers
from django.db.models import Q, Count
from django.utils import timezone
from .models import (
    FriendRequest, Friendship, TasteCard, TasteCardLike,
    Craving, CravingSuggestion
)
from accounts.models import CustomUser
from restaurants.models import Restaurant


class UserBasicSerializer(serializers.ModelSerializer):
    """Basic user profile information."""
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'email', 'profile_photo', 'taste_signature', 'taste_score']
        read_only_fields = ['id', 'taste_signature', 'taste_score']


class FriendRequestSerializer(serializers.ModelSerializer):
    """Serializer for friend requests with sender and receiver info."""
    sender = UserBasicSerializer(read_only=True)
    receiver = UserBasicSerializer(read_only=True)

    class Meta:
        model = FriendRequest
        fields = ['id', 'sender', 'receiver', 'status', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class FriendSerializer(serializers.ModelSerializer):
    """Serializer for friend's basic profile."""
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'email', 'profile_photo', 'taste_signature', 'taste_score']


class RestaurantBasicSerializer(serializers.ModelSerializer):
    """Basic restaurant information for taste cards."""
    class Meta:
        model = Restaurant
        fields = ['id', 'name', 'cuisine_type', 'neighborhood', 'address']


class TasteCardSerializer(serializers.ModelSerializer):
    """Full taste card serializer with related information."""
    user = UserBasicSerializer(read_only=True)
    restaurant = RestaurantBasicSerializer(read_only=True)
    likes_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()

    class Meta:
        model = TasteCard
        fields = [
            'id', 'user', 'restaurant', 'dish_photo', 'verdict',
            'body', 'rating', 'would_go_back', 'created_at', 'updated_at',
            'likes_count', 'is_liked'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'user']

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return TasteCardLike.objects.filter(
                user=request.user,
                taste_card=obj
            ).exists()
        return False


class TasteCardCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating new taste cards."""
    restaurant_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = TasteCard
        fields = [
            'restaurant_id', 'dish_photo', 'verdict', 'body',
            'rating', 'would_go_back'
        ]

    def validate_rating(self, value):
        if not (1.0 <= value <= 5.0):
            raise serializers.ValidationError(
                "Rating must be between 1.0 and 5.0"
            )
        return value

    def validate_restaurant_id(self, value):
        if not Restaurant.objects.filter(id=value).exists():
            raise serializers.ValidationError("Restaurant not found")
        return value

    def validate_verdict(self, value):
        if not value or len(value.strip()) == 0:
            raise serializers.ValidationError("Verdict cannot be empty")
        return value

    def create(self, validated_data):
        request = self.context.get('request')
        restaurant_id = validated_data.pop('restaurant_id')
        restaurant = Restaurant.objects.get(id=restaurant_id)

        taste_card = TasteCard.objects.create(
            user=request.user,
            restaurant=restaurant,
            **validated_data
        )
        return taste_card


class CravingSuggestionSerializer(serializers.ModelSerializer):
    """Serializer for craving suggestions."""
    suggested_by = UserBasicSerializer(read_only=True)
    restaurant = RestaurantBasicSerializer(read_only=True)

    class Meta:
        model = CravingSuggestion
        fields = ['id', 'suggested_by', 'restaurant', 'note', 'created_at']
        read_only_fields = ['id', 'created_at', 'suggested_by']


class CravingSerializer(serializers.ModelSerializer):
    """Serializer for cravings with suggestions."""
    user = UserBasicSerializer(read_only=True)
    suggestions = CravingSuggestionSerializer(many=True, read_only=True)
    suggestions_count = serializers.SerializerMethodField()
    is_expired = serializers.SerializerMethodField()

    class Meta:
        model = Craving
        fields = [
            'id', 'user', 'text', 'cuisine_type', 'expires_at',
            'created_at', 'suggestions_count', 'suggestions', 'is_expired'
        ]
        read_only_fields = ['id', 'created_at', 'user', 'expires_at']

    def get_suggestions_count(self, obj):
        return obj.suggestions.count()

    def get_is_expired(self, obj):
        return obj.is_expired()


class CravingCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating new cravings."""
    class Meta:
        model = Craving
        fields = ['text', 'cuisine_type']

    def validate_text(self, value):
        if not value or len(value.strip()) == 0:
            raise serializers.ValidationError("Craving text cannot be empty")
        return value


class CravingSuggestSerializer(serializers.Serializer):
    """Serializer for suggesting a restaurant for a craving."""
    restaurant_id = serializers.IntegerField()
    note = serializers.CharField(max_length=200, required=False, allow_blank=True)

    def validate_restaurant_id(self, value):
        if not Restaurant.objects.filter(id=value).exists():
            raise serializers.ValidationError("Restaurant not found")
        return value


class FlavorTrailSerializer(serializers.Serializer):
    """Serializer for user's flavor trail (eating statistics)."""
    user = UserBasicSerializer(read_only=True)
    cuisines_tried = serializers.ListField(child=serializers.CharField())
    total_restaurants_visited = serializers.IntegerField()
    neighborhoods_explored = serializers.ListField(child=serializers.CharField())
    taste_signature = serializers.ListField(child=serializers.CharField())
    total_taste_cards = serializers.IntegerField()
    would_go_back_percentage = serializers.FloatField()


class TasteCompatibilitySerializer(serializers.Serializer):
    """Serializer for taste compatibility between two users."""
    other_user = UserBasicSerializer(read_only=True)
    shared_restaurants = serializers.IntegerField()
    cuisine_overlap_percentage = serializers.FloatField()
    shared_favorites = serializers.ListField(child=serializers.CharField())
    compatibility_score = serializers.IntegerField()

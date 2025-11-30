from rest_framework import serializers
from .models import Friendship
from accounts.serializers import UserSerializer
from restaurants.serializers import RestaurantSerializer
from restaurants.models import Like


class FriendshipSerializer(serializers.ModelSerializer):
    """Serializer for Friendship model"""
    from_user = UserSerializer(read_only=True)
    to_user = UserSerializer(read_only=True)
    other_user = serializers.SerializerMethodField()
    
    class Meta:
        model = Friendship
        fields = ['id', 'from_user', 'to_user', 'other_user', 'status', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']
    
    def get_other_user(self, obj):
        """Return the other user (not the current user)"""
        request = self.context.get('request')
        if request and request.user:
            if obj.from_user == request.user:
                return UserSerializer(obj.to_user).data
            else:
                return UserSerializer(obj.from_user).data
        return None


class FriendRequestSerializer(serializers.Serializer):
    """Serializer for friend request creation"""
    email = serializers.EmailField(required=False)
    user_id = serializers.IntegerField(required=False)
    
    def validate(self, data):
        if not data.get('email') and not data.get('user_id'):
            raise serializers.ValidationError("Either email or user_id must be provided")
        return data


class FriendLikedRestaurantsSerializer(serializers.Serializer):
    """Serializer for friend's liked restaurants"""
    friend = UserSerializer()
    liked_restaurants = RestaurantSerializer(many=True)
    total_likes = serializers.IntegerField()


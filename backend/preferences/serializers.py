from rest_framework import serializers
from .models import UserPreferences


class UserPreferencesSerializer(serializers.ModelSerializer):
    """Serializer for UserPreferences model"""
    
    class Meta:
        model = UserPreferences
        fields = [
            'id', 'user', 'favorite_cuisines', 'price_preference',
            'dining_occasions', 'dietary_restrictions', 'preferred_halal_types',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'created_at', 'updated_at']
    
    def validate_favorite_cuisines(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("favorite_cuisines must be a list")
        return value
    
    def validate_dining_occasions(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("dining_occasions must be a list")
        return value
    
    def validate_preferred_halal_types(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("preferred_halal_types must be a list")
        valid_types = ['hand_slaughter', 'machine_slaughter', 'halal_certified', 'muslim_owned']
        for halal_type in value:
            if halal_type not in valid_types:
                raise serializers.ValidationError(f"Invalid halal type: {halal_type}")
        return value


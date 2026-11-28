"""
Serializers for the AI Quick Pick Engine API endpoints.
"""
from rest_framework import serializers
from restaurants.serializers import RestaurantListSerializer
from restaurants.models import Restaurant


class QuickPickRequestSerializer(serializers.Serializer):
    """
    Request serializer for solo quick pick endpoint.

    Accepts user location and optional preference overrides.
    """
    latitude = serializers.FloatField(required=True)
    longitude = serializers.FloatField(required=True)
    mood = serializers.CharField(required=False, allow_blank=True)
    occasion = serializers.CharField(required=False, allow_blank=True)
    cuisine_preference = serializers.CharField(required=False, allow_blank=True)
    budget = serializers.CharField(required=False, allow_blank=True)


class GroupQuickPickRequestSerializer(serializers.Serializer):
    """
    Request serializer for group quick pick endpoint.

    Accepts either group_id OR member_ids (list of user IDs).
    """
    latitude = serializers.FloatField(required=True)
    longitude = serializers.FloatField(required=True)
    group_id = serializers.IntegerField(required=False)
    member_ids = serializers.ListField(
        child=serializers.IntegerField(),
        required=False
    )
    occasion = serializers.CharField(required=False, allow_blank=True)

    def validate(self, data):
        """Ensure either group_id or member_ids is provided."""
        if not data.get('group_id') and not data.get('member_ids'):
            raise serializers.ValidationError(
                "Either 'group_id' or 'member_ids' must be provided."
            )
        return data


class ScoreBreakdownSerializer(serializers.Serializer):
    """
    Breakdown of individual factor scores for a restaurant.
    """
    preference_match = serializers.FloatField()
    friends_likes = serializers.FloatField()
    quality_rating = serializers.FloatField()
    trending_score = serializers.FloatField()
    outing_history = serializers.FloatField()
    proximity = serializers.FloatField()


class QuickPickResultSerializer(serializers.Serializer):
    """
    Response serializer for solo quick pick result.

    Includes restaurant data, match score, explanation, and factor breakdown.
    """
    restaurant = RestaurantListSerializer()
    match_score = serializers.FloatField()  # 0-100
    match_explanation = serializers.CharField()
    score_breakdown = ScoreBreakdownSerializer()


class MemberMatchSerializer(serializers.Serializer):
    """
    Member consensus info for a restaurant.
    """
    user_id = serializers.IntegerField()
    user_name = serializers.CharField()
    score = serializers.FloatField()
    would_love = serializers.BooleanField()


class GroupQuickPickResultSerializer(serializers.Serializer):
    """
    Response serializer for group quick pick result.

    Includes restaurant data, consensus score, and per-member match info.
    """
    restaurant = RestaurantListSerializer()
    consensus_score = serializers.FloatField()  # 0-1
    member_matches = MemberMatchSerializer(many=True)
    match_explanation = serializers.CharField()

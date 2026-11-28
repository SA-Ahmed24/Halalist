"""
API views for the AI Quick Pick Engine.

Provides endpoints for solo and group restaurant recommendations.
"""
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db.models import Prefetch

from accounts.models import CustomUser
from restaurants.models import Restaurant
from .serializers import (
    QuickPickRequestSerializer,
    GroupQuickPickRequestSerializer,
    QuickPickResultSerializer,
    GroupQuickPickResultSerializer,
)
from .scoring import QuickPickScorer
from .group_scoring import GroupQuickPickScorer


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def solo_quick_pick(request):
    """
    POST /api/quick-pick/

    Solo quick pick recommendation endpoint.

    Request body:
    {
        "latitude": 43.6629,
        "longitude": -79.3957,
        "mood": "adventurous",
        "occasion": "date-night",
        "cuisine_preference": "middle_eastern",
        "budget": "$$$"
    }

    Returns top 3 restaurant recommendations with detailed scoring breakdown.
    """
    serializer = QuickPickRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user_lat = serializer.validated_data['latitude']
    user_lng = serializer.validated_data['longitude']

    # Create scorer for this user and location
    scorer = QuickPickScorer(request.user, user_lat, user_lng)

    # Get all active restaurants
    restaurants = Restaurant.objects.filter(is_active=True)

    # Score each restaurant
    scored_restaurants = []
    for restaurant in restaurants:
        scoring_result = scorer.score_restaurant(restaurant)
        scored_restaurants.append({
            'restaurant': restaurant,
            'score': scoring_result['score'],
            'factors': scoring_result['factors'],
            'explanation': scoring_result['match_explanation'],
        })

    # Sort by score and get top 3
    top_3 = sorted(
        scored_restaurants,
        key=lambda x: x['score'],
        reverse=True
    )[:3]

    # Prepare response data
    results = []
    for item in top_3:
        result = {
            'restaurant': item['restaurant'],
            'match_score': item['score'] * 100,  # Convert to percentage
            'match_explanation': item['explanation'],
            'score_breakdown': item['factors'],
        }
        results.append(result)

    # Serialize results
    response_serializer = QuickPickResultSerializer(
        results,
        many=True,
        context={'request': request}
    )

    return Response(response_serializer.data, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def group_quick_pick(request):
    """
    POST /api/quick-pick/group/

    Group quick pick recommendation endpoint.

    Request body (one of the following):
    {
        "latitude": 43.6629,
        "longitude": -79.3957,
        "group_id": 5,
        "occasion": "birthday-party"
    }

    OR

    {
        "latitude": 43.6629,
        "longitude": -79.3957,
        "member_ids": [1, 2, 3, 4],
        "occasion": "lunch"
    }

    Returns top 3 restaurants with group consensus scores and member matches.
    """
    serializer = GroupQuickPickRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user_lat = serializer.validated_data['latitude']
    user_lng = serializer.validated_data['longitude']
    group_id = serializer.validated_data.get('group_id')
    member_ids = serializer.validated_data.get('member_ids')

    # Determine which users to include
    if group_id:
        # TODO: Once groups app is ready, fetch group members
        # For now, just use member_ids if provided
        pass

    if not member_ids:
        return Response(
            {'error': 'member_ids or valid group_id required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Validate that all users exist
    users = CustomUser.objects.filter(id__in=member_ids)
    if users.count() != len(member_ids):
        return Response(
            {'error': 'One or more invalid user IDs'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Create group scorer
    scorer = GroupQuickPickScorer(member_ids, user_lat, user_lng)

    # Get all active restaurants
    restaurants = Restaurant.objects.filter(is_active=True)

    # Score each restaurant for the group
    scored_restaurants = []
    for restaurant in restaurants:
        scoring_result = scorer.score_restaurant(restaurant)
        scored_restaurants.append({
            'restaurant': restaurant,
            'consensus_score': scoring_result['consensus_score'],
            'member_matches': scoring_result['member_matches'],
            'explanation': scoring_result['match_explanation'],
        })

    # Sort by consensus score and get top 3
    top_3 = sorted(
        scored_restaurants,
        key=lambda x: x['consensus_score'],
        reverse=True
    )[:3]

    # Prepare response data
    results = []
    for item in top_3:
        result = {
            'restaurant': item['restaurant'],
            'consensus_score': item['consensus_score'],
            'member_matches': item['member_matches'],
            'match_explanation': item['explanation'],
        }
        results.append(result)

    # Serialize results
    response_serializer = GroupQuickPickResultSerializer(
        results,
        many=True,
        context={'request': request}
    )

    return Response(response_serializer.data, status=status.HTTP_200_OK)

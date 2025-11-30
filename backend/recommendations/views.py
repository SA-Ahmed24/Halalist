"""
AI Recommendation Engine
Simple weighted scoring algorithm for MVP
"""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db.models import Q, Count, F
from restaurants.models import Restaurant, Like
from accounts.models import User


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def quick_pick(request):
    """
    Quick Pick recommendation endpoint
    Returns top 3 restaurants based on weighted scoring:
    - Preference Match (40%)
    - Friends' Likes (30%)
    - Quality/Rating (20%)
    - Proximity (10%)
    """
    data = request.data
    
    # Get preferences from request
    cuisine_types = data.get('cuisine_types', [])
    occasion = data.get('occasion', '')
    price_range = data.get('price_range', None)
    latitude = data.get('latitude', None)
    longitude = data.get('longitude', None)
    
    # Get all restaurants
    queryset = Restaurant.objects.all()
    
    # Filter by price range if provided
    if price_range:
        queryset = queryset.filter(price_range=price_range)
    
    # Calculate scores for each restaurant
    restaurants_with_scores = []
    
    # Get user's friends who have liked restaurants
    friend_liked_restaurant_ids = []
    try:
        from social.models import Friendship
        friends = Friendship.objects.filter(
            Q(from_user=request.user, status='accepted') |
            Q(to_user=request.user, status='accepted')
        )
        friend_ids = []
        for friendship in friends:
            if friendship.from_user == request.user:
                friend_ids.append(friendship.to_user.id)
            else:
                friend_ids.append(friendship.from_user.id)
        
        # Get restaurants liked by friends
        if friend_ids:
            friend_liked_restaurant_ids = list(Like.objects.filter(
                user_id__in=friend_ids
            ).values_list('restaurant_id', flat=True))
    except (ImportError, AttributeError):
        # Friendship model doesn't exist yet or not configured
        friend_liked_restaurant_ids = []
    
    for restaurant in queryset:
        score = 0.0
        explanation_parts = []
        
        # 1. Preference Match (40%)
        preference_score = 0.0
        if cuisine_types:
            # Check if restaurant cuisine matches any selected cuisine
            restaurant_cuisines = restaurant.cuisine_types or []
            matches = sum(1 for cuisine in cuisine_types if cuisine in restaurant_cuisines)
            if matches > 0:
                preference_score = min(1.0, matches / len(cuisine_types))
                explanation_parts.append(f"Matches {matches} of your preferred cuisines")
        else:
            preference_score = 0.5  # Neutral if no preference
        
        score += preference_score * 0.4
        
        # 2. Friends' Likes (30%)
        friends_score = 0.0
        if restaurant.id in friend_liked_restaurant_ids:
            friends_score = 1.0
            friend_likes_count = Like.objects.filter(
                restaurant=restaurant,
                user_id__in=friend_ids
            ).count() if friend_ids else 0
            if friend_likes_count > 0:
                explanation_parts.append(f"{friend_likes_count} friend{'s' if friend_likes_count > 1 else ''} liked this")
        else:
            friends_score = 0.0
        
        score += friends_score * 0.3
        
        # 3. Quality/Rating (20%)
        # Normalize rating (0-5 scale to 0-1)
        rating_score = float(restaurant.average_rating) / 5.0 if restaurant.average_rating else 0.0
        score += rating_score * 0.2
        if restaurant.average_rating >= 4.5:
            explanation_parts.append("Highly rated")
        elif restaurant.average_rating >= 4.0:
            explanation_parts.append("Well-rated")
        
        # 4. Proximity (10%) - simplified for MVP
        proximity_score = 0.5  # Default neutral
        if latitude and longitude:
            # Simple distance calculation (Haversine would be better, but this works for MVP)
            # For MVP, we'll just give a small boost to restaurants in the same city
            # In production, calculate actual distance
            proximity_score = 0.5  # Placeholder
        score += proximity_score * 0.1
        
        restaurants_with_scores.append({
            'restaurant': restaurant,
            'score': score,
            'explanation': ', '.join(explanation_parts) if explanation_parts else 'Great choice based on your preferences'
        })
    
    # Sort by score (descending) and get top 3
    restaurants_with_scores.sort(key=lambda x: x['score'], reverse=True)
    top_3 = restaurants_with_scores[:3]
    
    # Serialize results
    from restaurants.serializers import RestaurantSerializer
    results = []
    for item in top_3:
        restaurant_data = RestaurantSerializer(
            item['restaurant'],
            context={'request': request}
        ).data
        results.append({
            'restaurant': restaurant_data,
            'score': round(item['score'], 2),
            'explanation': item['explanation']
        })
    
    return Response({
        'results': results,
        'preferences_used': {
            'cuisine_types': cuisine_types,
            'occasion': occasion,
            'price_range': price_range,
        }
    }, status=status.HTTP_200_OK)

"""
Halalist AI Recommendation Scoring Engine
Weighted scoring algorithm for personalized restaurant recommendations.

Scoring weights:
- Preference Match (30%): Cuisine, occasion, price match
- Friends' Likes (20%): Social proof from friend network
- Quality/Rating (15%): Average rating normalized
- Trending Score (10%): Boost for trending restaurants
- Outing History (10%): Penalize recently visited, boost new discoveries
- Proximity (15%): Distance-based scoring using Haversine formula
"""

import math
from django.db.models import Q
from restaurants.models import Restaurant, Like


def haversine_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two points in km using Haversine formula."""
    R = 6371  # Earth's radius in km
    lat1, lon1, lat2, lon2 = map(math.radians, [float(lat1), float(lon1), float(lat2), float(lon2)])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    c = 2 * math.asin(math.sqrt(a))
    return R * c


def score_preference_match(restaurant, cuisine_types):
    """Score how well restaurant matches user's cuisine preferences (0-1)."""
    if not cuisine_types:
        return 0.5, None  # Neutral if no preference

    restaurant_cuisines = [c.lower() for c in (restaurant.cuisine_types or [])]
    requested = [c.lower() for c in cuisine_types]
    matches = sum(1 for c in requested if c in restaurant_cuisines)

    if matches == 0:
        return 0.0, None

    score = min(1.0, matches / len(requested))
    explanation = f"Matches {matches} of your preferred cuisines"
    return score, explanation


def score_friends_likes(restaurant, friend_ids):
    """
    Score based on how many friends liked this restaurant (0-1).
    Recent likes count more than older likes.
    """
    if not friend_ids:
        return 0.0, None

    from datetime import timedelta
    from django.utils import timezone
    from django.db.models import F

    # Get likes from friends, prioritizing recent ones
    friend_likes = Like.objects.filter(
        restaurant=restaurant,
        user_id__in=friend_ids
    ).order_by('-created_at')

    if not friend_likes.exists():
        return 0.0, None

    friend_likes_count = friend_likes.count()

    # Apply recency weighting
    weighted_score = 0.0
    now = timezone.now()
    for like in friend_likes[:10]:  # Only consider most recent 10 likes
        days_ago = (now - like.created_at).days if like.created_at else 0
        # More recent = higher weight; 7 days ago = 0.5, 30+ days = 0.2
        recency_weight = max(0.2, 1.0 - (days_ago / 30.0))
        weighted_score += recency_weight

    # Diminishing returns with recency bonus
    base_score = min(1.0, 0.25 + (friend_likes_count * 0.25))
    recency_boost = min(0.3, weighted_score / 10.0)  # Max 0.3 boost from recency
    final_score = min(1.0, base_score + recency_boost)

    plural = 's' if friend_likes_count > 1 else ''
    explanation = f"{friend_likes_count} friend{plural} liked this"
    return final_score, explanation


def score_quality(restaurant):
    """Score based on average rating (0-1)."""
    if not restaurant.average_rating:
        return 0.3, None  # Default for unrated

    score = float(restaurant.average_rating) / 5.0

    if restaurant.average_rating >= 4.5:
        return score, "Highly rated"
    elif restaurant.average_rating >= 4.0:
        return score, "Well-rated"
    return score, None


def score_proximity(restaurant, latitude, longitude, max_distance_km=25):
    """Score based on distance (0-1, closer = higher)."""
    if not latitude or not longitude:
        return 0.5, None  # Neutral if no location

    distance = haversine_distance(
        latitude, longitude,
        restaurant.latitude, restaurant.longitude
    )

    if distance <= 2:
        return 1.0, "Very close by"
    elif distance <= 5:
        return 0.8, "Nearby"
    elif distance <= max_distance_km:
        score = max(0.1, 1.0 - (distance / max_distance_km))
        return score, None
    return 0.0, "Far away"


def score_trending(restaurant):
    """
    Score based on trending restaurants (0-1).
    Checks for rising TrendAlert entries matching restaurant's cuisines or name.
    """
    try:
        from analytics.models import TrendAlert
        from datetime import timedelta
        from django.utils import timezone

        # Get trend alerts from last 30 days for this restaurant
        thirty_days_ago = timezone.now() - timedelta(days=30)
        trends = TrendAlert.objects.filter(
            restaurant=restaurant,
            created_at__gte=thirty_days_ago,
            status='rising'
        )

        trend_count = trends.count()

        # Scoring: 0 trends = 0, 1-2 = 0.5, 3+ = 1.0
        if trend_count == 0:
            return 0.0, None
        elif trend_count <= 2:
            return 0.5, "Trending up"
        else:
            return 1.0, "Hot pick right now"
    except (ImportError, Exception):
        return 0.0, None  # Default if analytics not available


def score_outing_history(restaurant, user):
    """Penalize restaurants user has visited recently, boost new ones (0-1)."""
    try:
        from groups.models import Outing
        recent_outings = Outing.objects.filter(
            attendees=user,
            restaurant=restaurant,
            status='completed'
        ).count()

        if recent_outings == 0:
            return 1.0, "New discovery"
        elif recent_outings <= 2:
            return 0.5, None
        return 0.2, None  # Heavily penalize if visited many times
    except (ImportError, Exception):
        return 0.5, None  # Neutral if groups app not installed yet


def get_friend_ids(user):
    """Get IDs of user's accepted friends."""
    try:
        from social.models import Friendship
        friends = Friendship.objects.filter(
            Q(from_user=user, status='accepted') |
            Q(to_user=user, status='accepted')
        )
        ids = []
        for f in friends:
            ids.append(f.to_user.id if f.from_user == user else f.from_user.id)
        return ids
    except (ImportError, Exception):
        return []


def recommend_restaurants(user, cuisine_types=None, occasion=None,
                          price_range=None, latitude=None, longitude=None,
                          limit=3):
    """
    Main recommendation function. Returns top restaurants with scores and explanations.

    Weights:
    - Preference Match: 30%
    - Friends' Likes: 20%
    - Quality/Rating: 15%
    - Trending: 10% (placeholder for Phase 4)
    - Outing History: 10%
    - Proximity: 15%
    """
    queryset = Restaurant.objects.all()

    if price_range:
        queryset = queryset.filter(price_range=price_range)

    friend_ids = get_friend_ids(user)
    results = []

    for restaurant in queryset:
        explanations = []

        # 1. Preference Match (30%)
        pref_score, pref_exp = score_preference_match(restaurant, cuisine_types or [])
        if pref_exp:
            explanations.append(pref_exp)

        # 2. Friends' Likes (20%)
        friends_score, friends_exp = score_friends_likes(restaurant, friend_ids)
        if friends_exp:
            explanations.append(friends_exp)

        # 3. Quality/Rating (15%)
        quality_score, quality_exp = score_quality(restaurant)
        if quality_exp:
            explanations.append(quality_exp)

        # 4. Trending (10%) — now integrated with analytics
        trending_score, trending_exp = score_trending(restaurant)
        if trending_exp:
            explanations.append(trending_exp)

        # 5. Outing History (10%)
        history_score, history_exp = score_outing_history(restaurant, user)
        if history_exp:
            explanations.append(history_exp)

        # 6. Proximity (15%)
        prox_score, prox_exp = score_proximity(restaurant, latitude, longitude)
        if prox_exp:
            explanations.append(prox_exp)

        # Weighted total
        total = (
            pref_score * 0.30 +
            friends_score * 0.20 +
            quality_score * 0.15 +
            trending_score * 0.10 +
            history_score * 0.10 +
            prox_score * 0.15
        )

        results.append({
            'restaurant': restaurant,
            'score': total,
            'explanation': ', '.join(explanations) if explanations else 'Great choice based on your preferences'
        })

    results.sort(key=lambda x: x['score'], reverse=True)
    return results[:limit]


def recommend_for_group(group_id, cuisine_types=None, occasion=None,
                        price_range=None, latitude=None, longitude=None,
                        limit=3):
    """
    Group recommendation: finds restaurants with highest consensus across all members.
    """
    try:
        from groups.models import Group, GroupMembership
        group = Group.objects.get(id=group_id)
        members = [m.user for m in GroupMembership.objects.filter(group=group).select_related('user')]
    except (ImportError, Exception):
        return []

    if not members:
        return []

    queryset = Restaurant.objects.all()
    if price_range:
        queryset = queryset.filter(price_range=price_range)

    # Collect each member's preferences
    member_cuisines = []
    for member in members:
        try:
            prefs = member.preferences
            member_cuisines.extend(prefs.favorite_cuisines or [])
        except Exception:
            pass

    # Use provided cuisines + all member preferences
    all_cuisines = list(set((cuisine_types or []) + member_cuisines))

    # Get all members' friend-liked restaurants
    all_liked = set()
    for member in members:
        liked = Like.objects.filter(user=member).values_list('restaurant_id', flat=True)
        all_liked.update(liked)

    results = []
    for restaurant in queryset:
        explanations = []

        # Preference consensus - matches across all members' preferences
        pref_score, pref_exp = score_preference_match(restaurant, all_cuisines)
        if pref_exp:
            explanations.append(pref_exp)

        # Group likes (how many members liked it) with recency weighting
        group_likes = Like.objects.filter(
            restaurant=restaurant,
            user__in=members
        ).order_by('-created_at')

        members_who_liked = group_likes.count()

        # Apply recency weighting for group consensus
        weighted_group_score = 0.0
        from django.utils import timezone
        now = timezone.now()
        for like in group_likes:
            days_ago = (now - like.created_at).days if like.created_at else 0
            recency_weight = max(0.3, 1.0 - (days_ago / 60.0))  # 60 days decay
            weighted_group_score += recency_weight

        group_like_score = min(1.0, weighted_group_score / len(members)) if members else 0

        if members_who_liked > 0:
            explanations.append(f"{members_who_liked}/{len(members)} members loved this")

        # Quality
        quality_score, quality_exp = score_quality(restaurant)
        if quality_exp:
            explanations.append(quality_exp)

        # Proximity
        prox_score, prox_exp = score_proximity(restaurant, latitude, longitude)
        if prox_exp:
            explanations.append(prox_exp)

        # Trending score for group picks
        trending_score, trending_exp = score_trending(restaurant)
        if trending_exp:
            explanations.append(trending_exp)

        # Improved consensus scoring favoring group likes and trending
        total = (
            pref_score * 0.25 +
            group_like_score * 0.35 +
            quality_score * 0.15 +
            prox_score * 0.15 +
            trending_score * 0.10
        )

        results.append({
            'restaurant': restaurant,
            'score': total,
            'explanation': ', '.join(explanations) if explanations else 'Good fit for your group',
            'group_consensus': {
                'members_who_liked': members_who_liked,
                'total_members': len(members),
            }
        })

    results.sort(key=lambda x: x['score'], reverse=True)
    return results[:limit]

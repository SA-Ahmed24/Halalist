"""
AI recommendation scoring engine for the Quick Pick feature.

Implements a 6-factor weighted scoring algorithm to rank restaurants
for a user based on multiple preference and social signals.
"""
from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Count
from restaurants.models import Restaurant, RestaurantLike
from restaurants.utils import haversine_distance


class QuickPickScorer:
    """
    AI recommendation engine that scores restaurants for a user.

    Uses a 6-factor weighted algorithm:
    - Preference Match (30%): Cuisine, price range, occasion tags
    - Friends' Likes (20%): How many friends liked it, weighted by recency
    - Quality Rating (15%): Google + in-app ratings blended
    - Trending Score (10%): Recent like velocity
    - Outing History (10%): Penalize recent visits, bonus for new restaurants
    - Proximity (15%): Distance from user location
    """

    WEIGHTS = {
        'preference_match': 0.30,
        'friends_likes': 0.20,
        'quality_rating': 0.15,
        'trending_score': 0.10,
        'outing_history': 0.10,
        'proximity': 0.15,
    }

    def __init__(self, user, user_lat, user_lng):
        """
        Initialize the scorer.

        Args:
            user: CustomUser instance
            user_lat: User's latitude
            user_lng: User's longitude
        """
        self.user = user
        self.user_lat = user_lat
        self.user_lng = user_lng
        self.now = timezone.now()

    def score_restaurant(self, restaurant):
        """
        Score a restaurant for this user.

        Returns:
            dict with keys:
                - score: Overall weighted score (0-1)
                - factors: Dict of individual factor scores (0-1 each)
                - match_explanation: Human-readable explanation string
        """
        factors = {
            'preference_match': self._score_preference_match(restaurant),
            'friends_likes': self._score_friends_likes(restaurant),
            'quality_rating': self._score_quality_rating(restaurant),
            'trending_score': self._score_trending(restaurant),
            'outing_history': self._score_outing_history(restaurant),
            'proximity': self._score_proximity(restaurant),
        }

        # Calculate weighted overall score
        overall_score = sum(
            factors[key] * self.WEIGHTS[key]
            for key in factors
        )

        explanation = self._generate_explanation(restaurant, factors)

        return {
            'score': overall_score,
            'factors': factors,
            'match_explanation': explanation,
        }

    def _score_preference_match(self, restaurant):
        """
        Score how well the restaurant matches user's preferences.

        Checks:
        - Cuisine type match
        - Price range match
        - Tags match (occasions, dietary, atmosphere)

        Returns: 0-1 score
        """
        prefs = self.user.onboarding_prefs or {}
        pref_cuisines = prefs.get('cuisines', [])
        pref_prices = prefs.get('price_range', [])
        pref_occasions = prefs.get('occasions', [])

        matches = 0
        total_checks = 0

        # Check cuisine match
        if pref_cuisines:
            total_checks += 1
            if restaurant.cuisine_type in pref_cuisines:
                matches += 1

        # Check price range match
        if pref_prices:
            total_checks += 1
            if restaurant.price_range in pref_prices:
                matches += 1

        # Check occasion tags match
        if pref_occasions and restaurant.tags:
            total_checks += 1
            # Count how many occasion tags match
            occasion_matches = sum(
                1 for occasion in pref_occasions
                if occasion in restaurant.tags
            )
            if pref_occasions:
                matches += occasion_matches / len(pref_occasions)

        # If user has no preferences, score neutrally
        if total_checks == 0:
            return 0.5

        return matches / total_checks

    def _score_friends_likes(self, restaurant):
        """
        Score based on how many friends have liked this restaurant.

        Weights recent likes more heavily:
        - Last 7 days: weight = 1.0
        - Last 30 days: weight = 0.7
        - Older: weight = 0.4

        Returns: 0-1 score (normalized)
        """
        seven_days_ago = self.now - timedelta(days=7)
        thirty_days_ago = self.now - timedelta(days=30)

        recent_likes = restaurant.likes.filter(
            created_at__gte=seven_days_ago
        ).count()

        older_recent_likes = restaurant.likes.filter(
            created_at__gte=thirty_days_ago,
            created_at__lt=seven_days_ago
        ).count()

        very_old_likes = restaurant.likes.filter(
            created_at__lt=thirty_days_ago
        ).count()

        # Calculate weighted score
        weighted_likes = (
            recent_likes * 1.0 +
            older_recent_likes * 0.7 +
            very_old_likes * 0.4
        )

        # Normalize: assume max meaningful value is 20 weighted likes
        # This gives restaurants with many recent likes a high score
        return min(weighted_likes / 20, 1.0)

    def _score_quality_rating(self, restaurant):
        """
        Score based on restaurant quality ratings.

        Blends Google rating (40%) and in-app rating (60%).
        Normalizes to 0-1 scale (divide by 5.0 as max rating is 5).

        Returns: 0-1 score
        """
        google = restaurant.google_rating or 0.0
        in_app = restaurant.in_app_rating or 0.0

        # Blend: 40% Google, 60% in-app
        blended = (google * 0.4 + in_app * 0.6) / 5.0

        return min(blended, 1.0)

    def _score_trending(self, restaurant):
        """
        Score based on trending velocity (recent engagement).

        Compares likes in the last 7 days vs previous 7 days.
        If trending up, score higher.

        Returns: 0-1 score
        """
        seven_days_ago = self.now - timedelta(days=7)
        fourteen_days_ago = self.now - timedelta(days=14)

        recent_likes = restaurant.likes.filter(
            created_at__gte=seven_days_ago
        ).count()

        previous_likes = restaurant.likes.filter(
            created_at__gte=fourteen_days_ago,
            created_at__lt=seven_days_ago
        ).count()

        # If no previous data, use neutral score
        if previous_likes == 0:
            # Still give some credit if there are recent likes
            return min(recent_likes / 10, 1.0)

        # Calculate growth rate
        growth_rate = recent_likes / previous_likes

        # Normalize to 0-1: growth_rate of 1 (no change) = 0.5, higher = closer to 1
        # Use a sigmoid-like approach
        trend_score = min(growth_rate / 2, 1.0)

        return trend_score

    def _score_outing_history(self, restaurant):
        """
        Score based on user's history with this restaurant.

        Penalize if visited recently (last 14 days).
        Boost if never visited or not visited in a long time.

        Returns: 0-1 score
        """
        fourteen_days_ago = self.now - timedelta(days=14)

        # Check if user has liked this restaurant recently
        recent_like = restaurant.likes.filter(
            user=self.user,
            created_at__gte=fourteen_days_ago
        ).exists()

        if recent_like:
            # Penalize: user visited recently, might want something new
            return 0.3

        # Check if user has ever liked it
        ever_liked = restaurant.likes.filter(user=self.user).exists()

        if ever_liked:
            # Neutral: user has been before but not recently
            return 0.7

        # Boost: new restaurant for user
        return 1.0

    def _score_proximity(self, restaurant):
        """
        Score based on distance from user's current location.

        Scoring:
        - 0 km = 1.0
        - 5 km = 0.5
        - 10 km = 0.1
        - 15+ km = 0.0

        Returns: 0-1 score
        """
        distance = haversine_distance(
            self.user_lat,
            self.user_lng,
            restaurant.latitude,
            restaurant.longitude
        )

        # Linear decay: score = max(0, 1 - distance/10)
        # At 10km, score = 0; at 0km, score = 1
        proximity_score = max(0, 1 - (distance / 10.0))

        return proximity_score

    def _generate_explanation(self, restaurant, factors):
        """
        Generate a human-readable explanation of why this restaurant scored well.

        Args:
            restaurant: Restaurant instance
            factors: Dict of factor scores

        Returns:
            String like "Matches your love of Middle Eastern food • 3 friends liked it • Only 1.2 km away"
        """
        explanations = []

        # Add top factors to explanation
        prefs = self.user.onboarding_prefs or {}
        pref_cuisines = prefs.get('cuisines', [])

        # Preference match
        if factors['preference_match'] > 0.5 and pref_cuisines:
            cuisine_name = self._get_cuisine_display(restaurant.cuisine_type)
            explanations.append(f"Matches your {cuisine_name} preference")

        # Friends' likes
        recent_likes = restaurant.likes.filter(
            created_at__gte=self.now - timedelta(days=7)
        ).count()
        if recent_likes > 0:
            explanations.append(f"{recent_likes} friend{'s' if recent_likes > 1 else ''} liked it recently")

        # Proximity
        distance = haversine_distance(
            self.user_lat,
            self.user_lng,
            restaurant.latitude,
            restaurant.longitude
        )
        explanations.append(f"Only {distance:.1f} km away")

        # Quality
        if restaurant.google_rating > 4.0 or restaurant.in_app_rating > 4.0:
            max_rating = max(restaurant.google_rating, restaurant.in_app_rating)
            explanations.append(f"Highly rated ({max_rating:.1f}★)")

        return " • ".join(explanations) if explanations else "Good match for you"

    def _get_cuisine_display(self, cuisine_type):
        """Convert cuisine_type code to display name."""
        cuisine_map = {
            'middle_eastern': 'Middle Eastern',
            'south_asian': 'South Asian',
            'turkish': 'Turkish',
            'mediterranean': 'Mediterranean',
            'east_asian': 'East Asian',
            'african': 'African',
            'mexican': 'Mexican',
            'american': 'American',
            'italian': 'Italian',
            'caribbean': 'Caribbean',
            'persian': 'Persian',
            'afghan': 'Afghan',
            'other': 'cuisine',
        }
        return cuisine_map.get(cuisine_type, 'cuisine')

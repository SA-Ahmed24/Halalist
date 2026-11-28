"""
Tests for the AI Quick Pick Engine.

Tests cover:
- Scoring algorithm correctness
- Solo quick pick endpoint
- Group quick pick endpoint
- Edge cases and validation
"""
from datetime import timedelta
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status

from accounts.models import CustomUser
from restaurants.models import Restaurant, RestaurantLike
from .scoring import QuickPickScorer
from .group_scoring import GroupQuickPickScorer


class QuickPickScorerTestCase(TestCase):
    """Test the QuickPickScorer algorithm."""

    def setUp(self):
        """Create test user and restaurants."""
        self.user = CustomUser.objects.create_user(
            email='test@example.com',
            username='testuser',
            password='testpass123',
            onboarding_prefs={
                'cuisines': ['middle_eastern', 'south_asian'],
                'price_range': ['$$', '$$$'],
                'occasions': ['family-friendly', 'date-night'],
            }
        )

        # Restaurant 1: Matches user preferences (Middle Eastern, $$, family-friendly)
        self.restaurant1 = Restaurant.objects.create(
            name='Al-Zahra Middle Eastern',
            address='123 King St',
            city='Toronto',
            latitude=43.6629,
            longitude=-79.3957,
            cuisine_type='middle_eastern',
            halal_type='halal_certified',
            price_range='$$',
            google_rating=4.5,
            in_app_rating=4.3,
            tags=['family-friendly', 'outdoor-seating'],
            is_active=True,
        )

        # Restaurant 2: Doesn't match preferences (Italian, $$$$)
        self.restaurant2 = Restaurant.objects.create(
            name='Trattoria Roma',
            address='456 Queen St',
            city='Toronto',
            latitude=43.6515,
            longitude=-79.3866,
            cuisine_type='italian',
            halal_type='muslim_owned',
            price_range='$$$$',
            google_rating=4.8,
            in_app_rating=4.7,
            tags=['upscale', 'fine-dining'],
            is_active=True,
        )

        # Restaurant 3: Partially matches (South Asian, nearby)
        self.restaurant3 = Restaurant.objects.create(
            name='Taj Palace',
            address='789 College St',
            city='Toronto',
            latitude=43.6650,
            longitude=-79.3900,
            cuisine_type='south_asian',
            halal_type='hand_slaughter',
            price_range='$',
            google_rating=4.0,
            in_app_rating=4.1,
            tags=['casual', 'late-night'],
            is_active=True,
        )

    def test_preference_match_scoring(self):
        """Test that preference matching works correctly."""
        scorer = QuickPickScorer(self.user, 43.6629, -79.3957)

        # Restaurant 1 should score high (matches cuisine and price)
        result1 = scorer._score_preference_match(self.restaurant1)
        self.assertGreater(result1, 0.5)

        # Restaurant 2 should score low (doesn't match)
        result2 = scorer._score_preference_match(self.restaurant2)
        self.assertLess(result2, 0.5)

        # Restaurant 3 should score okay (matches cuisine)
        result3 = scorer._score_preference_match(self.restaurant3)
        self.assertGreater(result3, 0.3)

    def test_quality_rating_scoring(self):
        """Test quality rating blending (40% Google, 60% in-app)."""
        scorer = QuickPickScorer(self.user, 43.6629, -79.3957)

        # Restaurant 1: (4.5 * 0.4 + 4.3 * 0.6) / 5 = 0.866
        result1 = scorer._score_quality_rating(self.restaurant1)
        expected1 = (4.5 * 0.4 + 4.3 * 0.6) / 5.0
        self.assertAlmostEqual(result1, expected1, places=2)

        # Restaurant 2: High ratings should score high
        result2 = scorer._score_quality_rating(self.restaurant2)
        self.assertGreater(result2, 0.9)

    def test_proximity_scoring(self):
        """Test distance-based proximity scoring."""
        scorer = QuickPickScorer(self.user, 43.6629, -79.3957)

        # Restaurant 1 at exact same location should score 1.0
        result1 = scorer._score_proximity(self.restaurant1)
        self.assertAlmostEqual(result1, 1.0, places=1)

        # Restaurant 2 is farther away
        result2 = scorer._score_proximity(self.restaurant2)
        self.assertLess(result2, result1)

    def test_friends_likes_scoring(self):
        """Test friends' likes scoring with recency weighting."""
        scorer = QuickPickScorer(self.user, 43.6629, -79.3957)

        # Create some likes for restaurant 1
        user2 = CustomUser.objects.create_user(
            email='friend@example.com',
            username='friend',
            password='testpass123',
        )

        # Recent like (within 7 days)
        RestaurantLike.objects.create(
            user=user2,
            restaurant=self.restaurant1,
            created_at=timezone.now() - timedelta(days=3)
        )

        result = scorer._score_friends_likes(self.restaurant1)
        # 1 recent like, normalized: 1.0 / 20 = 0.05
        self.assertGreater(result, 0)
        self.assertLess(result, 0.2)

    def test_outing_history_scoring(self):
        """Test outing history scoring."""
        scorer = QuickPickScorer(self.user, 43.6629, -79.3957)

        # New restaurant: should score 1.0
        result_new = scorer._score_outing_history(self.restaurant1)
        self.assertAlmostEqual(result_new, 1.0)

        # User likes restaurant recently (within 14 days)
        recent_like = RestaurantLike.objects.create(
            user=self.user,
            restaurant=self.restaurant2,
        )
        # Override auto_now_add to simulate a 5-day-old like
        RestaurantLike.objects.filter(pk=recent_like.pk).update(
            created_at=timezone.now() - timedelta(days=5)
        )

        # Recent visit: should score 0.3 (penalized)
        result_recent = scorer._score_outing_history(self.restaurant2)
        self.assertAlmostEqual(result_recent, 0.3)

        # Old visit (beyond 14 days)
        old_like = RestaurantLike.objects.create(
            user=self.user,
            restaurant=self.restaurant3,
        )
        # Override auto_now_add to simulate a 20-day-old like
        RestaurantLike.objects.filter(pk=old_like.pk).update(
            created_at=timezone.now() - timedelta(days=20)
        )

        # Old visit: should score 0.7 (neutral)
        result_old = scorer._score_outing_history(self.restaurant3)
        self.assertAlmostEqual(result_old, 0.7)

    def test_overall_scoring(self):
        """Test overall weighted scoring."""
        scorer = QuickPickScorer(self.user, 43.6629, -79.3957)

        # Get overall score
        result = scorer.score_restaurant(self.restaurant1)

        # Should have all required keys
        self.assertIn('score', result)
        self.assertIn('factors', result)
        self.assertIn('match_explanation', result)

        # Score should be between 0 and 1
        self.assertGreaterEqual(result['score'], 0)
        self.assertLessEqual(result['score'], 1)

        # Factors should all be 0-1
        for factor_name, factor_score in result['factors'].items():
            self.assertGreaterEqual(factor_score, 0)
            self.assertLessEqual(factor_score, 1)

        # Should have explanation string
        self.assertIsInstance(result['match_explanation'], str)
        self.assertGreater(len(result['match_explanation']), 0)

    def test_no_preferences_user(self):
        """Test scoring for user with no preferences."""
        user_no_prefs = CustomUser.objects.create_user(
            email='nopref@example.com',
            username='nopref',
            password='testpass123',
            onboarding_prefs={}
        )

        scorer = QuickPickScorer(user_no_prefs, 43.6629, -79.3957)
        result = scorer.score_restaurant(self.restaurant1)

        # Should still return valid score
        self.assertGreaterEqual(result['score'], 0)
        self.assertLessEqual(result['score'], 1)


class GroupQuickPickScorerTestCase(TestCase):
    """Test the GroupQuickPickScorer algorithm."""

    def setUp(self):
        """Create test users and restaurants."""
        self.user1 = CustomUser.objects.create_user(
            email='user1@example.com',
            username='user1',
            password='testpass123',
            onboarding_prefs={
                'cuisines': ['middle_eastern'],
                'price_range': ['$$'],
            }
        )

        self.user2 = CustomUser.objects.create_user(
            email='user2@example.com',
            username='user2',
            password='testpass123',
            onboarding_prefs={
                'cuisines': ['south_asian'],
                'price_range': ['$'],
            }
        )

        self.user3 = CustomUser.objects.create_user(
            email='user3@example.com',
            username='user3',
            password='testpass123',
            onboarding_prefs={
                'cuisines': ['middle_eastern', 'south_asian'],
                'price_range': ['$$', '$$$'],
            }
        )

        # Create test restaurant
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            city='Toronto',
            latitude=43.6629,
            longitude=-79.3957,
            cuisine_type='middle_eastern',
            halal_type='halal_certified',
            price_range='$$',
            google_rating=4.5,
            in_app_rating=4.3,
            is_active=True,
        )

    def test_group_consensus_scoring(self):
        """Test group consensus calculation."""
        user_ids = [self.user1.id, self.user2.id, self.user3.id]
        scorer = GroupQuickPickScorer(user_ids, 43.6629, -79.3957)

        result = scorer.score_restaurant(self.restaurant)

        # Should have required keys
        self.assertIn('consensus_score', result)
        self.assertIn('member_matches', result)
        self.assertIn('match_explanation', result)

        # Consensus score should be 0-1
        self.assertGreaterEqual(result['consensus_score'], 0)
        self.assertLessEqual(result['consensus_score'], 1)

        # Should have matches for all members
        self.assertEqual(len(result['member_matches']), 3)

        # Each member should have required fields
        for match in result['member_matches']:
            self.assertIn('user_id', match)
            self.assertIn('user_name', match)
            self.assertIn('score', match)
            self.assertIn('would_love', match)

    def test_group_consensus_explanation(self):
        """Test group consensus explanation generation."""
        user_ids = [self.user1.id, self.user2.id]
        scorer = GroupQuickPickScorer(user_ids, 43.6629, -79.3957)

        result = scorer.score_restaurant(self.restaurant)
        explanation = result['match_explanation']

        # Should mention group count
        self.assertIn('2', explanation)
        self.assertIsInstance(explanation, str)
        self.assertGreater(len(explanation), 0)


class SoloQuickPickViewTestCase(TestCase):
    """Test the solo quick pick API endpoint."""

    def setUp(self):
        """Create test user and restaurants."""
        self.client = APIClient()
        self.user = CustomUser.objects.create_user(
            email='test@example.com',
            username='testuser',
            password='testpass123',
            onboarding_prefs={
                'cuisines': ['middle_eastern'],
                'price_range': ['$$'],
            }
        )

        # Create multiple restaurants
        for i in range(5):
            Restaurant.objects.create(
                name=f'Restaurant {i}',
                address=f'{i} King St',
                city='Toronto',
                latitude=43.6629 + (i * 0.001),
                longitude=-79.3957 + (i * 0.001),
                cuisine_type='middle_eastern',
                halal_type='halal_certified',
                price_range='$$',
                google_rating=4.0 + (i * 0.1),
                in_app_rating=3.9 + (i * 0.1),
                is_active=True,
            )

    def test_requires_authentication(self):
        """Test that endpoint requires authentication."""
        response = self.client.post('/api/quick-pick/', {
            'latitude': 43.6629,
            'longitude': -79.3957,
        })
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_requires_location(self):
        """Test that latitude and longitude are required."""
        self.client.force_authenticate(user=self.user)

        response = self.client.post('/api/quick-pick/', {})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        response = self.client.post('/api/quick-pick/', {
            'latitude': 43.6629,
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_returns_top_3_restaurants(self):
        """Test that endpoint returns top 3 restaurants."""
        self.client.force_authenticate(user=self.user)

        response = self.client.post('/api/quick-pick/', {
            'latitude': 43.6629,
            'longitude': -79.3957,
        })

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 3)

    def test_result_structure(self):
        """Test that results have correct structure."""
        self.client.force_authenticate(user=self.user)

        response = self.client.post('/api/quick-pick/', {
            'latitude': 43.6629,
            'longitude': -79.3957,
        })

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        for result in response.data:
            # Check required fields
            self.assertIn('restaurant', result)
            self.assertIn('match_score', result)
            self.assertIn('match_explanation', result)
            self.assertIn('score_breakdown', result)

            # Check score is percentage (0-100)
            self.assertGreaterEqual(result['match_score'], 0)
            self.assertLessEqual(result['match_score'], 100)

            # Check score breakdown has all factors
            breakdown = result['score_breakdown']
            self.assertIn('preference_match', breakdown)
            self.assertIn('friends_likes', breakdown)
            self.assertIn('quality_rating', breakdown)
            self.assertIn('trending_score', breakdown)
            self.assertIn('outing_history', breakdown)
            self.assertIn('proximity', breakdown)

    def test_scores_are_sorted_descending(self):
        """Test that results are sorted by score (highest first)."""
        self.client.force_authenticate(user=self.user)

        response = self.client.post('/api/quick-pick/', {
            'latitude': 43.6629,
            'longitude': -79.3957,
        })

        scores = [r['match_score'] for r in response.data]
        self.assertEqual(scores, sorted(scores, reverse=True))


class GroupQuickPickViewTestCase(TestCase):
    """Test the group quick pick API endpoint."""

    def setUp(self):
        """Create test users and restaurants."""
        self.client = APIClient()
        self.user1 = CustomUser.objects.create_user(
            email='user1@example.com',
            username='user1',
            password='testpass123',
            onboarding_prefs={'cuisines': ['middle_eastern']}
        )

        self.user2 = CustomUser.objects.create_user(
            email='user2@example.com',
            username='user2',
            password='testpass123',
            onboarding_prefs={'cuisines': ['south_asian']}
        )

        # Create multiple restaurants
        for i in range(5):
            Restaurant.objects.create(
                name=f'Restaurant {i}',
                address=f'{i} King St',
                city='Toronto',
                latitude=43.6629 + (i * 0.001),
                longitude=-79.3957 + (i * 0.001),
                cuisine_type='middle_eastern',
                halal_type='halal_certified',
                price_range='$$',
                google_rating=4.0 + (i * 0.1),
                in_app_rating=3.9 + (i * 0.1),
                is_active=True,
            )

    def test_requires_authentication(self):
        """Test that endpoint requires authentication."""
        response = self.client.post('/api/quick-pick/group/', {
            'latitude': 43.6629,
            'longitude': -79.3957,
            'member_ids': [self.user1.id],
        })
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_requires_member_ids_or_group_id(self):
        """Test that either member_ids or group_id is required."""
        self.client.force_authenticate(user=self.user1)

        response = self.client.post('/api/quick-pick/group/', {
            'latitude': 43.6629,
            'longitude': -79.3957,
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_requires_valid_user_ids(self):
        """Test that invalid user IDs are rejected."""
        self.client.force_authenticate(user=self.user1)

        response = self.client.post('/api/quick-pick/group/', {
            'latitude': 43.6629,
            'longitude': -79.3957,
            'member_ids': [9999, 9998],  # Non-existent users
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_returns_top_3_restaurants(self):
        """Test that endpoint returns top 3 restaurants."""
        self.client.force_authenticate(user=self.user1)

        response = self.client.post('/api/quick-pick/group/', {
            'latitude': 43.6629,
            'longitude': -79.3957,
            'member_ids': [self.user1.id, self.user2.id],
        })

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 3)

    def test_result_structure(self):
        """Test that results have correct structure."""
        self.client.force_authenticate(user=self.user1)

        response = self.client.post('/api/quick-pick/group/', {
            'latitude': 43.6629,
            'longitude': -79.3957,
            'member_ids': [self.user1.id, self.user2.id],
        })

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        for result in response.data:
            # Check required fields
            self.assertIn('restaurant', result)
            self.assertIn('consensus_score', result)
            self.assertIn('member_matches', result)
            self.assertIn('match_explanation', result)

            # Check consensus score is 0-1
            self.assertGreaterEqual(result['consensus_score'], 0)
            self.assertLessEqual(result['consensus_score'], 1)

            # Check member matches
            self.assertEqual(len(result['member_matches']), 2)
            for match in result['member_matches']:
                self.assertIn('user_id', match)
                self.assertIn('user_name', match)
                self.assertIn('score', match)
                self.assertIn('would_love', match)

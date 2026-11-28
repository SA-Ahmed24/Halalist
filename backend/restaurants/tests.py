from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
import math

from .models import Restaurant, RestaurantLike, CuisineType, HalalType, PriceRange
from .utils import haversine_distance

User = get_user_model()


class RestaurantModelTest(TestCase):
    """Test Restaurant model creation and methods"""

    def setUp(self):
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            description='A test restaurant',
            address='123 Main St',
            city='Toronto',
            neighborhood='Downtown',
            latitude=43.6629,
            longitude=-79.3957,
            cuisine_type=CuisineType.MIDDLE_EASTERN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.MODERATE,
            phone='(416) 555-1234',
            website='https://example.com',
            google_rating=4.5,
            is_verified=True,
        )

    def test_restaurant_creation(self):
        """Test that a restaurant can be created"""
        self.assertEqual(self.restaurant.name, 'Test Restaurant')
        self.assertEqual(self.restaurant.city, 'Toronto')
        self.assertTrue(self.restaurant.is_active)

    def test_restaurant_str(self):
        """Test restaurant string representation"""
        expected = 'Test Restaurant (Halal Certified)'
        self.assertEqual(str(self.restaurant), expected)

    def test_restaurant_default_city(self):
        """Test that default city is Toronto"""
        rest = Restaurant.objects.create(
            name='Another Restaurant',
            address='456 King St',
            latitude=43.6426,
            longitude=-79.3957,
            cuisine_type=CuisineType.TURKISH,
            halal_type=HalalType.HAND_SLAUGHTER,
            price_range=PriceRange.BUDGET,
        )
        self.assertEqual(rest.city, 'Toronto')


class RestaurantLikeModelTest(TestCase):
    """Test RestaurantLike model"""

    def setUp(self):
        self.user = User.objects.create_user(
            email='testuser@example.com',
            username='testuser',
            password='testpass123'
        )
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.6629,
            longitude=-79.3957,
            cuisine_type=CuisineType.MIDDLE_EASTERN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.MODERATE,
        )

    def test_like_creation(self):
        """Test that a like can be created"""
        like = RestaurantLike.objects.create(user=self.user, restaurant=self.restaurant)
        self.assertIsNotNone(like)
        self.assertEqual(like.user, self.user)
        self.assertEqual(like.restaurant, self.restaurant)

    def test_unique_constraint(self):
        """Test that user can only like a restaurant once"""
        RestaurantLike.objects.create(user=self.user, restaurant=self.restaurant)
        with self.assertRaises(Exception):
            RestaurantLike.objects.create(user=self.user, restaurant=self.restaurant)


class HaversineDistanceTest(TestCase):
    """Test Haversine distance calculation"""

    def test_haversine_same_point(self):
        """Test distance between same point is 0"""
        distance = haversine_distance(43.6629, -79.3957, 43.6629, -79.3957)
        self.assertAlmostEqual(distance, 0.0, places=2)

    def test_haversine_toronto_to_mississauga(self):
        """Test distance calculation between Toronto and Mississauga"""
        # Toronto: 43.6629, -79.3957
        # Mississauga: 43.5890, -79.6441
        distance = haversine_distance(43.6629, -79.3957, 43.5890, -79.6441)
        # Expected distance is approximately 20-25 km
        self.assertGreater(distance, 15)
        self.assertLess(distance, 30)

    def test_haversine_symmetry(self):
        """Test that distance is symmetric"""
        distance1 = haversine_distance(43.6629, -79.3957, 43.5890, -79.6441)
        distance2 = haversine_distance(43.5890, -79.6441, 43.6629, -79.3957)
        self.assertAlmostEqual(distance1, distance2, places=5)


class RestaurantListViewTest(TestCase):
    """Test Restaurant list endpoint"""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='testuser@example.com',
            username='testuser',
            password='testpass123'
        )

        # Create test restaurants
        self.restaurant1 = Restaurant.objects.create(
            name='Middle Eastern Delight',
            address='123 Main St',
            city='Toronto',
            neighborhood='Downtown',
            latitude=43.6629,
            longitude=-79.3957,
            cuisine_type=CuisineType.MIDDLE_EASTERN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.MODERATE,
            google_rating=4.5,
        )

        self.restaurant2 = Restaurant.objects.create(
            name='Persian House',
            address='456 King St',
            city='Toronto',
            neighborhood='King West',
            latitude=43.6426,
            longitude=-79.3957,
            cuisine_type=CuisineType.PERSIAN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.UPSCALE,
            google_rating=4.8,
        )

        self.restaurant3 = Restaurant.objects.create(
            name='South Asian Kitchen',
            address='789 Dundas St',
            city='Toronto',
            neighborhood='Chinatown',
            latitude=43.6638,
            longitude=-79.4001,
            cuisine_type=CuisineType.SOUTH_ASIAN,
            halal_type=HalalType.MUSLIM_OWNED,
            price_range=PriceRange.BUDGET,
            google_rating=4.2,
        )

    def test_list_all_restaurants(self):
        """Test listing all active restaurants"""
        response = self.client.get('/api/restaurants/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 3)

    def test_list_pagination(self):
        """Test that pagination works"""
        response = self.client.get('/api/restaurants/?page=1')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('count', response.data)
        self.assertIn('next', response.data)
        self.assertIn('previous', response.data)

    def test_filter_by_cuisine_type(self):
        """Test filtering by cuisine type"""
        response = self.client.get('/api/restaurants/?cuisine_type=middle_eastern')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(response.data['results'][0]['name'], 'Middle Eastern Delight')

    def test_filter_by_halal_type(self):
        """Test filtering by halal type"""
        response = self.client.get('/api/restaurants/?halal_type=halal_certified')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 2)

    def test_filter_by_price_range(self):
        """Test filtering by price range"""
        response = self.client.get('/api/restaurants/?price_range=%24%24%24')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(response.data['results'][0]['name'], 'Persian House')

    def test_filter_by_city(self):
        """Test filtering by city"""
        response = self.client.get('/api/restaurants/?city=Toronto')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 3)

    def test_filter_inactive_restaurants(self):
        """Test that inactive restaurants are not listed"""
        self.restaurant1.is_active = False
        self.restaurant1.save()
        response = self.client.get('/api/restaurants/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 2)

    def test_search_by_name(self):
        """Test search by restaurant name"""
        response = self.client.get('/api/restaurants/search/?q=Persian')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)

    def test_search_by_description(self):
        """Test search includes description"""
        self.restaurant1.description = 'Amazing kebab place'
        self.restaurant1.save()
        response = self.client.get('/api/restaurants/search/?q=kebab')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)


class RestaurantDetailViewTest(TestCase):
    """Test Restaurant detail endpoint"""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='testuser@example.com',
            username='testuser',
            password='testpass123'
        )

        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            description='Test description',
            address='123 Main St',
            city='Toronto',
            latitude=43.6629,
            longitude=-79.3957,
            cuisine_type=CuisineType.MIDDLE_EASTERN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.MODERATE,
            google_rating=4.5,
        )

    def test_retrieve_restaurant(self):
        """Test retrieving a single restaurant"""
        response = self.client.get(f'/api/restaurants/{self.restaurant.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['name'], 'Test Restaurant')
        self.assertEqual(response.data['description'], 'Test description')

    def test_detail_includes_likes_count(self):
        """Test that detail view includes likes count"""
        RestaurantLike.objects.create(user=self.user, restaurant=self.restaurant)
        response = self.client.get(f'/api/restaurants/{self.restaurant.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['likes_count'], 1)

    def test_detail_includes_is_liked(self):
        """Test that detail view includes is_liked for authenticated user"""
        self.client.force_authenticate(user=self.user)
        RestaurantLike.objects.create(user=self.user, restaurant=self.restaurant)
        response = self.client.get(f'/api/restaurants/{self.restaurant.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['is_liked'])


class RestaurantLikeViewTest(TestCase):
    """Test Restaurant like/unlike endpoint"""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='testuser@example.com',
            username='testuser',
            password='testpass123'
        )

        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.6629,
            longitude=-79.3957,
            cuisine_type=CuisineType.MIDDLE_EASTERN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.MODERATE,
        )

    def test_like_requires_authentication(self):
        """Test that liking requires authentication"""
        response = self.client.post(f'/api/restaurants/{self.restaurant.id}/like/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_like_restaurant(self):
        """Test liking a restaurant"""
        self.client.force_authenticate(user=self.user)
        response = self.client.post(f'/api/restaurants/{self.restaurant.id}/like/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['liked'])
        self.assertEqual(response.data['likes_count'], 1)

    def test_unlike_restaurant(self):
        """Test unliking a restaurant"""
        self.client.force_authenticate(user=self.user)
        # Like first
        RestaurantLike.objects.create(user=self.user, restaurant=self.restaurant)
        # Then unlike
        response = self.client.post(f'/api/restaurants/{self.restaurant.id}/like/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data['liked'])
        self.assertEqual(response.data['likes_count'], 0)

    def test_toggle_like_multiple_times(self):
        """Test toggling like on and off"""
        self.client.force_authenticate(user=self.user)
        # Like
        response1 = self.client.post(f'/api/restaurants/{self.restaurant.id}/like/')
        self.assertTrue(response1.data['liked'])
        # Unlike
        response2 = self.client.post(f'/api/restaurants/{self.restaurant.id}/like/')
        self.assertFalse(response2.data['liked'])
        # Like again
        response3 = self.client.post(f'/api/restaurants/{self.restaurant.id}/like/')
        self.assertTrue(response3.data['liked'])


class NearbyRestaurantsViewTest(TestCase):
    """Test nearby restaurants endpoint"""

    def setUp(self):
        self.client = APIClient()

        # Create restaurants in different locations
        self.restaurant1 = Restaurant.objects.create(
            name='Downtown Restaurant',
            address='123 Main St',
            latitude=43.6629,
            longitude=-79.3957,
            cuisine_type=CuisineType.MIDDLE_EASTERN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.MODERATE,
        )

        self.restaurant2 = Restaurant.objects.create(
            name='North York Restaurant',
            address='456 Yonge St',
            latitude=43.7118,
            longitude=-79.4398,
            cuisine_type=CuisineType.PERSIAN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.UPSCALE,
        )

        # Far away restaurant
        self.restaurant3 = Restaurant.objects.create(
            name='Mississauga Restaurant',
            address='789 Dundas St',
            latitude=43.5890,
            longitude=-79.6441,
            cuisine_type=CuisineType.SOUTH_ASIAN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.BUDGET,
        )

    def test_nearby_requires_lat_lng(self):
        """Test that nearby endpoint requires lat and lng"""
        response = self.client.get('/api/restaurants/nearby/')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_nearby_with_valid_params(self):
        """Test nearby endpoint with valid parameters"""
        # Search near downtown (within 15 km)
        response = self.client.get('/api/restaurants/nearby/?lat=43.6629&lng=-79.3957&radius=15')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Should find downtown and north york restaurants
        self.assertGreaterEqual(len(response.data['results']), 1)

    def test_nearby_with_small_radius(self):
        """Test nearby endpoint with small radius"""
        # Search with 5 km radius near downtown
        response = self.client.get('/api/restaurants/nearby/?lat=43.6629&lng=-79.3957&radius=5')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Should only find downtown restaurant
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(response.data['results'][0]['name'], 'Downtown Restaurant')

    def test_nearby_invalid_params(self):
        """Test nearby endpoint with invalid parameters"""
        response = self.client.get('/api/restaurants/nearby/?lat=invalid&lng=-79.3957')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class RestaurantSortingTest(TestCase):
    """Test restaurant sorting functionality"""

    def setUp(self):
        self.client = APIClient()

        self.restaurant1 = Restaurant.objects.create(
            name='Zulu Restaurant',
            address='123 Main St',
            latitude=43.6629,
            longitude=-79.3957,
            cuisine_type=CuisineType.MIDDLE_EASTERN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.MODERATE,
            google_rating=4.2,
        )

        self.restaurant2 = Restaurant.objects.create(
            name='Apple Restaurant',
            address='456 King St',
            latitude=43.6426,
            longitude=-79.3957,
            cuisine_type=CuisineType.PERSIAN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.UPSCALE,
            google_rating=4.8,
        )

    def test_sort_by_name(self):
        """Test sorting by name"""
        response = self.client.get('/api/restaurants/?ordering=name')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        names = [r['name'] for r in response.data['results']]
        self.assertEqual(names, sorted(names))

    def test_sort_by_rating(self):
        """Test sorting by rating"""
        response = self.client.get('/api/restaurants/?ordering=rating')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Should be sorted by highest rating first
        self.assertEqual(response.data['results'][0]['google_rating'], 4.8)

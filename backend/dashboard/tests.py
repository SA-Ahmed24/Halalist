from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APITestCase, APIClient
from rest_framework import status

from accounts.models import CustomUser
from restaurants.models import Restaurant
from dashboard.models import RestaurantOwner, RestaurantView, DashboardSnapshot
from groups.models import Group, Outing
from billing.models import Receipt, BillSplit


class RestaurantOwnerModelTests(TestCase):
    """Tests for RestaurantOwner model."""

    def setUp(self):
        self.user = CustomUser.objects.create_user(
            email='owner@test.com',
            username='owner',
            password='testpass123'
        )
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.65,
            longitude=-79.38,
            cuisine_type='middle_eastern',
            halal_type='halal_certified',
            price_range='$$'
        )

    def test_create_restaurant_owner(self):
        """Test creating a restaurant owner."""
        owner = RestaurantOwner.objects.create(
            user=self.user,
            restaurant=self.restaurant,
            subscription_tier='basic'
        )
        self.assertEqual(owner.user, self.user)
        self.assertEqual(owner.restaurant, self.restaurant)
        self.assertEqual(owner.subscription_tier, 'basic')
        self.assertTrue(owner.is_active)

    def test_unique_constraint_user_restaurant(self):
        """Test that user can only own restaurant once."""
        RestaurantOwner.objects.create(
            user=self.user,
            restaurant=self.restaurant
        )
        with self.assertRaises(Exception):
            RestaurantOwner.objects.create(
                user=self.user,
                restaurant=self.restaurant
            )

    def test_subscription_tier_choices(self):
        """Test subscription tier choices."""
        owner = RestaurantOwner.objects.create(
            user=self.user,
            restaurant=self.restaurant,
            subscription_tier='premium'
        )
        self.assertEqual(owner.subscription_tier, 'premium')


class RestaurantViewTests(TestCase):
    """Tests for RestaurantView model."""

    def setUp(self):
        self.user = CustomUser.objects.create_user(
            email='user@test.com',
            username='user',
            password='testpass123'
        )
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.65,
            longitude=-79.38,
            cuisine_type='south_asian',
            halal_type='halal_certified',
            price_range='$$'
        )

    def test_create_page_view(self):
        """Test creating a page view."""
        view = RestaurantView.objects.create(
            restaurant=self.restaurant,
            user=self.user,
            view_type='page_view'
        )
        self.assertEqual(view.restaurant, self.restaurant)
        self.assertEqual(view.user, self.user)
        self.assertEqual(view.view_type, 'page_view')

    def test_create_anonymous_view(self):
        """Test creating a view without user (anonymous)."""
        view = RestaurantView.objects.create(
            restaurant=self.restaurant,
            view_type='direction_click'
        )
        self.assertIsNone(view.user)
        self.assertEqual(view.view_type, 'direction_click')

    def test_all_view_types(self):
        """Test all view type choices."""
        view_types = ['page_view', 'direction_click', 'phone_click', 'website_click']
        for view_type in view_types:
            view = RestaurantView.objects.create(
                restaurant=self.restaurant,
                user=self.user,
                view_type=view_type
            )
            self.assertEqual(view.view_type, view_type)


class DashboardSnapshotTests(TestCase):
    """Tests for DashboardSnapshot model."""

    def setUp(self):
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.65,
            longitude=-79.38,
            cuisine_type='mediterranean',
            halal_type='muslim_owned',
            price_range='$$$'
        )

    def test_create_dashboard_snapshot(self):
        """Test creating a dashboard snapshot."""
        snapshot = DashboardSnapshot.objects.create(
            restaurant=self.restaurant,
            date=timezone.now().date(),
            total_views=100,
            direction_clicks=25,
            phone_clicks=15,
            likes_count=5,
            outing_bookings=2
        )
        self.assertEqual(snapshot.total_views, 100)
        self.assertEqual(snapshot.direction_clicks, 25)

    def test_unique_constraint_restaurant_date(self):
        """Test unique constraint on restaurant and date."""
        today = timezone.now().date()
        DashboardSnapshot.objects.create(
            restaurant=self.restaurant,
            date=today,
            total_views=50
        )
        with self.assertRaises(Exception):
            DashboardSnapshot.objects.create(
                restaurant=self.restaurant,
                date=today,
                total_views=100
            )


class DashboardOverviewAPITests(APITestCase):
    """Tests for dashboard overview API endpoint."""

    def setUp(self):
        self.client = APIClient()

        # Create users
        self.owner_user = CustomUser.objects.create_user(
            email='owner@test.com',
            username='owner',
            password='ownerpass123'
        )
        self.regular_user = CustomUser.objects.create_user(
            email='user@test.com',
            username='user',
            password='userpass123'
        )

        # Create restaurant
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.65,
            longitude=-79.38,
            cuisine_type='middle_eastern',
            halal_type='halal_certified',
            price_range='$$'
        )

        # Create owner relationship
        self.owner = RestaurantOwner.objects.create(
            user=self.owner_user,
            restaurant=self.restaurant,
            subscription_tier='basic'
        )

    def test_overview_requires_authentication(self):
        """Test that overview endpoint requires authentication."""
        response = self.client.get('/api/dashboard/overview/overview/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_overview_requires_owner_verification(self):
        """Test that non-owner cannot access overview."""
        self.client.force_authenticate(user=self.regular_user)
        response = self.client.get('/api/dashboard/overview/overview/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_owner_can_access_overview(self):
        """Test that owner can access overview."""
        self.client.force_authenticate(user=self.owner_user)

        # Create some test data
        now = timezone.now()
        for i in range(5):
            RestaurantView.objects.create(
                restaurant=self.restaurant,
                user=self.regular_user,
                view_type='page_view',
                created_at=now - timedelta(days=i)
            )

        response = self.client.get('/api/dashboard/overview/overview/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()

        self.assertIn('total_views', data)
        self.assertIn('direction_clicks', data)
        self.assertIn('total_likes', data)
        self.assertIn('outing_bookings', data)
        self.assertIn('daily_metrics', data)

    def test_overview_data_structure(self):
        """Test that overview returns correct data structure."""
        self.client.force_authenticate(user=self.owner_user)

        response = self.client.get('/api/dashboard/overview/overview/')
        data = response.json()

        self.assertIsInstance(data['total_views'], int)
        self.assertIsInstance(data['views_trend'], (int, float))
        self.assertIsInstance(data['daily_metrics'], list)
        self.assertEqual(len(data['daily_metrics']), 30)


class DishPopularityAPITests(APITestCase):
    """Tests for dish popularity API endpoint."""

    def setUp(self):
        self.client = APIClient()

        # Create users
        self.owner_user = CustomUser.objects.create_user(
            email='owner@test.com',
            username='owner',
            password='ownerpass123'
        )
        self.regular_user = CustomUser.objects.create_user(
            email='user@test.com',
            username='user',
            password='userpass123'
        )

        # Create restaurant
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.65,
            longitude=-79.38,
            cuisine_type='middle_eastern',
            halal_type='halal_certified',
            price_range='$$'
        )

        # Create owner relationship
        self.owner = RestaurantOwner.objects.create(
            user=self.owner_user,
            restaurant=self.restaurant
        )

        # Create group and outing
        self.group = Group.objects.create(
            name='Test Group',
            created_by=self.regular_user
        )
        self.outing = Outing.objects.create(
            group=self.group,
            restaurant=self.restaurant,
            title='Test Outing',
            date=timezone.now(),
            created_by=self.regular_user
        )

    def test_dishes_requires_authentication(self):
        """Test that dishes endpoint requires authentication."""
        response = self.client.get('/api/dashboard/dishes/dishes/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_dishes_requires_owner_verification(self):
        """Test that non-owner cannot access dishes."""
        self.client.force_authenticate(user=self.regular_user)
        response = self.client.get('/api/dashboard/dishes/dishes/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_owner_can_access_dishes(self):
        """Test that owner can access dishes endpoint."""
        self.client.force_authenticate(user=self.owner_user)

        # Create receipt with items
        receipt = Receipt.objects.create(
            outing=self.outing,
            uploaded_by=self.regular_user,
            items=[
                {'name': 'Shawarma', 'quantity': 2, 'price': 12.99},
                {'name': 'Hummus', 'quantity': 1, 'price': 5.99}
            ],
            total=31.97
        )

        response = self.client.get('/api/dashboard/dishes/dishes/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()

        self.assertIn('top_dishes', data)
        self.assertIsInstance(data['top_dishes'], list)


class CustomerDemographicsAPITests(APITestCase):
    """Tests for customer demographics API endpoint."""

    def setUp(self):
        self.client = APIClient()

        # Create users
        self.owner_user = CustomUser.objects.create_user(
            email='owner@test.com',
            username='owner',
            password='ownerpass123'
        )
        self.visitor_user = CustomUser.objects.create_user(
            email='visitor@test.com',
            username='visitor',
            password='visitorpass123',
            taste_signature=['middle_eastern', 'south_asian']
        )

        # Create restaurant
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.65,
            longitude=-79.38,
            cuisine_type='middle_eastern',
            halal_type='halal_certified',
            price_range='$$'
        )

        # Create owner relationship
        self.owner = RestaurantOwner.objects.create(
            user=self.owner_user,
            restaurant=self.restaurant
        )

    def test_demographics_requires_authentication(self):
        """Test that demographics endpoint requires authentication."""
        response = self.client.get('/api/dashboard/demographics/demographics/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_demographics_requires_owner_verification(self):
        """Test that non-owner cannot access demographics."""
        self.client.force_authenticate(user=self.visitor_user)
        response = self.client.get('/api/dashboard/demographics/demographics/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_owner_can_access_demographics(self):
        """Test that owner can access demographics."""
        self.client.force_authenticate(user=self.owner_user)

        # Create a view
        RestaurantView.objects.create(
            restaurant=self.restaurant,
            user=self.visitor_user,
            view_type='page_view'
        )

        response = self.client.get('/api/dashboard/demographics/demographics/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()

        self.assertIn('cuisine_preferences', data)
        self.assertIn('visit_frequency', data)
        self.assertIn('price_preferences', data)


class OwnerLoginAPITests(APITestCase):
    """Tests for owner login API endpoint."""

    def setUp(self):
        self.client = APIClient()

        # Create owner user
        self.owner_user = CustomUser.objects.create_user(
            email='owner@test.com',
            username='owner',
            password='ownerpass123'
        )

        # Create restaurant
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.65,
            longitude=-79.38,
            cuisine_type='middle_eastern',
            halal_type='halal_certified',
            price_range='$$'
        )

        # Create owner relationship
        self.owner = RestaurantOwner.objects.create(
            user=self.owner_user,
            restaurant=self.restaurant,
            subscription_tier='premium'
        )

    def test_login_with_valid_credentials(self):
        """Test login with valid owner credentials."""
        response = self.client.post('/api/dashboard/login/login/', {
            'email': 'owner@test.com',
            'password': 'ownerpass123'
        }, format='json')
        if response.status_code != status.HTTP_200_OK:
            print(f"Response status: {response.status_code}")
            print(f"Response data: {response.data}")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()

        self.assertIn('access', data)
        self.assertIn('refresh', data)
        self.assertIn('user', data)
        self.assertIn('restaurant', data)
        self.assertEqual(data['subscription_tier'], 'premium')

    def test_login_with_invalid_password(self):
        """Test login with invalid password."""
        response = self.client.post('/api/dashboard/login/login/', {
            'email': 'owner@test.com',
            'password': 'wrongpassword'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_with_non_owner_user(self):
        """Test login with non-owner user."""
        non_owner = CustomUser.objects.create_user(
            email='user@test.com',
            username='user',
            password='userpass123'
        )
        response = self.client.post('/api/dashboard/login/login/', {
            'email': 'user@test.com',
            'password': 'userpass123'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_login_missing_credentials(self):
        """Test login with missing credentials."""
        response = self.client.post('/api/dashboard/login/login/', {
            'email': 'owner@test.com'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

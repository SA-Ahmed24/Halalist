from django.test import TestCase
from rest_framework.test import APITestCase, APIClient
from rest_framework import status
from accounts.models import CustomUser
from accounts.serializers import (
    UserRegistrationSerializer,
    UserLoginSerializer,
    UserProfileSerializer,
    OnboardingSerializer,
)


class CustomUserModelTests(TestCase):
    """Tests for CustomUser model"""

    def test_create_user_with_email(self):
        """Test creating a user with email"""
        user = CustomUser.objects.create_user(
            email='test@example.com',
            username='testuser',
            password='testpass123'
        )
        self.assertEqual(user.email, 'test@example.com')
        self.assertEqual(user.username, 'testuser')
        self.assertTrue(user.check_password('testpass123'))

    def test_user_defaults(self):
        """Test default field values for new user"""
        user = CustomUser.objects.create_user(
            email='default@example.com',
            username='defaultuser',
            password='testpass123'
        )
        self.assertEqual(user.taste_score, 0.0)
        self.assertFalse(user.onboarding_complete)
        self.assertEqual(user.taste_signature, [])
        self.assertEqual(user.auth_provider, 'email')

    def test_user_string_representation(self):
        """Test string representation of user"""
        user = CustomUser.objects.create_user(
            email='string@example.com',
            username='stringuser',
            password='testpass123'
        )
        self.assertEqual(str(user), 'string@example.com')

    def test_email_uniqueness(self):
        """Test that email field is unique"""
        CustomUser.objects.create_user(
            email='unique@example.com',
            username='user1',
            password='testpass123'
        )
        with self.assertRaises(Exception):
            CustomUser.objects.create_user(
                email='unique@example.com',
                username='user2',
                password='testpass123'
            )


class UserRegistrationSerializerTests(TestCase):
    """Tests for UserRegistrationSerializer"""

    def test_valid_registration(self):
        """Test valid user registration"""
        data = {
            'email': 'newuser@example.com',
            'username': 'newuser',
            'password': 'SecurePass123',
            'password_confirm': 'SecurePass123',
            'first_name': 'John',
            'last_name': 'Doe',
        }
        serializer = UserRegistrationSerializer(data=data)
        self.assertTrue(serializer.is_valid())
        user = serializer.save()
        self.assertEqual(user.email, 'newuser@example.com')
        self.assertEqual(user.username, 'newuser')

    def test_password_mismatch(self):
        """Test registration with mismatched passwords"""
        data = {
            'email': 'mismatch@example.com',
            'username': 'mismatchuser',
            'password': 'SecurePass123',
            'password_confirm': 'DifferentPass123',
        }
        serializer = UserRegistrationSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('password', serializer.errors)

    def test_password_too_short(self):
        """Test registration with password less than 8 characters"""
        data = {
            'email': 'short@example.com',
            'username': 'shortuser',
            'password': 'short',
            'password_confirm': 'short',
        }
        serializer = UserRegistrationSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('password', serializer.errors)

    def test_duplicate_email(self):
        """Test registration with existing email"""
        CustomUser.objects.create_user(
            email='existing@example.com',
            username='existinguser',
            password='testpass123'
        )
        data = {
            'email': 'existing@example.com',
            'username': 'newuser',
            'password': 'SecurePass123',
            'password_confirm': 'SecurePass123',
        }
        serializer = UserRegistrationSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('email', serializer.errors)


class RegisterViewTests(APITestCase):
    """Tests for user registration endpoint"""

    def test_register_user(self):
        """Test successful user registration"""
        url = '/api/auth/register/'
        data = {
            'email': 'register@example.com',
            'username': 'registeruser',
            'password': 'SecurePass123',
            'password_confirm': 'SecurePass123',
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertIn('user', response.data)
        self.assertEqual(response.data['user']['email'], 'register@example.com')

    def test_register_duplicate_email(self):
        """Test registration with duplicate email"""
        CustomUser.objects.create_user(
            email='duplicate@example.com',
            username='user1',
            password='testpass123'
        )
        url = '/api/auth/register/'
        data = {
            'email': 'duplicate@example.com',
            'username': 'user2',
            'password': 'SecurePass123',
            'password_confirm': 'SecurePass123',
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_password_mismatch(self):
        """Test registration with mismatched passwords"""
        url = '/api/auth/register/'
        data = {
            'email': 'mismatch@example.com',
            'username': 'mismatchuser',
            'password': 'SecurePass123',
            'password_confirm': 'DifferentPass123',
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class UserLoginSerializerTests(TestCase):
    """Tests for UserLoginSerializer"""

    def setUp(self):
        """Create test user"""
        self.user = CustomUser.objects.create_user(
            email='login@example.com',
            username='loginuser',
            password='LoginPass123'
        )

    def test_valid_login(self):
        """Test valid login credentials"""
        data = {
            'email': 'login@example.com',
            'password': 'LoginPass123',
        }
        serializer = UserLoginSerializer(data=data)
        self.assertTrue(serializer.is_valid())
        self.assertEqual(serializer.validated_data['user'], self.user)

    def test_invalid_email(self):
        """Test login with non-existent email"""
        data = {
            'email': 'nonexistent@example.com',
            'password': 'LoginPass123',
        }
        serializer = UserLoginSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('email', serializer.errors)

    def test_invalid_password(self):
        """Test login with incorrect password"""
        data = {
            'email': 'login@example.com',
            'password': 'WrongPassword',
        }
        serializer = UserLoginSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('password', serializer.errors)


class LoginViewTests(APITestCase):
    """Tests for user login endpoint"""

    def setUp(self):
        """Create test user"""
        self.user = CustomUser.objects.create_user(
            email='login@example.com',
            username='loginuser',
            password='LoginPass123'
        )

    def test_login_user(self):
        """Test successful user login"""
        url = '/api/auth/login/'
        data = {
            'email': 'login@example.com',
            'password': 'LoginPass123',
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertIn('user', response.data)

    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        url = '/api/auth/login/'
        data = {
            'email': 'login@example.com',
            'password': 'WrongPassword',
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class ProfileViewTests(APITestCase):
    """Tests for user profile endpoint"""

    def setUp(self):
        """Create test user and authenticate"""
        self.user = CustomUser.objects.create_user(
            email='profile@example.com',
            username='profileuser',
            password='ProfilePass123'
        )
        self.client = APIClient()

    def test_get_profile_authenticated(self):
        """Test retrieving profile when authenticated"""
        self.client.force_authenticate(user=self.user)
        url = '/api/auth/profile/'
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['email'], 'profile@example.com')

    def test_get_profile_unauthenticated(self):
        """Test retrieving profile when not authenticated"""
        url = '/api/auth/profile/'
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_update_profile(self):
        """Test updating user profile"""
        self.client.force_authenticate(user=self.user)
        url = '/api/auth/profile/'
        data = {
            'first_name': 'John',
            'last_name': 'Doe',
            'phone': '+1234567890',
        }
        response = self.client.patch(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, 'John')
        self.assertEqual(self.user.last_name, 'Doe')
        self.assertEqual(self.user.phone, '+1234567890')

    def test_cannot_modify_email(self):
        """Test that email cannot be modified (read-only)"""
        self.client.force_authenticate(user=self.user)
        url = '/api/auth/profile/'
        data = {
            'email': 'newemail@example.com',
        }
        response = self.client.patch(url, data, format='json')
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, 'profile@example.com')


class OnboardingSerializerTests(TestCase):
    """Tests for OnboardingSerializer"""

    def test_valid_onboarding_data(self):
        """Test valid onboarding data"""
        data = {
            'cuisines': ['Italian', 'Mediterranean', 'Japanese'],
            'dietary_restrictions': ['Vegetarian'],
            'price_range': '$$',
            'dining_occasions': ['Casual', 'Fine Dining'],
        }
        serializer = OnboardingSerializer(data=data)
        self.assertTrue(serializer.is_valid())

    def test_missing_cuisines(self):
        """Test onboarding without cuisines"""
        data = {
            'cuisines': [],
            'price_range': '$$',
        }
        serializer = OnboardingSerializer(data=data)
        self.assertFalse(serializer.is_valid())

    def test_invalid_price_range(self):
        """Test onboarding with invalid price range"""
        data = {
            'cuisines': ['Italian'],
            'price_range': 'invalid',
        }
        serializer = OnboardingSerializer(data=data)
        self.assertFalse(serializer.is_valid())

    def test_valid_price_ranges(self):
        """Test all valid price ranges"""
        for price_range in ['$', '$$', '$$$', '$$$$']:
            data = {
                'cuisines': ['Italian'],
                'price_range': price_range,
            }
            serializer = OnboardingSerializer(data=data)
            self.assertTrue(serializer.is_valid())


class OnboardingViewTests(APITestCase):
    """Tests for user onboarding endpoint"""

    def setUp(self):
        """Create test user and authenticate"""
        self.user = CustomUser.objects.create_user(
            email='onboarding@example.com',
            username='onboardinguser',
            password='OnboardPass123'
        )
        self.client = APIClient()

    def test_submit_onboarding(self):
        """Test submitting onboarding preferences"""
        self.client.force_authenticate(user=self.user)
        url = '/api/auth/onboarding/'
        data = {
            'cuisines': ['Italian', 'Mediterranean', 'Japanese'],
            'dietary_restrictions': ['Vegetarian'],
            'price_range': '$$',
            'dining_occasions': ['Casual'],
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.onboarding_complete)
        self.assertEqual(self.user.taste_signature, ['Italian', 'Mediterranean', 'Japanese'])

    def test_onboarding_unauthenticated(self):
        """Test onboarding without authentication"""
        url = '/api/auth/onboarding/'
        data = {
            'cuisines': ['Italian'],
            'price_range': '$$',
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_onboarding_invalid_data(self):
        """Test onboarding with invalid data"""
        self.client.force_authenticate(user=self.user)
        url = '/api/auth/onboarding/'
        data = {
            'cuisines': [],
            'price_range': 'invalid',
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class TokenRefreshViewTests(APITestCase):
    """Tests for JWT token refresh endpoint"""

    def setUp(self):
        """Create test user and get tokens"""
        self.user = CustomUser.objects.create_user(
            email='token@example.com',
            username='tokenuser',
            password='TokenPass123'
        )

    def test_refresh_token(self):
        """Test refreshing access token with refresh token"""
        # First, login to get tokens
        url = '/api/auth/login/'
        data = {
            'email': 'token@example.com',
            'password': 'TokenPass123',
        }
        response = self.client.post(url, data, format='json')
        refresh_token = response.data['refresh']

        # Now refresh the access token
        refresh_url = '/api/auth/token/refresh/'
        refresh_data = {
            'refresh': refresh_token,
        }
        response = self.client.post(refresh_url, refresh_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)

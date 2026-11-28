from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APITestCase, APIClient
from rest_framework import status as http_status
from accounts.models import CustomUser
from restaurants.models import Restaurant
from .models import (
    FriendRequest, Friendship, TasteCard, TasteCardLike,
    Craving, CravingSuggestion
)


class FriendRequestModelTest(TestCase):
    """Tests for FriendRequest model."""

    def setUp(self):
        self.user1 = CustomUser.objects.create_user(
            username='user1', email='user1@test.com', password='testpass123'
        )
        self.user2 = CustomUser.objects.create_user(
            username='user2', email='user2@test.com', password='testpass123'
        )

    def test_create_friend_request(self):
        fr = FriendRequest.objects.create(sender=self.user1, receiver=self.user2)
        self.assertEqual(fr.status, 'pending')
        self.assertEqual(str(fr), f"{self.user1.email} -> {self.user2.email} (pending)")

    def test_unique_together(self):
        FriendRequest.objects.create(sender=self.user1, receiver=self.user2)
        with self.assertRaises(Exception):
            FriendRequest.objects.create(sender=self.user1, receiver=self.user2)


class FriendshipModelTest(TestCase):
    """Tests for Friendship model."""

    def setUp(self):
        self.user1 = CustomUser.objects.create_user(
            username='user1', email='user1@test.com', password='testpass123'
        )
        self.user2 = CustomUser.objects.create_user(
            username='user2', email='user2@test.com', password='testpass123'
        )
        self.user3 = CustomUser.objects.create_user(
            username='user3', email='user3@test.com', password='testpass123'
        )

    def test_are_friends(self):
        Friendship.objects.create(user1=self.user1, user2=self.user2)
        self.assertTrue(Friendship.objects.are_friends(self.user1, self.user2))
        self.assertTrue(Friendship.objects.are_friends(self.user2, self.user1))
        self.assertFalse(Friendship.objects.are_friends(self.user1, self.user3))


class TasteCardModelTest(TestCase):
    """Tests for TasteCard model."""

    def setUp(self):
        self.user = CustomUser.objects.create_user(
            username='user1', email='user1@test.com', password='testpass123'
        )
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant', cuisine_type='middle_eastern',
            halal_type='hand_slaughter', price_range='$$',
            latitude=43.6532, longitude=-79.3832
        )

    def test_create_taste_card(self):
        card = TasteCard.objects.create(
            user=self.user, restaurant=self.restaurant,
            verdict='Amazing biryani', rating=4.5, would_go_back=True
        )
        self.assertEqual(card.likes_count(), 0)
        self.assertIn('Amazing biryani', str(card))

    def test_taste_card_like_count(self):
        card = TasteCard.objects.create(
            user=self.user, restaurant=self.restaurant,
            verdict='Great', rating=4.0
        )
        user2 = CustomUser.objects.create_user(
            username='user2', email='user2@test.com', password='testpass123'
        )
        TasteCardLike.objects.create(user=user2, taste_card=card)
        self.assertEqual(card.likes_count(), 1)


class CravingModelTest(TestCase):
    """Tests for Craving model."""

    def setUp(self):
        self.user = CustomUser.objects.create_user(
            username='user1', email='user1@test.com', password='testpass123'
        )

    def test_create_craving_auto_expires(self):
        craving = Craving.objects.create(
            user=self.user, text='Craving shawarma', cuisine_type='middle_eastern'
        )
        self.assertIsNotNone(craving.expires_at)
        self.assertFalse(craving.is_expired())

    def test_expired_craving(self):
        craving = Craving.objects.create(
            user=self.user, text='Old craving', cuisine_type='south_asian'
        )
        Craving.objects.filter(pk=craving.pk).update(
            expires_at=timezone.now() - timedelta(hours=1)
        )
        craving.refresh_from_db()
        self.assertTrue(craving.is_expired())


class FriendManagementViewTest(APITestCase):
    """Tests for friend management endpoints."""

    def setUp(self):
        self.user1 = CustomUser.objects.create_user(
            username='user1', email='user1@test.com', password='testpass123'
        )
        self.user2 = CustomUser.objects.create_user(
            username='user2', email='user2@test.com', password='testpass123'
        )
        self.user3 = CustomUser.objects.create_user(
            username='user3', email='user3@test.com', password='testpass123'
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user1)

    def test_send_friend_request(self):
        response = self.client.post(
            '/api/social/friends/',
            {'receiver_id': self.user2.id}
        )
        self.assertEqual(response.status_code, http_status.HTTP_201_CREATED)
        self.assertEqual(FriendRequest.objects.count(), 1)

    def test_cannot_send_request_to_self(self):
        response = self.client.post(
            '/api/social/friends/',
            {'receiver_id': self.user1.id}
        )
        self.assertEqual(response.status_code, http_status.HTTP_400_BAD_REQUEST)

    def test_accept_friend_request(self):
        fr = FriendRequest.objects.create(sender=self.user2, receiver=self.user1)
        response = self.client.post(
            '/api/social/friends/respond/',
            {'request_id': fr.id, 'action': 'accept'}
        )
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)
        self.assertTrue(Friendship.objects.are_friends(self.user1, self.user2))

    def test_decline_friend_request(self):
        fr = FriendRequest.objects.create(sender=self.user2, receiver=self.user1)
        response = self.client.post(
            '/api/social/friends/respond/',
            {'request_id': fr.id, 'action': 'decline'}
        )
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)
        self.assertFalse(Friendship.objects.are_friends(self.user1, self.user2))

    def test_list_friends(self):
        Friendship.objects.create(user1=self.user1, user2=self.user2)
        response = self.client.get('/api/social/friends/')
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_pending_requests(self):
        FriendRequest.objects.create(sender=self.user2, receiver=self.user1)
        FriendRequest.objects.create(sender=self.user3, receiver=self.user1)
        response = self.client.get('/api/social/friends/pending/')
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_search_users(self):
        response = self.client.get('/api/social/friends/search/?q=user2')
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_remove_friend(self):
        Friendship.objects.create(user1=self.user1, user2=self.user2)
        response = self.client.delete(f'/api/social/friends/remove/{self.user2.id}/')
        self.assertEqual(response.status_code, http_status.HTTP_204_NO_CONTENT)
        self.assertFalse(Friendship.objects.are_friends(self.user1, self.user2))

    def test_unauthenticated_access(self):
        self.client.force_authenticate(user=None)
        response = self.client.get('/api/social/friends/')
        self.assertEqual(response.status_code, http_status.HTTP_401_UNAUTHORIZED)


class TasteCardViewTest(APITestCase):
    """Tests for taste card endpoints."""

    def setUp(self):
        self.user1 = CustomUser.objects.create_user(
            username='user1', email='user1@test.com', password='testpass123'
        )
        self.user2 = CustomUser.objects.create_user(
            username='user2', email='user2@test.com', password='testpass123'
        )
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant', cuisine_type='middle_eastern',
            halal_type='hand_slaughter', price_range='$$',
            latitude=43.6532, longitude=-79.3832
        )
        Friendship.objects.create(user1=self.user1, user2=self.user2)
        self.client = APIClient()
        self.client.force_authenticate(user=self.user1)

    def test_create_taste_card(self):
        response = self.client.post('/api/social/taste-cards/', {
            'restaurant_id': self.restaurant.id,
            'verdict': 'Life-changing biryani',
            'rating': 4.5,
            'would_go_back': True
        })
        self.assertEqual(response.status_code, http_status.HTTP_201_CREATED)
        self.assertEqual(TasteCard.objects.count(), 1)

    def test_feed_shows_friends_cards(self):
        TasteCard.objects.create(
            user=self.user2, restaurant=self.restaurant,
            verdict='Great food', rating=4.0
        )
        response = self.client.get('/api/social/taste-cards/')
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data['results']), 1)

    def test_like_taste_card(self):
        card = TasteCard.objects.create(
            user=self.user2, restaurant=self.restaurant,
            verdict='Amazing', rating=5.0
        )
        response = self.client.post(f'/api/social/taste-cards/{card.id}/like/')
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)
        self.assertTrue(response.data['liked'])

        # Toggle off
        response = self.client.post(f'/api/social/taste-cards/{card.id}/like/')
        self.assertFalse(response.data['liked'])

    def test_my_taste_cards(self):
        TasteCard.objects.create(
            user=self.user1, restaurant=self.restaurant,
            verdict='My review', rating=4.0
        )
        response = self.client.get('/api/social/taste-cards/mine/')
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)


class CravingViewTest(APITestCase):
    """Tests for craving endpoints."""

    def setUp(self):
        self.user1 = CustomUser.objects.create_user(
            username='user1', email='user1@test.com', password='testpass123'
        )
        self.user2 = CustomUser.objects.create_user(
            username='user2', email='user2@test.com', password='testpass123'
        )
        self.restaurant = Restaurant.objects.create(
            name='Shawarma Place', cuisine_type='middle_eastern',
            halal_type='hand_slaughter', price_range='$',
            latitude=43.6532, longitude=-79.3832
        )
        Friendship.objects.create(user1=self.user1, user2=self.user2)
        self.client = APIClient()
        self.client.force_authenticate(user=self.user1)

    def test_create_craving(self):
        response = self.client.post('/api/social/cravings/', {
            'text': 'Craving shawarma right now',
            'cuisine_type': 'middle_eastern'
        })
        self.assertEqual(response.status_code, http_status.HTTP_201_CREATED)
        self.assertEqual(Craving.objects.count(), 1)

    def test_suggest_restaurant_for_craving(self):
        craving = Craving.objects.create(
            user=self.user2, text='Want biryani',
            cuisine_type='south_asian'
        )
        response = self.client.post(
            f'/api/social/cravings/{craving.id}/suggest/',
            {'restaurant_id': self.restaurant.id, 'note': 'Best shawarma in town!'}
        )
        self.assertEqual(response.status_code, http_status.HTTP_201_CREATED)

    def test_my_cravings(self):
        Craving.objects.create(
            user=self.user1, text='Want pizza', cuisine_type='italian'
        )
        response = self.client.get('/api/social/cravings/mine/')
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)


class FlavorTrailViewTest(APITestCase):
    """Tests for flavor trail endpoint."""

    def setUp(self):
        self.user = CustomUser.objects.create_user(
            username='user1', email='user1@test.com', password='testpass123'
        )
        self.restaurant1 = Restaurant.objects.create(
            name='Restaurant 1', cuisine_type='middle_eastern',
            halal_type='hand_slaughter', price_range='$$',
            latitude=43.6532, longitude=-79.3832, neighborhood='Downtown'
        )
        self.restaurant2 = Restaurant.objects.create(
            name='Restaurant 2', cuisine_type='south_asian',
            halal_type='halal_certified', price_range='$',
            latitude=43.7, longitude=-79.4, neighborhood='Scarborough'
        )
        TasteCard.objects.create(
            user=self.user, restaurant=self.restaurant1,
            verdict='Great', rating=4.5, would_go_back=True
        )
        TasteCard.objects.create(
            user=self.user, restaurant=self.restaurant2,
            verdict='Good', rating=3.5, would_go_back=False
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_get_flavor_trail(self):
        response = self.client.get(f'/api/social/flavor-trail/{self.user.id}/')
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)
        self.assertEqual(response.data['total_restaurants_visited'], 2)
        self.assertEqual(response.data['total_taste_cards'], 2)
        self.assertEqual(response.data['would_go_back_percentage'], 50.0)


class TasteCompatibilityViewTest(APITestCase):
    """Tests for taste compatibility endpoint."""

    def setUp(self):
        self.user1 = CustomUser.objects.create_user(
            username='user1', email='user1@test.com', password='testpass123'
        )
        self.user2 = CustomUser.objects.create_user(
            username='user2', email='user2@test.com', password='testpass123'
        )
        self.restaurant = Restaurant.objects.create(
            name='Shared Restaurant', cuisine_type='middle_eastern',
            halal_type='hand_slaughter', price_range='$$',
            latitude=43.6532, longitude=-79.3832
        )
        TasteCard.objects.create(
            user=self.user1, restaurant=self.restaurant,
            verdict='Love it', rating=5.0, would_go_back=True
        )
        TasteCard.objects.create(
            user=self.user2, restaurant=self.restaurant,
            verdict='Amazing', rating=4.5, would_go_back=True
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user1)

    def test_compatibility_score(self):
        response = self.client.get(f'/api/social/compatibility/{self.user2.id}/')
        self.assertEqual(response.status_code, http_status.HTTP_200_OK)
        self.assertIn('compatibility_score', response.data)
        self.assertGreater(response.data['compatibility_score'], 0)
        self.assertEqual(response.data['shared_restaurants'], 1)

    def test_cannot_compare_with_self(self):
        response = self.client.get(f'/api/social/compatibility/{self.user1.id}/')
        self.assertEqual(response.status_code, http_status.HTTP_400_BAD_REQUEST)

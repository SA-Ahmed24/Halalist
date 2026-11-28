from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APITestCase, APIClient
from rest_framework import status
from accounts.models import CustomUser
from restaurants.models import Restaurant, CuisineType, HalalType, PriceRange
from .models import Group, GroupMembership, Outing, OutingRSVP, OutingVerdict


class GroupModelTestCase(TestCase):
    """Test cases for Group model."""

    def setUp(self):
        self.user1 = CustomUser.objects.create_user(
            username='testuser1',
            email='user1@test.com',
            password='testpass123'
        )
        self.user2 = CustomUser.objects.create_user(
            username='testuser2',
            email='user2@test.com',
            password='testpass123'
        )

    def test_create_group(self):
        """Test creating a group."""
        group = Group.objects.create(
            name='Test Group',
            description='A test group',
            created_by=self.user1
        )
        self.assertEqual(group.name, 'Test Group')
        self.assertEqual(group.created_by, self.user1)

    def test_group_membership(self):
        """Test adding members to a group."""
        group = Group.objects.create(
            name='Test Group',
            created_by=self.user1
        )
        GroupMembership.objects.create(
            group=group,
            user=self.user1,
            role='admin'
        )
        GroupMembership.objects.create(
            group=group,
            user=self.user2,
            role='member'
        )

        self.assertEqual(group.members.count(), 2)
        admin_membership = group.memberships.filter(user=self.user1).first()
        self.assertEqual(admin_membership.role, 'admin')


class GroupAPITestCase(APITestCase):
    """Test cases for Group API endpoints."""

    def setUp(self):
        self.client = APIClient()
        self.user1 = CustomUser.objects.create_user(
            username='testuser1',
            email='user1@test.com',
            password='testpass123'
        )
        self.user2 = CustomUser.objects.create_user(
            username='testuser2',
            email='user2@test.com',
            password='testpass123'
        )
        self.client.force_authenticate(user=self.user1)

    def test_create_group(self):
        """Test creating a group via API."""
        data = {
            'name': 'API Test Group',
            'description': 'Testing via API'
        }
        response = self.client.post('/api/groups/', data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data.get('name'), 'API Test Group')

        # Creator should be auto-added as admin
        if 'id' in response.data:
            group = Group.objects.get(id=response.data['id'])
            self.assertTrue(group.members.filter(id=self.user1.id).exists())
            membership = group.memberships.get(user=self.user1)
            self.assertEqual(membership.role, 'admin')
        else:
            # Group should exist in database
            group = Group.objects.get(name='API Test Group')
            self.assertTrue(group.members.filter(id=self.user1.id).exists())

    def test_list_groups(self):
        """Test listing groups user is member of."""
        group1 = Group.objects.create(
            name='Group 1',
            created_by=self.user1
        )
        GroupMembership.objects.create(group=group1, user=self.user1, role='admin')

        group2 = Group.objects.create(
            name='Group 2',
            created_by=self.user2
        )
        GroupMembership.objects.create(group=group2, user=self.user2, role='admin')

        response = self.client.get('/api/groups/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(response.data['results'][0]['name'], 'Group 1')

    def test_add_member_to_group(self):
        """Test adding a member to a group."""
        group = Group.objects.create(
            name='Test Group',
            created_by=self.user1
        )
        GroupMembership.objects.create(
            group=group,
            user=self.user1,
            role='admin'
        )

        data = {'user_id': self.user2.id}
        response = self.client.post(
            f'/api/groups/{group.id}/add_member/',
            data,
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(group.members.filter(id=self.user2.id).exists())

    def test_remove_member_from_group(self):
        """Test removing a member from a group."""
        group = Group.objects.create(
            name='Test Group',
            created_by=self.user1
        )
        GroupMembership.objects.create(group=group, user=self.user1, role='admin')
        GroupMembership.objects.create(group=group, user=self.user2, role='member')

        self.assertTrue(group.members.filter(id=self.user2.id).exists())

        data = {'user_id': self.user2.id}
        response = self.client.post(
            f'/api/groups/{group.id}/remove_member/',
            data,
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(group.members.filter(id=self.user2.id).exists())


class OutingModelTestCase(TestCase):
    """Test cases for Outing model."""

    def setUp(self):
        self.user1 = CustomUser.objects.create_user(
            username='testuser1',
            email='user1@test.com',
            password='testpass123'
        )
        self.group = Group.objects.create(
            name='Test Group',
            created_by=self.user1
        )
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.65,
            longitude=-79.38,
            cuisine_type=CuisineType.MIDDLE_EASTERN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.MODERATE
        )

    def test_create_outing(self):
        """Test creating an outing."""
        future_date = timezone.now() + timedelta(days=7)
        outing = Outing.objects.create(
            group=self.group,
            restaurant=self.restaurant,
            title='Group Dinner',
            date=future_date,
            created_by=self.user1
        )
        self.assertEqual(outing.title, 'Group Dinner')
        self.assertEqual(outing.status, 'planned')

    def test_outing_rsvp(self):
        """Test RSVP to an outing."""
        future_date = timezone.now() + timedelta(days=7)
        outing = Outing.objects.create(
            group=self.group,
            restaurant=self.restaurant,
            title='Group Dinner',
            date=future_date,
            created_by=self.user1
        )
        rsvp = OutingRSVP.objects.create(
            outing=outing,
            user=self.user1,
            status='going'
        )
        self.assertEqual(rsvp.status, 'going')
        self.assertEqual(outing.rsvps.count(), 1)

    def test_outing_verdict(self):
        """Test submitting a verdict for a completed outing."""
        past_date = timezone.now() - timedelta(days=1)
        outing = Outing.objects.create(
            group=self.group,
            restaurant=self.restaurant,
            title='Group Dinner',
            date=past_date,
            status='completed',
            created_by=self.user1
        )
        verdict = OutingVerdict.objects.create(
            outing=outing,
            user=self.user1,
            verdict='Amazing food!',
            rating=4.5
        )
        self.assertEqual(verdict.rating, 4.5)
        self.assertEqual(outing.verdicts.count(), 1)


class OutingAPITestCase(APITestCase):
    """Test cases for Outing API endpoints."""

    def setUp(self):
        self.client = APIClient()
        self.user1 = CustomUser.objects.create_user(
            username='testuser1',
            email='user1@test.com',
            password='testpass123'
        )
        self.user2 = CustomUser.objects.create_user(
            username='testuser2',
            email='user2@test.com',
            password='testpass123'
        )
        self.client.force_authenticate(user=self.user1)

        self.group = Group.objects.create(
            name='Test Group',
            created_by=self.user1
        )
        GroupMembership.objects.create(
            group=self.group,
            user=self.user1,
            role='admin'
        )
        GroupMembership.objects.create(
            group=self.group,
            user=self.user2,
            role='member'
        )

        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.65,
            longitude=-79.38,
            cuisine_type=CuisineType.MIDDLE_EASTERN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.MODERATE
        )

    def test_create_outing(self):
        """Test creating an outing via API."""
        future_date = timezone.now() + timedelta(days=7)
        data = {
            'title': 'Group Dinner',
            'date': future_date.isoformat(),
            'restaurant_id': self.restaurant.id
        }
        response = self.client.post(
            f'/api/groups/{self.group.id}/outings/',
            data,
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['title'], 'Group Dinner')

    def test_rsvp_to_outing(self):
        """Test RSVPing to an outing."""
        future_date = timezone.now() + timedelta(days=7)
        outing = Outing.objects.create(
            group=self.group,
            restaurant=self.restaurant,
            title='Group Dinner',
            date=future_date,
            created_by=self.user1
        )

        data = {'status': 'going'}
        response = self.client.post(
            f'/api/groups/{self.group.id}/outings/{outing.id}/rsvp/',
            data,
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'going')

    def test_submit_verdict(self):
        """Test submitting a verdict for a completed outing."""
        past_date = timezone.now() - timedelta(days=1)
        outing = Outing.objects.create(
            group=self.group,
            restaurant=self.restaurant,
            title='Group Dinner',
            date=past_date,
            status='completed',
            created_by=self.user1
        )

        data = {
            'verdict': 'Amazing food!',
            'rating': 4.5
        }
        response = self.client.post(
            f'/api/groups/{self.group.id}/outings/{outing.id}/verdict/',
            data,
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['rating'], 4.5)

    def test_get_group_moments(self):
        """Test getting group moments (completed outings)."""
        past_date = timezone.now() - timedelta(days=1)
        outing = Outing.objects.create(
            group=self.group,
            restaurant=self.restaurant,
            title='Group Dinner',
            date=past_date,
            status='completed',
            created_by=self.user1
        )
        OutingRSVP.objects.create(
            outing=outing,
            user=self.user1,
            status='going'
        )
        OutingVerdict.objects.create(
            outing=outing,
            user=self.user1,
            verdict='Amazing!',
            rating=5.0
        )

        response = self.client.get(f'/api/groups/{self.group.id}/moments/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['title'], 'Group Dinner')

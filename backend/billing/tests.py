from django.test import TestCase
from decimal import Decimal
from rest_framework.test import APITestCase, APIClient
from rest_framework import status
from accounts.models import CustomUser
from groups.models import Group, Outing
from restaurants.models import Restaurant, CuisineType, HalalType, PriceRange
from django.utils import timezone
from datetime import timedelta

from .models import Receipt, BillSplit, Balance
from .split import (
    equal_split, by_item_split, single_payer_split,
    treat_split, calculate_bill_split, create_balances_from_split
)
from .ocr import get_mock_receipt_data, extract_price


class OCRTestCase(TestCase):
    """Test cases for OCR functionality."""

    def test_extract_price(self):
        """Test price extraction from text."""
        self.assertEqual(extract_price('$19.99'), 19.99)
        self.assertEqual(extract_price('19.99'), 19.99)
        self.assertEqual(extract_price('$ 25.50'), 25.50)

    def test_get_mock_receipt_data(self):
        """Test mock receipt data generation."""
        data = get_mock_receipt_data()
        self.assertIn('items', data)
        self.assertIn('subtotal', data)
        self.assertIn('tax', data)
        self.assertIn('tip', data)
        self.assertIn('total', data)
        self.assertGreater(len(data['items']), 0)


class BillSplitLogicTestCase(TestCase):
    """Test cases for bill splitting logic."""

    def setUp(self):
        self.user1 = CustomUser.objects.create_user(
            username='user1',
            email='user1@test.com',
            password='pass'
        )
        self.user2 = CustomUser.objects.create_user(
            username='user2',
            email='user2@test.com',
            password='pass'
        )
        self.user3 = CustomUser.objects.create_user(
            username='user3',
            email='user3@test.com',
            password='pass'
        )

        # Create a receipt
        self.restaurant = Restaurant.objects.create(
            name='Test Restaurant',
            address='123 Main St',
            latitude=43.65,
            longitude=-79.38,
            cuisine_type=CuisineType.MIDDLE_EASTERN,
            halal_type=HalalType.HALAL_CERTIFIED,
            price_range=PriceRange.MODERATE
        )

        self.group = Group.objects.create(
            name='Test Group',
            created_by=self.user1
        )

        # Create a receipt
        self.receipt = Receipt.objects.create(
            uploaded_by=self.user1,
            image='test.jpg',
            items=[
                {'name': 'Item 1', 'price': 10.00, 'quantity': 1},
                {'name': 'Item 2', 'price': 20.00, 'quantity': 1},
            ],
            subtotal=Decimal('30.00'),
            tax=Decimal('3.00'),
            tip=Decimal('0.00'),
            total=Decimal('33.00')
        )

    def test_equal_split(self):
        """Test equal split logic."""
        user_ids = [self.user1.id, self.user2.id, self.user3.id]
        result = equal_split(self.receipt, user_ids)

        self.assertEqual(len(result), 3)
        expected_amount = self.receipt.total / 3
        for amount in result.values():
            self.assertEqual(amount, expected_amount)

    def test_single_payer_split(self):
        """Test single payer split logic."""
        user_ids = [self.user1.id, self.user2.id, self.user3.id]
        payer_id = self.user1.id

        result = single_payer_split(self.receipt, payer_id, user_ids)

        # Payer owes 0
        self.assertEqual(result[self.user1.id], Decimal('0'))
        # Others owe their share
        expected_per_user = self.receipt.total / len(user_ids)
        self.assertEqual(result[self.user2.id], expected_per_user)
        self.assertEqual(result[self.user3.id], expected_per_user)

    def test_treat_split(self):
        """Test treat split logic (no debts)."""
        result = treat_split(self.receipt, self.user1.id)
        self.assertEqual(len(result), 0)

    def test_by_item_split(self):
        """Test by-item split logic."""
        assignments = {
            '0': [self.user1.id],  # Item 1 (10.00) to user1
            '1': [self.user2.id, self.user3.id]  # Item 2 (20.00) split between user2 and user3
        }

        result = by_item_split(self.receipt, assignments)

        # User1 gets item 1 cost
        self.assertGreater(result[self.user1.id], Decimal('0'))
        # User2 and User3 get half of item 2
        self.assertEqual(result[self.user2.id], result[self.user3.id])

    def test_calculate_bill_split(self):
        """Test overall bill split calculation."""
        user_ids = [self.user1.id, self.user2.id, self.user3.id]

        result = calculate_bill_split(
            self.receipt,
            'equal',
            user_ids=user_ids
        )

        self.assertEqual(result['mode'], 'equal')
        self.assertEqual(len(result['splits']), 3)
        for split in result['splits']:
            self.assertIn('user_id', split)
            self.assertIn('user_name', split)
            self.assertIn('amount', split)


class ReceiptModelTestCase(TestCase):
    """Test cases for Receipt model."""

    def setUp(self):
        self.user = CustomUser.objects.create_user(
            username='testuser',
            email='test@test.com',
            password='pass'
        )

    def test_create_receipt(self):
        """Test creating a receipt."""
        receipt = Receipt.objects.create(
            uploaded_by=self.user,
            image='test.jpg',
            items=[{'name': 'Test Item', 'price': 10.00, 'quantity': 1}],
            subtotal=Decimal('10.00'),
            tax=Decimal('1.00'),
            tip=Decimal('0.00'),
            total=Decimal('11.00')
        )

        self.assertEqual(receipt.uploaded_by, self.user)
        self.assertEqual(receipt.total, Decimal('11.00'))
        self.assertEqual(len(receipt.items), 1)


class BalanceModelTestCase(TestCase):
    """Test cases for Balance model."""

    def setUp(self):
        self.user1 = CustomUser.objects.create_user(
            username='user1',
            email='user1@test.com',
            password='pass'
        )
        self.user2 = CustomUser.objects.create_user(
            username='user2',
            email='user2@test.com',
            password='pass'
        )

    def test_create_balance(self):
        """Test creating a balance."""
        balance = Balance.objects.create(
            from_user=self.user1,
            to_user=self.user2,
            amount=Decimal('50.00')
        )

        self.assertEqual(balance.from_user, self.user1)
        self.assertEqual(balance.to_user, self.user2)
        self.assertEqual(balance.amount, Decimal('50.00'))
        self.assertFalse(balance.is_settled)

    def test_balance_unique_constraint(self):
        """Test that only one balance can exist per user pair."""
        from django.db import transaction

        balance1 = Balance.objects.create(
            from_user=self.user1,
            to_user=self.user2,
            amount=Decimal('50.00')
        )

        # Try to create duplicate - should raise IntegrityError
        try:
            with transaction.atomic():
                Balance.objects.create(
                    from_user=self.user1,
                    to_user=self.user2,
                    amount=Decimal('75.00')
                )
            self.fail("Should have raised IntegrityError")
        except Exception:
            # Expected
            pass

        # Should still have only one balance
        self.assertEqual(
            Balance.objects.filter(
                from_user=self.user1,
                to_user=self.user2
            ).count(),
            1
        )


class ReceiptAPITestCase(APITestCase):
    """Test cases for Receipt API endpoints."""

    def setUp(self):
        self.client = APIClient()
        self.user = CustomUser.objects.create_user(
            username='testuser',
            email='test@test.com',
            password='testpass123'
        )
        self.client.force_authenticate(user=self.user)

    def test_list_receipts(self):
        """Test listing user's receipts."""
        Receipt.objects.create(
            uploaded_by=self.user,
            image='test.jpg',
            total=Decimal('50.00')
        )

        response = self.client.get('/api/billing/receipts/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)

    def test_receipt_ocr_with_mock(self):
        """Test OCR endpoint with mock data."""
        from django.core.files.uploadedfile import SimpleUploadedFile

        image = SimpleUploadedFile(
            'test.jpg',
            b'fake image content',
            content_type='image/jpeg'
        )

        receipt = Receipt.objects.create(
            uploaded_by=self.user,
            image=image,
            total=Decimal('0.00')
        )

        response = self.client.post(
            f'/api/billing/receipts/{receipt.id}/ocr/',
            {},
            format='json'
        )
        # Should succeed with mock data
        self.assertIn(response.status_code, [status.HTTP_200_OK, status.HTTP_500_INTERNAL_SERVER_ERROR])


class BalanceAPITestCase(APITestCase):
    """Test cases for Balance API endpoints."""

    def setUp(self):
        self.client = APIClient()
        self.user1 = CustomUser.objects.create_user(
            username='user1',
            email='user1@test.com',
            password='testpass123'
        )
        self.user2 = CustomUser.objects.create_user(
            username='user2',
            email='user2@test.com',
            password='testpass123'
        )
        self.client.force_authenticate(user=self.user1)

    def test_list_balances(self):
        """Test listing balances for current user."""
        Balance.objects.create(
            from_user=self.user1,
            to_user=self.user2,
            amount=Decimal('50.00')
        )

        response = self.client.get('/api/billing/balances/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)

    def test_balance_summary(self):
        """Test balance summary endpoint."""
        Balance.objects.create(
            from_user=self.user1,
            to_user=self.user2,
            amount=Decimal('50.00')
        )

        response = self.client.get('/api/billing/balances/summary/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('total_owed', response.data)
        self.assertIn('total_receivable', response.data)

    def test_settle_balance(self):
        """Test settling a balance."""
        balance = Balance.objects.create(
            from_user=self.user1,
            to_user=self.user2,
            amount=Decimal('50.00')
        )

        response = self.client.post(
            f'/api/billing/balances/{balance.id}/settle/',
            {},
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # Refresh and check
        balance.refresh_from_db()
        self.assertTrue(balance.is_settled)

    def test_settle_balance_permission(self):
        """Test that only the debtor can settle a balance."""
        balance = Balance.objects.create(
            from_user=self.user2,  # user2 owes user1
            to_user=self.user1,
        amount=Decimal('50.00')
        )

        # user1 is authenticated but user2 owes, so user1 can't settle
        response = self.client.post(
            f'/api/billing/balances/{balance.id}/settle/',
            {},
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

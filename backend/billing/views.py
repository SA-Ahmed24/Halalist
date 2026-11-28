from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from decimal import Decimal

from .models import Receipt, BillSplit, Balance
from .serializers import (
    ReceiptSerializer, ReceiptCreateSerializer, ReceiptOCRSerializer,
    BillSplitSerializer, BillSplitCreateSerializer,
    BalanceSerializer, BalanceSettleSerializer
)
from .ocr import process_receipt_with_google_vision, get_mock_receipt_data
from .split import calculate_bill_split, create_balances_from_split


class ReceiptViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing receipts.

    Endpoints:
    - POST /api/billing/receipts/ - Upload receipt image
    - GET /api/billing/receipts/ - List my receipts
    - GET /api/billing/receipts/{id}/ - Get receipt detail
    - PATCH /api/billing/receipts/{id}/ - Update/correct receipt data
    - DELETE /api/billing/receipts/{id}/ - Delete receipt
    - POST /api/billing/receipts/{id}/ocr/ - Trigger OCR processing
    - POST /api/billing/receipts/{id}/split/ - Create bill split
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Only show receipts uploaded by current user."""
        return Receipt.objects.filter(uploaded_by=self.request.user).select_related(
            'outing', 'uploaded_by'
        )

    def get_serializer_class(self):
        if self.action == 'create':
            return ReceiptCreateSerializer
        return ReceiptSerializer

    def perform_create(self, serializer):
        """Create receipt with current user as uploader."""
        serializer.save(uploaded_by=self.request.user)

    @action(detail=True, methods=['post'])
    def ocr(self, request, pk=None):
        """
        Trigger OCR processing on receipt image.

        Returns the extracted OCR data (items, totals, raw text).
        """
        receipt = self.get_object()

        if not receipt.image:
            return Response(
                {"error": "Receipt has no image"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # Get image path
            image_path = receipt.image.path

            # Process with OCR
            ocr_data = process_receipt_with_google_vision(image_path)

            # Update receipt with OCR data
            receipt.items = ocr_data.get('items', [])
            receipt.subtotal = ocr_data.get('subtotal', Decimal('0'))
            receipt.tax = ocr_data.get('tax', Decimal('0'))
            receipt.tip = ocr_data.get('tip', Decimal('0'))
            receipt.total = ocr_data.get('total', Decimal('0'))
            receipt.ocr_raw = ocr_data.get('ocr_raw', '')
            receipt.save()

            return Response(
                ReceiptOCRSerializer(ocr_data).data,
                status=status.HTTP_200_OK
            )

        except Exception as e:
            return Response(
                {"error": f"OCR processing failed: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['post'])
    def split(self, request, pk=None):
        """
        Create a bill split for this receipt.

        Request body:
        {
            "mode": "equal" | "by_item" | "single_payer" | "treat",
            "user_ids": [1, 2, 3],
            "payer_id": 1 (optional, for single_payer mode),
            "assignments": {"0": [1, 2], "1": [2, 3]} (optional, for by_item mode)
        }
        """
        receipt = self.get_object()

        serializer = BillSplitCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        try:
            mode = serializer.validated_data['mode']
            user_ids = serializer.validated_data.get('user_ids', [])
            payer_id = serializer.validated_data.get('payer_id')
            assignments = serializer.validated_data.get('assignments', {})

            # Calculate split
            split_result = calculate_bill_split(
                receipt,
                mode,
                user_ids=user_ids,
                payer_id=payer_id,
                assignments=assignments
            )

            # Create BillSplit object
            bill_split, created = BillSplit.objects.update_or_create(
                receipt=receipt,
                defaults={
                    'mode': mode,
                    'splits': split_result['splits'],
                    'payer_id': payer_id
                }
            )

            # Create Balance objects
            create_balances_from_split(bill_split, payer_id)

            return Response(
                BillSplitSerializer(bill_split).data,
                status=status.HTTP_201_CREATED
            )

        except Exception as e:
            return Response(
                {"error": f"Bill split failed: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST
            )


class BalanceViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for viewing and settling balances.

    Endpoints:
    - GET /api/billing/balances/ - Get my balances (who I owe, who owes me)
    - GET /api/billing/balances/{id}/ - Get balance detail
    - POST /api/billing/balances/{id}/settle/ - Mark balance as settled
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = BalanceSerializer

    def get_queryset(self):
        """Get balances where user owes or is owed money."""
        from django.db.models import Q
        return Balance.objects.filter(
            Q(from_user=self.request.user) | Q(to_user=self.request.user)
        ).select_related('from_user', 'to_user', 'bill_split')

    @action(detail=True, methods=['post'])
    def settle(self, request, pk=None):
        """
        Mark a balance as settled.

        Only the user who owes money can settle the balance.
        """
        balance = self.get_object()

        # Only the person who owes can settle
        if balance.from_user != request.user:
            return Response(
                {"error": "Only the person who owes can settle this balance"},
                status=status.HTTP_403_FORBIDDEN
            )

        if balance.is_settled:
            return Response(
                {"error": "Balance is already settled"},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = BalanceSettleSerializer(data=request.data)
        if serializer.is_valid():
            balance.is_settled = True
            balance.settled_at = serializer.validated_data.get(
                'settled_at',
                None
            )
            balance.save()

            return Response(
                BalanceSerializer(balance).data,
                status=status.HTTP_200_OK
            )

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """
        Get balance summary for current user.

        Returns:
        {
            "total_owed": float,
            "total_receivable": float,
            "balances_owed": [...],
            "balances_receivable": [...]
        }
        """
        from django.db.models import Sum

        balances_owed = Balance.objects.filter(
            from_user=request.user,
            is_settled=False
        )
        balances_receivable = Balance.objects.filter(
            to_user=request.user,
            is_settled=False
        )

        total_owed = balances_owed.aggregate(
            total=Sum('amount')
        )['total'] or Decimal('0')
        total_receivable = balances_receivable.aggregate(
            total=Sum('amount')
        )['total'] or Decimal('0')

        return Response({
            'total_owed': float(total_owed),
            'total_receivable': float(total_receivable),
            'balances_owed': BalanceSerializer(
                balances_owed,
                many=True,
                context={'request': request}
            ).data,
            'balances_receivable': BalanceSerializer(
                balances_receivable,
                many=True,
                context={'request': request}
            ).data
        })

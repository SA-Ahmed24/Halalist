from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.db.models import Q, Sum, F
from decimal import Decimal

from .models import Receipt, BillSplit, BillItem, Payment
from groups.models import Outing, OutingAttendee
from .serializers import (
    ReceiptSerializer,
    BillSplitSerializer,
    BillItemSerializer,
    PaymentSerializer,
    BalanceSerializer,
)

User = get_user_model()


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_receipt(request):
    """
    POST /api/expenses/receipts/
    Upload receipt image for an outing. Requires outing_id and image file.
    Creates Receipt and stores image (OCR placeholder for now).
    """
    outing_id = request.data.get('outing_id')

    if not outing_id:
        return Response(
            {'error': 'outing_id is required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if 'image' not in request.FILES:
        return Response(
            {'error': 'image file is required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        outing = Outing.objects.get(id=outing_id)
    except Outing.DoesNotExist:
        return Response(
            {'error': 'Outing not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is member of the group
    if not outing.group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    # Delete existing receipt if any
    Receipt.objects.filter(outing=outing).delete()

    # Create receipt with placeholder OCR (empty items for now)
    receipt = Receipt.objects.create(
        outing=outing,
        uploaded_by=request.user,
        image=request.FILES['image'],
        raw_text='',
        items=[],
        subtotal=Decimal('0.00'),
        tax=Decimal('0.00'),
        tip=None,
        total=Decimal('0.00'),
        ocr_confidence=0.0
    )

    serializer = ReceiptSerializer(receipt, context={'request': request})
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_receipt(request):
    """
    GET /api/expenses/receipts/?outing_id=<id>
    Get receipt for an outing.
    """
    outing_id = request.query_params.get('outing_id')

    if not outing_id:
        return Response(
            {'error': 'outing_id query parameter is required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        outing = Outing.objects.get(id=outing_id)
    except Outing.DoesNotExist:
        return Response(
            {'error': 'Outing not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is member of the group
    if not outing.group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        receipt = Receipt.objects.get(outing=outing)
    except Receipt.DoesNotExist:
        return Response(
            {'error': 'Receipt not found for this outing'},
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = ReceiptSerializer(receipt, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_receipt_items(request, pk):
    """
    PUT /api/expenses/receipts/<id>/update/
    Update receipt items, subtotal, tax, tip, total. Allows manual editing.
    """
    try:
        receipt = Receipt.objects.get(id=pk)
    except Receipt.DoesNotExist:
        return Response(
            {'error': 'Receipt not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is member of the group
    if not receipt.outing.group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    # Update fields if provided
    if 'items' in request.data:
        receipt.items = request.data['items']
    if 'subtotal' in request.data:
        receipt.subtotal = Decimal(str(request.data['subtotal']))
    if 'tax' in request.data:
        receipt.tax = Decimal(str(request.data['tax']))
    if 'tip' in request.data:
        receipt.tip = Decimal(str(request.data['tip'])) if request.data['tip'] else None
    if 'total' in request.data:
        receipt.total = Decimal(str(request.data['total']))

    receipt.save()

    serializer = ReceiptSerializer(receipt, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_bill_split(request):
    """
    POST /api/expenses/bills/
    Create bill split for an outing. Auto-generates Payment records based on split mode.

    Required fields:
    - outing_id
    - split_mode: 'equal', 'by_item', 'single_payer', 'treat'
    - payer_id
    - total_amount

    Optional:
    - receipt_id
    - items (for by_item mode): [{'name': '', 'price': 0, 'assigned_to_id': 1}, ...]
    """
    outing_id = request.data.get('outing_id')
    split_mode = request.data.get('split_mode')
    payer_id = request.data.get('payer_id')
    total_amount = request.data.get('total_amount')
    receipt_id = request.data.get('receipt_id')
    items = request.data.get('items', [])

    # Validation
    if not all([outing_id, split_mode, payer_id, total_amount]):
        return Response(
            {'error': 'outing_id, split_mode, payer_id, and total_amount are required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if split_mode not in ['equal', 'by_item', 'single_payer', 'treat']:
        return Response(
            {'error': 'Invalid split_mode'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        outing = Outing.objects.get(id=outing_id)
    except Outing.DoesNotExist:
        return Response(
            {'error': 'Outing not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is member of the group
    if not outing.group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        payer = User.objects.get(id=payer_id)
    except User.DoesNotExist:
        return Response(
            {'error': 'Payer user not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    receipt = None
    if receipt_id:
        try:
            receipt = Receipt.objects.get(id=receipt_id)
        except Receipt.DoesNotExist:
            pass

    # Delete existing bill split if any
    BillSplit.objects.filter(outing=outing).delete()

    # Create bill split
    total_amount_decimal = Decimal(str(total_amount))
    bill_split = BillSplit.objects.create(
        outing=outing,
        receipt=receipt,
        split_mode=split_mode,
        payer=payer,
        total_amount=total_amount_decimal,
        created_by=request.user
    )

    # Get all attendees
    attendees = OutingAttendee.objects.filter(outing=outing).values_list('user_id', flat=True)
    attendee_users = User.objects.filter(id__in=attendees)

    # Auto-generate Payment records based on split mode
    if split_mode == 'equal':
        # Divide total equally among all attendees, each non-payer owes payer
        non_payers = attendee_users.exclude(id=payer.id)
        if non_payers.exists():
            amount_per_person = total_amount_decimal / len(non_payers)
            for user in non_payers:
                Payment.objects.create(
                    bill_split=bill_split,
                    from_user=user,
                    to_user=payer,
                    amount=amount_per_person,
                    is_settled=False
                )

    elif split_mode == 'by_item':
        # Create BillItems and Payment based on item assignments
        item_to_user = {}  # Track total amount per user

        for item_data in items:
            assigned_to_id = item_data.get('assigned_to_id')
            price = Decimal(str(item_data.get('price', 0)))

            try:
                assigned_user = User.objects.get(id=assigned_to_id)
            except User.DoesNotExist:
                continue

            # Create BillItem
            BillItem.objects.create(
                bill_split=bill_split,
                name=item_data.get('name', 'Item'),
                price=price,
                assigned_to=assigned_user
            )

            # Track total per user
            item_to_user[assigned_to_id] = item_to_user.get(assigned_to_id, Decimal('0')) + price

        # Create Payment for each user who doesn't match the payer
        for user_id, amount in item_to_user.items():
            if user_id != payer.id:
                try:
                    user = User.objects.get(id=user_id)
                    Payment.objects.create(
                        bill_split=bill_split,
                        from_user=user,
                        to_user=payer,
                        amount=amount,
                        is_settled=False
                    )
                except User.DoesNotExist:
                    pass

    elif split_mode == 'single_payer':
        # One person pays, all others owe them equally
        non_payers = attendee_users.exclude(id=payer.id)
        if non_payers.exists():
            amount_per_person = total_amount_decimal / len(non_payers)
            for user in non_payers:
                Payment.objects.create(
                    bill_split=bill_split,
                    from_user=user,
                    to_user=payer,
                    amount=amount_per_person,
                    is_settled=False
                )

    # 'treat' mode: no payments created (gift)

    serializer = BillSplitSerializer(bill_split, context={'request': request})
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_bill(request, pk):
    """
    GET /api/expenses/bills/<id>/
    Get bill split with items and payments.
    """
    try:
        bill_split = BillSplit.objects.get(id=pk)
    except BillSplit.DoesNotExist:
        return Response(
            {'error': 'Bill split not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is member of the group
    if not bill_split.outing.group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    serializer = BillSplitSerializer(bill_split, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_bill(request, pk):
    """
    PUT /api/expenses/bills/<id>/update/
    Update bill split mode (recalculates payments).
    """
    try:
        bill_split = BillSplit.objects.get(id=pk)
    except BillSplit.DoesNotExist:
        return Response(
            {'error': 'Bill split not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is member of the group
    if not bill_split.outing.group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    new_split_mode = request.data.get('split_mode')
    if not new_split_mode:
        return Response(
            {'error': 'split_mode is required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if new_split_mode not in ['equal', 'by_item', 'single_payer', 'treat']:
        return Response(
            {'error': 'Invalid split_mode'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Delete existing payments and recreate based on new mode
    Payment.objects.filter(bill_split=bill_split).delete()

    bill_split.split_mode = new_split_mode
    bill_split.save()

    # Get all attendees
    attendees = OutingAttendee.objects.filter(outing=bill_split.outing).values_list('user_id', flat=True)
    attendee_users = User.objects.filter(id__in=attendees)

    # Recreate payments based on new mode
    if new_split_mode == 'equal':
        non_payers = attendee_users.exclude(id=bill_split.payer.id)
        if non_payers.exists():
            amount_per_person = bill_split.total_amount / len(non_payers)
            for user in non_payers:
                Payment.objects.create(
                    bill_split=bill_split,
                    from_user=user,
                    to_user=bill_split.payer,
                    amount=amount_per_person,
                    is_settled=False
                )

    elif new_split_mode == 'by_item':
        # Use existing BillItems if available
        bill_items = BillItem.objects.filter(bill_split=bill_split)
        item_to_user = {}

        for item in bill_items:
            if item.assigned_to.id not in item_to_user:
                item_to_user[item.assigned_to.id] = Decimal('0')
            item_to_user[item.assigned_to.id] += item.price

        for user_id, amount in item_to_user.items():
            if user_id != bill_split.payer.id:
                try:
                    user = User.objects.get(id=user_id)
                    Payment.objects.create(
                        bill_split=bill_split,
                        from_user=user,
                        to_user=bill_split.payer,
                        amount=amount,
                        is_settled=False
                    )
                except User.DoesNotExist:
                    pass

    elif new_split_mode == 'single_payer':
        non_payers = attendee_users.exclude(id=bill_split.payer.id)
        if non_payers.exists():
            amount_per_person = bill_split.total_amount / len(non_payers)
            for user in non_payers:
                Payment.objects.create(
                    bill_split=bill_split,
                    from_user=user,
                    to_user=bill_split.payer,
                    amount=amount_per_person,
                    is_settled=False
                )

    serializer = BillSplitSerializer(bill_split, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def settle_payment(request, pk):
    """
    POST /api/expenses/payments/<id>/settle/
    Mark payment as settled with current timestamp.
    """
    try:
        payment = Payment.objects.get(id=pk)
    except Payment.DoesNotExist:
        return Response(
            {'error': 'Payment not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is member of the group
    if not payment.bill_split.outing.group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    # Allow payer or receiver to settle
    if request.user.id not in [payment.from_user.id, payment.to_user.id]:
        return Response(
            {'error': 'You do not have permission to settle this payment'},
            status=status.HTTP_403_FORBIDDEN
        )

    payment.is_settled = True
    payment.settled_at = timezone.now()
    payment.save()

    serializer = PaymentSerializer(payment, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_balances(request):
    """
    GET /api/expenses/balances/
    Get all unsettled balances for current user, aggregated by user pair.
    Returns balances with 'owe' or 'owed' direction.
    """
    # Get all unsettled payments where user is involved
    owed_to_me = Payment.objects.filter(
        to_user=request.user,
        is_settled=False
    ).select_related('from_user')

    owed_by_me = Payment.objects.filter(
        from_user=request.user,
        is_settled=False
    ).select_related('to_user')

    # Aggregate balances by user
    balance_map = {}  # {user_id: {'user': User, 'owe': Decimal, 'owed': Decimal}}

    for payment in owed_to_me:
        user_id = payment.from_user.id
        if user_id not in balance_map:
            balance_map[user_id] = {
                'user': payment.from_user,
                'owe': Decimal('0'),
                'owed': Decimal('0')
            }
        balance_map[user_id]['owed'] += payment.amount

    for payment in owed_by_me:
        user_id = payment.to_user.id
        if user_id not in balance_map:
            balance_map[user_id] = {
                'user': payment.to_user,
                'owe': Decimal('0'),
                'owed': Decimal('0')
            }
        balance_map[user_id]['owe'] += payment.amount

    # Convert to list of balance objects
    balances = []
    for user_id, balance_data in balance_map.items():
        net_owe = balance_data['owe'] - balance_data['owed']

        if net_owe > 0:
            balances.append({
                'user': balance_data['user'],
                'amount': net_owe,
                'direction': 'owe'
            })
        elif net_owe < 0:
            balances.append({
                'user': balance_data['user'],
                'amount': abs(net_owe),
                'direction': 'owed'
            })

    serializer = BalanceSerializer(balances, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_balance_with_user(request, user_id):
    """
    GET /api/expenses/balances/<user_id>/
    Get detailed balance history between current user and specified user.
    """
    try:
        other_user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response(
            {'error': 'User not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Get all unsettled payments between the two users
    payments_between = Payment.objects.filter(
        Q(from_user=request.user, to_user=other_user) |
        Q(from_user=other_user, to_user=request.user),
        is_settled=False
    ).select_related('bill_split', 'from_user', 'to_user')

    # Calculate net balance
    owe_total = Decimal('0')
    owed_total = Decimal('0')

    for payment in payments_between:
        if payment.from_user.id == request.user.id:
            owe_total += payment.amount
        else:
            owed_total += payment.amount

    net_balance = owe_total - owed_total

    return Response({
        'other_user': {
            'id': other_user.id,
            'email': other_user.email,
            'first_name': other_user.first_name,
            'last_name': other_user.last_name,
        },
        'owe': str(owe_total),
        'owed': str(owed_total),
        'net_balance': str(net_balance),
        'direction': 'owe' if net_balance > 0 else ('owed' if net_balance < 0 else 'even'),
        'payments': PaymentSerializer(payments_between, many=True).data
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_payment_history(request):
    """
    GET /api/expenses/history/
    Get all payments for current user (both owed and received), including settled.
    """
    # Get all payments where user is sender or receiver
    payments = Payment.objects.filter(
        Q(from_user=request.user) | Q(to_user=request.user)
    ).select_related('bill_split', 'from_user', 'to_user').order_by('-created_at')

    serializer = PaymentSerializer(payments, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)

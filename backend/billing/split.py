"""
Bill splitting logic for various split modes.

Supports: equal split, by-item split, single payer, and treat/gift modes.
"""
from decimal import Decimal
from typing import Dict, List, Any
from .models import Receipt, Balance
from accounts.models import CustomUser


def equal_split(receipt: Receipt, user_ids: List[int]) -> Dict[int, Decimal]:
    """
    Split the bill equally among all users.

    Args:
        receipt: Receipt object
        user_ids: List of user IDs to split among

    Returns:
        dict: {user_id: amount_owed}
    """
    if not user_ids:
        return {}

    amount_per_user = receipt.total / len(user_ids)
    return {user_id: amount_per_user for user_id in user_ids}


def by_item_split(
    receipt: Receipt,
    assignments: Dict[str, List[int]]
) -> Dict[int, Decimal]:
    """
    Split bill by item assignment.

    Users are assigned specific items they ordered.

    Args:
        receipt: Receipt object
        assignments: {item_index: [user_ids]} mapping items to users

    Returns:
        dict: {user_id: total_amount_owed}
    """
    user_totals = {}
    items = receipt.items or []

    # Initialize user totals
    for user_ids in assignments.values():
        for user_id in user_ids:
            if user_id not in user_totals:
                user_totals[user_id] = Decimal('0')

    # Assign items to users
    for item_index_str, user_ids in assignments.items():
        try:
            item_index = int(item_index_str)
            if 0 <= item_index < len(items):
                item = items[item_index]
                item_price = Decimal(str(item.get('price', 0)))
                quantity = item.get('quantity', 1)
                item_total = item_price * quantity

                # Distribute among assigned users
                if user_ids:
                    amount_per_user = item_total / len(user_ids)
                    for user_id in user_ids:
                        user_totals[user_id] += amount_per_user
        except (ValueError, IndexError):
            continue

    # Add proportional tax and tip
    if items:
        items_subtotal = Decimal(str(sum(
            item.get('price', 0) * item.get('quantity', 1) for item in items
        )))

        if items_subtotal > 0:
            tax_portion = receipt.tax * (items_subtotal / receipt.subtotal) if receipt.subtotal else Decimal('0')
            tip_portion = receipt.tip * (items_subtotal / receipt.subtotal) if receipt.subtotal else Decimal('0')
            total_extra = tax_portion + tip_portion
            extra_per_user = total_extra / len(user_totals) if user_totals else Decimal('0')

            for user_id in user_totals:
                user_totals[user_id] += extra_per_user

    return user_totals


def single_payer_split(
    receipt: Receipt,
    payer_id: int,
    user_ids: List[int]
) -> Dict[int, Decimal]:
    """
    One person paid for everyone; others owe their share to payer.

    Args:
        receipt: Receipt object
        payer_id: User ID of the person who paid
        user_ids: List of all user IDs who should split the bill

    Returns:
        dict: {user_id: amount_owed_by_that_user} (payer's entry will be 0)
    """
    if not user_ids or payer_id not in user_ids:
        return {}

    # Total per non-payer user
    amount_per_user = receipt.total / len(user_ids)

    result = {}
    for user_id in user_ids:
        if user_id == payer_id:
            result[user_id] = Decimal('0')  # Payer doesn't owe
        else:
            result[user_id] = amount_per_user

    return result


def treat_split(receipt: Receipt, payer_id: int) -> Dict[int, Decimal]:
    """
    One person treats (pays for) everyone; no debts created.

    Args:
        receipt: Receipt object
        payer_id: User ID of the person treating

    Returns:
        dict: Empty dict (no debts)
    """
    return {}


def calculate_bill_split(
    receipt: Receipt,
    mode: str,
    user_ids: List[int] = None,
    payer_id: int = None,
    assignments: Dict = None
) -> Dict[str, Any]:
    """
    Calculate bill split based on mode.

    Args:
        receipt: Receipt object
        mode: One of 'equal', 'by_item', 'single_payer', 'treat'
        user_ids: List of user IDs involved in split
        payer_id: For single_payer mode, the user who paid
        assignments: For by_item mode, {item_index: [user_ids]}

    Returns:
        dict: {
            'mode': str,
            'splits': [{'user_id': int, 'user_name': str, 'amount': Decimal}],
            'payer_id': int or None
        }
    """
    if not user_ids:
        user_ids = []

    # Calculate split based on mode
    if mode == 'equal':
        user_amounts = equal_split(receipt, user_ids)
    elif mode == 'by_item':
        user_amounts = by_item_split(receipt, assignments or {})
    elif mode == 'single_payer':
        user_amounts = single_payer_split(receipt, payer_id, user_ids)
    elif mode == 'treat':
        user_amounts = treat_split(receipt, payer_id)
    else:
        raise ValueError(f"Invalid split mode: {mode}")

    # Format result with user names
    splits = []
    for user_id, amount in user_amounts.items():
        try:
            user = CustomUser.objects.get(id=user_id)
            splits.append({
                'user_id': user_id,
                'user_name': user.email,
                'amount': float(amount),
                'items': []  # Will be filled in for by_item splits
            })
        except CustomUser.DoesNotExist:
            continue

    return {
        'mode': mode,
        'splits': splits,
        'payer_id': payer_id
    }


def create_balances_from_split(
    bill_split,
    payer_id: int = None
) -> List[Balance]:
    """
    Create Balance objects from bill split.

    If there's a single payer, everyone else owes them.
    Otherwise, we don't automatically create balances (users settle manually).

    Args:
        bill_split: BillSplit object
        payer_id: Optional single payer user ID

    Returns:
        list: List of created Balance objects
    """
    balances = []

    if bill_split.mode == 'single_payer' and payer_id:
        # Everyone owes the payer
        for split in bill_split.splits:
            if split['user_id'] != payer_id and split['amount'] > 0:
                from_user = CustomUser.objects.get(id=split['user_id'])
                to_user = CustomUser.objects.get(id=payer_id)

                # Create or update balance
                balance, created = Balance.objects.update_or_create(
                    from_user=from_user,
                    to_user=to_user,
                    defaults={
                        'amount': Decimal(str(split['amount'])),
                        'bill_split': bill_split,
                        'is_settled': False
                    }
                )
                balances.append(balance)

    elif bill_split.mode == 'equal':
        # In equal split, typically one person pays (uploaded receipt)
        # Others owe them equally
        receipt = bill_split.receipt
        payer = receipt.uploaded_by

        for split in bill_split.splits:
            if split['user_id'] != payer.id and split['amount'] > 0:
                from_user = CustomUser.objects.get(id=split['user_id'])

                balance, created = Balance.objects.update_or_create(
                    from_user=from_user,
                    to_user=payer,
                    defaults={
                        'amount': Decimal(str(split['amount'])),
                        'bill_split': bill_split,
                        'is_settled': False
                    }
                )
                balances.append(balance)

    return balances

from rest_framework import serializers
from decimal import Decimal
from .models import Receipt, BillSplit, Balance
from accounts.models import CustomUser


class UserBasicSerializer(serializers.ModelSerializer):
    """Basic user information."""
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'email', 'profile_photo']


class ReceiptSerializer(serializers.ModelSerializer):
    """Serializer for receipt with OCR data."""
    uploaded_by = UserBasicSerializer(read_only=True)

    class Meta:
        model = Receipt
        fields = [
            'id', 'outing', 'uploaded_by', 'image', 'items',
            'subtotal', 'tax', 'tip', 'total', 'ocr_raw',
            'is_verified', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'uploaded_by', 'ocr_raw', 'created_at', 'updated_at'
        ]


class ReceiptCreateSerializer(serializers.ModelSerializer):
    """Serializer for uploading a receipt image."""
    class Meta:
        model = Receipt
        fields = ['outing', 'image']


class ReceiptOCRSerializer(serializers.Serializer):
    """Serializer for OCR processing result."""
    items = serializers.ListField(
        child=serializers.DictField(),
        help_text="List of items extracted from OCR"
    )
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2)
    tax = serializers.DecimalField(max_digits=10, decimal_places=2)
    tip = serializers.DecimalField(max_digits=10, decimal_places=2)
    total = serializers.DecimalField(max_digits=10, decimal_places=2)
    ocr_raw = serializers.CharField()


class BillSplitUserSerializer(serializers.Serializer):
    """Serializer for a user's portion in a bill split."""
    user_id = serializers.IntegerField()
    user_name = serializers.CharField()
    amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    items = serializers.ListField(child=serializers.DictField(), required=False)


class BillSplitSerializer(serializers.ModelSerializer):
    """Serializer for bill split."""
    receipt = ReceiptSerializer(read_only=True)
    splits = serializers.JSONField()

    class Meta:
        model = BillSplit
        fields = ['id', 'receipt', 'mode', 'splits', 'payer_id', 'created_at']
        read_only_fields = ['id', 'created_at', 'receipt']


class BillSplitCreateSerializer(serializers.Serializer):
    """Serializer for creating a bill split."""
    mode = serializers.ChoiceField(
        choices=['equal', 'by_item', 'single_payer', 'treat']
    )
    user_ids = serializers.ListField(
        child=serializers.IntegerField(),
        help_text="List of user IDs to split the bill among"
    )
    payer_id = serializers.IntegerField(required=False, allow_null=True)
    assignments = serializers.DictField(required=False, default=dict)

    def validate_user_ids(self, value):
        """Validate that all user IDs exist."""
        from django.contrib.auth import get_user_model
        User = get_user_model()
        for user_id in value:
            if not User.objects.filter(id=user_id).exists():
                raise serializers.ValidationError(f"User {user_id} does not exist")
        return value

    def validate_payer_id(self, value):
        """Validate payer_id for single_payer mode."""
        if value is not None:
            from django.contrib.auth import get_user_model
            User = get_user_model()
            if not User.objects.filter(id=value).exists():
                raise serializers.ValidationError("Payer user does not exist")
        return value


class BalanceSerializer(serializers.ModelSerializer):
    """Serializer for balance information."""
    from_user = UserBasicSerializer(read_only=True)
    to_user = UserBasicSerializer(read_only=True)

    class Meta:
        model = Balance
        fields = [
            'id', 'from_user', 'to_user', 'amount',
            'is_settled', 'settled_at', 'created_at'
        ]
        read_only_fields = [
            'id', 'from_user', 'to_user', 'is_settled', 'settled_at', 'created_at'
        ]


class BalanceSettleSerializer(serializers.Serializer):
    """Serializer for settling a balance."""
    settled_at = serializers.DateTimeField(required=False)

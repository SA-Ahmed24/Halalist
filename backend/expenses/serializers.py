from rest_framework import serializers
from .models import Receipt, BillSplit, BillItem, Payment
from accounts.serializers import UserSerializer


class ReceiptItemSerializer(serializers.Serializer):
    name = serializers.CharField()
    price = serializers.DecimalField(max_digits=10, decimal_places=2)
    quantity = serializers.IntegerField(default=1)


class ReceiptSerializer(serializers.ModelSerializer):
    uploaded_by = UserSerializer(read_only=True)
    items = ReceiptItemSerializer(many=True, read_only=True)

    class Meta:
        model = Receipt
        fields = ['id', 'outing', 'uploaded_by', 'image', 'raw_text', 'items',
                  'subtotal', 'tax', 'tip', 'total', 'ocr_confidence', 'created_at']
        read_only_fields = ['id', 'uploaded_by', 'raw_text', 'items', 'subtotal',
                           'tax', 'total', 'ocr_confidence', 'created_at']


class BillItemSerializer(serializers.ModelSerializer):
    assigned_to = UserSerializer(read_only=True)
    assigned_to_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = BillItem
        fields = ['id', 'name', 'price', 'assigned_to', 'assigned_to_id']


class PaymentSerializer(serializers.ModelSerializer):
    from_user = UserSerializer(read_only=True)
    to_user = UserSerializer(read_only=True)

    class Meta:
        model = Payment
        fields = ['id', 'bill_split', 'from_user', 'to_user', 'amount',
                  'is_settled', 'settled_at', 'created_at']
        read_only_fields = ['id', 'from_user', 'to_user', 'created_at']


class BillSplitSerializer(serializers.ModelSerializer):
    payer = UserSerializer(read_only=True)
    created_by = UserSerializer(read_only=True)
    items = BillItemSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)

    class Meta:
        model = BillSplit
        fields = ['id', 'outing', 'receipt', 'split_mode', 'payer', 'total_amount',
                  'items', 'payments', 'created_by', 'created_at']
        read_only_fields = ['id', 'created_by', 'created_at']


class BalanceSerializer(serializers.Serializer):
    user = UserSerializer()
    amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    direction = serializers.ChoiceField(choices=['owe', 'owed'])

from django.contrib import admin
from .models import Receipt, BillSplit, BillItem, Payment


@admin.register(Receipt)
class ReceiptAdmin(admin.ModelAdmin):
    list_display = ['id', 'outing', 'uploaded_by', 'total', 'ocr_confidence', 'created_at']
    list_filter = ['created_at', 'ocr_confidence']
    search_fields = ['outing__title', 'uploaded_by__email']
    readonly_fields = ['raw_text', 'created_at']


@admin.register(BillSplit)
class BillSplitAdmin(admin.ModelAdmin):
    list_display = ['id', 'outing', 'split_mode', 'payer', 'total_amount', 'created_at']
    list_filter = ['split_mode', 'created_at']
    search_fields = ['outing__title', 'payer__email', 'created_by__email']
    readonly_fields = ['created_at']


@admin.register(BillItem)
class BillItemAdmin(admin.ModelAdmin):
    list_display = ['id', 'bill_split', 'name', 'price', 'assigned_to']
    list_filter = ['price']
    search_fields = ['name', 'assigned_to__email', 'bill_split__id']


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['id', 'from_user', 'to_user', 'amount', 'is_settled', 'created_at']
    list_filter = ['is_settled', 'created_at']
    search_fields = ['from_user__email', 'to_user__email']
    readonly_fields = ['created_at', 'settled_at']

from django.contrib import admin
from .models import Receipt, BillSplit, Balance


@admin.register(Receipt)
class ReceiptAdmin(admin.ModelAdmin):
    list_display = ['id', 'uploaded_by', 'total', 'is_verified', 'created_at']
    list_filter = ['is_verified', 'created_at']
    search_fields = ['uploaded_by__email', 'ocr_raw']
    readonly_fields = ['ocr_raw', 'created_at', 'updated_at']


@admin.register(BillSplit)
class BillSplitAdmin(admin.ModelAdmin):
    list_display = ['id', 'mode', 'receipt', 'payer_id', 'created_at']
    list_filter = ['mode', 'created_at']
    search_fields = ['receipt__id']


@admin.register(Balance)
class BalanceAdmin(admin.ModelAdmin):
    list_display = ['from_user', 'to_user', 'amount', 'is_settled', 'created_at']
    list_filter = ['is_settled', 'created_at']
    search_fields = ['from_user__email', 'to_user__email']
    readonly_fields = ['created_at']

from django.db import models
from django.conf import settings
from groups.models import Outing


class Receipt(models.Model):
    """
    Model for uploaded receipts with OCR data.
    """
    outing = models.ForeignKey(
        Outing,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='receipts'
    )
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='uploaded_receipts'
    )
    image = models.ImageField(upload_to='receipts/')
    items = models.JSONField(
        default=list,
        blank=True,
        help_text="List of items: [{name: str, price: float, quantity: int}]"
    )
    subtotal = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )
    tax = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )
    tip = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )
    total = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )
    ocr_raw = models.TextField(
        blank=True,
        help_text="Raw OCR output for debugging"
    )
    is_verified = models.BooleanField(
        default=False,
        help_text="User has confirmed items are correct"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Receipt uploaded by {self.uploaded_by.email} ({self.total})"


class BillSplit(models.Model):
    """
    Model for storing bill split configuration and results.
    """
    MODE_CHOICES = [
        ('equal', 'Equal Split'),
        ('by_item', 'By Item'),
        ('single_payer', 'Single Payer'),
        ('treat', 'Treat/Gift'),
    ]

    receipt = models.OneToOneField(
        Receipt,
        on_delete=models.CASCADE,
        related_name='bill_split'
    )
    mode = models.CharField(
        max_length=20,
        choices=MODE_CHOICES,
        help_text="Method for splitting the bill"
    )
    splits = models.JSONField(
        default=list,
        blank=True,
        help_text="List of splits: [{user_id, user_name, amount, items: []}]"
    )
    payer_id = models.IntegerField(
        null=True,
        blank=True,
        help_text="User ID of payer for single_payer mode"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"BillSplit for Receipt {self.receipt.id} ({self.mode})"


class Balance(models.Model):
    """
    Model for tracking money owed between users.
    """
    from_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='debts_owed'
    )
    to_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='debts_receivable'
    )
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Amount owed in dollars"
    )
    is_settled = models.BooleanField(default=False)
    bill_split = models.ForeignKey(
        BillSplit,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='balances'
    )
    settled_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        unique_together = ('from_user', 'to_user')  # Only one balance per user pair

    def __str__(self):
        return f"{self.from_user.email} owes ${self.amount} to {self.to_user.email}"

from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator

User = get_user_model()


class Receipt(models.Model):
    """Stores receipt image and OCR-extracted data for an outing."""
    outing = models.OneToOneField('groups.Outing', on_delete=models.CASCADE, related_name='receipt')
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='uploaded_receipts')
    image = models.ImageField(upload_to='receipts/')
    raw_text = models.TextField(blank=True, default='')
    items = models.JSONField(default=list, help_text='List of {name, price, quantity}')
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tip = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    ocr_confidence = models.FloatField(default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'receipts'
        ordering = ['-created_at']

    def __str__(self):
        return f"Receipt for Outing #{self.outing_id}"


class BillSplit(models.Model):
    """Defines how a bill is split among outing attendees."""
    SPLIT_MODE_CHOICES = [
        ('equal', 'Split Equally'),
        ('by_item', 'Split by Item'),
        ('single_payer', 'One Person Pays (Others Owe Back)'),
        ('treat', 'Treat (Gift, No Payback)'),
    ]
    outing = models.OneToOneField('groups.Outing', on_delete=models.CASCADE, related_name='bill_split')
    receipt = models.ForeignKey(Receipt, on_delete=models.SET_NULL, null=True, blank=True, related_name='bill_splits')
    split_mode = models.CharField(max_length=20, choices=SPLIT_MODE_CHOICES)
    payer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='bills_paid')
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='bills_created')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'bill_splits'
        ordering = ['-created_at']

    def __str__(self):
        return f"Bill Split ({self.split_mode}) for Outing #{self.outing_id}"


class BillItem(models.Model):
    """Individual item from receipt assigned to a specific user (for by_item split)."""
    bill_split = models.ForeignKey(BillSplit, on_delete=models.CASCADE, related_name='items')
    name = models.CharField(max_length=200)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    assigned_to = models.ForeignKey(User, on_delete=models.CASCADE, related_name='bill_items')

    class Meta:
        db_table = 'bill_items'

    def __str__(self):
        return f"{self.name} - ${self.price} → {self.assigned_to.email}"


class Payment(models.Model):
    """Tracks who owes whom and settlement status."""
    bill_split = models.ForeignKey(BillSplit, on_delete=models.CASCADE, related_name='payments')
    from_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='payments_owed')
    to_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='payments_received')
    amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0.01)])
    is_settled = models.BooleanField(default=False)
    settled_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'payments'
        ordering = ['-created_at']

    def __str__(self):
        status = "settled" if self.is_settled else "pending"
        return f"{self.from_user.email} → {self.to_user.email}: ${self.amount} ({status})"

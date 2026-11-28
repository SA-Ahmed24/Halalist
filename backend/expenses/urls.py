from django.urls import path
from . import views

urlpatterns = [
    path('receipts/', views.upload_receipt, name='upload-receipt'),
    path('receipts/<int:outing_id>/', views.get_receipt, name='get-receipt'),
    path('receipts/<int:pk>/update/', views.update_receipt_items, name='update-receipt'),
    path('bills/', views.create_bill_split, name='create-bill'),
    path('bills/<int:pk>/', views.get_bill, name='get-bill'),
    path('bills/<int:pk>/update/', views.update_bill, name='update-bill'),
    path('payments/<int:pk>/settle/', views.settle_payment, name='settle-payment'),
    path('balances/', views.get_balances, name='get-balances'),
    path('balances/<int:user_id>/', views.get_balance_with_user, name='get-balance-with-user'),
    path('history/', views.get_payment_history, name='payment-history'),
]

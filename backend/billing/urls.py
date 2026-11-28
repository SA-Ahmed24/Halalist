from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ReceiptViewSet, BalanceViewSet

router = DefaultRouter()
router.register(r'receipts', ReceiptViewSet, basename='receipt')
router.register(r'balances', BalanceViewSet, basename='balance')

urlpatterns = [
    path('', include(router.urls)),
]

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    FriendManagementViewSet, TasteCardViewSet, CravingViewSet,
    FlavorTrailView, TasteCompatibilityView
)

router = DefaultRouter()
router.register(r'friends', FriendManagementViewSet, basename='friend')
router.register(r'taste-cards', TasteCardViewSet, basename='taste-card')
router.register(r'cravings', CravingViewSet, basename='craving')

urlpatterns = [
    # Flavor trail and compatibility (simple ViewSets, not router-registered)
    path('flavor-trail/<int:pk>/', FlavorTrailView.as_view({'get': 'retrieve'}), name='flavor-trail'),
    path('compatibility/<int:pk>/', TasteCompatibilityView.as_view({'get': 'retrieve'}), name='compatibility'),

    # Router URLs
    path('', include(router.urls)),
]

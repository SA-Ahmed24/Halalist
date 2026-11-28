from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import GroupViewSet, OutingViewSet

router = DefaultRouter()
router.register(r'', GroupViewSet, basename='group')

outings_router = DefaultRouter()
outings_router.register(r'', OutingViewSet, basename='outing')

urlpatterns = [
    path('', include(router.urls)),
    path('<int:group_id>/outings/', include(outings_router.urls)),
]

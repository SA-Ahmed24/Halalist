from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'overview', views.DashboardOverviewViewSet, basename='overview')
router.register(r'dishes', views.DishPopularityViewSet, basename='dishes')
router.register(r'demographics', views.CustomerDemographicsViewSet, basename='demographics')
router.register(r'login', views.OwnerLoginViewSet, basename='login')

urlpatterns = [
    path('', include(router.urls)),
]

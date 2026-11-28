from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    RestaurantEventViewSet,
    AnalyticsDashboardView,
    RestaurantOverviewView,
    MetricsTimeSeriesView,
    DishPopularityView,
    DemographicsView,
    TrendAlertsView,
)

router = DefaultRouter()
router.register(r'events', RestaurantEventViewSet, basename='event')

urlpatterns = [
    # Event logging
    path('', include(router.urls)),

    # Dashboard and overview endpoints
    path('dashboard/', AnalyticsDashboardView.as_view(), name='analytics-dashboard'),
    path('restaurants/<int:restaurant_id>/overview/', RestaurantOverviewView.as_view(), name='restaurant-overview'),
    path('restaurants/<int:restaurant_id>/metrics/', MetricsTimeSeriesView.as_view(), name='metrics-timeseries'),
    path('restaurants/<int:restaurant_id>/dishes/', DishPopularityView.as_view(), name='dish-popularity'),
    path('restaurants/<int:restaurant_id>/demographics/', DemographicsView.as_view(), name='demographics'),
    path('restaurants/<int:restaurant_id>/trends/', TrendAlertsView.as_view(), name='trends'),
]

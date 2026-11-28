from django.urls import path
from .views import RestaurantListView, RestaurantDetailView, toggle_like, direction_click

urlpatterns = [
    path('', RestaurantListView.as_view(), name='restaurant-list'),
    path('<int:pk>/', RestaurantDetailView.as_view(), name='restaurant-detail'),
    path('<int:restaurant_id>/like/', toggle_like, name='restaurant-like'),
    path('<int:restaurant_id>/direction-click/', direction_click, name='direction-click'),
]

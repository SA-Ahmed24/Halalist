from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from django.db.models import Q, Count, F
from django_filters import FilterSet, CharFilter, ChoiceFilter
import django_filters

from .models import Restaurant, RestaurantLike, CuisineType, HalalType, PriceRange
from .serializers import (
    RestaurantListSerializer,
    RestaurantDetailSerializer,
    RestaurantLikeSerializer
)
from .utils import haversine_distance


class RestaurantFilter(FilterSet):
    """Filter for restaurants"""
    cuisine_type = ChoiceFilter(choices=CuisineType.choices)
    halal_type = ChoiceFilter(choices=HalalType.choices)
    price_range = ChoiceFilter(choices=PriceRange.choices)
    city = CharFilter(field_name='city', lookup_expr='icontains')
    neighborhood = CharFilter(field_name='neighborhood', lookup_expr='icontains')
    search = CharFilter(method='filter_search')

    def filter_search(self, queryset, name, value):
        """Search across name, description, and tags"""
        # Note: SQLite doesn't support JSON contains, so we search name and description only
        return queryset.filter(
            Q(name__icontains=value) |
            Q(description__icontains=value)
        )

    class Meta:
        model = Restaurant
        fields = ['cuisine_type', 'halal_type', 'price_range', 'city', 'neighborhood']


class RestaurantViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for listing and retrieving restaurants.

    List endpoint supports:
    - Filtering by: cuisine_type, halal_type, price_range, city, neighborhood
    - Searching by: name, description
    - Sorting by: distance (if lat/lng provided), rating, name, newest
    - Pagination: 20 per page

    Detail endpoint includes:
    - Full restaurant info
    - Friend likes
    - User photos
    - Like status for current user
    """
    queryset = Restaurant.objects.filter(is_active=True).prefetch_related('likes', 'user_photos')
    permission_classes = [IsAuthenticatedOrReadOnly]
    filterset_class = RestaurantFilter
    filter_backends = [django_filters.rest_framework.DjangoFilterBackend]

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return RestaurantDetailSerializer
        return RestaurantListSerializer

    def get_queryset(self):
        queryset = super().get_queryset()

        # Annotate with likes count for all requests
        queryset = queryset.annotate(likes_count=Count('likes', distinct=True))

        # Add distance if lat/lng provided
        lat = self.request.query_params.get('lat')
        lng = self.request.query_params.get('lng')

        if lat and lng:
            try:
                lat = float(lat)
                lng = float(lng)
                # Use Python-based Haversine calculation for annotation
                from django.db.models import Case, When, DecimalField, Value
                # For now, we'll calculate distance in Python for each object
                # A better approach would be to use raw SQL or PostGIS
            except (ValueError, TypeError):
                pass

        # Handle sorting
        ordering = self.request.query_params.get('ordering', '-created_at')
        if ordering == 'distance' and lat and lng:
            # Sort by distance - requires annotation
            queryset = queryset.extra(
                select={'distance': '6371 * acos(sin(radians(%s)) * sin(radians(latitude)) + cos(radians(%s)) * cos(radians(latitude)) * cos(radians(%s) - radians(longitude)))'},
                select_params=[lat, lat, lng],
                order_by=['distance']
            )
        elif ordering == 'rating':
            queryset = queryset.order_by('-in_app_rating', '-google_rating')
        elif ordering == 'name':
            queryset = queryset.order_by('name')
        else:
            queryset = queryset.order_by(ordering)

        return queryset

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def like(self, request, pk=None):
        """Toggle like/unlike for a restaurant"""
        restaurant = self.get_object()
        user = request.user

        # Try to get existing like
        try:
            like = RestaurantLike.objects.get(user=user, restaurant=restaurant)
            like.delete()
            liked = False
        except RestaurantLike.DoesNotExist:
            RestaurantLike.objects.create(user=user, restaurant=restaurant)
            liked = True

        # Refresh restaurant object to get updated count
        restaurant.refresh_from_db()
        likes_count = restaurant.likes.count()

        serializer = RestaurantLikeSerializer({
            'liked': liked,
            'likes_count': likes_count
        })
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def search(self, request):
        """
        Full-text search across restaurants.
        Query params: q=search_term
        """
        search_term = request.query_params.get('q', '')
        if not search_term:
            return Response({'detail': 'Query parameter "q" is required'}, status=status.HTTP_400_BAD_REQUEST)

        # Note: SQLite doesn't support JSON contains, so we search name and description only
        queryset = self.get_queryset().filter(
            Q(name__icontains=search_term) |
            Q(description__icontains=search_term)
        )

        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def nearby(self, request):
        """
        Get nearby restaurants within a specified radius.
        Query params: lat, lng, radius (km, default 5)
        """
        lat = request.query_params.get('lat')
        lng = request.query_params.get('lng')
        radius = request.query_params.get('radius', 5)

        if not lat or not lng:
            return Response(
                {'detail': 'Query parameters "lat" and "lng" are required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            lat = float(lat)
            lng = float(lng)
            radius = float(radius)
        except (ValueError, TypeError):
            return Response(
                {'detail': 'Invalid query parameters. lat, lng, and radius must be numbers.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get all restaurants and filter by distance in Python
        queryset = self.get_queryset()
        nearby = []

        for restaurant in queryset:
            distance = haversine_distance(lat, lng, restaurant.latitude, restaurant.longitude)
            if distance <= radius:
                nearby.append((restaurant, distance))

        # Sort by distance
        nearby.sort(key=lambda x: x[1])
        nearby_restaurants = [r[0] for r in nearby]

        page = self.paginate_queryset(nearby_restaurants)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(nearby_restaurants, many=True)
        return Response(serializer.data)

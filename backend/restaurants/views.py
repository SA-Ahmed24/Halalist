from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from django.db.models import Q
from .models import Restaurant, Like
from .serializers import RestaurantSerializer, LikeSerializer
from analytics.models import RestaurantEvent


class RestaurantListView(generics.ListAPIView):
    """
    List all restaurants with filtering support
    Filters: cuisine, halal_type, price_range, search query
    Public endpoint - authentication optional (for is_liked and friends_who_liked)
    """
    serializer_class = RestaurantSerializer
    pagination_class = None  # Disable pagination for MVP
    permission_classes = [AllowAny]  # Allow unauthenticated access
    
    def get_queryset(self):
        queryset = Restaurant.objects.all()
        
        # Filter by cuisine
        cuisine = self.request.query_params.get('cuisine', None)
        if cuisine:
            queryset = queryset.filter(cuisine_types__icontains=cuisine)
        
        # Filter by halal_type
        halal_type = self.request.query_params.get('halal_type', None)
        if halal_type:
            queryset = queryset.filter(halal_type=halal_type)
        
        # Filter by price_range
        price_range = self.request.query_params.get('price_range', None)
        if price_range:
            queryset = queryset.filter(price_range=price_range)
        
        # Search query (name, description, cuisine, tags)
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) |
                Q(description__icontains=search) |
                Q(cuisine_types__icontains=search) |
                Q(tags__icontains=search)
            )
        
        return queryset
    
    def get_serializer_context(self):
        """Add request to serializer context for is_liked and friends_who_liked"""
        context = super().get_serializer_context()
        context['request'] = self.request
        return context


class RestaurantDetailView(generics.RetrieveAPIView):
    """
    Retrieve a single restaurant by ID
    Public endpoint - authentication optional (for is_liked and friends_who_liked)
    """
    queryset = Restaurant.objects.all()
    serializer_class = RestaurantSerializer
    permission_classes = [AllowAny]  # Allow unauthenticated access
    
    def get_serializer_context(self):
        """Add request to serializer context"""
        context = super().get_serializer_context()
        context['request'] = self.request
        return context


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def toggle_like(request, restaurant_id):
    """
    Toggle like for a restaurant
    If like exists, delete it. If not, create it.
    Returns the like status after toggle.
    """
    try:
        restaurant = Restaurant.objects.get(id=restaurant_id)
    except Restaurant.DoesNotExist:
        return Response(
            {'error': 'Restaurant not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    like, created = Like.objects.get_or_create(
        user=request.user,
        restaurant=restaurant
    )

    if not created:
        # Like already exists, remove it
        like.delete()
        is_liked = False
    else:
        # Like was created
        is_liked = True

    return Response({
        'is_liked': is_liked,
        'restaurant_id': restaurant_id,
        'like_count': restaurant.likes.count()
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def direction_click(request, restaurant_id):
    """
    Log a direction click event when user clicks to get directions.
    Creates a RestaurantEvent with event_type='direction_click'.
    """
    try:
        restaurant = Restaurant.objects.get(id=restaurant_id)
    except Restaurant.DoesNotExist:
        return Response(
            {'error': 'Restaurant not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Log the direction click event
    RestaurantEvent.objects.create(
        restaurant=restaurant,
        event_type='direction_click',
        user=request.user,
        metadata={'timestamp': str(request.data.get('timestamp', ''))}
    )

    return Response({
        'success': True,
        'message': 'Direction click logged successfully',
        'restaurant_id': restaurant_id
    }, status=status.HTTP_201_CREATED)

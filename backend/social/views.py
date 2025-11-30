from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db.models import Q
from django.contrib.auth import get_user_model
from .models import Friendship
from .serializers import (
    FriendshipSerializer,
    FriendRequestSerializer,
    FriendLikedRestaurantsSerializer
)
from restaurants.models import Like, Restaurant
from restaurants.serializers import RestaurantSerializer
from accounts.serializers import UserSerializer

User = get_user_model()


class FriendListView(generics.ListAPIView):
    """
    List all accepted friends for the current user
    """
    serializer_class = FriendshipSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None  # Disable pagination for MVP
    
    def get_queryset(self):
        # Get all accepted friendships where user is either from_user or to_user
        return Friendship.objects.filter(
            Q(from_user=self.request.user, status='accepted') |
            Q(to_user=self.request.user, status='accepted')
        )
    
    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def search_friends(request):
    """
    Search for users by email or username
    Returns users that can be added as friends
    """
    query = request.data.get('query', '').strip()
    
    if not query:
        return Response(
            {'error': 'Search query is required'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        # Search by email or name (case-insensitive)
        users = User.objects.filter(
            Q(email__icontains=query) |
            Q(first_name__icontains=query) |
            Q(last_name__icontains=query) |
            Q(email__iexact=query)  # Exact match for email
        ).exclude(id=request.user.id)
        
        # Exclude users who already have a friendship (pending or accepted)
        existing_friendships = Friendship.objects.filter(
            Q(from_user=request.user) | Q(to_user=request.user)
        )
        
        excluded_ids = {request.user.id}
        for friendship in existing_friendships:
            if friendship.from_user == request.user:
                excluded_ids.add(friendship.to_user.id)
            else:
                excluded_ids.add(friendship.from_user.id)
        
        users = users.exclude(id__in=excluded_ids).distinct()[:10]
        
        from accounts.serializers import UserSerializer
        # Debug info
        total_found = User.objects.filter(
            Q(email__icontains=query) |
            Q(first_name__icontains=query) |
            Q(last_name__icontains=query) |
            Q(email__iexact=query)
        ).exclude(id=request.user.id).count()
        
        return Response({
            'results': UserSerializer(users, many=True).data,
            'query': query,  # Debug: return the query used
            'total_found': total_found,  # Debug: total users found before exclusions
            'excluded_count': len(excluded_ids) - 1,  # Debug: count of excluded users
            'returned_count': users.count(),  # Debug: count of users returned
        }, status=status.HTTP_200_OK)
    except Exception as e:
        import traceback
        print(f"Error in search_friends: {e}")
        print(traceback.format_exc())
        return Response(
            {'error': 'An error occurred while searching'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_friend_request(request):
    """
    Send a friend request to another user
    Accepts email or user_id
    """
    serializer = FriendRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    data = serializer.validated_data
    target_user = None
    
    if data.get('email'):
        try:
            target_user = User.objects.get(email=data['email'])
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    elif data.get('user_id'):
        try:
            target_user = User.objects.get(id=data['user_id'])
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    if target_user == request.user:
        return Response(
            {'error': 'Cannot send friend request to yourself'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Check if friendship already exists
    existing = Friendship.objects.filter(
        Q(from_user=request.user, to_user=target_user) |
        Q(from_user=target_user, to_user=request.user)
    ).first()
    
    if existing:
        if existing.status == 'accepted':
            return Response(
                {'error': 'Already friends'},
                status=status.HTTP_400_BAD_REQUEST
            )
        elif existing.status == 'pending':
            if existing.from_user == request.user:
                return Response(
                    {'error': 'Friend request already sent'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            else:
                # Auto-accept if the other user sent the request
                existing.status = 'accepted'
                existing.save()
                return Response(
                    FriendshipSerializer(existing, context={'request': request}).data,
                    status=status.HTTP_200_OK
                )
    
    # Create new friend request
    friendship = Friendship.objects.create(
        from_user=request.user,
        to_user=target_user,
        status='pending'
    )
    
    return Response(
        FriendshipSerializer(friendship, context={'request': request}).data,
        status=status.HTTP_201_CREATED
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def accept_friend_request(request, friendship_id):
    """
    Accept a pending friend request
    """
    try:
        friendship = Friendship.objects.get(
            id=friendship_id,
            to_user=request.user,
            status='pending'
        )
    except Friendship.DoesNotExist:
        return Response(
            {'error': 'Friend request not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    friendship.status = 'accepted'
    friendship.save()
    
    return Response(
        FriendshipSerializer(friendship, context={'request': request}).data,
        status=status.HTTP_200_OK
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_pending_requests(request):
    """
    Get pending friend requests for the current user
    """
    pending = Friendship.objects.filter(
        to_user=request.user,
        status='pending'
    )
    
    return Response(
        FriendshipSerializer(pending, many=True, context={'request': request}).data,
        status=status.HTTP_200_OK
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_friend_liked_restaurants(request, friend_id):
    """
    Get restaurants liked by a specific friend
    """
    try:
        friend = User.objects.get(id=friend_id)
    except User.DoesNotExist:
        return Response(
            {'error': 'Friend not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    # Verify they are friends
    friendship = Friendship.objects.filter(
        Q(from_user=request.user, to_user=friend, status='accepted') |
        Q(from_user=friend, to_user=request.user, status='accepted')
    ).first()
    
    if not friendship:
        return Response(
            {'error': 'Not friends with this user'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    try:
        # Get liked restaurants
        likes = Like.objects.filter(user=friend).select_related('restaurant')
        restaurants = [like.restaurant for like in likes]
        
        return Response({
            'friend': UserSerializer(friend).data,
            'liked_restaurants': RestaurantSerializer(
                restaurants,
                many=True,
                context={'request': request}
            ).data,
            'total_likes': len(restaurants)
        }, status=status.HTTP_200_OK)
    except Exception as e:
        import traceback
        print(f"Error in get_friend_liked_restaurants: {e}")
        print(traceback.format_exc())
        return Response(
            {'error': 'An error occurred while loading friend\'s liked restaurants'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

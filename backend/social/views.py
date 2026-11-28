from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from django.shortcuts import get_object_or_404
from django.db.models import Q, Count, F
from django.utils import timezone

from .models import (
    FriendRequest, Friendship, TasteCard, TasteCardLike,
    Craving, CravingSuggestion
)
from .serializers import (
    FriendRequestSerializer, FriendSerializer, TasteCardSerializer,
    TasteCardCreateSerializer, CravingSerializer, CravingCreateSerializer,
    CravingSuggestionSerializer, CravingSuggestSerializer,
    FlavorTrailSerializer, TasteCompatibilitySerializer
)
from accounts.models import CustomUser
from restaurants.models import Restaurant


class FriendManagementViewSet(viewsets.ViewSet):
    """ViewSet for friend management operations."""
    permission_classes = [IsAuthenticated]

    def list(self, request):
        """Get all friends of the current user."""
        friendships = Friendship.objects.filter(
            Q(user1=request.user) | Q(user2=request.user)
        )

        friends = []
        for friendship in friendships:
            friend = friendship.user2 if friendship.user1 == request.user else friendship.user1
            friends.append(friend)

        serializer = FriendSerializer(friends, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def create(self, request):
        """Send a friend request to another user."""
        receiver_id = request.data.get('receiver_id')

        if not receiver_id:
            return Response(
                {'error': 'receiver_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        receiver = get_object_or_404(CustomUser, id=receiver_id)

        if request.user == receiver:
            return Response(
                {'error': 'Cannot send friend request to yourself'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if Friendship.objects.filter(
            Q(user1=request.user, user2=receiver) |
            Q(user1=receiver, user2=request.user)
        ).exists():
            return Response(
                {'error': 'Already friends'},
                status=status.HTTP_400_BAD_REQUEST
            )

        existing = FriendRequest.objects.filter(
            sender=request.user,
            receiver=receiver
        ).first()

        if existing:
            return Response(
                {'error': 'Friend request already exists'},
                status=status.HTTP_400_BAD_REQUEST
            )

        friend_request = FriendRequest.objects.create(
            sender=request.user,
            receiver=receiver
        )

        serializer = FriendRequestSerializer(friend_request)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='pending')
    def pending_requests(self, request):
        """Get pending friend requests for the current user."""
        pending = FriendRequest.objects.filter(
            receiver=request.user,
            status='pending'
        )

        serializer = FriendRequestSerializer(pending, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], url_path='respond')
    def respond_friend_request(self, request):
        """Accept or decline a friend request."""
        request_id = request.data.get('request_id')
        action_type = request.data.get('action')

        if action_type not in ['accept', 'decline']:
            return Response(
                {'error': 'action must be "accept" or "decline"'},
                status=status.HTTP_400_BAD_REQUEST
            )

        friend_request = get_object_or_404(FriendRequest, id=request_id)

        if friend_request.receiver != request.user:
            return Response(
                {'error': 'Can only respond to requests sent to you'},
                status=status.HTTP_403_FORBIDDEN
            )

        if friend_request.status != 'pending':
            return Response(
                {'error': 'Request already responded to'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if action_type == 'accept':
            friend_request.status = 'accepted'
            friend_request.save()

            user1, user2 = (
                friend_request.sender, friend_request.receiver
            ) if friend_request.sender.id < friend_request.receiver.id else (
                friend_request.receiver, friend_request.sender
            )
            Friendship.objects.create(user1=user1, user2=user2)
        else:
            friend_request.status = 'declined'
            friend_request.save()

        serializer = FriendRequestSerializer(friend_request)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['delete'], url_path='remove/(?P<user_id>[^/.]+)')
    def remove_friend(self, request, user_id=None):
        """Remove a friend."""
        friend = get_object_or_404(CustomUser, id=user_id)

        friendship = Friendship.objects.filter(
            Q(user1=request.user, user2=friend) |
            Q(user1=friend, user2=request.user)
        ).first()

        if not friendship:
            return Response(
                {'error': 'Not friends'},
                status=status.HTTP_400_BAD_REQUEST
            )

        friendship.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=['get'], url_path='search')
    def search(self, request):
        """Search users by username or email."""
        query = request.query_params.get('q', '').strip()

        if not query or len(query) < 2:
            return Response(
                {'error': 'Query must be at least 2 characters'},
                status=status.HTTP_400_BAD_REQUEST
            )

        users = CustomUser.objects.filter(
            Q(username__icontains=query) | Q(email__icontains=query)
        ).exclude(id=request.user.id)[:20]

        serializer = FriendSerializer(users, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class TasteCardViewSet(viewsets.ModelViewSet):
    """ViewSet for taste card operations."""
    permission_classes = [IsAuthenticated]
    pagination_class = PageNumberPagination

    def get_queryset(self):
        """Default queryset returns friends' feed."""
        friendships = Friendship.objects.filter(
            Q(user1=self.request.user) | Q(user2=self.request.user)
        ).values_list('user1_id', 'user2_id')

        friend_ids = set()
        for user1_id, user2_id in friendships:
            friend_ids.add(user1_id if user1_id != self.request.user.id else user2_id)
        friend_ids.add(self.request.user.id)

        return TasteCard.objects.filter(
            user_id__in=friend_ids
        ).select_related('user', 'restaurant').order_by('-created_at')

    def get_serializer_class(self):
        if self.action == 'create':
            return TasteCardCreateSerializer
        return TasteCardSerializer

    def create(self, request, *args, **kwargs):
        """Create a new taste card."""
        serializer = self.get_serializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        taste_card = serializer.save()

        response_serializer = TasteCardSerializer(taste_card, context={'request': request})
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        """Toggle like on a taste card."""
        taste_card = self.get_object()

        like_obj = TasteCardLike.objects.filter(
            user=request.user,
            taste_card=taste_card
        ).first()

        if like_obj:
            like_obj.delete()
            return Response({'liked': False}, status=status.HTTP_200_OK)
        else:
            TasteCardLike.objects.create(
                user=request.user,
                taste_card=taste_card
            )
            return Response({'liked': True}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='mine')
    def my_taste_cards(self, request):
        """Get user's own taste cards."""
        taste_cards = TasteCard.objects.filter(
            user=request.user
        ).select_related('restaurant').order_by('-created_at')

        page = self.paginate_queryset(taste_cards)
        if page is not None:
            serializer = TasteCardSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = TasteCardSerializer(taste_cards, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='user/(?P<user_id>[^/.]+)')
    def user_taste_cards(self, request, user_id=None):
        """Get another user's taste cards."""
        user = get_object_or_404(CustomUser, id=user_id)

        taste_cards = TasteCard.objects.filter(
            user=user
        ).select_related('restaurant').order_by('-created_at')

        page = self.paginate_queryset(taste_cards)
        if page is not None:
            serializer = TasteCardSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = TasteCardSerializer(taste_cards, many=True, context={'request': request})
        return Response(serializer.data)


class CravingViewSet(viewsets.ModelViewSet):
    """ViewSet for craving operations."""
    permission_classes = [IsAuthenticated]
    pagination_class = PageNumberPagination

    def get_queryset(self):
        """Default queryset returns active cravings from friends."""
        friendships = Friendship.objects.filter(
            Q(user1=self.request.user) | Q(user2=self.request.user)
        ).values_list('user1_id', 'user2_id')

        friend_ids = set()
        for user1_id, user2_id in friendships:
            friend_ids.add(user1_id if user1_id != self.request.user.id else user2_id)
        friend_ids.add(self.request.user.id)

        return Craving.objects.filter(
            user_id__in=friend_ids,
            expires_at__gt=timezone.now()
        ).select_related('user').order_by('-created_at')

    def get_serializer_class(self):
        if self.action == 'create':
            return CravingCreateSerializer
        return CravingSerializer

    def create(self, request, *args, **kwargs):
        """Create a new craving."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        craving = Craving.objects.create(
            user=request.user,
            **serializer.validated_data
        )

        response_serializer = CravingSerializer(craving)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def suggest(self, request, pk=None):
        """Suggest a restaurant for a craving."""
        craving = self.get_object()

        if not Friendship.objects.filter(
            Q(user1=request.user, user2=craving.user) |
            Q(user1=craving.user, user2=request.user)
        ).exists() and craving.user != request.user:
            return Response(
                {'error': 'Only friends can suggest restaurants'},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = CravingSuggestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        suggestion = CravingSuggestion.objects.create(
            craving=craving,
            suggested_by=request.user,
            restaurant_id=serializer.validated_data['restaurant_id'],
            note=serializer.validated_data.get('note', '')
        )

        response_serializer = CravingSuggestionSerializer(suggestion)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='mine')
    def my_cravings(self, request):
        """Get user's active cravings."""
        cravings = Craving.objects.filter(
            user=request.user,
            expires_at__gt=timezone.now()
        ).order_by('-created_at')

        serializer = CravingSerializer(cravings, many=True)
        return Response(serializer.data)


class FlavorTrailView(viewsets.ViewSet):
    """ViewSet for flavor trail (eating statistics)."""
    permission_classes = [IsAuthenticated]

    def retrieve(self, request, pk=None):
        """Get a user's flavor trail statistics."""
        user = get_object_or_404(CustomUser, id=pk)

        taste_cards = TasteCard.objects.filter(user=user)

        cuisines_tried = list(
            taste_cards.values_list('restaurant__cuisine_type', flat=True).distinct()
        )

        total_restaurants_visited = taste_cards.values_list(
            'restaurant_id', flat=True
        ).distinct().count()

        neighborhoods_explored = list(
            taste_cards.values_list('restaurant__neighborhood', flat=True).distinct()
        )

        would_go_back_count = taste_cards.filter(would_go_back=True).count()
        total_taste_cards = taste_cards.count()
        would_go_back_percentage = (
            (would_go_back_count / total_taste_cards * 100) if total_taste_cards > 0 else 0
        )

        data = {
            'user': user,
            'cuisines_tried': cuisines_tried,
            'total_restaurants_visited': total_restaurants_visited,
            'neighborhoods_explored': [n for n in neighborhoods_explored if n],
            'taste_signature': user.taste_signature,
            'total_taste_cards': total_taste_cards,
            'would_go_back_percentage': would_go_back_percentage
        }

        serializer = FlavorTrailSerializer(data)
        return Response(serializer.data, status=status.HTTP_200_OK)


class TasteCompatibilityView(viewsets.ViewSet):
    """ViewSet for taste compatibility between users."""
    permission_classes = [IsAuthenticated]

    def retrieve(self, request, pk=None):
        """Calculate taste compatibility with another user."""
        other_user = get_object_or_404(CustomUser, id=pk)

        if other_user == request.user:
            return Response(
                {'error': 'Cannot compare compatibility with yourself'},
                status=status.HTTP_400_BAD_REQUEST
            )

        my_cards = TasteCard.objects.filter(user=request.user)
        other_cards = TasteCard.objects.filter(user=other_user)

        my_restaurants = set(my_cards.values_list('restaurant_id', flat=True))
        other_restaurants = set(other_cards.values_list('restaurant_id', flat=True))
        shared_restaurants = len(my_restaurants & other_restaurants)

        my_cuisines = set(
            my_cards.values_list('restaurant__cuisine_type', flat=True).distinct()
        )
        other_cuisines = set(
            other_cards.values_list('restaurant__cuisine_type', flat=True).distinct()
        )
        cuisine_overlap = len(my_cuisines & other_cuisines)
        total_unique = len(my_cuisines | other_cuisines)
        cuisine_overlap_percentage = (
            (cuisine_overlap / total_unique * 100) if total_unique > 0 else 0
        )

        my_favorites = set(
            my_cards.filter(rating__gte=4.5).values_list('restaurant__name', flat=True)
        )
        other_favorites = set(
            other_cards.filter(rating__gte=4.5).values_list('restaurant__name', flat=True)
        )
        shared_favorites = list(my_favorites & other_favorites)

        compatibility_score = int(
            (shared_restaurants * 10) +
            (cuisine_overlap_percentage * 0.5) +
            (len(shared_favorites) * 5)
        )
        compatibility_score = min(100, compatibility_score)

        data = {
            'other_user': other_user,
            'shared_restaurants': shared_restaurants,
            'cuisine_overlap_percentage': cuisine_overlap_percentage,
            'shared_favorites': shared_favorites,
            'compatibility_score': compatibility_score
        }

        serializer = TasteCompatibilitySerializer(data)
        return Response(serializer.data, status=status.HTTP_200_OK)

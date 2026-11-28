from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q
from django.shortcuts import get_object_or_404

from .models import Group, GroupMembership, Outing, OutingRSVP, OutingVerdict
from .serializers import (
    GroupListSerializer, GroupDetailSerializer, GroupCreateSerializer,
    GroupMembershipSerializer, OutingListSerializer, OutingDetailSerializer,
    OutingCreateSerializer, OutingRSVPSerializer, OutingVerdictSerializer,
    GroupMomentSerializer
)


class GroupViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing groups.

    Endpoints:
    - GET /api/groups/ - List my groups
    - POST /api/groups/ - Create a new group
    - GET /api/groups/{id}/ - Get group detail
    - PATCH /api/groups/{id}/ - Update group
    - DELETE /api/groups/{id}/ - Delete group
    - POST /api/groups/{id}/add_member/ - Add member to group
    - POST /api/groups/{id}/remove_member/ - Remove member from group
    - GET /api/groups/{id}/moments/ - Get group moments (completed outings)
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Only show groups the user is a member of."""
        return Group.objects.filter(members=self.request.user).distinct()

    def get_serializer_class(self):
        if self.action == 'create':
            return GroupCreateSerializer
        elif self.action == 'retrieve':
            return GroupDetailSerializer
        return GroupListSerializer

    def perform_create(self, serializer):
        """Create group with current user as creator."""
        serializer.save()

    @action(detail=True, methods=['post'])
    def add_member(self, request, pk=None):
        """Add a member to the group."""
        group = self.get_object()

        # Check if user is admin
        membership = group.memberships.filter(user=request.user).first()
        if not membership or membership.role != 'admin':
            return Response(
                {"error": "Only admins can add members"},
                status=status.HTTP_403_FORBIDDEN
            )

        user_id = request.data.get('user_id')
        if not user_id:
            return Response(
                {"error": "user_id is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        from accounts.models import CustomUser
        try:
            user = CustomUser.objects.get(id=user_id)
        except CustomUser.DoesNotExist:
            return Response(
                {"error": "User not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if already a member
        if group.members.filter(id=user_id).exists():
            return Response(
                {"error": "User is already a member"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Add member
        GroupMembership.objects.create(
            group=group,
            user=user,
            role='member'
        )

        return Response(
            {"message": f"User {user.email} added to group"},
            status=status.HTTP_201_CREATED
        )

    @action(detail=True, methods=['post'])
    def remove_member(self, request, pk=None):
        """Remove a member from the group."""
        group = self.get_object()

        # Check if user is admin
        membership = group.memberships.filter(user=request.user).first()
        if not membership or membership.role != 'admin':
            return Response(
                {"error": "Only admins can remove members"},
                status=status.HTTP_403_FORBIDDEN
            )

        user_id = request.data.get('user_id')
        if not user_id:
            return Response(
                {"error": "user_id is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Remove member
        membership_to_remove = group.memberships.filter(user_id=user_id).first()
        if not membership_to_remove:
            return Response(
                {"error": "User is not a member"},
                status=status.HTTP_404_NOT_FOUND
            )

        membership_to_remove.delete()

        return Response(
            {"message": "User removed from group"},
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=['get'])
    def moments(self, request, pk=None):
        """
        Get group moments: completed outings with verdicts, photos, and restaurant info.
        Returns a list of completed outings with user verdicts.
        """
        group = self.get_object()
        completed_outings = group.outings.filter(status='completed').prefetch_related(
            'verdicts__user',
            'rsvps__user'
        ).select_related('restaurant')

        moments = []
        for outing in completed_outings:
            # Get users who are attending/attended
            attendees = []
            for rsvp in outing.rsvps.filter(status='going'):
                attendees.append({
                    'id': rsvp.user.id,
                    'username': rsvp.user.username,
                    'email': rsvp.user.email,
                    'profile_photo': rsvp.user.profile_photo.url if rsvp.user.profile_photo else None
                })

            moment = {
                'outing_id': outing.id,
                'title': outing.title,
                'date': outing.date,
                'restaurant': {
                    'id': outing.restaurant.id,
                    'name': outing.restaurant.name,
                    'cuisine_type': outing.restaurant.cuisine_type,
                    'neighborhood': outing.restaurant.neighborhood,
                } if outing.restaurant else None,
                'group_photo': outing.group_photo.url if outing.group_photo else None,
                'verdicts': OutingVerdictSerializer(
                    outing.verdicts.all(),
                    many=True,
                    context={'request': request}
                ).data,
                'attendees': attendees
            }
            moments.append(moment)

        return Response(moments)


class OutingViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing outings.

    Endpoints:
    - GET /api/groups/{group_id}/outings/ - List outings in a group
    - POST /api/groups/{group_id}/outings/ - Create outing
    - GET /api/groups/{group_id}/outings/{id}/ - Get outing detail
    - PATCH /api/groups/{group_id}/outings/{id}/ - Update outing
    - DELETE /api/groups/{group_id}/outings/{id}/ - Cancel outing
    - POST /api/groups/{group_id}/outings/{id}/rsvp/ - RSVP to outing
    - POST /api/groups/{group_id}/outings/{id}/verdict/ - Submit verdict
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Get outings for the specified group."""
        group_id = self.kwargs.get('group_id')
        group = get_object_or_404(Group, id=group_id, members=self.request.user)
        return group.outings.all().select_related('restaurant', 'created_by')

    def get_serializer_class(self):
        if self.action == 'create':
            return OutingCreateSerializer
        elif self.action == 'retrieve':
            return OutingDetailSerializer
        return OutingListSerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        group_id = self.kwargs.get('group_id')
        context['group'] = get_object_or_404(Group, id=group_id, members=self.request.user)
        return context

    def perform_create(self, serializer):
        """Create outing."""
        serializer.save()

    @action(detail=True, methods=['post'])
    def rsvp(self, request, pk=None, group_id=None):
        """
        RSVP to an outing.
        Request body: {"status": "going" | "maybe" | "not_going"}
        """
        outing = self.get_object()
        status_value = request.data.get('status', 'going')

        if status_value not in ['going', 'maybe', 'not_going']:
            return Response(
                {"error": "Invalid status. Must be 'going', 'maybe', or 'not_going'"},
                status=status.HTTP_400_BAD_REQUEST
            )

        rsvp, created = OutingRSVP.objects.update_or_create(
            outing=outing,
            user=request.user,
            defaults={'status': status_value}
        )

        return Response(
            OutingRSVPSerializer(rsvp).data,
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=['post'])
    def verdict(self, request, pk=None, group_id=None):
        """
        Submit a verdict for a completed outing.
        Request body: {"verdict": "str", "rating": 4.5}
        """
        outing = self.get_object()

        # Check outing is completed
        if outing.status != 'completed':
            return Response(
                {"error": "Can only submit verdicts for completed outings"},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = OutingVerdictSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(outing=outing, user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

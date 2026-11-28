from rest_framework import generics, status, viewsets
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404
from django.db.models import Q, Count
from django.contrib.auth import get_user_model
from django.utils import timezone

from .models import Group, GroupMembership, Outing, OutingAttendee
from restaurants.models import Restaurant
from .serializers import (
    GroupSerializer,
    GroupCreateSerializer,
    GroupDetailSerializer,
    OutingSerializer,
    OutingCreateSerializer,
    OutingAttendeeSerializer,
)

User = get_user_model()


class GroupListCreateView(generics.ListCreateAPIView):
    """
    List user's groups or create a new group
    GET /api/groups/ — List user's groups (where user is a member)
    POST /api/groups/ — Create group
    """
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return GroupCreateSerializer
        return GroupSerializer

    def get_queryset(self):
        """Get groups where user is a member"""
        return Group.objects.filter(
            memberships__user=self.request.user
        ).distinct().annotate(
            member_count=Count('memberships')
        )

    def create(self, request, *args, **kwargs):
        """Create a new group and auto-add creator as owner"""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Create the group
        group = Group.objects.create(
            name=serializer.validated_data['name'],
            description=serializer.validated_data.get('description', ''),
            owner=request.user
        )

        # Add creator as owner member
        GroupMembership.objects.create(
            group=group,
            user=request.user,
            role='owner'
        )

        # Add initial members if provided
        member_ids = serializer.validated_data.get('member_ids', [])
        if member_ids:
            for user_id in member_ids:
                try:
                    user = User.objects.get(id=user_id)
                    GroupMembership.objects.get_or_create(
                        group=group,
                        user=user,
                        defaults={'role': 'member'}
                    )
                except User.DoesNotExist:
                    pass

        # Return the created group
        output_serializer = GroupSerializer(group, context={'request': request})
        return Response(output_serializer.data, status=status.HTTP_201_CREATED)


class GroupDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET /api/groups/<id>/ — Group detail with members list
    PUT /api/groups/<id>/ — Update group (owner only)
    DELETE /api/groups/<id>/ — Delete group (owner only)
    """
    permission_classes = [IsAuthenticated]
    serializer_class = GroupDetailSerializer

    def get_queryset(self):
        """Get groups where user is a member"""
        return Group.objects.filter(
            memberships__user=self.request.user
        ).distinct()

    def update(self, request, *args, **kwargs):
        """Update group - owner only"""
        group = self.get_object()
        if group.owner != request.user:
            return Response(
                {'error': 'Only group owner can update the group'},
                status=status.HTTP_403_FORBIDDEN
            )
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        """Delete group - owner only"""
        group = self.get_object()
        if group.owner != request.user:
            return Response(
                {'error': 'Only group owner can delete the group'},
                status=status.HTTP_403_FORBIDDEN
            )
        return super().destroy(request, *args, **kwargs)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_group_members(request, group_id):
    """
    POST /api/groups/<id>/members/
    Add member(s) to group. Accept user_ids list. Only owner can add.
    """
    try:
        group = Group.objects.get(id=group_id)
    except Group.DoesNotExist:
        return Response(
            {'error': 'Group not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is group owner
    if group.owner != request.user:
        return Response(
            {'error': 'Only group owner can add members'},
            status=status.HTTP_403_FORBIDDEN
        )

    user_ids = request.data.get('user_ids', [])
    if not user_ids:
        return Response(
            {'error': 'user_ids list is required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    added_members = []
    for user_id in user_ids:
        try:
            user = User.objects.get(id=user_id)
            membership, created = GroupMembership.objects.get_or_create(
                group=group,
                user=user,
                defaults={'role': 'member'}
            )
            added_members.append({
                'user_id': user.id,
                'email': user.email,
                'role': membership.role,
                'created': created
            })
        except User.DoesNotExist:
            pass

    return Response({
        'added_members': added_members,
        'total_added': len(added_members)
    }, status=status.HTTP_200_OK)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def remove_group_member(request, group_id, user_id):
    """
    DELETE /api/groups/<id>/members/<user_id>/
    Remove member from group. Owner can remove anyone, member can remove self.
    """
    try:
        group = Group.objects.get(id=group_id)
    except Group.DoesNotExist:
        return Response(
            {'error': 'Group not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    try:
        membership = GroupMembership.objects.get(group=group, user_id=user_id)
    except GroupMembership.DoesNotExist:
        return Response(
            {'error': 'Member not found in group'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check permissions: owner can remove anyone, member can remove self
    if request.user != group.owner and request.user.id != user_id:
        return Response(
            {'error': 'You do not have permission to remove this member'},
            status=status.HTTP_403_FORBIDDEN
        )

    membership.delete()
    return Response(
        {'message': 'Member removed from group'},
        status=status.HTTP_204_NO_CONTENT
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_group_outings(request, group_id):
    """
    GET /api/groups/<id>/outings/
    List outings for a group
    """
    try:
        group = Group.objects.get(id=group_id)
    except Group.DoesNotExist:
        return Response(
            {'error': 'Group not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is member of group
    if not group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    outings = group.outings.all().order_by('-outing_date')
    serializer = OutingSerializer(outings, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_outing(request):
    """
    POST /api/outings/
    Create outing. Requires group_id, restaurant_id, title, outing_date.
    Auto-add creator as attendee.
    """
    serializer = OutingCreateSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data

    # Validate group exists and user is member
    try:
        group = Group.objects.get(id=data['group_id'])
    except Group.DoesNotExist:
        return Response(
            {'error': 'Group not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    if not group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    # Validate restaurant exists
    try:
        restaurant = Restaurant.objects.get(id=data['restaurant_id'])
    except Restaurant.DoesNotExist:
        return Response(
            {'error': 'Restaurant not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Create outing
    outing = Outing.objects.create(
        group=group,
        restaurant=restaurant,
        title=data['title'],
        description=data.get('description', ''),
        outing_date=data['outing_date'],
        created_by=request.user
    )

    # Auto-add creator as attendee
    OutingAttendee.objects.create(outing=outing, user=request.user)

    output_serializer = OutingSerializer(outing, context={'request': request})
    return Response(output_serializer.data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_outing_detail(request, outing_id):
    """
    GET /api/outings/<id>/
    Outing detail with attendees
    """
    try:
        outing = Outing.objects.get(id=outing_id)
    except Outing.DoesNotExist:
        return Response(
            {'error': 'Outing not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is member of the group
    if not outing.group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    serializer = OutingSerializer(outing, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_outing(request, outing_id):
    """
    PUT /api/outings/<id>/
    Update outing (creator or group owner only)
    """
    try:
        outing = Outing.objects.get(id=outing_id)
    except Outing.DoesNotExist:
        return Response(
            {'error': 'Outing not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check permissions: creator or group owner
    if request.user != outing.created_by and request.user != outing.group.owner:
        return Response(
            {'error': 'You do not have permission to update this outing'},
            status=status.HTTP_403_FORBIDDEN
        )

    # Update allowed fields
    if 'title' in request.data:
        outing.title = request.data['title']
    if 'description' in request.data:
        outing.description = request.data['description']
    if 'outing_date' in request.data:
        outing.outing_date = request.data['outing_date']
    if 'status' in request.data:
        outing.status = request.data['status']

    outing.save()
    serializer = OutingSerializer(outing, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_outing_photo(request, outing_id):
    """
    POST /api/outings/<id>/photo/
    Upload outing photo (multipart)
    """
    try:
        outing = Outing.objects.get(id=outing_id)
    except Outing.DoesNotExist:
        return Response(
            {'error': 'Outing not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check permissions: creator or group owner
    if request.user != outing.created_by and request.user != outing.group.owner:
        return Response(
            {'error': 'You do not have permission to update this outing'},
            status=status.HTTP_403_FORBIDDEN
        )

    if 'photo' not in request.FILES:
        return Response(
            {'error': 'photo file is required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    outing.photo = request.FILES['photo']
    outing.save()

    serializer = OutingSerializer(outing, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def complete_outing(request, outing_id):
    """
    POST /api/outings/<id>/complete/
    Mark outing as completed
    """
    try:
        outing = Outing.objects.get(id=outing_id)
    except Outing.DoesNotExist:
        return Response(
            {'error': 'Outing not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check permissions: creator or group owner
    if request.user != outing.created_by and request.user != outing.group.owner:
        return Response(
            {'error': 'You do not have permission to complete this outing'},
            status=status.HTTP_403_FORBIDDEN
        )

    outing.status = 'completed'
    outing.save()

    serializer = OutingSerializer(outing, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def outing_history(request):
    """
    GET /api/outings/history/
    User's outing history across all groups, ordered by date desc
    """
    # Get all outings where user is an attendee
    outings = Outing.objects.filter(
        attendee_records__user=request.user
    ).select_related('group', 'restaurant', 'created_by').order_by('-outing_date')

    serializer = OutingSerializer(outings, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_outing_attendee(request, outing_id):
    """
    POST /api/outings/<id>/attendees/
    Add current user as attendee to outing
    """
    try:
        outing = Outing.objects.get(id=outing_id)
    except Outing.DoesNotExist:
        return Response(
            {'error': 'Outing not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user is member of the group
    if not outing.group.memberships.filter(user=request.user).exists():
        return Response(
            {'error': 'You are not a member of this group'},
            status=status.HTTP_403_FORBIDDEN
        )

    attendee, created = OutingAttendee.objects.get_or_create(
        outing=outing,
        user=request.user
    )

    status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
    return Response(
        {'message': 'Successfully joined outing' if created else 'Already attending outing'},
        status=status_code
    )


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def remove_outing_attendee(request, outing_id):
    """
    DELETE /api/outings/<id>/attendees/
    Remove current user as attendee from outing
    """
    try:
        outing = Outing.objects.get(id=outing_id)
    except Outing.DoesNotExist:
        return Response(
            {'error': 'Outing not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    try:
        attendee = OutingAttendee.objects.get(outing=outing, user=request.user)
    except OutingAttendee.DoesNotExist:
        return Response(
            {'error': 'You are not attending this outing'},
            status=status.HTTP_404_NOT_FOUND
        )

    attendee.delete()
    return Response(
        {'message': 'Successfully removed from outing'},
        status=status.HTTP_204_NO_CONTENT
    )

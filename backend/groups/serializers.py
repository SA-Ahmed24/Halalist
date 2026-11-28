from rest_framework import serializers
from django.db.models import Count, Q
from django.utils import timezone
from datetime import timedelta
from .models import Group, GroupMembership, Outing, OutingAttendee
from accounts.serializers import UserSerializer
from restaurants.serializers import RestaurantSerializer


class GroupMemberSerializer(serializers.Serializer):
    """Serializer for group members with role information"""
    id = serializers.IntegerField()
    email = serializers.EmailField()
    first_name = serializers.CharField()
    last_name = serializers.CharField()
    role = serializers.CharField()
    profile_photo = serializers.URLField(allow_null=True)

    def to_representation(self, instance):
        """Convert GroupMembership to member data"""
        if isinstance(instance, GroupMembership):
            user = instance.user
            return {
                'id': user.id,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'role': instance.role,
                'profile_photo': user.profile_photo.url if user.profile_photo else None,
            }
        return instance


class OutingAttendeeSerializer(serializers.ModelSerializer):
    """Serializer for outing attendees"""
    user = UserSerializer(read_only=True)

    class Meta:
        model = OutingAttendee
        fields = ['id', 'user', 'joined_at']
        read_only_fields = ['joined_at']


class OutingSerializer(serializers.ModelSerializer):
    """Serializer for Outing model with restaurant and attendees"""
    restaurant = RestaurantSerializer(read_only=True)
    attendees = serializers.SerializerMethodField()
    created_by = UserSerializer(read_only=True)
    attendee_count = serializers.SerializerMethodField()

    class Meta:
        model = Outing
        fields = [
            'id', 'group', 'restaurant', 'title', 'description', 'outing_date',
            'photo', 'status', 'created_by', 'created_at', 'updated_at',
            'attendees', 'attendee_count'
        ]
        read_only_fields = ['created_at', 'updated_at', 'created_by']

    def get_attendees(self, obj):
        """Get list of attendees for the outing"""
        attendee_records = obj.attendee_records.all()
        return OutingAttendeeSerializer(attendee_records, many=True).data

    def get_attendee_count(self, obj):
        """Get count of attendees"""
        return obj.attendee_records.count()


class OutingCreateSerializer(serializers.Serializer):
    """Serializer for creating a new outing"""
    group_id = serializers.IntegerField()
    restaurant_id = serializers.IntegerField()
    title = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True)
    outing_date = serializers.DateTimeField()


class GroupSerializer(serializers.ModelSerializer):
    """Serializer for Group model with members and outing stats"""
    members = serializers.SerializerMethodField()
    member_count = serializers.SerializerMethodField()
    recent_outings_count = serializers.SerializerMethodField()
    last_outing_date = serializers.SerializerMethodField()
    owner = UserSerializer(read_only=True)

    class Meta:
        model = Group
        fields = [
            'id', 'name', 'description', 'photo', 'owner', 'created_at', 'updated_at',
            'members', 'member_count', 'recent_outings_count', 'last_outing_date'
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_members(self, obj):
        """Get list of members with their roles"""
        memberships = obj.memberships.all()
        return GroupMemberSerializer(memberships, many=True).data

    def get_member_count(self, obj):
        """Get total member count"""
        return obj.memberships.count()

    def get_recent_outings_count(self, obj):
        """Get count of recent outings (last 30 days)"""
        thirty_days_ago = timezone.now() - timedelta(days=30)
        return obj.outings.filter(outing_date__gte=thirty_days_ago).count()

    def get_last_outing_date(self, obj):
        """Get the date of the most recent outing"""
        last_outing = obj.outings.order_by('-outing_date').first()
        return last_outing.outing_date if last_outing else None


class GroupCreateSerializer(serializers.Serializer):
    """Serializer for creating a new group"""
    name = serializers.CharField(max_length=100)
    description = serializers.CharField(required=False, allow_blank=True)
    member_ids = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        allow_empty=True
    )

    def validate_name(self, value):
        """Validate group name is not empty"""
        if not value or not value.strip():
            raise serializers.ValidationError("Group name cannot be empty")
        return value.strip()


class GroupDetailSerializer(serializers.ModelSerializer):
    """Detailed serializer for group with all information"""
    members = serializers.SerializerMethodField()
    member_count = serializers.SerializerMethodField()
    recent_outings = serializers.SerializerMethodField()
    owner = UserSerializer(read_only=True)

    class Meta:
        model = Group
        fields = [
            'id', 'name', 'description', 'photo', 'owner', 'created_at', 'updated_at',
            'members', 'member_count', 'recent_outings'
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_members(self, obj):
        """Get list of members with their roles"""
        memberships = obj.memberships.all()
        return GroupMemberSerializer(memberships, many=True).data

    def get_member_count(self, obj):
        """Get total member count"""
        return obj.memberships.count()

    def get_recent_outings(self, obj):
        """Get recent outings (next 30 days)"""
        thirty_days_from_now = timezone.now() + timedelta(days=30)
        outings = obj.outings.filter(
            outing_date__lte=thirty_days_from_now
        ).order_by('-outing_date')[:5]
        return OutingSerializer(outings, many=True, context=self.context).data

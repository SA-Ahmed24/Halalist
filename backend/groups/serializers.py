from rest_framework import serializers
from django.db.models import Q
from .models import Group, GroupMembership, Outing, OutingRSVP, OutingVerdict
from restaurants.serializers import RestaurantListSerializer
from accounts.models import CustomUser


class UserBasicSerializer(serializers.ModelSerializer):
    """Basic user information for nested serializers."""
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'email', 'profile_photo']


class GroupMembershipSerializer(serializers.ModelSerializer):
    """Serializer for group members with role information."""
    user = UserBasicSerializer(read_only=True)

    class Meta:
        model = GroupMembership
        fields = ['id', 'user', 'role', 'joined_at']
        read_only_fields = ['id', 'joined_at']


class GroupListSerializer(serializers.ModelSerializer):
    """Serializer for listing groups."""
    created_by = UserBasicSerializer(read_only=True)
    members_count = serializers.SerializerMethodField()
    user_role = serializers.SerializerMethodField()

    class Meta:
        model = Group
        fields = [
            'id', 'name', 'description', 'photo', 'created_by',
            'members_count', 'user_role', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by']

    def get_members_count(self, obj):
        return obj.members.count()

    def get_user_role(self, obj):
        """Get current user's role in this group."""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            membership = obj.memberships.filter(user=request.user).first()
            return membership.role if membership else None
        return None


class GroupDetailSerializer(serializers.ModelSerializer):
    """Full serializer for group detail view."""
    created_by = UserBasicSerializer(read_only=True)
    members = GroupMembershipSerializer(
        source='memberships',
        many=True,
        read_only=True
    )
    members_count = serializers.SerializerMethodField()
    user_role = serializers.SerializerMethodField()
    outings_count = serializers.SerializerMethodField()

    class Meta:
        model = Group
        fields = [
            'id', 'name', 'description', 'photo', 'created_by',
            'members', 'members_count', 'user_role', 'outings_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by', 'members']

    def get_members_count(self, obj):
        return obj.members.count()

    def get_user_role(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            membership = obj.memberships.filter(user=request.user).first()
            return membership.role if membership else None
        return None

    def get_outings_count(self, obj):
        return obj.outings.count()


class GroupCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating a new group."""
    class Meta:
        model = Group
        fields = ['name', 'description', 'photo']

    def create(self, validated_data):
        request = self.context.get('request')
        group = Group.objects.create(
            created_by=request.user,
            **validated_data
        )
        # Add creator as admin
        GroupMembership.objects.create(
            group=group,
            user=request.user,
            role='admin'
        )
        return group


class OutingRSVPSerializer(serializers.ModelSerializer):
    """Serializer for outing RSVP responses."""
    user = UserBasicSerializer(read_only=True)

    class Meta:
        model = OutingRSVP
        fields = ['id', 'user', 'status', 'created_at']
        read_only_fields = ['id', 'created_at', 'user']


class OutingVerdictSerializer(serializers.ModelSerializer):
    """Serializer for outing verdicts/reviews."""
    user = UserBasicSerializer(read_only=True)

    class Meta:
        model = OutingVerdict
        fields = ['id', 'user', 'verdict', 'rating', 'created_at']
        read_only_fields = ['id', 'created_at', 'user']

    def validate_rating(self, value):
        if not (1.0 <= value <= 5.0):
            raise serializers.ValidationError(
                "Rating must be between 1.0 and 5.0"
            )
        return value


class OutingListSerializer(serializers.ModelSerializer):
    """Serializer for listing outings."""
    created_by = UserBasicSerializer(read_only=True)
    restaurant = RestaurantListSerializer(read_only=True)
    rsvp_count = serializers.SerializerMethodField()
    attending_count = serializers.SerializerMethodField()
    user_rsvp_status = serializers.SerializerMethodField()

    class Meta:
        model = Outing
        fields = [
            'id', 'title', 'date', 'status', 'restaurant',
            'created_by', 'group_photo', 'rsvp_count', 'attending_count',
            'user_rsvp_status', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by']

    def get_rsvp_count(self, obj):
        return obj.rsvps.count()

    def get_attending_count(self, obj):
        return obj.rsvps.filter(status='going').count()

    def get_user_rsvp_status(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            rsvp = obj.rsvps.filter(user=request.user).first()
            return rsvp.status if rsvp else None
        return None


class OutingDetailSerializer(serializers.ModelSerializer):
    """Full serializer for outing detail view."""
    created_by = UserBasicSerializer(read_only=True)
    restaurant = RestaurantListSerializer(read_only=True)
    rsvps = OutingRSVPSerializer(many=True, read_only=True)
    verdicts = OutingVerdictSerializer(many=True, read_only=True)
    user_rsvp_status = serializers.SerializerMethodField()
    user_verdict = serializers.SerializerMethodField()

    class Meta:
        model = Outing
        fields = [
            'id', 'title', 'date', 'status', 'restaurant', 'group',
            'created_by', 'group_photo', 'rsvps', 'verdicts',
            'user_rsvp_status', 'user_verdict', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'created_at', 'updated_at', 'created_by', 'group', 'rsvps', 'verdicts'
        ]

    def get_user_rsvp_status(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            rsvp = obj.rsvps.filter(user=request.user).first()
            return rsvp.status if rsvp else None
        return None

    def get_user_verdict(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            verdict = obj.verdicts.filter(user=request.user).first()
            return OutingVerdictSerializer(verdict).data if verdict else None
        return None


class OutingCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating an outing."""
    restaurant_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = Outing
        fields = ['title', 'date', 'restaurant_id', 'group_photo']

    def validate_restaurant_id(self, value):
        if value is not None:
            from restaurants.models import Restaurant
            if not Restaurant.objects.filter(id=value).exists():
                raise serializers.ValidationError("Restaurant not found")
        return value

    def create(self, validated_data):
        request = self.context.get('request')
        group = self.context.get('group')
        restaurant_id = validated_data.pop('restaurant_id', None)

        outing = Outing.objects.create(
            group=group,
            created_by=request.user,
            restaurant_id=restaurant_id,
            **validated_data
        )
        # Creator automatically RSVPs as going
        OutingRSVP.objects.create(
            outing=outing,
            user=request.user,
            status='going'
        )
        return outing


class GroupMomentSerializer(serializers.Serializer):
    """
    Serializer for Group Moments: completed outings with verdicts,
    restaurant info, and group photos.
    """
    outing_id = serializers.IntegerField()
    title = serializers.CharField()
    date = serializers.DateTimeField()
    restaurant = RestaurantListSerializer()
    group_photo = serializers.ImageField()
    verdicts = OutingVerdictSerializer(many=True)
    attendees = UserBasicSerializer(many=True)

from rest_framework import serializers
from django.contrib.auth import authenticate
from accounts.models import CustomUser


class UserRegistrationSerializer(serializers.ModelSerializer):
    """
    Serializer for user registration. Validates email uniqueness,
    password strength, and password confirmation.
    """
    password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    password_confirm = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})

    class Meta:
        model = CustomUser
        fields = ('email', 'username', 'password', 'password_confirm', 'first_name', 'last_name')
        extra_kwargs = {
            'first_name': {'required': False},
            'last_name': {'required': False},
        }

    def validate(self, data):
        """Validate password match and other fields"""
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({'password': 'Passwords do not match.'})

        if len(data['password']) < 8:
            raise serializers.ValidationError({'password': 'Password must be at least 8 characters long.'})

        if CustomUser.objects.filter(email=data['email']).exists():
            raise serializers.ValidationError({'email': 'Email already registered.'})

        return data

    def create(self, validated_data):
        """Create user with hashed password"""
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        user = CustomUser(**validated_data)
        user.set_password(password)
        user.save()
        return user


class UserLoginSerializer(serializers.Serializer):
    """
    Serializer for user login. Authenticates user with email and password.
    """
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, style={'input_type': 'password'})

    def validate(self, data):
        """Authenticate user with email and password"""
        try:
            user = CustomUser.objects.get(email=data['email'])
        except CustomUser.DoesNotExist:
            raise serializers.ValidationError({'email': 'User with this email does not exist.'})

        if not user.check_password(data['password']):
            raise serializers.ValidationError({'password': 'Invalid password.'})

        data['user'] = user
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for user profile. Displays and updates user information.
    Some fields are read-only to prevent modification.
    """
    class Meta:
        model = CustomUser
        fields = (
            'id', 'email', 'username', 'first_name', 'last_name', 'phone',
            'profile_photo', 'taste_signature', 'taste_score', 'onboarding_complete',
            'auth_provider', 'created_at', 'updated_at'
        )
        read_only_fields = (
            'id', 'email', 'taste_score', 'auth_provider', 'created_at', 'updated_at'
        )


class OnboardingSerializer(serializers.Serializer):
    """
    Serializer for user onboarding. Handles cuisine preferences,
    dietary restrictions, price range, and dining occasions.
    """
    cuisines = serializers.ListField(
        child=serializers.CharField(),
        required=True,
        help_text="List of preferred cuisines (e.g., ['Italian', 'Mediterranean', 'Japanese'])"
    )
    dietary_restrictions = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        help_text="List of dietary restrictions (e.g., ['Vegan', 'Gluten-Free'])"
    )
    price_range = serializers.CharField(
        required=True,
        help_text="Price range preference: '$', '$$', '$$$', or '$$$$'"
    )
    dining_occasions = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        help_text="Dining occasions (e.g., ['Casual', 'Fine Dining'])"
    )

    def validate_price_range(self, value):
        """Validate price range format"""
        valid_ranges = ['$', '$$', '$$$', '$$$$']
        if value not in valid_ranges:
            raise serializers.ValidationError(f"Price range must be one of {valid_ranges}")
        return value

    def validate(self, data):
        """Validate onboarding data"""
        if not data.get('cuisines') or len(data['cuisines']) == 0:
            raise serializers.ValidationError({'cuisines': 'At least one cuisine must be selected.'})

        return data


class GoogleAuthSerializer(serializers.Serializer):
    """
    Serializer for Google OAuth authentication.
    Accepts Google ID token from frontend.
    """
    token = serializers.CharField(required=True, help_text="Google ID token from frontend")


class AppleAuthSerializer(serializers.Serializer):
    """
    Serializer for Apple OAuth authentication.
    Accepts Apple identity token and authorization code.
    """
    token = serializers.CharField(required=True, help_text="Apple identity token")
    code = serializers.CharField(required=True, help_text="Apple authorization code")

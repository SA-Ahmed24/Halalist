from rest_framework import status, viewsets, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate

from accounts.models import CustomUser
from accounts.serializers import (
    UserRegistrationSerializer,
    UserLoginSerializer,
    UserProfileSerializer,
    OnboardingSerializer,
    GoogleAuthSerializer,
    AppleAuthSerializer,
)


class RegisterView(generics.CreateAPIView):
    """
    POST /register/ - Register a new user with email and password.
    Returns access and refresh JWT tokens upon successful registration.
    """
    queryset = CustomUser.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = (permissions.AllowAny,)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)

        return Response({
            'user': UserProfileSerializer(user).data,
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'message': 'User registered successfully. Please complete onboarding.'
        }, status=status.HTTP_201_CREATED)


class LoginView(generics.GenericAPIView):
    """
    POST /login/ - Authenticate user with email and password.
    Returns access and refresh JWT tokens upon successful authentication.
    """
    serializer_class = UserLoginSerializer
    permission_classes = (permissions.AllowAny,)

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)

        return Response({
            'user': UserProfileSerializer(user).data,
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'message': 'Login successful.'
        }, status=status.HTTP_200_OK)


class ProfileView(generics.RetrieveUpdateAPIView):
    """
    GET /profile/ - Retrieve authenticated user's profile.
    PATCH /profile/ - Update authenticated user's profile (phone, first/last name, profile_photo).
    """
    serializer_class = UserProfileSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_object(self):
        return self.request.user

    def retrieve(self, request, *args, **kwargs):
        """GET - Retrieve user profile"""
        user = self.get_object()
        serializer = self.get_serializer(user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def partial_update(self, request, *args, **kwargs):
        """PATCH - Update user profile (partial update)"""
        user = self.get_object()
        serializer = self.get_serializer(user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({
            'user': serializer.data,
            'message': 'Profile updated successfully.'
        }, status=status.HTTP_200_OK)


class OnboardingView(generics.GenericAPIView):
    """
    POST /onboarding/ - Submit user onboarding preferences.
    Sets onboarding_complete=True and stores cuisine/dietary/price preferences.
    """
    serializer_class = OnboardingSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        user.onboarding_prefs = {
            'cuisines': serializer.validated_data.get('cuisines', []),
            'dietary_restrictions': serializer.validated_data.get('dietary_restrictions', []),
            'price_range': serializer.validated_data.get('price_range'),
            'dining_occasions': serializer.validated_data.get('dining_occasions', []),
        }
        user.taste_signature = serializer.validated_data.get('cuisines', [])[:3]
        user.onboarding_complete = True
        user.save()

        return Response({
            'user': UserProfileSerializer(user).data,
            'message': 'Onboarding completed successfully.'
        }, status=status.HTTP_200_OK)


class GoogleAuthView(generics.GenericAPIView):
    """
    POST /google-auth/ - Authenticate or register user with Google OAuth.
    Accepts Google ID token from frontend.
    Returns JWT tokens and user data.

    NOTE: Token validation with Google servers can be implemented
    when Google OAuth credentials are available.
    """
    serializer_class = GoogleAuthSerializer
    permission_classes = (permissions.AllowAny,)

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = serializer.validated_data.get('token')

        # TODO: Validate token with Google's OAuth2 API
        # from google.auth.transport import requests
        # from google.oauth2 import id_token
        # try:
        #     idinfo = id_token.verify_oauth2_token(token, requests.Request(), GOOGLE_CLIENT_ID)
        #     email = idinfo.get('email')
        #     first_name = idinfo.get('given_name', '')
        #     last_name = idinfo.get('family_name', '')
        # except ValueError:
        #     return Response({'error': 'Invalid Google token'}, status=status.HTTP_400_BAD_REQUEST)

        # Placeholder implementation
        return Response({
            'message': 'Google authentication endpoint ready. Token validation pending implementation.',
            'status': 'placeholder'
        }, status=status.HTTP_200_OK)


class AppleAuthView(generics.GenericAPIView):
    """
    POST /apple-auth/ - Authenticate or register user with Apple OAuth.
    Accepts Apple identity token and authorization code.
    Returns JWT tokens and user data.

    NOTE: Token validation with Apple servers can be implemented
    when Apple OAuth credentials are available.
    """
    serializer_class = AppleAuthSerializer
    permission_classes = (permissions.AllowAny,)

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = serializer.validated_data.get('token')
        code = serializer.validated_data.get('code')

        # TODO: Validate token and code with Apple's OAuth2 API
        # Reference: https://developer.apple.com/documentation/sign_in_with_apple/validating_tokens

        # Placeholder implementation
        return Response({
            'message': 'Apple authentication endpoint ready. Token validation pending implementation.',
            'status': 'placeholder'
        }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def logout_view(request):
    """
    POST /logout/ - Logout user by blacklisting refresh token.
    Optional: Can be used if token blacklist is implemented.
    """
    try:
        refresh_token = request.data.get('refresh')
        if refresh_token:
            # If implementing token blacklist, add to blacklist here
            return Response(
                {'message': 'Logout successful.'},
                status=status.HTTP_200_OK
            )
        return Response(
            {'error': 'Refresh token required.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_400_BAD_REQUEST
        )


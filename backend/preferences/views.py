from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import UserPreferences
from .serializers import UserPreferencesSerializer


class UserPreferencesView(generics.RetrieveUpdateAPIView):
    """
    Get or update user preferences
    """
    serializer_class = UserPreferencesSerializer
    permission_classes = [IsAuthenticated]
    
    def get_object(self):
        preferences, created = UserPreferences.objects.get_or_create(
            user=self.request.user
        )
        return preferences


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_or_update_preferences(request):
    """
    Create or update user preferences (used during onboarding)
    """
    preferences, created = UserPreferences.objects.get_or_create(
        user=request.user
    )
    
    serializer = UserPreferencesSerializer(
        preferences,
        data=request.data,
        partial=True
    )
    
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

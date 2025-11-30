from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import SignupView, LoginView, user_profile

urlpatterns = [
    # Authentication endpoints (for /api/auth/)
    path('signup/', SignupView.as_view(), name='signup'),
    path('login/', LoginView.as_view(), name='login'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    # User endpoints (for /api/users/)
    path('me/', user_profile, name='user_profile'),
]


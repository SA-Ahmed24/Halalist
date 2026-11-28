from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from accounts import views

app_name = 'accounts'

urlpatterns = [
    # Authentication endpoints
    path('register/', views.RegisterView.as_view(), name='register'),
    path('login/', views.LoginView.as_view(), name='login'),
    path('logout/', views.logout_view, name='logout'),

    # Token refresh endpoint
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # User profile endpoints
    path('profile/', views.ProfileView.as_view(), name='profile'),

    # Onboarding endpoint
    path('onboarding/', views.OnboardingView.as_view(), name='onboarding'),

    # OAuth endpoints
    path('google-auth/', views.GoogleAuthView.as_view(), name='google_auth'),
    path('apple-auth/', views.AppleAuthView.as_view(), name='apple_auth'),
]

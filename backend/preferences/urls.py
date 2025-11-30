from django.urls import path
from .views import UserPreferencesView, create_or_update_preferences

urlpatterns = [
    path('', UserPreferencesView.as_view(), name='user-preferences'),
    path('update/', create_or_update_preferences, name='update-preferences'),
]

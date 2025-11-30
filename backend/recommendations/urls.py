from django.urls import path
from .views import quick_pick

urlpatterns = [
    path('quick-pick/', quick_pick, name='quick-pick'),
]

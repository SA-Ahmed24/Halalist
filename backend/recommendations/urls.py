from django.urls import path
from .views import quick_pick, group_pick

urlpatterns = [
    path('quick-pick/', quick_pick, name='quick-pick'),
    path('group-pick/', group_pick, name='group-pick'),
]

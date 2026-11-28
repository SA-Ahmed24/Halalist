"""
URL configuration for the AI Quick Pick Engine.
"""
from django.urls import path
from . import views

app_name = 'ai_engine'

urlpatterns = [
    path('', views.solo_quick_pick, name='solo_quick_pick'),
    path('group/', views.group_quick_pick, name='group_quick_pick'),
]

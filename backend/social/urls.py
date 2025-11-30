from django.urls import path
from .views import (
    FriendListView,
    search_friends,
    send_friend_request,
    accept_friend_request,
    get_pending_requests,
    get_friend_liked_restaurants,
)

urlpatterns = [
    path('', FriendListView.as_view(), name='friend-list'),
    path('search/', search_friends, name='friend-search'),
    path('request/', send_friend_request, name='friend-request'),
    path('accept/<int:friendship_id>/', accept_friend_request, name='friend-accept'),
    path('pending/', get_pending_requests, name='friend-pending'),
    path('<int:friend_id>/liked-restaurants/', get_friend_liked_restaurants, name='friend-liked-restaurants'),
]

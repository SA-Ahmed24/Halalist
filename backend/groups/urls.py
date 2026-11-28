from django.urls import path
from .views import (
    GroupListCreateView,
    GroupDetailView,
    add_group_members,
    remove_group_member,
    list_group_outings,
    create_outing,
    get_outing_detail,
    update_outing,
    upload_outing_photo,
    complete_outing,
    outing_history,
    add_outing_attendee,
    remove_outing_attendee,
)

urlpatterns = [
    # Group endpoints
    path('', GroupListCreateView.as_view(), name='group-list-create'),
    path('<int:pk>/', GroupDetailView.as_view(), name='group-detail'),
    path('<int:group_id>/members/', add_group_members, name='add-group-members'),
    path('<int:group_id>/members/<int:user_id>/', remove_group_member, name='remove-group-member'),
    path('<int:group_id>/outings/', list_group_outings, name='list-group-outings'),

    # Outing endpoints
    path('outings/', create_outing, name='create-outing'),
    path('outings/<int:outing_id>/', get_outing_detail, name='outing-detail'),
    path('outings/<int:outing_id>/update/', update_outing, name='update-outing'),
    path('outings/<int:outing_id>/photo/', upload_outing_photo, name='upload-outing-photo'),
    path('outings/<int:outing_id>/complete/', complete_outing, name='complete-outing'),
    path('outings/<int:outing_id>/attendees/', add_outing_attendee, name='add-outing-attendee'),
    path('outings/<int:outing_id>/attendees/remove/', remove_outing_attendee, name='remove-outing-attendee'),
    path('outings/history/', outing_history, name='outing-history'),
]

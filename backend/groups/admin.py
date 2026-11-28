from django.contrib import admin
from .models import Group, GroupMembership, Outing, OutingAttendee


@admin.register(Group)
class GroupAdmin(admin.ModelAdmin):
    list_display = ['name', 'owner', 'created_at', 'member_count']
    list_filter = ['created_at', 'updated_at']
    search_fields = ['name', 'owner__email']
    readonly_fields = ['created_at', 'updated_at']

    def member_count(self, obj):
        return obj.memberships.count()
    member_count.short_description = 'Members'


@admin.register(GroupMembership)
class GroupMembershipAdmin(admin.ModelAdmin):
    list_display = ['user', 'group', 'role', 'joined_at']
    list_filter = ['role', 'joined_at', 'group']
    search_fields = ['user__email', 'group__name']
    readonly_fields = ['joined_at']


@admin.register(Outing)
class OutingAdmin(admin.ModelAdmin):
    list_display = ['title', 'group', 'restaurant', 'outing_date', 'status', 'attendee_count']
    list_filter = ['status', 'outing_date', 'created_at', 'group']
    search_fields = ['title', 'group__name', 'restaurant__name']
    readonly_fields = ['created_at', 'updated_at']

    def attendee_count(self, obj):
        return obj.attendee_records.count()
    attendee_count.short_description = 'Attendees'


@admin.register(OutingAttendee)
class OutingAttendeeAdmin(admin.ModelAdmin):
    list_display = ['user', 'outing', 'joined_at']
    list_filter = ['joined_at', 'outing__group']
    search_fields = ['user__email', 'outing__title']
    readonly_fields = ['joined_at']

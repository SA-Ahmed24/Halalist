from django.contrib import admin
from .models import Group, GroupMembership, Outing, OutingRSVP, OutingVerdict


@admin.register(Group)
class GroupAdmin(admin.ModelAdmin):
    list_display = ['name', 'created_by', 'members_count', 'created_at']
    list_filter = ['created_at']
    search_fields = ['name', 'created_by__email']
    readonly_fields = ['created_at', 'updated_at']

    def members_count(self, obj):
        return obj.members.count()
    members_count.short_description = 'Members'


@admin.register(GroupMembership)
class GroupMembershipAdmin(admin.ModelAdmin):
    list_display = ['user', 'group', 'role', 'joined_at']
    list_filter = ['role', 'joined_at']
    search_fields = ['user__email', 'group__name']


@admin.register(Outing)
class OutingAdmin(admin.ModelAdmin):
    list_display = ['title', 'group', 'restaurant', 'date', 'status', 'created_by']
    list_filter = ['status', 'date']
    search_fields = ['title', 'group__name', 'restaurant__name']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(OutingRSVP)
class OutingRSVPAdmin(admin.ModelAdmin):
    list_display = ['user', 'outing', 'status', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['user__email', 'outing__title']


@admin.register(OutingVerdict)
class OutingVerdictAdmin(admin.ModelAdmin):
    list_display = ['user', 'outing', 'rating', 'verdict', 'created_at']
    list_filter = ['rating', 'created_at']
    search_fields = ['user__email', 'outing__title', 'verdict']

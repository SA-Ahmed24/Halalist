from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from accounts.models import CustomUser


@admin.register(CustomUser)
class CustomUserAdmin(BaseUserAdmin):
    """
    Admin interface for CustomUser model.
    Extends Django's built-in UserAdmin with additional custom fields.
    """
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Halalist Profile', {
            'fields': (
                'phone',
                'profile_photo',
                'taste_signature',
                'taste_score',
                'onboarding_complete',
                'onboarding_prefs',
                'auth_provider',
            )
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    readonly_fields = ('created_at', 'updated_at')

    list_display = (
        'email',
        'username',
        'first_name',
        'last_name',
        'auth_provider',
        'onboarding_complete',
        'created_at',
    )

    list_filter = (
        'auth_provider',
        'onboarding_complete',
        'created_at',
    )

    search_fields = ('email', 'username', 'first_name', 'last_name')

    ordering = ('-created_at',)

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'username', 'password1', 'password2'),
        }),
    )

from rest_framework.permissions import BasePermission


class IsRestaurantOwner(BasePermission):
    """
    Permission that checks if user is marked as a restaurant owner.
    """
    message = "You must be a restaurant owner to access this endpoint."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_restaurant_owner)


class IsRestaurantOwnerOrReadOnly(BasePermission):
    """
    Permission that allows restaurant owners full access, others read-only.
    """
    message = "Only restaurant owners can perform this action."

    def has_permission(self, request, view):
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_restaurant_owner)


class IsOwnRestaurantOwner(BasePermission):
    """
    Permission that checks if user owns the specific restaurant being accessed.
    Requires 'restaurant_id' in request or view kwargs.
    """
    message = "You can only access analytics for restaurants you own."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_restaurant_owner)

    def has_object_permission(self, request, view, obj):
        # obj is a Restaurant instance
        return obj.owner == request.user

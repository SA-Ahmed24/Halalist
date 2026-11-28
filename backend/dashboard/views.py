from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from django.utils import timezone
from django.db.models import Count, Sum, Q, F, DecimalField
from django.db.models.functions import TruncDate
from datetime import timedelta, date
from collections import defaultdict, Counter
from decimal import Decimal

from .models import RestaurantOwner, RestaurantView, DashboardSnapshot
from restaurants.models import Restaurant, RestaurantLike
from billing.models import BillSplit, Receipt
from groups.models import Outing
from accounts.models import CustomUser
from .serializers import (
    DashboardOverviewSerializer,
    DishesOverviewSerializer,
    CustomerDemographicsSerializer,
    RestaurantOwnerSerializer,
    RestaurantInfoSerializer,
)


class OwnerVerificationMixin:
    """Mixin to verify that authenticated user is an owner of the requested restaurant."""

    def get_restaurant_for_owner(self, user, restaurant_id=None):
        """Get restaurant owned by the authenticated user."""
        if restaurant_id:
            try:
                owner = RestaurantOwner.objects.get(
                    user=user,
                    restaurant_id=restaurant_id,
                    is_active=True
                )
                return owner.restaurant
            except RestaurantOwner.DoesNotExist:
                return None
        else:
            # Get the first active restaurant owned by the user
            owner = RestaurantOwner.objects.filter(
                user=user,
                is_active=True
            ).first()
            return owner.restaurant if owner else None


class DashboardOverviewViewSet(OwnerVerificationMixin, viewsets.ViewSet):
    """API endpoint for dashboard overview with metrics."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'])
    def overview(self, request):
        """Get dashboard overview with metrics for last 30 days."""
        restaurant = self.get_restaurant_for_owner(request.user)

        if not restaurant:
            return Response(
                {'error': 'User is not an active restaurant owner'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Get date range
        end_date = timezone.now()
        start_date = end_date - timedelta(days=30)
        prev_start_date = start_date - timedelta(days=30)

        # Current period metrics
        current_views = RestaurantView.objects.filter(
            restaurant=restaurant,
            created_at__gte=start_date,
            created_at__lte=end_date,
            view_type='page_view'
        ).count()

        direction_clicks = RestaurantView.objects.filter(
            restaurant=restaurant,
            created_at__gte=start_date,
            created_at__lte=end_date,
            view_type='direction_click'
        ).count()

        total_likes = RestaurantLike.objects.filter(
            restaurant=restaurant
        ).count()

        outing_bookings = Outing.objects.filter(
            restaurant=restaurant,
            created_at__gte=start_date,
            created_at__lte=end_date
        ).count()

        # Previous period metrics for trend calculation
        prev_views = RestaurantView.objects.filter(
            restaurant=restaurant,
            created_at__gte=prev_start_date,
            created_at__lte=start_date,
            view_type='page_view'
        ).count()

        prev_clicks = RestaurantView.objects.filter(
            restaurant=restaurant,
            created_at__gte=prev_start_date,
            created_at__lte=start_date,
            view_type='direction_click'
        ).count()

        prev_likes = RestaurantLike.objects.filter(
            restaurant=restaurant,
            created_at__gte=prev_start_date,
            created_at__lte=start_date
        ).count()

        prev_bookings = Outing.objects.filter(
            restaurant=restaurant,
            created_at__gte=prev_start_date,
            created_at__lte=start_date
        ).count()

        # Calculate trends (percentage change)
        def calculate_trend(current, previous):
            if previous == 0:
                return 0.0 if current == 0 else 100.0
            return ((current - previous) / previous) * 100

        views_trend = calculate_trend(current_views, prev_views)
        clicks_trend = calculate_trend(direction_clicks, prev_clicks)
        likes_trend = calculate_trend(total_likes, prev_likes)
        bookings_trend = calculate_trend(outing_bookings, prev_bookings)

        # Get daily metrics for last 30 days
        daily_metrics = []
        for i in range(30):
            current_day = (end_date - timedelta(days=29 - i)).date()

            views = RestaurantView.objects.filter(
                restaurant=restaurant,
                created_at__date=current_day,
                view_type='page_view'
            ).count()

            direction = RestaurantView.objects.filter(
                restaurant=restaurant,
                created_at__date=current_day,
                view_type='direction_click'
            ).count()

            phone = RestaurantView.objects.filter(
                restaurant=restaurant,
                created_at__date=current_day,
                view_type='phone_click'
            ).count()

            website = RestaurantView.objects.filter(
                restaurant=restaurant,
                created_at__date=current_day,
                view_type='website_click'
            ).count()

            likes = RestaurantLike.objects.filter(
                restaurant=restaurant,
                created_at__date=current_day
            ).count()

            bookings = Outing.objects.filter(
                restaurant=restaurant,
                created_at__date=current_day
            ).count()

            daily_metrics.append({
                'date': current_day,
                'views': views,
                'direction_clicks': direction,
                'phone_clicks': phone,
                'website_clicks': website,
                'likes': likes,
                'outing_bookings': bookings,
            })

        overview_data = {
            'total_views': current_views,
            'direction_clicks': direction_clicks,
            'total_likes': total_likes,
            'outing_bookings': outing_bookings,
            'views_trend': views_trend,
            'clicks_trend': clicks_trend,
            'likes_trend': likes_trend,
            'bookings_trend': bookings_trend,
            'daily_metrics': daily_metrics,
        }

        serializer = DashboardOverviewSerializer(overview_data)
        return Response(serializer.data)


class DishPopularityViewSet(OwnerVerificationMixin, viewsets.ViewSet):
    """API endpoint for popular dishes based on receipt data."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'])
    def dishes(self, request):
        """Get top 20 most popular dishes from receipt data."""
        restaurant = self.get_restaurant_for_owner(request.user)

        if not restaurant:
            return Response(
                {'error': 'User is not an active restaurant owner'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Get all receipts for outings at this restaurant
        receipts = Receipt.objects.filter(
            outing__restaurant=restaurant
        ).values('items')

        # Aggregate dish data
        dish_counter = Counter()
        dish_revenue = defaultdict(Decimal)

        for receipt in receipts:
            if receipt['items']:
                for item in receipt['items']:
                    dish_name = item.get('name', 'Unknown')
                    quantity = item.get('quantity', 1)
                    price = item.get('price', 0)

                    dish_counter[dish_name] += quantity
                    dish_revenue[dish_name] += Decimal(str(price * quantity))

        # Create top dishes list
        top_dishes = []
        for rank, (dish_name, order_count) in enumerate(
            dish_counter.most_common(20), start=1
        ):
            top_dishes.append({
                'rank': rank,
                'name': dish_name,
                'order_count': order_count,
                'total_revenue': float(dish_revenue[dish_name]),
            })

        result = {'top_dishes': top_dishes}
        serializer = DishesOverviewSerializer(result)
        return Response(serializer.data)


class CustomerDemographicsViewSet(OwnerVerificationMixin, viewsets.ViewSet):
    """API endpoint for customer demographics and preferences."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'])
    def demographics(self, request):
        """Get customer demographics including cuisine, visit frequency, and price preferences."""
        restaurant = self.get_restaurant_for_owner(request.user)

        if not restaurant:
            return Response(
                {'error': 'User is not an active restaurant owner'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Get all users who have visited this restaurant
        visitor_ids = RestaurantView.objects.filter(
            restaurant=restaurant,
            user__isnull=False
        ).values_list('user_id', flat=True).distinct()

        # Get cuisine preferences from these visitors' taste signatures
        cuisine_counter = Counter()
        visitors = CustomUser.objects.filter(id__in=visitor_ids)
        for visitor in visitors:
            if visitor.taste_signature:
                for cuisine in visitor.taste_signature[:3]:
                    cuisine_counter[cuisine] += 1

        # Normalize to percentages
        total_visitors = len(visitor_ids)
        cuisine_preferences = []
        for cuisine, count in cuisine_counter.most_common(10):
            cuisine_preferences.append({
                'cuisine': cuisine,
                'count': count,
                'percentage': (count / total_visitors * 100) if total_visitors > 0 else 0,
            })

        # Visit frequency: count outings per visitor
        visit_frequency_counter = defaultdict(int)
        for visitor_id in visitor_ids:
            visit_count = Outing.objects.filter(
                restaurant=restaurant,
                created_by_id=visitor_id
            ).count()

            if visit_count == 0:
                freq_range = '0'
            elif visit_count == 1:
                freq_range = '1'
            elif visit_count <= 3:
                freq_range = '2-3'
            else:
                freq_range = '4+'

            visit_frequency_counter[freq_range] += 1

        # Normalize visit frequency
        visit_frequency = []
        frequency_labels = ['1', '2-3', '4+']
        for freq_range in frequency_labels:
            count = visit_frequency_counter.get(freq_range, 0)
            visit_frequency.append({
                'frequency_range': f'{freq_range} visits/month',
                'count': count,
                'percentage': (count / total_visitors * 100) if total_visitors > 0 else 0,
            })

        # Price preferences based on restaurant types visited
        price_counter = Counter()
        for visitor_id in visitor_ids:
            visited_restaurants = Outing.objects.filter(
                created_by_id=visitor_id
            ).values_list('restaurant__price_range', flat=True).distinct()

            for price_range in visited_restaurants:
                if price_range:
                    price_counter[price_range] += 1

        # Normalize price preferences
        price_preferences = []
        for price_range, count in price_counter.most_common():
            price_preferences.append({
                'price_range': f'{"$" * count if count <= 4 else "$$$$"}',  # Convert count to symbols
                'count': count,
                'percentage': (count / total_visitors * 100) if total_visitors > 0 else 0,
            })

        result = {
            'cuisine_preferences': cuisine_preferences,
            'visit_frequency': visit_frequency,
            'price_preferences': price_preferences,
        }

        serializer = CustomerDemographicsSerializer(result)
        return Response(serializer.data)


class OwnerLoginViewSet(viewsets.ViewSet):
    """API endpoint for restaurant owner login."""
    permission_classes = [AllowAny]

    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def login(self, request):
        """Authenticate restaurant owner and return JWT tokens."""
        email = request.data.get('email', '').strip()
        password = request.data.get('password', '').strip()

        # Validate required fields
        if not email or not password:
            return Response(
                {'error': 'Email and password are required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Authenticate user
        try:
            user = CustomUser.objects.get(email=email)
        except CustomUser.DoesNotExist:
            return Response(
                {'error': 'Invalid email or password'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.check_password(password):
            return Response(
                {'error': 'Invalid email or password'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Check if user is an active restaurant owner
        owner = RestaurantOwner.objects.filter(
            user=user,
            is_active=True
        ).first()

        if not owner:
            return Response(
                {'error': 'User is not an active restaurant owner'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)

        restaurant_data = RestaurantInfoSerializer(owner.restaurant).data

        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': {
                'id': user.id,
                'email': user.email,
                'username': user.username,
            },
            'restaurant': restaurant_data,
            'subscription_tier': owner.subscription_tier,
        })

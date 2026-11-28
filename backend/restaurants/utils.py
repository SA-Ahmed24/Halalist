"""
Utility functions for the restaurants app.
"""
import math
from django.db.models import F, FloatField
from django.db.models.functions import Sqrt, Power, ACos, Cos, Radians, Sin


def haversine_distance(lat1, lng1, lat2, lng2):
    """
    Calculate the great circle distance between two points
    on the earth (specified in decimal degrees)

    Returns distance in kilometers.
    """
    # Convert decimal degrees to radians
    lat1_rad = math.radians(lat1)
    lng1_rad = math.radians(lng1)
    lat2_rad = math.radians(lat2)
    lng2_rad = math.radians(lng2)

    # Haversine formula
    dlat = lat2_rad - lat1_rad
    dlng = lng2_rad - lng1_rad

    a = (math.sin(dlat / 2) ** 2 +
         math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlng / 2) ** 2)

    c = 2 * math.asin(math.sqrt(a))

    # Radius of earth in kilometers
    r = 6371

    return c * r


def annotate_distance_to_queryset(queryset, user_lat, user_lng):
    """
    Annotate queryset with distance field using Haversine formula via database.

    This uses Django ORM to calculate distance directly in the database,
    which is more efficient than calculating in Python.

    Returns annotated queryset with 'distance' field.
    """
    # Using the law of cosines formula (simpler than haversine in SQL)
    # distance = R * arccos(sin(lat1) * sin(lat2) + cos(lat1) * cos(lat2) * cos(lng1 - lng2))
    # where R is Earth's radius (6371 km)

    user_lat_rad = math.radians(user_lat)
    user_lng_rad = math.radians(user_lng)

    return queryset.annotate(
        distance=ACos(
            Sin(Radians(F('latitude'))) * math.sin(user_lat_rad) +
            Cos(Radians(F('latitude'))) * math.cos(user_lat_rad) *
            Cos(Radians(F('longitude')) - user_lng_rad)
        ) * 6371,  # Earth radius in km
        distance_double=F('distance')  # Store as FloatField
    ).extra(
        select={'distance': '6371 * acos(sin(radians(%s)) * sin(radians(latitude)) + cos(radians(%s)) * cos(radians(latitude)) * cos(radians(%s) - radians(longitude)))'},
        select_params=[user_lat, user_lat, user_lng],
    )

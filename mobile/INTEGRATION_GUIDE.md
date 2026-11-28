# Restaurant Discovery Integration Guide

## Quick Start

All components are ready to use. No additional setup required beyond what's already in the project.

## File Locations & Imports

### Service
```typescript
import {
  getRestaurants,
  searchRestaurants,
  getNearbyRestaurants,
  toggleLike,
  getRestaurantById,
  unlikeRestaurant
} from '@/services/restaurants';
```

### Types
```typescript
import {
  Restaurant,
  RestaurantFilters,
  HalalType,
  BusinessHours
} from '@/types/restaurant';
```

### Components
```typescript
import HalalBadge from '@/components/restaurant/HalalBadge';
import RestaurantCard from '@/components/restaurant/RestaurantCard';
import FilterSheet from '@/components/restaurant/FilterSheet';
```

## Screen Routes

### Home/Discovery
- Route: `/` (tab)
- File: `app/(tabs)/index.tsx`
- Shows restaurant feed with search and filters

### Restaurant Detail
- Route: `/restaurant/[id]`
- File: `app/restaurant/[id].tsx`
- Shows detailed restaurant information

## Using the Service

### Get Restaurants List
```typescript
import { getRestaurants } from '@/services/restaurants';

const response = await getRestaurants({
  cuisine_type: 'Indian',
  halal_type: 'certified',
  price_range: '$$',
  page: 1,
});
```

### Search
```typescript
import { searchRestaurants } from '@/services/restaurants';

const results = await searchRestaurants('butter chicken', {
  halal_type: 'hand_slaughter',
  page: 1,
});
```

### Get by ID
```typescript
import { getRestaurantById } from '@/services/restaurants';

const restaurant = await getRestaurantById('restaurant-id');
```

### Like/Unlike
```typescript
import { toggleLike, unlikeRestaurant } from '@/services/restaurants';

// Toggle like
await toggleLike('restaurant-id');

// Explicit unlike
await unlikeRestaurant('restaurant-id');
```

### Nearby
```typescript
import { getNearbyRestaurants } from '@/services/restaurants';

const nearby = await getNearbyRestaurants(
  43.6532, // latitude
  -79.3832, // longitude (Toronto)
  5, // radius in km
  { halal_type: 'certified' }
);
```

## Using Components

### HalalBadge
```typescript
import HalalBadge from '@/components/restaurant/HalalBadge';

<HalalBadge
  type="hand_slaughter"
  size="medium"
/>
```

Halal types: `'hand_slaughter' | 'machine_slaughter' | 'certified' | 'muslim_owned'`
Sizes: `'small' | 'medium' | 'large'`

### RestaurantCard
```typescript
import RestaurantCard from '@/components/restaurant/RestaurantCard';

<RestaurantCard
  restaurant={restaurantObject}
  onPress={() => router.push(`/restaurant/${restaurant.id}`)}
  onLikePress={async () => toggleLike(restaurant.id)}
/>
```

### FilterSheet
```typescript
import { useState } from 'react';
import FilterSheet from '@/components/restaurant/FilterSheet';

function MyScreen() {
  const [filterVisible, setFilterVisible] = useState(false);

  const handleApplyFilters = (filters) => {
    // Apply filters
    setFilterVisible(false);
  };

  return (
    <>
      <Button onPress={() => setFilterVisible(true)}>
        Open Filters
      </Button>

      <FilterSheet
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        onApply={handleApplyFilters}
      />
    </>
  );
}
```

## Halal Types

Each type has distinct visual identity:

| Type | Icon | Color | Use Case |
|------|------|-------|----------|
| `hand_slaughter` | ✋ | Emerald (#10B981) | Traditional halal |
| `machine_slaughter` | ⚙️ | Blue (#3B82F6) | Industrial halal |
| `certified` | ✓ | Saffron (#E8913A) | Halal board certified |
| `muslim_owned` | ☪️ | Plum (#2D1B3D) | Muslim-owned business |

## Backend API Contract

These are the expected endpoints:

```
GET /api/restaurants/
Query params: cuisine_type, halal_type, price_range, neighborhood, ordering, page, limit, search, latitude, longitude, radius_km

GET /api/restaurants/{id}/
Returns: Restaurant object

POST /api/restaurants/likes/
Body: { restaurant_id: string }
Returns: RestaurantLike object

DELETE /api/restaurants/likes/{id}/
Returns: 204 No Content

GET /api/restaurants/likes/
Returns: RestaurantListResponse with user's liked restaurants
```

## State Management Notes

Currently using:
- `useState` for local screen state
- `AuthContext` for auth state
- No global restaurant state (can be added with Context/Redux if needed)

For persistent likes/favorites across sessions, consider:
1. AsyncStorage for local caching
2. Backend sync when online
3. Or use a global RestaurantContext

## Error Handling

All service functions can throw errors. Wrap in try-catch:

```typescript
try {
  const results = await searchRestaurants(query);
  setRestaurants(results.results);
} catch (error) {
  console.error('Search failed:', error);
  // Show error UI
}
```

## Performance Tips

1. **Search Debouncing**: Already implemented in Home screen (300ms)
2. **Image Optimization**: Use expo-image for better caching
3. **Pagination**: Implement in FlatList's onEndReached
4. **Caching**: Consider React Query or SWR for server state

## Testing Endpoints

Use dummy data for development:

```typescript
// Mock restaurant
const mockRestaurant: Restaurant = {
  id: '1',
  name: 'Halal Hut',
  halal_type: 'certified',
  cuisine_type: 'Middle Eastern',
  price_range: '$$',
  neighborhood: 'Downtown',
  address: '123 Main St',
  photo_url: 'https://via.placeholder.com/400x300',
  rating: 4.5,
  review_count: 128,
  is_liked: false,
  distance: 1.2,
};
```

## Customization

### Change Colors
Edit `constants/theme.ts` Colors object

### Change Fonts
Already installed Outfit and DM Sans. To use others:
```bash
npm install @expo-google-fonts/font-name
```

### Add More Cuisine Types
Edit `FilterSheet.tsx` CUISINE_TYPES array

### Add Sorting Options
Edit `FilterSheet.tsx` SORT_OPTIONS array

## Troubleshooting

### Images not loading
- Check photo_url format (should be full URL)
- Use fallback gradient (already implemented)

### Location permission denied
- App defaults to Toronto, ON
- User can manually select location in settings

### Filters not applying
- Ensure `onApply` callback is properly connected
- Check filter state is being passed to getRestaurants

### TypeScript errors
- Run `npx tsc --noEmit` to check
- Ensure all imports are correct
- Check type exports from restaurant.ts

## Next Steps

1. Connect to real backend API
2. Add pagination to restaurant list
3. Implement restaurant photo carousel
4. Add review/rating submission
5. Implement social features (friends)
6. Add offline support with AsyncStorage
7. Create saved favorites feature
8. Add detailed analytics tracking

---

**Version**: 1.0
**Last Updated**: March 12, 2026

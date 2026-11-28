# Restaurant Discovery - Quick Reference

## Import All Components

```typescript
// Types
import { Restaurant, RestaurantFilters, HalalType } from '@/types/restaurant';

// Services
import {
  getRestaurants,
  searchRestaurants,
  getRestaurantById,
  getNearbyRestaurants,
  toggleLike,
} from '@/services/restaurants';

// Components
import HalalBadge from '@/components/restaurant/HalalBadge';
import RestaurantCard from '@/components/restaurant/RestaurantCard';
import FilterSheet from '@/components/restaurant/FilterSheet';
```

## Code Examples

### 1. Display HalalBadge

```typescript
import HalalBadge from '@/components/restaurant/HalalBadge';

// Basic usage
<HalalBadge type="certified" />

// Different sizes
<HalalBadge type="hand_slaughter" size="small" />
<HalalBadge type="muslim_owned" size="medium" />
<HalalBadge type="machine_slaughter" size="large" />
```

### 2. Display RestaurantCard

```typescript
import RestaurantCard from '@/components/restaurant/RestaurantCard';
import { useRouter } from 'expo-router';

function RestaurantList() {
  const router = useRouter();
  const restaurant = {
    id: '123',
    name: "Ali's Kebab House",
    cuisine_type: 'Turkish',
    halal_type: 'hand_slaughter',
    price_range: '$$',
    neighborhood: 'Downtown',
    rating: 4.8,
    review_count: 150,
    distance: 1.2,
    photo_url: 'https://...',
    is_liked: false,
  };

  return (
    <RestaurantCard
      restaurant={restaurant}
      onPress={() => router.push(`/restaurant/${restaurant.id}`)}
      onLikePress={async () => toggleLike(restaurant.id)}
    />
  );
}
```

### 3. Use FilterSheet

```typescript
import { useState } from 'react';
import FilterSheet from '@/components/restaurant/FilterSheet';

function MyScreen() {
  const [filterVisible, setFilterVisible] = useState(false);
  const [filters, setFilters] = useState({});

  return (
    <>
      <TouchableOpacity onPress={() => setFilterVisible(true)}>
        <Text>Open Filters</Text>
      </TouchableOpacity>

      <FilterSheet
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        onApply={(newFilters) => {
          setFilters(newFilters);
          setFilterVisible(false);
        }}
      />
    </>
  );
}
```

### 4. Full Discovery Screen Pattern

```typescript
import { useEffect, useState } from 'react';
import { FlatList, TextInput, TouchableOpacity } from 'react-native';
import { getRestaurants, searchRestaurants } from '@/services/restaurants';
import RestaurantCard from '@/components/restaurant/RestaurantCard';
import FilterSheet from '@/components/restaurant/FilterSheet';

export default function DiscoveryScreen() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState({});

  useEffect(() => {
    loadRestaurants();
  }, [filters]);

  const loadRestaurants = async () => {
    try {
      setLoading(true);
      const response = await getRestaurants(filters);
      setRestaurants(response.results || []);
    } catch (error) {
      console.error('Error loading restaurants:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query) => {
    setSearchText(query);
    if (!query.trim()) {
      loadRestaurants();
      return;
    }
    try {
      const response = await searchRestaurants(query, filters);
      setRestaurants(response.results || []);
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  return (
    <>
      <TextInput
        value={searchText}
        onChangeText={handleSearch}
        placeholder="Search halal restaurants..."
      />

      <FlatList
        data={restaurants}
        renderItem={({ item }) => (
          <RestaurantCard restaurant={item} />
        )}
        keyExtractor={(item) => item.id}
        onEndReached={loadMoreRestaurants}
        onEndReachedThreshold={0.8}
      />
    </>
  );
}
```

### 5. Detail Screen Pattern

```typescript
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { getRestaurantById } from '@/services/restaurants';

export default function RestaurantDetailScreen() {
  const { id } = useLocalSearchParams();
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRestaurant();
  }, [id]);

  const loadRestaurant = async () => {
    try {
      if (typeof id === 'string') {
        const data = await getRestaurantById(id);
        setRestaurant(data);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <ActivityIndicator />;
  if (!restaurant) return <Text>Not found</Text>;

  return (
    <ScrollView>
      <Image source={{ uri: restaurant.photo_url }} />
      <HalalBadge type={restaurant.halal_type} size="large" />
      <Text style={styles.name}>{restaurant.name}</Text>
      {/* ... rest of detail screen */}
    </ScrollView>
  );
}
```

## Filter Examples

### Get Indian Restaurants

```typescript
const response = await getRestaurants({
  cuisine_type: 'Indian',
});
```

### Get Hand-Slaughtered, Certified Halal

```typescript
const response = await getRestaurants({
  halal_type: 'hand_slaughter', // or 'certified', 'machine_slaughter', 'muslim_owned'
});
```

### Budget Restaurants

```typescript
const response = await getRestaurants({
  price_range: '$', // or '$$', '$$$', '$$$$'
});
```

### Specific Neighborhood

```typescript
const response = await getRestaurants({
  neighborhood: 'Downtown',
});
```

### All Filters Combined

```typescript
const response = await getRestaurants({
  cuisine_type: 'Turkish',
  halal_type: 'certified',
  price_range: '$$',
  neighborhood: 'Downtown',
  ordering: 'distance', // or 'rating', 'newest'
  page: 1,
  limit: 20,
});
```

### Search with Filters

```typescript
const response = await searchRestaurants('butter chicken', {
  halal_type: 'certified',
  price_range: '$$',
  page: 1,
});
```

### Nearby Restaurants

```typescript
const response = await getNearbyRestaurants(
  43.6532, // latitude (Toronto)
  -79.3832, // longitude
  5, // radius in km
  {
    cuisine_type: 'Indian',
    halal_type: 'certified',
  }
);
```

## Styling & Customization

### Change Primary Color

```typescript
// In constants/theme.ts
export const Colors = {
  primary: '#E8913A', // Change this
  // ...
};
```

### Override Card Styling

```typescript
<RestaurantCard
  restaurant={item}
  style={{ marginBottom: 20 }} // Custom margin
/>
```

### Custom Filter Options

Edit in `components/restaurant/FilterSheet.tsx`:

```typescript
const CUISINE_TYPES = [
  'Italian',
  'Middle Eastern',
  'Indian',
  'Turkish',
  'Pakistani',
  'Malaysian',
  'Moroccan',
  'Egyptian',
  'Lebanese',
  'Persian',
  // Add more here
];

const SORT_OPTIONS = [
  { label: 'Distance', value: 'distance' },
  { label: 'Rating', value: 'rating' },
  { label: 'Newest', value: 'newest' },
  // Add more here
];
```

## Data Structure

### Restaurant Object

```typescript
interface Restaurant {
  id: string;
  name: string;
  description?: string;
  cuisine_type?: string;
  halal_type: 'hand_slaughter' | 'machine_slaughter' | 'certified' | 'muslim_owned';
  price_range?: '$' | '$$' | '$$$' | '$$$$';
  neighborhood?: string;
  city?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  website?: string;
  hours?: {
    monday?: { open: string; close: string; closed?: boolean };
    tuesday?: { open: string; close: string; closed?: boolean };
    // ... all days
  };
  tags?: string[];
  photo_url?: string;
  rating?: number; // 0-5
  review_count?: number;
  is_liked?: boolean;
  distance?: number; // in km
  created_at?: string;
  updated_at?: string;
}
```

## Common Patterns

### With Loading & Error States

```typescript
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);

try {
  setLoading(true);
  setError(null);
  const response = await getRestaurants(filters);
  setRestaurants(response.results);
} catch (err) {
  setError(err.message);
  setRestaurants([]);
} finally {
  setLoading(false);
}

if (loading) return <ActivityIndicator />;
if (error) return <Text>Error: {error}</Text>;
if (restaurants.length === 0) return <Text>No results</Text>;
```

### With Pagination

```typescript
const [page, setPage] = useState(1);
const [allRestaurants, setAllRestaurants] = useState([]);

const loadMore = async () => {
  const response = await getRestaurants({
    ...filters,
    page: page + 1,
  });
  setAllRestaurants([...allRestaurants, ...response.results]);
  setPage(page + 1);
};

<FlatList
  onEndReached={loadMore}
  onEndReachedThreshold={0.5}
/>
```

### With Debounced Search

```typescript
import { useCallback } from 'react';

const handleSearch = useCallback(
  debounce((query: string) => {
    if (!query.trim()) {
      fetchRestaurants();
      return;
    }
    searchRestaurants(query, filters);
  }, 300),
  [filters]
);

// Or using setTimeout manually:
useEffect(() => {
  const timer = setTimeout(() => {
    handleSearch(searchText);
  }, 300);

  return () => clearTimeout(timer);
}, [searchText]);
```

## Theme Tokens

```typescript
import { Colors, Fonts, Spacing, BorderRadius, Shadows } from '@/constants/theme';

// Colors
Colors.primary        // Saffron #E8913A
Colors.secondary      // Plum #2D1B3D
Colors.accent         // Pistachio #7EC8A0
Colors.success        // Emerald #10B981
Colors.background     // Off-white #FAF8F5
Colors.surface        // White #FFFFFF
Colors.text           // Dark #1A1A2E
Colors.textSecondary  // Gray #6B7280
Colors.textLight      // Light gray #9CA3AF

// Fonts
Fonts.outfit.bold
Fonts.outfit.semiBold
Fonts.dmSans.regular
Fonts.dmSans.semiBold

// Spacing
Spacing.xs    // 4px
Spacing.sm    // 8px
Spacing.md    // 16px
Spacing.lg    // 24px
Spacing.xl    // 32px
Spacing.xxl   // 48px

// Shadows
Shadows.sm    // 2dp
Shadows.md    // 4dp
Shadows.lg    // 6dp
```

---

**Quick Reference Guide v1.0**
Last Updated: March 12, 2026

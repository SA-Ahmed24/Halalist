export type HalalType = 'hand_slaughter' | 'machine_slaughter' | 'certified' | 'muslim_owned';

export interface Restaurant {
  id: string;
  name: string;
  description?: string;
  cuisine_type?: string;
  halal_type: HalalType;
  price_range?: string; // '$', '$$', '$$$', '$$$$'
  neighborhood?: string;
  city?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  website?: string;
  hours?: BusinessHours;
  tags?: string[];
  photo_url?: string;
  rating?: number;
  review_count?: number;
  is_liked?: boolean;
  distance?: number; // in kilometers
  created_at?: string;
  updated_at?: string;
}

export interface BusinessHours {
  monday?: DayHours;
  tuesday?: DayHours;
  wednesday?: DayHours;
  thursday?: DayHours;
  friday?: DayHours;
  saturday?: DayHours;
  sunday?: DayHours;
}

export interface DayHours {
  open: string; // HH:MM format
  close: string; // HH:MM format
  closed?: boolean;
}

export interface RestaurantLike {
  id: string;
  user_id: string;
  restaurant_id: string;
  created_at: string;
}

export interface RestaurantFilters {
  cuisine_type?: string;
  halal_type?: HalalType;
  price_range?: string;
  neighborhood?: string;
  ordering?: 'distance' | 'rating' | 'newest';
  search?: string;
  latitude?: number;
  longitude?: number;
  page?: number;
  limit?: number;
}

export interface RestaurantListResponse {
  results: Restaurant[];
  count: number;
  next?: string;
  previous?: string;
}

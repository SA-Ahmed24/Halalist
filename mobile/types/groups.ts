import { User } from '../services/api';

export interface Group {
  id: string;
  name: string;
  description?: string;
  owner_id: string;
  photo_url?: string;
  member_count: number;
  created_at: string;
  updated_at: string;
  members?: GroupMembership[];
  owner?: User;
}

export interface GroupMembership {
  id: string;
  group_id: string;
  user_id: string;
  joined_at: string;
  user?: User;
}

export interface GroupCreatePayload {
  name: string;
  description?: string;
}

export interface AddMemberPayload {
  user_id: string;
}

export interface Outing {
  id: string;
  group_id: string;
  restaurant_id: string;
  title: string;
  date: string; // ISO datetime
  status: 'planned' | 'active' | 'completed';
  created_at: string;
  updated_at: string;
  restaurant?: {
    id: string;
    name: string;
    photo_url?: string;
    cuisine_type?: string;
    address?: string;
  };
  rsvp_list?: OutingRSVP[];
  verdicts?: OutingVerdict[];
}

export interface OutingCreatePayload {
  group_id: string;
  restaurant_id: string;
  title: string;
  date: string; // ISO datetime
}

export interface OutingUpdatePayload {
  status?: 'planned' | 'active' | 'completed';
  title?: string;
  date?: string;
}

export interface OutingRSVP {
  id: string;
  outing_id: string;
  user_id: string;
  status: 'going' | 'maybe' | 'not_going';
  created_at: string;
  user?: User;
}

export interface OutingRSVPPayload {
  status: 'going' | 'maybe' | 'not_going';
}

export interface OutingVerdict {
  id: string;
  outing_id: string;
  user_id: string;
  verdict: string;
  rating: number; // 1-5
  created_at: string;
  user?: User;
}

export interface OutingVerdictPayload {
  verdict: string;
  rating: number;
}

export interface GroupMoment {
  outing_id: string;
  title: string;
  restaurant_name: string;
  date: string;
  verdicts: OutingVerdict[];
  photos?: string[];
}

export interface GroupsListResponse {
  results: Group[];
  count: number;
  next?: string;
  previous?: string;
}

export interface OutingsListResponse {
  results: Outing[];
  count: number;
  next?: string;
  previous?: string;
}

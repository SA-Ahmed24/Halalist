import { Restaurant } from './restaurant';

export interface QuickPickRequest {
  latitude: number;
  longitude: number;
  mood?: string;
  occasion?: string;
  cuisine_preference?: string;
  budget?: string;
}

export interface GroupQuickPickRequest {
  group_id?: number;
  member_ids?: number[];
  latitude: number;
  longitude: number;
  occasion?: string;
}

export interface ScoreBreakdown {
  preference_match: number;
  friends_likes: number;
  quality_rating: number;
  trending_score: number;
  outing_history: number;
  proximity: number;
}

export interface QuickPickResult {
  restaurant: Restaurant;
  match_score: number;
  match_explanation: string;
  score_breakdown: ScoreBreakdown;
}

export interface GroupQuickPickResult {
  restaurant: Restaurant;
  consensus_score: number;
  member_matches: {
    user_id: number;
    username: string;
    would_love: boolean;
  }[];
  match_explanation: string;
}

export type MoodType = 'adventurous' | 'comfort' | 'celebration' | 'quick' | 'date' | 'family';

export interface Mood {
  id: MoodType;
  label: string;
  emoji: string;
}

export type BudgetType = '$' | '$$' | '$$$' | '$$$$';

export interface Budget {
  id: BudgetType;
  label: string;
  icon: string;
}

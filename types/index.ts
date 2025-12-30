export interface User {
  id: number;
  username: string;
  email: string;
  role: 'user' | 'mod' | 'admin';
  status: 'active' | 'banned' | 'pending';
  discord_id?: string;
  email_verified: boolean;
  created_at: string;
  last_login?: string;
  vip_days?: number;
}

export interface Character {
  id: number;
  user_id: number;
  name: string;
  class: string;
  base_level: number;
  job_level: number;
  rate_type: 'ix' | '25x' | '50x' | '100x';
  zeny: number;
  guild_id?: number;
  online: boolean;
  created_at: string;
}

export interface News {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  author_id: number;
  author_name?: string;
  category: string;
  featured: boolean;
  published: boolean;
  published_at?: string;
  image_url?: string;
  created_at: string;
}

export interface Event {
  id: number;
  title: string;
  description: string;
  event_type: string;
  start_date: string;
  end_date: string;
  active: boolean;
  rewards?: string;
  created_by: number;
  created_at: string;
}

export interface VoteSite {
  id: number;
  name: string;
  url: string;
  api_url?: string;
  logo_url?: string;
  reward_points: number;
  cooldown_hours: number;
  active: boolean;
  order_index: number;
}

export interface ShopItem {
  id: number;
  name: string;
  description?: string;
  category: string;
  price_points: number;
  item_id?: number;
  quantity: number;
  image_url?: string;
  featured: boolean;
  active: boolean;
  stock_limit?: number;
}

export interface Setting {
  id: number;
  key_name: string;
  value: string;
  type: string;
  group_name: string;
  description?: string;
}

export interface RateConfig {
  exp: number;
  job: number;
  drop: number;
  cards?: number;
}

export type RateType = 'ix' | '25x' | '50x' | '100x';



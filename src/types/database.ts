export type PostCategory = 'lost' | 'complaint' | 'suggestion';
export type PostStatus = 'published' | 'pending_review' | 'rejected' | 'deleted';
export type AdminRole = 'owner' | 'admin';

export interface SchoolClass {
  id: string;
  code: string;
  name: string;
  created_at: string;
}

export interface Device {
  id: string;
  class_id: string | null;
  display_name: string | null;
  can_post: boolean;
  block_reason?: string | null;
  blocked_at?: string | null;
  user_agent: string | null;
  ip_hash: string | null;
  created_at: string;
  last_seen: string;
}

export interface Post {
  id: string;
  device_id: string | null;
  author_name: string;
  class_id: string | null;
  category: PostCategory;
  body: string;
  status: PostStatus;
  likes_count: number;
  created_at: string;
  resolved_at?: string | null;
  // Augmented properties
  class_code?: string | null;
  class_name?: string | null;
  is_liked_by_me?: boolean;
  liked_by_me?: boolean;
  ranking_score?: number;
  device_blocked?: boolean;
}

export interface PostLike {
  post_id: string;
  device_id: string;
  created_at: string;
}

export interface SchoolEvent {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  requirements: string | null;
  image_url: string | null;
  created_at: string;
}

export interface SchoolNews {
  id: string;
  title: string;
  body: string;
  created_at: string;
}

export interface SchoolSetting {
  key: string;
  value: Record<string, unknown>;
  updated_at: string;
}

export interface DeviceSession {
  deviceId: string;
  token: string;
  hasBoundClass: boolean;
  displayName: string | null;
  canPost: boolean;
  blockReason?: string | null;
  // Admin-only fields
  classId?: string | null;
  classCode?: string | null;
  className?: string | null;
}

export interface BlockedDeviceInfo {
  id: string;
  short_id: string;
  user_agent: string;
  display_name: string | null;
  class_id: string | null;
  class_code: string | null;
  class_name: string | null;
  can_post: boolean;
  block_reason: string | null;
  blocked_at: string | null;
  created_at: string;
  last_seen: string;
  post_count?: number;
}

export interface CreatePostRequest {
  category: PostCategory;
  body: string;
  authorName: string;
  classId?: string;
}

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  SchoolClass,
  Device,
  Post,
  PostCategory,
  PostStatus,
  SchoolEvent,
  SchoolNews,
  BlockedDeviceInfo,
} from '@/types/database';

let supabaseClient: SupabaseClient | null = null;

const DEFAULT_SUPABASE_URL = 'https://gutfialvajovxhjfsrln.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_secret_iHtAbNMa1dJgnSIv61ArMQ_vDBnF_Yj';

export function isSupabaseConfigured(): boolean {
  if (process.env.DISABLE_DATABASE === 'true') {
    return false;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || DEFAULT_SUPABASE_KEY;
  return Boolean(
    url &&
    key &&
    !url.includes('your-project-id') &&
    !key.includes('your-supabase-service-role-key')
  );
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!supabaseClient) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || DEFAULT_SUPABASE_KEY;
    supabaseClient = createClient(
      url,
      key,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return supabaseClient;
}

// =============================================================================
// In-Memory Mock Store (Active when Supabase credentials are in development/demo mode)
// =============================================================================
interface MockStore {
  classes: SchoolClass[];
  devices: Map<string, Device>;
  posts: Post[];
  likes: Set<string>; // "postId:deviceId"
  events: SchoolEvent[];
  news: SchoolNews[];
}

const mockStore: MockStore = {
  classes: [
    { id: 'c-11a', code: '11A', name: 'الصف الحادي عشر - 11A', created_at: new Date().toISOString() },
    { id: 'c-11b', code: '11B', name: 'الصف الحادي عشر - 11B', created_at: new Date().toISOString() },
    { id: 'c-11c', code: '11C', name: 'الصف الحادي عشر - 11C', created_at: new Date().toISOString() },
    { id: 'c-11d', code: '11D', name: 'الصف الحادي عشر - 11D', created_at: new Date().toISOString() },
    { id: 'c-11e', code: '11E', name: 'الصف الحادي عشر - 11E', created_at: new Date().toISOString() },
    { id: 'c-11f', code: '11F', name: 'الصف الحادي عشر - 11F', created_at: new Date().toISOString() },
    { id: 'c-11g', code: '11G', name: 'الصف الحادي عشر - 11G', created_at: new Date().toISOString() },
  ],
  devices: new Map<string, Device>(),
  posts: [],
  likes: new Set<string>(),
  events: [],
  news: [
    {
      id: 'n-welcome',
      title: 'إطلاق لوحة مدرستي التفاعلية',
      body: 'أهلاً بكم في منصة مدرستي الرسمية للتواصل الإيجابي وتلقي مقترحاتكم واستفساراتكم والإبلاغ عن المفقودات بكل سهولة وسرية.',
      created_at: new Date().toISOString(),
    },
  ],
};

// =============================================================================
// Unified Database Operations (Supabase with Mock Fallback)
// =============================================================================

export async function fetchAllClasses(): Promise<SchoolClass[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('classes')
      .select('*')
      .order('code', { ascending: true });
    if (!error && data) return data as SchoolClass[];
  }
  return mockStore.classes;
}

export async function fetchClassByCode(code: string): Promise<SchoolClass | null> {
  const normalized = code.trim().toUpperCase();
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('classes')
      .select('*')
      .ilike('code', normalized)
      .maybeSingle();
    if (!error && data) return data as SchoolClass;
  }
  return (
    mockStore.classes.find(
      (c) => c.code.toLowerCase() === normalized.toLowerCase()
    ) || null
  );
}

export async function fetchClassById(id: string): Promise<SchoolClass | null> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('classes')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (!error && data) return data as SchoolClass;
  }
  return mockStore.classes.find((c) => c.id === id) || null;
}

export async function fetchDeviceById(id: string): Promise<Device | null> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('devices')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (!error && data) {
      const dev = data as Device;
      // If device is blocked and block_reason wasn't in the direct column, check settings table fallback
      if (dev.can_post === false && !dev.block_reason) {
        try {
          const { data: setRow } = await supabase
            .from('settings')
            .select('value')
            .eq('key', 'blocked_device_reasons')
            .maybeSingle();
          const reasonsMap = (setRow?.value || {}) as Record<string, { reason?: string; blocked_at?: string }>;
          if (reasonsMap[id]) {
            dev.block_reason = reasonsMap[id].reason || null;
            dev.blocked_at = reasonsMap[id].blocked_at || null;
          }
        } catch {
          // ignore fallback read error
        }
      }
      return dev;
    }
  }
  return mockStore.devices.get(id) || null;
}

export async function upsertDevice(params: {
  id?: string;
  classId?: string | null;
  displayName?: string | null;
  userAgent?: string | null;
  ipHash?: string | null;
}): Promise<Device> {
  const supabase = getSupabase();
  const now = new Date().toISOString();

  // Ensure classId is a real UUID if resolved
  let resolvedClassId = params.classId;
  if (resolvedClassId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(resolvedClassId)) {
    const cls = await fetchClassByCode(resolvedClassId.replace(/^c-/, ''));
    if (cls) resolvedClassId = cls.id;
  }

  if (supabase) {
    if (params.id) {
      // Update existing device
      const updateData: Record<string, unknown> = { last_seen: now };
      if (params.classId !== undefined) updateData.class_id = resolvedClassId;
      if (params.displayName !== undefined) updateData.display_name = params.displayName;
      if (params.userAgent) updateData.user_agent = params.userAgent;
      if (params.ipHash) updateData.ip_hash = params.ipHash;

      const { data, error } = await supabase
        .from('devices')
        .update(updateData)
        .eq('id', params.id)
        .select()
        .single();

      if (!error && data) return data as Device;
    } else {
      // Create new device
      const { data, error } = await supabase
        .from('devices')
        .insert({
          class_id: resolvedClassId || null,
          display_name: params.displayName || null,
          user_agent: params.userAgent || null,
          ip_hash: params.ipHash || null,
          can_post: true,
          created_at: now,
          last_seen: now,
        })
        .select()
        .single();

      if (!error && data) return data as Device;
    }
  }

  // Fallback to Mock Store
  const deviceId = params.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `dev-${Date.now()}`);
  const existing = mockStore.devices.get(deviceId);

  const device: Device = {
    id: deviceId,
    class_id: resolvedClassId !== undefined ? resolvedClassId : existing?.class_id || null,
    display_name: params.displayName !== undefined ? params.displayName : existing?.display_name || null,
    can_post: existing ? existing.can_post : true,
    user_agent: params.userAgent || existing?.user_agent || null,
    ip_hash: params.ipHash || existing?.ip_hash || null,
    created_at: existing ? existing.created_at : now,
    last_seen: now,
  };

  mockStore.devices.set(deviceId, device);
  return device;
}

export async function getDeviceLastPostTime(deviceId: string): Promise<Date | null> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('posts')
      .select('created_at')
      .eq('device_id', deviceId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data?.created_at) {
      return new Date(data.created_at);
    }
    return null;
  }

  const userPosts = mockStore.posts
    .filter((p) => p.device_id === deviceId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  if (userPosts.length > 0) {
    return new Date(userPosts[0].created_at);
  }
  return null;
}

export function computeRankingScore(likesCount: number, createdAtString: string): number {
  const postDate = new Date(createdAtString).getTime();
  const now = Date.now();
  const hoursSince = Math.max(0, (now - postDate) / (1000 * 60 * 60));
  // Prompt Formula: simple score: likes / (hours + 2)^1.2
  return likesCount / Math.pow(hoursSince + 2.0, 1.2);
}

export async function fetchRankedPosts(
  category?: string | null,
  currentDeviceId?: string | null
): Promise<Post[]> {
  const supabase = getSupabase();

  if (supabase) {
    // 1. Try Supabase stored procedure get_ranked_feed if installed
    let rpcPosts: Post[] | null = null;
    try {
      const { data, error } = await supabase.rpc('get_ranked_feed', {
        p_category: category || null,
        p_limit: 60,
        p_offset: 0,
      });

      if (!error && Array.isArray(data)) {
        let userLikes = new Set<string>();
        if (currentDeviceId && data.length > 0) {
          const postIds = data.map((p) => p.id);
          const { data: likesData } = await supabase
            .from('likes')
            .select('post_id')
            .eq('device_id', currentDeviceId)
            .in('post_id', postIds);

          if (likesData) {
            userLikes = new Set(likesData.map((l) => l.post_id));
          }
        }

        rpcPosts = data.map((p) => ({
          ...p,
          is_liked_by_me: currentDeviceId ? userLikes.has(p.id) : false,
        }));
      }
    } catch (err) {
      console.warn('RPC get_ranked_feed error, will try table query:', err);
    }

    if (rpcPosts !== null) {
      return rpcPosts;
    }

    // 2. Fallback to direct table query if RPC is not available or returned an error
    try {
      let query = supabase
        .from('posts')
        .select('*, classes(code, name)')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(60);

      if (category) {
        query = query.eq('category', category);
      }

      const { data: rawPosts, error: tableError } = await query;
      if (!tableError && rawPosts) {
        let userLikes = new Set<string>();
        if (currentDeviceId) {
          const { data: likesData } = await supabase
            .from('likes')
            .select('post_id')
            .eq('device_id', currentDeviceId);
          if (likesData) {
            userLikes = new Set(likesData.map((l) => l.post_id));
          }
        }

        const mapped: Post[] = rawPosts.map((p) => {
          const cls = Array.isArray(p.classes) ? p.classes[0] : p.classes;
          const isResolved = Boolean(p.resolved_at);
          return {
            id: p.id,
            device_id: p.device_id,
            author_name: p.author_name,
            class_id: p.class_id,
            category: p.category,
            body: p.body,
            status: p.status,
            likes_count: p.likes_count,
            created_at: p.created_at,
            resolved_at: p.resolved_at || null,
            class_code: cls?.code || null,
            class_name: cls?.name || null,
            is_liked_by_me: currentDeviceId ? userLikes.has(p.id) : false,
            ranking_score: isResolved ? 0 : computeRankingScore(p.likes_count, p.created_at),
          };
        });

        return mapped.sort((a, b) => {
          const aResolved = a.resolved_at ? 1 : 0;
          const bResolved = b.resolved_at ? 1 : 0;
          if (aResolved !== bResolved) return aResolved - bResolved;
          return (b.ranking_score || 0) - (a.ranking_score || 0);
        });
      }
    } catch (err) {
      console.warn('Direct table query error:', err);
    }
  }

  // Fallback to Mock Store
  const filtered = mockStore.posts.filter((p) => {
    if (p.status !== 'published') return false;
    if (category && p.category !== category) return false;
    return true;
  });

  return filtered
    .map((p) => {
      const cls = mockStore.classes.find((c) => c.id === p.class_id);
      const isLiked = currentDeviceId ? mockStore.likes.has(`${p.id}:${currentDeviceId}`) : false;
      const isResolved = Boolean(p.resolved_at);
      const score = isResolved ? 0 : computeRankingScore(p.likes_count, p.created_at);

      return {
        ...p,
        resolved_at: p.resolved_at || null,
        class_code: cls?.code || p.class_code || null,
        class_name: cls?.name || p.class_name || null,
        is_liked_by_me: isLiked,
        ranking_score: score,
      };
    })
    .sort((a, b) => {
      const aResolved = a.resolved_at ? 1 : 0;
      const bResolved = b.resolved_at ? 1 : 0;
      if (aResolved !== bResolved) return aResolved - bResolved;
      return (b.ranking_score || 0) - (a.ranking_score || 0);
    });
}

export async function createPostInDb(params: {
  deviceId: string;
  classId: string;
  authorName: string;
  category: PostCategory;
  body: string;
  status?: PostStatus;
}): Promise<Post> {
  const supabase = getSupabase();
  const now = new Date().toISOString();
  const postStatus = params.status || 'published';

  if (supabase) {
    let resolvedClassId = params.classId;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(resolvedClassId)) {
      const cls = await fetchClassByCode(resolvedClassId.replace(/^c-/, ''));
      if (cls) resolvedClassId = cls.id;
    }

    const { data, error } = await supabase
      .from('posts')
      .insert({
        device_id: params.deviceId,
        class_id: resolvedClassId,
        author_name: params.authorName,
        category: params.category,
        body: params.body,
        status: postStatus,
        likes_count: 0,
        created_at: now,
      })
      .select('*, classes(code, name)')
      .single();

    if (error) {
      throw new Error(`Failed to create post: ${error.message}`);
    }

    const cls = Array.isArray(data.classes) ? data.classes[0] : data.classes;
    return {
      id: data.id,
      device_id: data.device_id,
      author_name: data.author_name,
      class_id: data.class_id,
      category: data.category,
      body: data.body,
      status: data.status,
      likes_count: data.likes_count,
      created_at: data.created_at,
      class_code: cls?.code || null,
      class_name: cls?.name || null,
      is_liked_by_me: false,
    };
  }

  // Fallback to Mock Store
  const cls = mockStore.classes.find((c) => c.id === params.classId);
  const newPost: Post = {
    id: `post-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    device_id: params.deviceId,
    class_id: params.classId,
    class_code: cls?.code || null,
    class_name: cls?.name || null,
    author_name: params.authorName,
    category: params.category,
    body: params.body,
    status: postStatus,
    likes_count: 0,
    created_at: now,
    is_liked_by_me: false,
  };

  mockStore.posts.unshift(newPost);
  return newPost;
}

export async function togglePostLike(
  postId: string,
  deviceId: string
): Promise<{ liked: boolean; likesCount: number }> {
  const supabase = getSupabase();

  if (supabase) {
    // Check if like exists
    const { data: existingLike } = await supabase
      .from('likes')
      .select('post_id')
      .eq('post_id', postId)
      .eq('device_id', deviceId)
      .maybeSingle();

    if (existingLike) {
      // Remove like
      await supabase
        .from('likes')
        .delete()
        .eq('post_id', postId)
        .eq('device_id', deviceId);

      // Decrement count in posts if trigger didn't fire
      const { data: postData } = await supabase
        .from('posts')
        .select('likes_count')
        .eq('id', postId)
        .single();

      return { liked: false, likesCount: Math.max(0, postData?.likes_count ?? 0) };
    } else {
      // Insert like
      await supabase.from('likes').insert({
        post_id: postId,
        device_id: deviceId,
      });

      const { data: postData } = await supabase
        .from('posts')
        .select('likes_count')
        .eq('id', postId)
        .single();

      return { liked: true, likesCount: postData?.likes_count ?? 1 };
    }
  }

  // Fallback to Mock Store
  const key = `${postId}:${deviceId}`;
  const post = mockStore.posts.find((p) => p.id === postId);
  if (!post) {
    throw new Error('Post not found');
  }

  if (mockStore.likes.has(key)) {
    mockStore.likes.delete(key);
    post.likes_count = Math.max(0, post.likes_count - 1);
    return { liked: false, likesCount: post.likes_count };
  } else {
    mockStore.likes.add(key);
    post.likes_count += 1;
    return { liked: true, likesCount: post.likes_count };
  }
}

export async function boostPostLikes(
  postId: string,
  amount: number = 10
): Promise<{ likesCount: number }> {
  const supabase = getSupabase();

  if (supabase) {
    const { data: currentPost } = await supabase
      .from('posts')
      .select('likes_count')
      .eq('id', postId)
      .single();

    const currentLikes = currentPost?.likes_count ?? 0;
    const newLikes = currentLikes + amount;

    await supabase
      .from('posts')
      .update({ likes_count: newLikes })
      .eq('id', postId);

    return { likesCount: newLikes };
  }

  // Fallback to Mock Store
  const post = mockStore.posts.find((p) => p.id === postId);
  if (!post) {
    throw new Error('Post not found');
  }

  post.likes_count = (post.likes_count || 0) + amount;
  return { likesCount: post.likes_count };
}

export async function fetchSchoolEvents(): Promise<SchoolEvent[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('starts_at', { ascending: true });
    if (!error && data) return data as SchoolEvent[];
  }
  return mockStore.events;
}

export async function fetchSchoolNews(): Promise<SchoolNews[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) return data as SchoolNews[];
  }
  return mockStore.news;
}

// =============================================================================
// Admin Operations
// =============================================================================

export interface AdminPost extends Post {
  short_device_id?: string;
  phone_model?: string;
  device_can_post?: boolean;
}

export async function fetchAdminPosts(filter?: 'all' | 'pending_review'): Promise<AdminPost[]> {
  const supabase = getSupabase();
  if (supabase) {
    let query = supabase
      .from('posts')
      .select('*, classes(code, name), devices!posts_device_id_fkey(id, user_agent, can_post)')
      .order('created_at', { ascending: false });

    if (filter === 'pending_review') {
      query = query.eq('status', 'pending_review');
    }

    const { data, error } = await query;
    if (!error && data) {
      return data.map((p) => {
        const cls = Array.isArray(p.classes) ? p.classes[0] : p.classes;
        const dev = Array.isArray(p.devices) ? p.devices[0] : p.devices;
        return {
          id: p.id,
          device_id: p.device_id,
          author_name: p.author_name,
          class_id: p.class_id,
          category: p.category,
          body: p.body,
          status: p.status,
          likes_count: p.likes_count,
          created_at: p.created_at,
          class_code: cls?.code || null,
          class_name: cls?.name || null,
          short_device_id: dev?.id ? dev.id.slice(0, 8) : undefined,
          phone_model: dev?.user_agent || 'جهاز غير معروف',
          device_can_post: dev?.can_post ?? true,
        };
      });
    }
  }

  // Fallback to Mock Store
  let posts = mockStore.posts;
  if (filter === 'pending_review') {
    posts = posts.filter((p) => p.status === 'pending_review');
  }
  return posts.map((p) => {
    const dev = p.device_id ? mockStore.devices.get(p.device_id) : null;
    return {
      ...p,
      short_device_id: p.device_id ? p.device_id.slice(0, 8) : undefined,
      phone_model: dev?.user_agent || 'جهاز غير معروف',
      device_can_post: dev?.can_post ?? true,
    };
  });
}

export async function updatePostStatus(postId: string, status: PostStatus): Promise<boolean> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase
      .from('posts')
      .update({ status })
      .eq('id', postId);
    return !error;
  }

  const post = mockStore.posts.find((p) => p.id === postId);
  if (post) {
    post.status = status;
    return true;
  }
  return false;
}

export async function togglePostResolvedInDb(
  postId: string,
  forceResolved?: boolean
): Promise<{ resolved_at: string | null } | null> {
  const supabase = getSupabase();
  const now = new Date().toISOString();

  if (supabase) {
    let nextResolvedAt: string | null = null;
    if (forceResolved !== undefined) {
      nextResolvedAt = forceResolved ? now : null;
    } else {
      const { data: current } = await supabase
        .from('posts')
        .select('resolved_at')
        .eq('id', postId)
        .maybeSingle();
      nextResolvedAt = current?.resolved_at ? null : now;
    }

    const { error } = await supabase
      .from('posts')
      .update({ resolved_at: nextResolvedAt })
      .eq('id', postId);

    if (!error) return { resolved_at: nextResolvedAt };
    return null;
  }

  const post = mockStore.posts.find((p) => p.id === postId);
  if (post) {
    if (forceResolved !== undefined) {
      post.resolved_at = forceResolved ? now : null;
    } else {
      post.resolved_at = post.resolved_at ? null : now;
    }
    return { resolved_at: post.resolved_at };
  }
  return null;
}

export async function deletePostFromDb(postId: string): Promise<boolean> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    return !error;
  }

  const idx = mockStore.posts.findIndex((p) => p.id === postId);
  if (idx !== -1) {
    mockStore.posts.splice(idx, 1);
    return true;
  }
  return false;
}

export async function toggleDeviceBlockInDb(
  deviceId: string,
  options?: { canPost?: boolean; reason?: string | null }
): Promise<{ can_post: boolean; block_reason: string | null } | null> {
  const supabase = getSupabase();
  const now = new Date().toISOString();

  if (supabase) {
    const { data: currentDevice } = await supabase
      .from('devices')
      .select('can_post')
      .eq('id', deviceId)
      .maybeSingle();

    if (!currentDevice) return null;

    const nextState = options?.canPost !== undefined ? options.canPost : !currentDevice.can_post;
    const trimmedReason = options?.reason ? options.reason.trim().slice(0, 150) : null;

    // 1. Update devices table (try with block_reason and blocked_at)
    const updatePayload: Record<string, unknown> = {
      can_post: nextState,
    };
    if (nextState === false) {
      updatePayload.block_reason = trimmedReason;
      updatePayload.blocked_at = now;
    } else {
      updatePayload.block_reason = null;
      updatePayload.blocked_at = null;
    }

    const { error } = await supabase
      .from('devices')
      .update(updatePayload)
      .eq('id', deviceId);

    // If direct column update fails (e.g. schema cache), update can_post directly
    if (error) {
      await supabase
        .from('devices')
        .update({ can_post: nextState })
        .eq('id', deviceId);
    }

    // 2. Persist in settings table (key: blocked_device_reasons) for 100% resilient storage
    try {
      const { data: setRow } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'blocked_device_reasons')
        .maybeSingle();

      const reasonsMap = ((setRow?.value || {}) as Record<string, { reason: string | null; blocked_at: string | null }>);

      if (nextState === false) {
        reasonsMap[deviceId] = {
          reason: trimmedReason,
          blocked_at: now,
        };
      } else {
        delete reasonsMap[deviceId];
      }

      await supabase.from('settings').upsert({
        key: 'blocked_device_reasons',
        value: reasonsMap,
        updated_at: now,
      });
    } catch (e) {
      console.warn('Failed to sync blocked_device_reasons in settings:', e);
    }

    return {
      can_post: nextState,
      block_reason: nextState === false ? trimmedReason : null,
    };
  }

  // Fallback to Mock Store
  const dev = mockStore.devices.get(deviceId);
  if (dev) {
    const nextState = options?.canPost !== undefined ? options.canPost : !dev.can_post;
    const trimmedReason = options?.reason ? options.reason.trim().slice(0, 150) : null;
    dev.can_post = nextState;
    dev.block_reason = nextState === false ? trimmedReason : null;
    dev.blocked_at = nextState === false ? now : null;
    return { can_post: dev.can_post, block_reason: dev.block_reason };
  }
  return null;
}

export async function fetchBlockedDevices(): Promise<BlockedDeviceInfo[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data: devices, error } = await supabase
      .from('devices')
      .select('*, classes(id, code, name)')
      .eq('can_post', false)
      .order('last_seen', { ascending: false });

    if (error || !devices) return [];

    // Load blocked reasons map from settings
    let reasonsMap: Record<string, { reason?: string; blocked_at?: string }> = {};
    try {
      const { data: setRow } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'blocked_device_reasons')
        .maybeSingle();
      if (setRow?.value) {
        reasonsMap = setRow.value as Record<string, { reason?: string; blocked_at?: string }>;
      }
    } catch {
      // ignore
    }

    // Load post counts per device
    const { data: postsData } = await supabase
      .from('posts')
      .select('device_id');

    const postCounts: Record<string, number> = {};
    if (postsData) {
      for (const p of postsData) {
        if (p.device_id) {
          postCounts[p.device_id] = (postCounts[p.device_id] || 0) + 1;
        }
      }
    }

    interface DbDeviceWithClass {
      id: string;
      user_agent: string | null;
      display_name: string | null;
      class_id: string | null;
      can_post: boolean;
      block_reason?: string | null;
      blocked_at?: string | null;
      created_at: string;
      last_seen: string;
      classes?: { id?: string; code?: string; name?: string } | null;
    }

    return (devices as unknown as DbDeviceWithClass[]).map((d) => {
      const fallbackMeta = reasonsMap[d.id] || {};
      const cls = d.classes || {};
      return {
        id: d.id,
        short_id: d.id.slice(0, 8),
        user_agent: d.user_agent || 'جهاز غير معروف',
        display_name: d.display_name || null,
        class_id: d.class_id || null,
        class_code: cls.code || null,
        class_name: cls.name || null,
        can_post: d.can_post,
        block_reason: d.block_reason || fallbackMeta.reason || null,
        blocked_at: d.blocked_at || fallbackMeta.blocked_at || d.last_seen || d.created_at,
        created_at: d.created_at,
        last_seen: d.last_seen,
        post_count: postCounts[d.id] || 0,
      };
    });
  }

  // Fallback to Mock Store
  const blocked: BlockedDeviceInfo[] = [];
  for (const [id, dev] of mockStore.devices.entries()) {
    if (dev.can_post === false) {
      const cls = dev.class_id ? mockStore.classes.find((c) => c.id === dev.class_id) : null;
      const postsCount = mockStore.posts.filter((p) => p.device_id === id).length;
      blocked.push({
        id: dev.id,
        short_id: dev.id.slice(0, 8),
        user_agent: dev.user_agent || 'جهاز تجريبي',
        display_name: dev.display_name,
        class_id: dev.class_id,
        class_code: cls?.code || null,
        class_name: cls?.name || null,
        can_post: dev.can_post,
        block_reason: dev.block_reason || null,
        blocked_at: dev.blocked_at || dev.last_seen,
        created_at: dev.created_at,
        last_seen: dev.last_seen,
        post_count: postsCount,
      });
    }
  }
  return blocked;
}

export async function createEventInDb(params: {
  title: string;
  description: string;
  startsAt: string;
  requirements?: string | null;
  imageUrl?: string | null;
}): Promise<SchoolEvent> {
  const supabase = getSupabase();
  const now = new Date().toISOString();

  if (supabase) {
    const { data, error } = await supabase
      .from('events')
      .insert({
        title: params.title,
        description: params.description,
        starts_at: params.startsAt,
        requirements: params.requirements || null,
        image_url: params.imageUrl || null,
        created_at: now,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as SchoolEvent;
  }

  const newEvent: SchoolEvent = {
    id: `event-${Date.now()}`,
    title: params.title,
    description: params.description,
    starts_at: params.startsAt,
    requirements: params.requirements || null,
    image_url: params.imageUrl || null,
    created_at: now,
  };
  mockStore.events.unshift(newEvent);
  return newEvent;
}

export async function updateEventInDb(id: string, params: {
  title?: string;
  description?: string;
  startsAt?: string;
  requirements?: string | null;
  imageUrl?: string | null;
}): Promise<SchoolEvent | null> {
  const supabase = getSupabase();
  if (supabase) {
    const updateData: Record<string, unknown> = {};
    if (params.title !== undefined) updateData.title = params.title;
    if (params.description !== undefined) updateData.description = params.description;
    if (params.startsAt !== undefined) updateData.starts_at = params.startsAt;
    if (params.requirements !== undefined) updateData.requirements = params.requirements;
    if (params.imageUrl !== undefined) updateData.image_url = params.imageUrl;

    const { data, error } = await supabase
      .from('events')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (!error && data) return data as SchoolEvent;
    return null;
  }

  const ev = mockStore.events.find((e) => e.id === id);
  if (ev) {
    if (params.title !== undefined) ev.title = params.title;
    if (params.description !== undefined) ev.description = params.description;
    if (params.startsAt !== undefined) ev.starts_at = params.startsAt;
    if (params.requirements !== undefined) ev.requirements = params.requirements;
    if (params.imageUrl !== undefined) ev.image_url = params.imageUrl;
    return ev;
  }
  return null;
}

export async function deleteEventInDb(id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from('events').delete().eq('id', id);
    return !error;
  }
  const idx = mockStore.events.findIndex((e) => e.id === id);
  if (idx !== -1) {
    mockStore.events.splice(idx, 1);
    return true;
  }
  return false;
}

export async function createNewsInDb(params: {
  title: string;
  body: string;
}): Promise<SchoolNews> {
  const supabase = getSupabase();
  const now = new Date().toISOString();

  if (supabase) {
    const { data, error } = await supabase
      .from('news')
      .insert({
        title: params.title,
        body: params.body,
        created_at: now,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as SchoolNews;
  }

  const newNews: SchoolNews = {
    id: `news-${Date.now()}`,
    title: params.title,
    body: params.body,
    created_at: now,
  };
  mockStore.news.unshift(newNews);
  return newNews;
}

export async function updateNewsInDb(id: string, params: {
  title?: string;
  body?: string;
}): Promise<SchoolNews | null> {
  const supabase = getSupabase();
  if (supabase) {
    const updateData: Record<string, unknown> = {};
    if (params.title !== undefined) updateData.title = params.title;
    if (params.body !== undefined) updateData.body = params.body;

    const { data, error } = await supabase
      .from('news')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (!error && data) return data as SchoolNews;
    return null;
  }

  const item = mockStore.news.find((n) => n.id === id);
  if (item) {
    if (params.title !== undefined) item.title = params.title;
    if (params.body !== undefined) item.body = params.body;
    return item;
  }
  return null;
}

export async function deleteNewsInDb(id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from('news').delete().eq('id', id);
    return !error;
  }
  const idx = mockStore.news.findIndex((n) => n.id === id);
  if (idx !== -1) {
    mockStore.news.splice(idx, 1);
    return true;
  }
  return false;
}

export async function createClassInDb(code: string, name: string): Promise<SchoolClass> {
  const supabase = getSupabase();
  const normalizedCode = code.trim().toUpperCase();

  if (supabase) {
    const { data, error } = await supabase
      .from('classes')
      .insert({
        code: normalizedCode,
        name: name.trim(),
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as SchoolClass;
  }

  const newClass: SchoolClass = {
    id: `c-${normalizedCode.toLowerCase()}`,
    code: normalizedCode,
    name: name.trim(),
    created_at: new Date().toISOString(),
  };
  mockStore.classes.push(newClass);
  return newClass;
}

export async function fetchAdminUsers(): Promise<{ id: string; username: string; role: string; created_at: string }[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('admins')
      .select('id, username, role, created_at')
      .order('created_at', { ascending: false });

    if (!error && data) return data;
  }
  return [];
}

export async function createAdminAccountInDb(username: string, passwordHash: string): Promise<{ id: string; username: string; role: string }> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('admins')
      .insert({
        username: username.trim().toLowerCase(),
        password_hash: passwordHash,
        role: 'admin',
      })
      .select('id, username, role')
      .single();

    if (error) throw new Error(error.message);
    return data;
  }
  return { id: `admin-${Date.now()}`, username: username.trim().toLowerCase(), role: 'admin' };
}

export async function deleteAdminAccountInDb(id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from('admins').delete().eq('id', id);
    return !error;
  }
  return true;
}

export async function fetchSettingsMap(): Promise<Record<string, unknown>> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase.from('settings').select('*');
    if (!error && data) {
      const map: Record<string, unknown> = {};
      data.forEach((s) => {
        map[s.key] = s.value;
      });
      return map;
    }
  }
  return {
    school_hours: { open: '07:00', close: '14:30', override: 'auto' },
  };
}

export async function updateSettingInDb(key: string, value: Record<string, unknown>): Promise<boolean> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase
      .from('settings')
      .upsert({
        key,
        value,
        updated_at: new Date().toISOString(),
      });
    return !error;
  }
  return true;
}

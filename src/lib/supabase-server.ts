import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SchoolClass, Device, Post, PostCategory, PostStatus, SchoolEvent, SchoolNews } from '@/types/database';

let supabaseClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  if (process.env.DISABLE_DATABASE === 'true') {
    return false;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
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
    supabaseClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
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
    { id: 'c-1a', code: '1A', name: 'الصف الأول الثانوي - أ', created_at: new Date().toISOString() },
    { id: 'c-1b', code: '1B', name: 'الصف الأول الثانوي - ب', created_at: new Date().toISOString() },
    { id: 'c-1c', code: '1C', name: 'الصف الأول الثانوي - ج', created_at: new Date().toISOString() },
    { id: 'c-2a', code: '2A', name: 'الصف الثاني الثانوي - أ', created_at: new Date().toISOString() },
    { id: 'c-2b', code: '2B', name: 'الصف الثاني الثانوي - ب', created_at: new Date().toISOString() },
    { id: 'c-2c', code: '2C', name: 'الصف الثاني الثانوي - ج', created_at: new Date().toISOString() },
    { id: 'c-3a', code: '3A', name: 'الصف الثالث الثانوي - أ', created_at: new Date().toISOString() },
    { id: 'c-3b', code: '3B', name: 'الصف الثالث الثانوي - ب', created_at: new Date().toISOString() },
    { id: 'c-3c', code: '3C', name: 'الصف الثالث الثانوي - ج', created_at: new Date().toISOString() },
  ],
  devices: new Map<string, Device>(),
  posts: [
    {
      id: 'p-1',
      device_id: 'seed-dev-1',
      author_name: 'طالب من 2B',
      class_id: 'c-2b',
      class_code: '2B',
      class_name: 'الصف الثاني الثانوي - ب',
      category: 'lost',
      body: 'وجدت ساعة يد فضية في فناء المدرسة بعد الحصة الرابعة بجانب مقصف المدرسة. الساعة حالياً في الأمانات لدى المشرف الطلابي.',
      status: 'published',
      likes_count: 7,
      created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
    {
      id: 'p-2',
      device_id: 'seed-dev-2',
      author_name: 'فاعل خير',
      class_id: 'c-3a',
      class_code: '3A',
      class_name: 'الصف الثالث الثانوي - أ',
      category: 'suggestion',
      body: 'نقترح تمديد وقت استراحة الفسحة المدرسية 10 دقائق إضافية لتقليل التزاحم في المقصف وتمكين الطلاب من الوضوء لصلاة الظهر بهدوء.',
      status: 'published',
      likes_count: 14,
      created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    },
    {
      id: 'p-3',
      device_id: 'seed-dev-3',
      author_name: 'أحمد التميمي',
      class_id: 'c-1b',
      class_code: '1B',
      class_name: 'الصف الأول الثانوي - ب',
      category: 'complaint',
      body: 'مكيف معمل الحاسب الآلي رقم 2 لا يعمل بشكل جيد منذ يومين والحرارة مرتفعة أثناء حصص البرمجة. نأمل من قسم الصيانة الفحص.',
      status: 'published',
      likes_count: 5,
      created_at: new Date(Date.now() - 3600000 * 10).toISOString(),
    },
  ],
  likes: new Set<string>(['p-1:seed-dev-2', 'p-2:seed-dev-1', 'p-2:seed-dev-3']),
  events: [
    {
      id: 'e-1',
      title: 'دوري كرة القدم المدرسي (الافتتاح)',
      description: 'المباراة الحماسية الافتتاحية لدوري الفصول بين فريقي فصل 2B وفصل 3A على ملعب المدرسة الأخضر.',
      starts_at: new Date(Date.now() + 86400000 * 2).toISOString(),
      requirements: 'الزي الرياضي المدرسي، الحضور في الملعب بعد الحصة السادسة',
      image_url: null,
      created_at: new Date().toISOString(),
    },
    {
      id: 'e-2',
      title: 'معرض الابتكار والروبوت السنوي',
      description: 'مشاريع الذكاء الاصطناعي، برمجة أردوينو ونماذج الطاقة المتجددة بمشاركة نخبة من طلاب المدرسة.',
      starts_at: new Date(Date.now() + 86400000 * 5).toISOString(),
      requirements: 'تسجيل الابتكار لدى رائد النشاط العلمي بالمعمل',
      image_url: null,
      created_at: new Date().toISOString(),
    },
  ],
  news: [
    {
      id: 'n-1',
      title: 'تدشين منصة مدرستي للوحة الإعلانات الذكية',
      body: 'يسر إدارة المدرسة إطلاق منصة "مدرستي" لتسهيل العثور على المفقودات واستقبال مقترحات الطلاب وشكاواهم بكل سرية وبدون تسجيل دخول.',
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'n-2',
      title: 'جدول المراجعات التأسيسية للاختبارات',
      body: 'تبدأ حصص التقوية المجانية لمواد الرياضيات والفيزياء والكيمياء يوم الأحد القادم بعد انتهاء الدوام مباشرة في القاعة الكبرى.',
      created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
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
    if (!error && data && data.length > 0) return data as SchoolClass[];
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
    if (!error && data) return data as Device;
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
    // If Supabase stored procedure get_ranked_feed is installed, call it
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

        return data.map((p) => ({
          ...p,
          is_liked_by_me: currentDeviceId ? userLikes.has(p.id) : false,
        }));
      }
    } catch {
      // Fallback to table query if RPC not yet created in Supabase
      let query = supabase
        .from('posts')
        .select('*, classes(code, name)')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(60);

      if (category) {
        query = query.eq('category', category);
      }

      const { data: rawPosts } = await query;
      if (rawPosts) {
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
    status: 'published',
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

export async function fetchSchoolEvents(): Promise<SchoolEvent[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('starts_at', { ascending: true });
    if (!error && data && data.length > 0) return data as SchoolEvent[];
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
    if (!error && data && data.length > 0) return data as SchoolNews[];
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
      .select('*, classes(code, name), devices(id, user_agent, can_post)')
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

export async function toggleDeviceBlockInDb(deviceId: string): Promise<{ can_post: boolean } | null> {
  const supabase = getSupabase();
  if (supabase) {
    const { data: currentDevice } = await supabase
      .from('devices')
      .select('can_post')
      .eq('id', deviceId)
      .maybeSingle();

    if (!currentDevice) return null;

    const nextState = !currentDevice.can_post;
    const { error } = await supabase
      .from('devices')
      .update({ can_post: nextState })
      .eq('id', deviceId);

    if (!error) return { can_post: nextState };
    return null;
  }

  const dev = mockStore.devices.get(deviceId);
  if (dev) {
    dev.can_post = !dev.can_post;
    return { can_post: dev.can_post };
  }
  return null;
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

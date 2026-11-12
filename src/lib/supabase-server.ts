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
      author_name: 'مريم حسن',
      class_id: 'c-1a',
      class_code: '1A',
      class_name: 'الصف الأول الثانوي - أ',
      category: 'lost',
      body: 'يا جماعة نسيت مقلمة زرقاء قماش ماركة روترنج في معمل العلوم الدور التالت بعد حصة الكيمياء، فيها فلاشة عليها مشروعي ضروري جداً لو حد لقاها يوصلها للأمانات.',
      status: 'published',
      likes_count: 18,
      created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    },
    {
      id: 'p-2',
      device_id: 'seed-dev-2',
      author_name: 'يوسف عادل',
      class_id: 'c-2b',
      class_code: '2B',
      class_name: 'الصف الثاني الثانوي - ب',
      category: 'lost',
      body: 'لقيت جاكيت كحلي مقاس لارج على دكة الملعب ورا الجون بعد ماتش الفسحة. سيبته مع عم إبراهيم في أوضة التربية الرياضية عشان صاحبه يستلمه.',
      status: 'published',
      likes_count: 12,
      created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    },
    {
      id: 'p-3',
      device_id: 'seed-dev-3',
      author_name: 'سلمى أحمد',
      class_id: 'c-3a',
      class_code: '3A',
      class_name: 'الصف الثالث الثانوي - أ',
      category: 'lost',
      body: 'كتاب مراجعة فيزياء المعاصر عليه اسمي على أول صفحة ضاع مني في مكتبة المدرسة جنب رف المراجع. يا ريت لو حد خده بالغلط يرجعه أو يسيبه في 3A.',
      status: 'published',
      likes_count: 9,
      created_at: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    },
    {
      id: 'p-4',
      device_id: 'seed-dev-4',
      author_name: 'كريم شريف',
      class_id: 'c-1c',
      class_code: '1C',
      class_name: 'الصف الأول الثانوي - ج',
      category: 'lost',
      body: 'في علبة سماعة بلوتوث لونها أسود ضايعة في كافتيريا المدرسة النهاردة وقت الفسحة، ياريت اللي يلاقيها يسلمها لمشرف الدور التاني وله الشكر.',
      status: 'published',
      likes_count: 6,
      created_at: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
    },
    {
      id: 'p-5',
      device_id: 'seed-dev-5',
      author_name: 'جنى هشام',
      class_id: 'c-2a',
      class_code: '2A',
      class_name: 'الصف الثاني الثانوي - أ',
      category: 'lost',
      body: 'نسيت كارنيه المدرسة وبطاقة التأمين الصحي في شيت بلاستيك شفاف في فصل 2A بعد الحصة السادسة، محتاجاهم جداً عشان دخول الامتحانات.',
      status: 'published',
      likes_count: 15,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      resolved_at: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    },
    {
      id: 'p-6',
      device_id: 'seed-dev-6',
      author_name: 'عمر خالد',
      class_id: 'c-3b',
      class_code: '3B',
      class_name: 'الصف الثالث الثانوي - ب',
      category: 'complaint',
      body: 'مراوح فصل 3B صوتها عالي جداً وواحدة منهم بتزيق ومش شغالة كويس، والجو بيبقى حر في الحصة الخامسة والسادسة ومش عارفين نركز مع شرح المدرسين.',
      status: 'published',
      likes_count: 27,
      created_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    },
    {
      id: 'p-7',
      device_id: 'seed-dev-7',
      author_name: 'نور الشربيني',
      class_id: 'c-2c',
      class_code: '2C',
      class_name: 'الصف الثاني الثانوي - ج',
      category: 'complaint',
      body: 'ياريت قسم الصيانة يبص على كولدير المية اللي في الدور التاني عند المعامل، المية بتاعته ضعيفة جداً وساعات بتنزل دافية ومفيش ضغط كافي.',
      status: 'published',
      likes_count: 23,
      created_at: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    },
    {
      id: 'p-8',
      device_id: 'seed-dev-8',
      author_name: 'أحمد محمود',
      class_id: 'c-1b',
      class_code: '1B',
      class_name: 'الصف الأول الثانوي - ب',
      category: 'complaint',
      body: 'طابور المقصف في الفسحة بيبقى زحمة وتدافع شديد، لو يتعمل تنظيم بطوابير معدنية أو يتقسم شباك للمرحلة الأولى وشباك للتانية والتالتة هيكون أريح بكتير.',
      status: 'published',
      likes_count: 31,
      created_at: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
    },
    {
      id: 'p-9',
      device_id: 'seed-dev-9',
      author_name: 'فريدة سامي',
      class_id: 'c-2a',
      class_code: '2A',
      class_name: 'الصف الثاني الثانوي - أ',
      category: 'complaint',
      body: 'السبورة التفاعلية في قاعة التطوير التكنولوجي البروجكتور بتاعها ألوانه باهتة والخطوط مش واضحة خالص لما المستر بيشرح عليها رسومات الأحياء والفيزياء.',
      status: 'published',
      likes_count: 14,
      created_at: new Date(Date.now() - 1000 * 60 * 480).toISOString(),
    },
    {
      id: 'p-10',
      device_id: 'seed-dev-10',
      author_name: 'زياد طارق',
      class_id: 'c-3c',
      class_code: '3C',
      class_name: 'الصف الثالث الثانوي - ج',
      category: 'complaint',
      body: 'أبواب الحمامات في مبنى ج محتاجة تصليح للمقابض والكوالين، بعضها مبيتقفلش كويس وبنضطر نطلب من زمايلنا يقفوا برة.',
      status: 'published',
      likes_count: 19,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      resolved_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    },
    {
      id: 'p-11',
      device_id: 'seed-dev-11',
      author_name: 'مصطفى إبراهيم',
      class_id: 'c-1a',
      class_code: '1A',
      class_name: 'الصف الأول الثانوي - أ',
      category: 'suggestion',
      body: 'اقتراح: ياريت يرجع دوري كرة القدم وكرة السلة بين الفصول بعد امتحانات شهر نوفمبر، ممكن يتعمل يوم الخميس في حصص النشاط لتحفيز الطلاب وتفريغ الطاقة.',
      status: 'published',
      likes_count: 42,
      created_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    },
    {
      id: 'p-12',
      device_id: 'seed-dev-12',
      author_name: 'حبيبة تامر',
      class_id: 'c-2b',
      class_code: '2B',
      class_name: 'الصف الثاني الثانوي - ب',
      category: 'suggestion',
      body: 'نقترح تزويد عدد مقاعد القراءة في المكتبة المدرسية والسماح باستعارة الروايات والكتب العلمية لمدة أسبوع بدل القراءة الداخلية فقط.',
      status: 'published',
      likes_count: 25,
      created_at: new Date(Date.now() - 1000 * 60 * 420).toISOString(),
    },
    {
      id: 'p-13',
      device_id: 'seed-dev-13',
      author_name: 'مروان حسام',
      class_id: 'c-3a',
      class_code: '3A',
      class_name: 'الصف الثالث الثانوي - أ',
      category: 'suggestion',
      body: 'ياريت يتعمل نادي برمجة وذكاء اصطناعي بعد انتهاء اليوم الدراسي في معمل الحاسب الآلي يتبادل فيه الطلاب المهتمين بالتقنية خبراتهم ومشاريعهم.',
      status: 'published',
      likes_count: 38,
      created_at: new Date(Date.now() - 1000 * 60 * 600).toISOString(),
    },
    {
      id: 'p-14',
      device_id: 'seed-dev-14',
      author_name: 'نادين كمال',
      class_id: 'c-1c',
      class_code: '1C',
      class_name: 'الصف الأول الثانوي - ج',
      category: 'suggestion',
      body: 'اقتراح لطيف: صندوق تبادل الكتب الدراسية الخارجية للسنوات السابقة بحيث الطالب اللي ينجح يسيب كتبه للطلبة الجداد يستفادوا منها مجاناً وبدون تكلفة.',
      status: 'published',
      likes_count: 29,
      created_at: new Date(Date.now() - 1000 * 60 * 840).toISOString(),
    },
    {
      id: 'p-15',
      device_id: 'seed-dev-15',
      author_name: 'آسر شريف',
      class_id: 'c-2c',
      class_code: '2C',
      class_name: 'الصف الثاني الثانوي - ج',
      category: 'suggestion',
      body: 'لو ممكن الإدارة تنظم يوم علمي مفتوح Science Fair يعرض فيه الطلاب تجاربهم ومشاريعهم العملية في فناء المدرسة بحضور أولياء الأمور والأساتذة.',
      status: 'published',
      likes_count: 34,
      created_at: new Date(Date.now() - 1000 * 60 * 1080).toISOString(),
    },
  ],
  likes: new Set<string>(['p-1:seed-dev-2', 'p-2:seed-dev-1', 'p-6:seed-dev-3', 'p-11:seed-dev-4']),
  events: [
    {
      id: 'e-1',
      title: 'معرض المواهب الفنية والإبداعية السنوي',
      description: 'يستقبل المعرض إبداعات الطلاب في الرسم والنحت والتصوير الفوتوغرافي والتصميم الرقمي في الصالة الكبرى بالمدرسة مع تكريم الفائزين بجوائز تشجيعية.',
      starts_at: new Date(Date.now() + 86400000 * 7).toISOString(),
      requirements: 'تسليم الأعمال الفنية لمشرف التربية الفنية قبل المعرض بيومين مع كتابة الاسم والفصل بوضوح.',
      image_url: '/demo/event-art.svg',
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'e-2',
      title: 'المؤتمر العلمي الأول للابتكار والذكاء الاصطناعي',
      description: 'عرض مشاريع الروبوت والبرمجيات ونماذج الذكاء الاصطناعي التي طورها طلاب المدرسة بإشراف قسم التطوير التكنولوجي وبحضور أساتذة جامعيين.',
      starts_at: new Date(Date.now() + 86400000 * 14).toISOString(),
      requirements: 'إرسال ملخص الفكرة وعرض تقديمي (10 شرائح كحد أقصى) لمعلم الحاسب الآلي.',
      image_url: '/demo/event-science.svg',
      created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: 'e-3',
      title: 'نهائي بطولة كأس المدرسة لكرة القدم وكرة السلة',
      description: 'المباراة الختامية لدوري الفصول بين فرق المرحلة الثانوية في الملعب الرئيسي للمدرسة يليها حفل تسليم الكأس والميداليات التذكارية.',
      starts_at: new Date(Date.now() + 86400000 * 21).toISOString(),
      requirements: 'التواجد بالزي الرياضي المعتمد بالملعب قبل صافرة البداية بنصف ساعة.',
      image_url: '/demo/event-sports.svg',
      created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
  ],
  news: [
    {
      id: 'n-1',
      title: 'جدول اختبارات شهر نوفمبر وضوابط الحضور والانتظام',
      body: 'تعلن إدارة المدرسة عن موعد انطلاق اختبارات شهر نوفمبر لجميع صفوف المرحلة الثانوية. يبدأ طابور الصباح في موعده المعتاد الساعة 07:30 صباحاً، وتُجرى الاختبارات خلال الحصتين الثالثة والرابعة مع استكمال اليوم الدراسي وفق الخطة الزمنية المعتادة. يُرجى من الطلاب الالتزام بالحضور وعدم الغياب لضمان رصد درجات أعمال السنة بدقة.',
      created_at: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
    },
    {
      id: 'n-2',
      title: 'التعليمات الرسمية للزي المدرسي الموحد ولائحة الانضباط',
      body: 'تؤكد إدارة المدرسة على جميع الطلاب والطالبات ضرورة الالتزام التام بارتداء الزي المدرسي الموحد والمظهر اللائق داخل الفصول وفناء المدرسة، والامتناع عن اصطحاب الهواتف أو استخدامها أثناء الحصص الدراسية تفعيلاً للائحة الانضباط المدرسي المعتمدة وحرصاً على توفير بيئة تعليمية نموذجية.',
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'n-3',
      title: 'توسعة المكتبة المدرسية وتدشين ركن المطالعة الرقمية',
      body: 'يسر إدارة الأنشطة المدرسية الإعلان عن افتتاح قسم المطالعة والكتب التفاعلية الرقمية الجديد، وتوفير أكثر من 500 عنوان كتاب ومرجع علمي جديد في مختلف مجالات المعرفة والأدب، مع إتاحة الاستعارة الأسبوعية المجانية لجميع الطلاب طوال أيام الدوام الرسمي.',
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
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

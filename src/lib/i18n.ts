/**
 * مدرستي (Madrasty) - Centralized Arabic Strings
 * Zero emojis anywhere in UI or code strings. Pure Arabic.
 */

export const ar = {
  app: {
    name: 'مدرستي',
    tagline: 'لوحة الحائط المدرسية التفاعلية',
    schoolDefaultName: 'المجتمع المدرسي',
    subheading: 'مساحة آمنة ومسؤولة للطلاب والمدرسة بدون تسجيل دخول',
    poweredBy: 'نظام مدرستي المفتوح المصدر',
  },
  nav: {
    feed: 'الرئيسية',
    newPost: 'مشاركة جديدة',
    events: 'الفعاليات',
    news: 'الأخبار',
  },
  classes: {
    boundSuccess: 'تم ربط جهازك بالفصل بنجاح',
    classLabel: 'فصل',
    scanQrPrompt: 'امسح الـ QR الموجود في فصلك عشان تقدر تنشر',
  },
  categories: {
    all: 'الكل',
    lost: 'مفقودات',
    complaint: 'شكاوى',
    suggestion: 'اقتراحات',
    descriptions: {
      lost: 'أشياء فُقدت أو عُثر عليها داخل المدرسة',
      complaint: 'ملاحظات وشكاوى للنظر فيها من الإدارة والطلاب',
      suggestion: 'أفكار واقتراحات لتطوير المدرسة والأنشطة',
    },
  },
  feed: {
    trendingTitle: 'لوحة المشاركات',
    trendingSubtitle: 'مرتبة بالذكاء الرياضي حسب التفاعل وتاريخ النشر',
    emptyTitle: 'لا توجد مشاركات في هذا القسم بعد',
    emptySubtitle: 'كن أول من يشارك زملاءه فكرة، مفقوداً أو مقترحاً',
    createFirstPost: 'اكتب أول مشاركة',
    like: 'إعجاب',
    liked: 'معجب به',
    anonymousAuthor: 'طالب/ـة',
    refresh: 'تحديث اللوحة',
    resolvedBadge: 'تم الحل',
  },
  post: {
    createNewTitle: 'إضافة مشاركة جديدة',
    categoryLabel: 'نوع المشاركة',
    nameLabel: 'اسمك أو لقبك',
    namePlaceholder: 'مثال: أحمد، أو فاعل خير، أو طالب بالصف الثاني...',
    nameHint: 'سيظهر هذا الاسم مع مشاركتك وسيُحفظ على جهازك تلقائياً.',
    bodyLabel: 'نص المشاركة',
    bodyPlaceholder: 'اكتب هنا بوضوح واحترام... (حد أقصى 500 حرف)',
    charCount: 'حرف',
    submitButton: 'نشر المشاركة الآن',
    publishing: 'جارٍ النشر...',
    cooldownTitle: 'فترة التهدئة المدرسية',
    cooldownDescription: 'منعاً للتكرار ولإعطاء الجميع فرصة متكافئة، يُسمح بمشاركة واحدة كل ساعتين لكل جهاز.',
    cooldownRemaining: 'يمكنك النشر مجدداً بعد:',
    blockedNoticeTitle: 'الحساب مقيد مؤقتاً',
    blockedNoticeDescription: 'تم تعليق إمكانية النشر لهذا الجهاز مؤقتاً لمخالفة ضوابط المجتمع المدرسي. ما زال بإمكانك التصفح والتفاعل بالإعجاب.',
    successMessage: 'تم نشر مشاركتك بنجاح على لوحة المدرسة',
    mustSelectClass: 'امسح الـ QR الموجود في فصلك عشان تقدر تنشر',
    mustEnterName: 'يرجى كتابة اسمك أو لقبك للمتابعة.',
    mustEnterBody: 'يرجى كتابة نص المشاركة.',
    bodyTooLong: 'تجاوز النص الحد المسموح به (500 حرف).',
    moderationWarning: 'احنا عملنا غلطة؟ لو بوستك سليم، هتتم مراجعته من الإدارة',
  },
  adminActions: {
    markResolved: 'تم الحل',
    unmarkResolved: 'إلغاء تم الحل',
    deletePost: 'حذف',
    blockDevice: 'حظر الجهاز',
    confirmDelete: 'هل أنت متأكد من حذف هذا المنشور نهائياً؟',
    confirmBlock: 'هل أنت متأكد من تغيير حالة حظر هذا الجهاز؟',
  },
  events: {
    pageTitle: 'فعاليات وأنشطة المدرسة',
    pageSubtitle: 'تابع مواعيد المباريات، المعارض العلمية والأنشطة المدرسية القادمة.',
    emptyTitle: 'لا توجد فعاليات مجدولة حالياً',
    emptySubtitle: 'ترقب الإعلانات عن الفعاليات والأنشطة المدرسية قريباً',
    requirementsLabel: 'المتطلبات / الشروط:',
    dateLabel: 'الموعد:',
    statusUpcoming: 'قادمة قريباً',
    statusHappening: 'جارية اليوم',
    statusEnded: 'انتهت',
  },
  news: {
    pageTitle: 'أخبار وتنبيهات الإدارة',
    pageSubtitle: 'البيانات الرسمية وجداول الامتحانات والتعليمات المدرسية المعتمدة.',
    emptyTitle: 'لا توجد أخبار رسمية منشورة حالياً',
    emptySubtitle: 'سيتم نشر القرارات والجداول فور اعتمادها من إدارة المدرسة.',
  },
  gate: {
    beforeOpenTitle: 'الشيفت لسه مبدأش!',
    afterCloseTitle: 'الشيفت خلص',
    deepNightTitle: 'الشيفت لسه مبدأش!',
    opensAtPrefix: 'ميعاد فتح اللوحة:',
    opensAtSuffix: 'صباحاً بتوقيت المدرسة',
    seeYouTomorrow: 'نلقاكم غداً الساعة',
    closedNotice: 'لوحة الإعلانات المدرسية مغلقة حالياً خارج ساعات الدوام الرسمي لحماية أوقات راحة الطلاب والمعلمين.',
    autoRefreshIn: 'سيتم تحديث الصفحة وفتح اللوحة تلقائياً بعد:',
    adminAccess: 'الدخول كمسؤول أو مشرف',
  },
  time: {
    justNow: 'الآن',
    minuteAgo: 'منذ دقيقة',
    twoMinutesAgo: 'منذ دقيقتين',
    minutesAgo: (count: number) => `منذ ${count} دقائق`,
    hourAgo: 'منذ ساعة',
    twoHoursAgo: 'منذ ساعتين',
    hoursAgo: (count: number) => `منذ ${count} ساعات`,
    dayAgo: 'منذ يوم',
    twoDaysAgo: 'منذ يومين',
    daysAgo: (count: number) => `منذ ${count} أيام`,
    formatCountdown: (hours: number, minutes: number, seconds: number) => {
      const parts = [];
      if (hours > 0) parts.push(`${hours} ساعة`);
      if (minutes > 0) parts.push(`${minutes} دقيقة`);
      if (parts.length === 0 || (hours === 0 && seconds > 0 && minutes < 5)) {
        parts.push(`${seconds} ثانية`);
      }
      return parts.join(' و ');
    },
  },
  errors: {
    general: 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.',
    network: 'تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت.',
    rateLimit: 'لقد تجاوزت الحد المسموح به من العمليات. يرجى الانتظار.',
    invalidToken: 'جلسة الجهاز غير صالحة، يرجى تحديث الصفحة.',
  },
};

export const t = ar;

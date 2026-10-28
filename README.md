# مدرستي (Madrasty) 🏫📌

> **منصة حائط مدرسية مفتوحة المصدر، تفاعلية وفائقة السرعة للمجتمع المدرسي.**  
> مصممة بمفهوم **Mobile-First للطلاب** و **Desktop-First للإدارة المدرسية**، وتدعم اللغتين العربية (RTL) والإنجليزية (LTR)، مع رقابة ذكية بالذكاء الاصطناعي (Gemini AI) وبوابة دوام مدرسي آلية.

[![License: MIT](https://img.shields.io/badge/License-MIT-olive.svg)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16%20(App%20Router)-black)](https://nextjs.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Database-Supabase%20Postgres-3ecf8e)](https://supabase.com/)
[![Made by Ahmed codes](https://img.shields.io/badge/Made%20by-Ahmed%20codes-5B6B3A)](https://ahmedcodes.online)

---

## 🌟 مميزات المنصة الرئيسية

### 1. 📌 حائط المدرسة التفاعلي (School Bulletin Board)
- **تصميم ورقي واقعي أنيق**: بطاقات ورقية بألوان دافئة تُميز الأقسام (مفقودات = أصفر ناعم، شكاوى = تيراكوتا هادئ، مقترحات = أخضر مريمي) مع دبابيس ملونة وزوايا ميلان عشوائية محسوبة لكل منشور.
- **تفاعل الإعجاب الحي**: زر تفاعل سلس مع تأثير ارتدادي لطيف وتحديث فوري متفائل (Optimistic UI).
- **خوارزمية تصدّر ذكية للمشاركات**:
  $$\text{Score} = \frac{\text{likes}}{(\text{hours} + 2)^{1.2}}$$

### 2. 🛡️ هوية آمنة دون تسجيل دخول أو كلمات مرور
- **ربط الأجهزة الذكي**: يحصل كل طالب على معرّف جهاز مشفر بتوقيع HMAC-SHA256 داخل ملف تعريف ارتباط آمن `httpOnly` و `SameSite=Strict`.
- **خصوصية صارمة**: لا يتم حفظ عناوين IP بصيغة صريحة نهائياً، بل كبصمة مشفرة مُمَلحة (Salted SHA-256).
- **ربط الفصول بـ QR Code**: كل فصل دراسي له رابط مخصص مثل `/?c=2B`. مسح الكود يربط الطالب بفصله مباشرة.
- **فترة تهدئة مدرسية (2 Hours Cooldown)**: منشور واحد كل ساعتين لكل جهاز لمنع التكرار والإزعاج، مع عدّاد تنازلي دقيق.

### 3. 🤖 الرقابة الذكية بالذكاء الاصطناعي (AI Content Moderation)
- **طبقة فلترة محلية سريعة (Local Bad-words filter)**: فحص فوري وسريع للألفاظ المسيئة باللغة العربية، العامية المصرية، والفرانكو-آراب.
- **تحليل عميق عبر Google Gemini API**: فحص دقيق لكشف السب والتنمر والتشهير بالمدرسين أو الطلاب والتهديدات.
- **سياسة الفشل الآمن (Fail-safe)**: في حال وجود أي شبهة أو انقطاع اتصال بـ Gemini، يُحفظ المنشور تلقائياً بحالة `pending_review` (قيد المراجعة)، وتظهر للطالب رسالة:
  > *"احنا عملنا غلطة؟ لو بوستك سليم، هتتم مراجعته من الإدارة"*

### 4. ⏰ بوابة الدوام المدرسي الآلية (School Hours Gate)
- **تحكم صارم في Middleware بتوقيت القاهرة (Africa/Cairo)** يمنع أي طالب من تجاوز مواعيد الدوام:
  1. **قبل الفتح بـ 4 ساعات**: أنيميشن SVG لطيف لشخصية تستيقظ وتتمدد بكسل مع عبارة *"الشيفت لسه مبدأش!"*.
  2. **بعد الإغلاق حتى منتصف الليل**: أنيميشن لشخصية مرهقة تلوح مودعة مع عبارة *"الشيفت خلص"*.
  3. **من منتصف الليل حتى ما قبل الفتح بـ 4 ساعات**: شخصية نائمة تحلم مع فقاعات نوم وتستيقظ كل بضع ثوانٍ لتنظر في ساعتها وتعود للنوم!
- **تحديث تلقائي بدون استنزاف السيرفر**: عدّاد تنازلي دقيق في المتصفح يقوم بتحديث الصفحة تلقائياً لحظة وصول موعد الفتح دون طلبات Polling متكررة.

### 5. 💻 لوحة تحكم الإدارة (Desktop-First Admin Dashboard)
- واجهة كاملة مخصصة للحواسيب والشاشات الكبيرة في `/admin` تشمل:
  1. **سجل المنشورات**: جدول بيانات مكتبي تفاعلي مع بحث فوري وفلاتر وحظر الأجهزة المسيئة بضغطة زر.
  2. **طابور المراجعة (Review Queue)**: فحص المنشورات المحتجزة بالذكاء الاصطناعي وقبولها أو رفضها.
  3. **إدارة الفعاليات والأخبار**: نشر وتعديل الفعاليات والبيانات الرسمية.
  4. **الفصول وبوسترات الـ QR**: توليد أكواد الفصول وعرض بوستر مدرسي جاهز للطباعة بحجم A4.
  5. **إدارة المشرفين**: إضافة وحذف حسابات الإدارة بتشفير `bcrypt`.
  6. **إعدادات المدرسة**: تحديد مواعيد الدوام والتحكم اليدوي (تلقائي / فتح دائم 24 ساعة / إغلاق مؤقت).

### 6. 🌐 دعم ثنائي اللغة (Bilingual Support)
- زر تبديل فوري في الهيدر بين العربية والإنجليزية مع ضبط تلقائي للاتجاه (`dir="rtl"` و `dir="ltr"`).

### 7. 📱 تطبيق ويب تقدمي (PWA)
- يدعم التثبيت على شاشة الهاتف الرئيسية كأنه تطبيق أصيل مع شريط علوي باللون الزيتوني المميز (#5B6B3A).

---

## 🛠️ البنية التقنية (Tech Stack)

| المجال | التقنية |
|---|---|
| **Frontend & Backend** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS v4, Google Fonts (Cairo & Lalezar) |
| **Database & Auth** | Supabase (PostgreSQL with RLS, Functions & Triggers) |
| **AI Moderation** | Google Gemini API (`gemini-3.5-flash-lite`) |
| **Security** | CSP, X-Frame-Options, HMAC-SHA256, Salted IP Hashing, Bcrypt |
| **Deployment** | Vercel (Hobby Tier) / Cloudflare |

---

## 🚀 خطوات التثبيت والتشغيل المحلي

### 1. استنساخ المستودع وتثبيت الاعتماديات
```bash
git clone https://github.com/your-username/madrasty.git
cd madrasty
npm install
```

### 2. إعداد قاعدة بيانات Supabase
1. أنشئ مشروعاً مجانياً على [Supabase.com](https://supabase.com).
2. من القائمة الجانبية، ادخل على **SQL Editor**.
3. انسخ محتوى الملف [`supabase/schema.sql`](supabase/schema.sql) والصقه في المحرر ثم اضغط **Run**.
4. من **Project Settings ➡️ API**:
   - انسخ **Project URL** وضعها في `NEXT_PUBLIC_SUPABASE_URL`.
   - انسخ **service_role (secret)** وضعها في `SUPABASE_SERVICE_ROLE_KEY`.

### 3. إعداد مفتاح Google Gemini AI
1. احصل على مفتاح مجاني وسريع من [Google AI Studio](https://aistudio.google.com).
2. ضعه في متغير `GEMINI_API_KEY`.

### 4. إعداد ملف المتغيرات البيئية (`.env.local`)
انسخ ملف الإعدادات:
```bash
cp .env.example .env.local
```
محتويات `.env.local` النموذجية:
```env
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# بيانات Supabase
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-secret-key"

# أسرار التشفير
DEVICE_TOKEN_SECRET="your-device-token-secret-32-chars-minimum"
ADMIN_SESSION_SECRET="your-admin-session-secret-key"
IP_SALT="your-random-ip-salt-for-privacy"

# حساب المالك الرئيسي للوحة التحكم
OWNER_USERNAME="admin"
# في ملفات .env بـ Next.js يجب وضع شرطة مائلة قبل $ هكذا:
OWNER_PASSWORD_HASH="\$2b\$10\$TF6idlw63T0Dpr2AxzAhLOSoSkqQRCqVYGfOp979.3M9QmmZyBe4y" # الباسورد الافتراضي: admin12345

# الذكاء الاصطناعي
GEMINI_API_KEY="your-gemini-api-key"
GEMINI_MODEL="gemini-3.5-flash-lite"
```

### 5. وضع العرض التقديمي وبيانات المحاكاة (DEMO_MODE & Seed Data)

عند إعداد نسخة للعرض التقديمي أمام لجنة التحكيم أو الجمهور، يمكنك تفعيل وضع العرض عبر المتغيرين:
```env
DEMO_MODE="true"
NEXT_PUBLIC_DEMO_MODE="true"
```
**مميزات وضع العرض (DEMO_MODE):**
- فتح بوابة المدرسة على مدار 24 ساعة وتجاوز قيود أوقات الدوام.
- إلغاء شرط مسح رمز الـ QR وفترة التهدئة (2-Hour Cooldown) لتمكين النشر الفوري، مع ربط الجهاز تلقائياً بفصل تجريبي (`1A`).
- ظهور زر تفاعلي تجريبي `+10` بجانب زر الإعجاب في البطاقات لتوضيح حركة إعادة الترتيب الحية (FLIP Animation) وارتفاع المنشور إلى القمة أمام الحضور.
- **الأمان والرقابة**: تظل مصادقة لوحة الإدارة وفحص الذكاء الاصطناعي (AI Moderation) مفعلة 100%.

**تحميل بيانات المحاكاة الواقعية (Seed Data):**
1. افتح **SQL Editor** في لوحة تحكم Supabase.
2. شغّل كود الملف [`supabase/seed-demo.sql`](supabase/seed-demo.sql).
3. الكود آمن لإعادة التشغيل (Idempotent) ويحتوي على 15 منشوراً واقعياً لطلاب مصريين، و3 فعاليات، و3 إعلانات رسمية بالرسومات المتوافقة.

### 6. تشغيل السيرفر المحلي
```bash
npm run dev
```
افتح المتصفح على [http://localhost:3000](http://localhost:3000).

---

## 🎨 تخصيص الهوية والشعار المدرسية (Custom Branding)

تم تصميم النظام ليكون قابلاً للتخصيص بالكامل لأي مدرسة خلال 30 ثانية دون لمس باقي الأكواد عبر تعديل ملف واحد:
📁 [`src/config/brand.ts`](src/config/brand.ts)

```typescript
export const brand: SchoolBrand = {
  name: 'مدرستي',               // اسم المدرسة أو المنصة
  tagline: 'لوحة الحائط المدرسية', // الشعار اللفظي
  shortName: 'مدرستي',
  welcomeMessage: 'لوحة الفناء المدرسي التفاعلية للمفقودات والمقترحات والشكاوى',
  colors: {
    bgBoard: '#F6F1E7',         // لون خلفية الحائط الورقية
    primary: '#5B6B3A',         // اللون الزيتوني الأساسي
    accentCoral: '#E0654B',     // لون زر الإعجاب المرجاني
    paperLost: '#FFF8DB',       // لون بطاقة المفقودات
    paperComplaint: '#FCECE6',  // لون بطاقة الشكاوى
    paperSuggestion: '#EFF6EC', // لون بطاقة الاقتراحات
  },
  creator: {
    name: 'Ahmed codes',
    url: 'https://ahmedcodes.online',
    label: 'Made by Ahmed codes',
  },
};
```

---

## ☁️ إرشادات النشر على Vercel و Cloudflare

### النشر على Vercel
1. ارفع المشروع إلى GitHub.
2. ادخل على [Vercel Dashboard](https://vercel.com) واضغط **Add New Project**.
3. اربط مستودع GitHub.
4. في خانة **Environment Variables**، أضف كافة المتغيرات المذكورة في `.env.example`.
5. اضغط **Deploy**.

### إرشادات Cloudflare
- في حال استخدام Cloudflare كوسيط DNS، تأكد من تفعيل وضع **Full (Strict) SSL**.
- يمكنك تفعيل حماية Bot Fight Mode دون الخوف من تعطيل المنصة، حيث أن كافة طلبات التفاعل محمية بترويسات أمان قياسية وتوقيعات أجهزة موثوقة.

---

## 📄 الترخيص (License)

هذا المشروع مرخص بموجب رخصة **MIT** مفتوحة المصدر - راجع ملف [LICENSE](LICENSE) لمزيد من التفاصيل.

---

## 👨‍💻 المطور وحقوق الإسناد

تم التطوير بكل شغف بواسطة **[Ahmed codes](https://ahmedcodes.online)**.  
لأي استفسارات أو مقترحات أو تخصيصات للأنظمة المدرسية والجامعية، يرجى زيارة الموقع الرسمي:  
🌐 **[https://ahmedcodes.online](https://ahmedcodes.online)**

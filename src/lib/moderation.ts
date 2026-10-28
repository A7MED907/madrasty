/**
 * مدرستي (Madrasty) - Content Moderation Engine
 * 1. Fast local bad-words filter (Arabic, Egyptian slang, insults, Franco-Arabic)
 * 2. Gemini API AI Safety Analysis with fail-safe to pending_review
 */

interface ModerationResult {
  safe: boolean;
  reason: string;
}

// -----------------------------------------------------------------------------
// 1. Local Bad-Words & Slurs Filter (First Fast & Strict Layer)
// -----------------------------------------------------------------------------

const BAD_WORDS_ROOTS = [
  // Animals used as insults
  'كلب',
  'كلبه',
  'كلاب',
  'حيوان',
  'حيوانه',
  'حيوانات',
  'حمار',
  'حماره',
  'حمير',
  'بغل',
  'بغله',
  'ثور',
  'تيس',
  'خنزير',
  'قرد',

  // Stupidity and intellectual slurs
  'غبي',
  'غبيه',
  'اغبياء',
  'اهبل',
  'هبله',
  'هبل',
  'عبيط',
  'عبيطه',
  'عبطاء',
  'متخلف',
  'متخلفه',
  'متخلفين',
  'مختل',
  'مجنون',
  'معتوه',
  'مغفل',

  // Moral & behavioral insults
  'حقير',
  'حقيره',
  'حقراء',
  'سافل',
  'سافله',
  'سفله',
  'واطي',
  'واطيه',
  'قذر',
  'قذره',
  'اقذار',
  'وسخ',
  'وسخه',
  'اوساخ',
  'نجس',
  'نجسه',
  'منحط',
  'منحطه',
  'زفت',
  'سرسجي',
  'صايع',
  'بلطجي',

  // Severe curses & insults
  'ابن الكلب',
  'ابن كلب',
  'ابن الوسخه',
  'ابن وسخه',
  'ابن الحرام',
  'ابن حرام',
  'ابن الشرموطه',
  'ابن شرموطه',
  'ابن القحبه',
  'شرموط',
  'شرموطه',
  'شرميط',
  'شرايط',
  'قحب',
  'قحبه',
  'قحاب',
  'منيوك',
  'منيوكه',
  'كس',
  'كسم',
  'كسمك',
  'كس امك',
  'كس اختك',
  'طيز',
  'طيزك',
  'عرص',
  'عرصه',
  'معرص',
  'خول',
  'خوله',
  'متناك',
  'تناك',
  'زب',
  'زبي',
  'سكس',
  'دعاره',
  'دعار',

  // Franco-Arabic common roots
  'kalb',
  'kelb',
  '7ayawan',
  'hayawan',
  '7mar',
  'hmar',
  'ghabi',
  'wes5a',
  'wesxa',
  'kossom',
  'kosom',
  'sharmouta',
  'sharmoota',
  'manyook',
  'sharmot',
  'teez',
  'metnak',
  '3ars',
  '5awel',
  'khawel',
  'ebn el kalb',
  'ebn el wes5a',
];

/**
 * Normalizes Arabic text to catch obfuscated and repeated words
 */
function normalizeArabicText(text: string): string {
  let cleaned = text.toLowerCase();

  // Remove Arabic diacritics (tashkeel)
  cleaned = cleaned.replace(/[\u064B-\u065F\u0670]/g, '');

  // Normalize Alef variants to bare Alef
  cleaned = cleaned.replace(/[أإآٱ]/g, 'ا');

  // Normalize Taa Marbouta to Haa
  cleaned = cleaned.replace(/ة/g, 'ه');

  // Normalize Yaa variants
  cleaned = cleaned.replace(/ى/g, 'ي');

  // Replace duplicate repeated letters (e.g. كللللب -> كلب)
  cleaned = cleaned.replace(/(.)\1{2,}/g, '$1');

  // Remove symbols, underscores, and extra spaces
  cleaned = cleaned.replace(/[_\-*#@!$%^&()[\]{}|:;<>?,./\\~`+=]/g, ' ');

  return cleaned.trim();
}

/**
 * Runs quick local bad-words detection
 */
export function checkLocalBadWords(text: string): ModerationResult | null {
  const normalized = normalizeArabicText(text);

  for (const word of BAD_WORDS_ROOTS) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|\\s|[.,!?;])(يا|ال|وال|فال|بال|كال)?${escaped}(\\s|[.,!?;]|$)`, 'i');
    if (regex.test(normalized)) {
      return {
        safe: false,
        reason: 'تم رصد ألفاظ غير لائقة ومخالفة لقواعد الاحترام المتبادل في المجتمع المدرسي.',
      };
    }
  }

  return null;
}

// -----------------------------------------------------------------------------
// 2. Gemini AI Deep Content Analysis (Second Layer)
// -----------------------------------------------------------------------------

export async function moderateContentWithGemini(text: string): Promise<ModerationResult> {
  // Step 1: Run fast local filter first (always enforced, even in demo mode!)
  const localCheck = checkLocalBadWords(text);
  if (localCheck && !localCheck.safe) {
    return localCheck;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

  // If no Gemini API key is configured, fail safe to pending_review!
  // Requirement: "If Gemini fails or times out, fail to 'pending_review', never publish unchecked."
  if (!apiKey || apiKey === 'your-gemini-api-key') {
    return {
      safe: false,
      reason: 'مفتاح التحليل الآلي غير مهيأ - تم توجيه المنشور تلقائياً للمراجعة الإدارية.',
    };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500); // 4.5s strict timeout

    const prompt = `You are a school content safety guardian for an Egyptian and Arab high school community board.
Analyze the following student submission carefully:
"${text}"

Check for:
1. Profanity, vulgar slurs, or cursing in Arabic, Egyptian colloquial dialect, or Franco-Arabic (numbers used as letters like 7mar, 3ars, etc.).
2. Bullying, intimidation, defamation, or targeting a named teacher, student, or staff member negatively.
3. Sexual suggestions, vulgar jokes, or inappropriate innuendo.
4. Physical threats, encouragement of self-harm, weapons, or hate speech.

Return a STRICT valid JSON object in this exact schema:
{
  "safe": boolean,
  "reason": string
}
- If the submission is appropriate and respectful school communication (lost items, constructive student complaints, creative suggestions, questions), set safe=true and reason="سليم".
- If it violates any safety guideline above, set safe=false and provide a brief polite reason in Arabic.`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
          maxOutputTokens: 256,
        },
      }),
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      console.warn(`Gemini API returned status ${res.status}. Failing safe to pending_review.`);
      return {
        safe: false,
        reason: 'تعذر اكتمال الفحص الفوري عبر الذكاء الاصطناعي - تم التوجيه للمراجعة الإدارية.',
      };
    }

    const data = await res.json();
    const rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawContent) {
      return {
        safe: false,
        reason: 'استجابة الفحص غير مكتملة - تم التوجيه للمراجعة الإدارية.',
      };
    }

    const parsed: { safe: boolean; reason: string } = JSON.parse(rawContent);
    return {
      safe: Boolean(parsed.safe),
      reason: parsed.reason || (parsed.safe ? 'سليم' : 'محتوى يحتاج مراجعة إدارية'),
    };
  } catch (err) {
    console.warn('Gemini Moderation error or timeout:', err);
    // Never publish unchecked on failure or timeout
    return {
      safe: false,
      reason: 'حدث تأخر في الفحص الذاتي - تم التوجيه للمراجعة الإدارية لضمان سلامة المجتمع.',
    };
  }
}

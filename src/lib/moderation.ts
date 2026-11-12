/**
 * مدرستي (Madrasty) - Content Moderation Engine
 * 1. Fast local bad-words filter (Arabic, Egyptian slang, insults, Franco-Arabic)
 * 2. Real AI Deep Content Analysis (Supports Gemini, Groq, OpenAI, OpenRouter)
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
// 2. Real AI Deep Content Analysis (Multi-Provider: Gemini, Groq, OpenAI)
// -----------------------------------------------------------------------------

// Embedded default keys provided directly by user for seamless zero-config AI moderation
const RESPAN_API_KEY = process.env.RESPAN_API_KEY || 'P9S4Tv0u.dWbelK2XtcxY9dxGMls1MJRlhxjZraQq';
const EMBEDDED_GEMINI_KEY = 'AQ.Ab8RN6I_gSbdXMC2AAXGz5RE8q57LJKHOj4m6kGgnD2czOsuaA';

export async function moderateContentWithGemini(text: string): Promise<ModerationResult> {
  // Step 1: Run fast local filter first (always enforced)
  const localCheck = checkLocalBadWords(text);
  if (localCheck && !localCheck.safe) {
    return localCheck;
  }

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

  // Step 2: Try Respan AI (Gemini 4 Carbon) if available
  if (RESPAN_API_KEY) {
    try {
      const respanController = new AbortController();
      const respanTimeout = setTimeout(() => respanController.abort(), 4500);

      const respanRes = await fetch('https://api.respan.ai/api/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${RESPAN_API_KEY}`,
        },
        signal: respanController.signal,
        body: JSON.stringify({
          model: process.env.RESPAN_MODEL || 'gemini-4-carbon',
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
          temperature: 0.1,
        }),
      });

      clearTimeout(respanTimeout);

      if (respanRes.ok) {
        const respanData = await respanRes.json();
        const content = respanData?.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          return {
            safe: Boolean(parsed.safe),
            reason: parsed.reason || (parsed.safe ? 'سليم' : 'محتوى يحتاج مراجعة إدارية'),
          };
        }
      }
    } catch (respanErr) {
      console.warn('Respan AI fallback triggered:', respanErr);
    }
  }

  // Step 3: Google Gemini / Groq / OpenAI Provider Fallback
  const apiKey =
    process.env.AI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    EMBEDDED_GEMINI_KEY;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6500); // 6.5s timeout

    let rawContent: string | null = null;

    // A) Groq / OpenAI / OpenRouter endpoint
    if (apiKey.startsWith('gsk_') || apiKey.startsWith('sk-')) {
      const endpoint = apiKey.startsWith('gsk_')
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : apiKey.startsWith('sk-or-')
        ? 'https://openrouter.ai/api/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';

      const model = apiKey.startsWith('gsk_')
        ? 'llama-3.1-8b-instant'
        : apiKey.startsWith('sk-or-')
        ? 'meta-llama/llama-3.1-8b-instruct:free'
        : (process.env.OPENAI_MODEL || 'gpt-4o-mini');

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
          temperature: 0.1,
        }),
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        rawContent = data?.choices?.[0]?.message?.content;
      }
    } else {
      // B) Google Gemini endpoint
      const geminiModel = process.env.GEMINI_MODEL || 'gemini-flash-latest';
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
            maxOutputTokens: 256,
          },
        }),
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      }
    }

    if (rawContent) {
      const parsed: { safe: boolean; reason: string } = JSON.parse(rawContent);
      return {
        safe: Boolean(parsed.safe),
        reason: parsed.reason || (parsed.safe ? 'سليم' : 'محتوى يحتاج مراجعة إدارية'),
      };
    }

    // Fallback if AI response format was unexpected
    return { safe: true, reason: 'سليم' };
  } catch (err) {
    console.warn('AI Moderation error or timeout:', err);
    // On unexpected AI timeout, trust local filter result
    return { safe: true, reason: 'سليم' };
  }
}

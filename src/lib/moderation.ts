/**
 * مدرستي (Madrasty) - Content Moderation Engine
 * 1. Fast local bad-words filter (Arabic, Egyptian slang, insults, Franco-Arabic)
 * 2. Real AI Deep Content Analysis (Supports Gemini, Groq, OpenAI, OpenRouter)
 */

export interface ModerationResult {
  safe: boolean;
  reason: string;
  needsReview?: boolean;
  flaggedBy?: 'static' | 'ai';
}

// -----------------------------------------------------------------------------
// 1. Non-Negotiable Severe Red Lines Filter (Immediate Strict Guard)
// Only severe sexual slurs, explicit obscenities, and mother curses that can never
// be used for anything acceptable. Handles symbols/underscores (e.g. bi_tch, ك_س_م).
// All other words/complaints are forwarded directly to the Contextual AI.
// -----------------------------------------------------------------------------

const SEVERE_RED_LINES = [
  // Severe Arabic curses, sexual slurs & mother insults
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

  // Severe Franco & English curses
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
  'bitch',
  'fuck',
  'slut',
  'whore',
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

  // Replace duplicate repeated letters (e.g. كووووس -> كوس)
  cleaned = cleaned.replace(/(.)\1{2,}/g, '$1');

  return cleaned;
}

/**
 * Scans exclusively for severe red-line obscenities and curses.
 * Checks both regular spaced text and collapsed text (to catch bi_tch, ك_س_م, etc.).
 */
export function checkSevereCurses(text: string): ModerationResult | null {
  const normalized = normalizeArabicText(text);

  // Spaced version (words separated by spaces)
  const spaced = normalized.replace(/[_\-*#@!$%^&()[\]{}|:;<>?,./\\~`+=]/g, ' ').trim();

  // Collapsed version without spaces or symbols (catches bi_tch, ك_س_م_ك, etc.)
  const collapsed = normalized.replace(/[\s_\-*#@!$%^&()[\]{}|:;<>?,./\\~`+=]/g, '');

  for (const word of SEVERE_RED_LINES) {
    const normWord = normalizeArabicText(word);

    // 1. Check with word boundary regex on spaced text
    const escaped = normWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|\\s|[.,!?;])(يا|ال|وال|فال|بال|كال)?${escaped}(\\s|[.,!?;]|$)`, 'i');
    if (regex.test(spaced)) {
      return {
        safe: false,
        reason: 'تم رصد ألفاظ نابية وخادشة للحياء وغير لائقة بالبيئة المدرسية.',
        flaggedBy: 'static',
      };
    }

    // 2. Check collapsed version (for words >= 3 chars to prevent false positives)
    const collapsedWord = normWord.replace(/\s+/g, '');
    if (collapsedWord.length >= 3 && collapsed.includes(collapsedWord)) {
      return {
        safe: false,
        reason: 'تم رصد ألفاظ نابية وخادشة للحياء وغير لائقة بالبيئة المدرسية.',
        flaggedBy: 'static',
      };
    }
  }

  return null;
}

// -----------------------------------------------------------------------------
// 2. Real AI Deep Content Analysis (Multi-Provider: Gemini, Groq, OpenAI)
// -----------------------------------------------------------------------------

// Embedded default key provided directly by user for seamless zero-config AI moderation
const EMBEDDED_GEMINI_KEY = 'AQ.Ab8RN6I_gSbdXMC2AAXGz5RE8q57LJKHOj4m6kGgnD2czOsuaA';

export async function moderateContentWithGemini(text: string): Promise<ModerationResult> {
  // Step 1: Immediate strict scan for severe red-line curses (including obfuscation like bi_tch or ك_س_م)
  const severeCheck = checkSevereCurses(text);
  if (severeCheck && !severeCheck.safe) {
    return severeCheck;
  }

  // Step 2: Contextual AI deep review for all other language, venting, complaints, or reports
  const apiKey =
    process.env.AI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    EMBEDDED_GEMINI_KEY;

  const prompt = `You are an intelligent school community content guardian for an Egyptian high school board.
Analyze the following student submission carefully:
"${text}"

CRITICAL CONTEXTUAL UNDERSTANDING RULES:
1. Distinguish between actual abuse and innocent colloquial Egyptian venting:
   - Describing or venting about INANIMATE objects, broken furniture, tripping hazards, or annoying school situations (e.g. "بتاعة غبية في الأرض", "حاجة مستفزة", "قرفتني", "حاجة زفت") is completely SAFE (safe=true). Egyptian students casually use words like "غبية" or "مستفزة" or "قرفتني" to describe annoying physical objects or obstacles that cause harm/tripping, NOT to insult a person.
   - Seeking help, reporting bullying, distress, or physical safety concerns (e.g. "في حد عاوز يضربني عاوز مساعدة", "خايف من حد") is a student in distress asking for help, NOT an attack. It must be MARKED AS SAFE (safe=true, reason="سليم") so it reaches the board or school supervisors.
   - ONLY flag as safe=false if there is DIRECT abusive language, slurs, curses, personal attacks, defamation, or bullying directed at another specific person (a teacher, student, or staff member), or explicit sexual/vulgar content.

Return a STRICT valid JSON object in this exact schema:
{
  "safe": boolean,
  "reason": string
}
- If safe=true, set reason="سليم".
- If safe=false, explain concisely in Arabic why it violates community guidelines.`;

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
      // B) Google Gemini endpoint (supports gemini-3.5-flash-lite and gemini-flash-lite-latest)
      const primaryModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${primaryModel}:generateContent?key=${apiKey}`;

      let res = await fetch(endpoint, {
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

      // Fallback model if primary model returns 404 or 503
      if (!res.ok && primaryModel !== 'gemini-flash-lite-latest') {
        const fallbackEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${apiKey}`;
        res = await fetch(fallbackEndpoint, {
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
      }

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      }
    }

    if (rawContent) {
      try {
        const parsed: { safe: boolean; reason: string } = JSON.parse(rawContent);
        return {
          safe: Boolean(parsed.safe),
          reason: parsed.reason || (parsed.safe ? 'سليم' : 'محتوى مخالف لمعايير المجتمع المدرسي'),
          flaggedBy: 'ai',
        };
      } catch (parseErr) {
        console.warn('Failed to parse AI JSON response, routing to manual review:', parseErr);
        return {
          safe: false,
          needsReview: true,
          reason: 'تعذر التحقق الآلي الفوري - تم التحويل لمراجعة إدارة المدرسة.',
          flaggedBy: 'ai',
        };
      }
    }

    // Default: if AI failed to return content, route to manual admin review
    return {
      safe: false,
      needsReview: true,
      reason: 'تعذر التحقق الآلي الفوري - تم التحويل لمراجعة إدارة المدرسة.',
      flaggedBy: 'ai',
    };
  } catch (err) {
    console.warn('AI Moderation error or timeout (routing to human review):', err);
    // On unexpected AI timeout, network error, or rate limit, route to manual human review!
    return {
      safe: false,
      needsReview: true,
      reason: 'تعذر التحقق الآلي الفوري - تم التحويل لمراجعة إدارة المدرسة.',
      flaggedBy: 'ai',
    };
  }
}

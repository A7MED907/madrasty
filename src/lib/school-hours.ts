/**
 * مدرستي (Madrasty) - School Hours Engine (Africa/Cairo)
 * Computes school gate status server-side to prevent student bypass.
 */

export interface SchoolHoursConfig {
  open: string; // e.g. "07:00"
  close: string; // e.g. "14:30"
  override: 'auto' | 'force_open' | 'force_closed';
}

export type SchoolGateState = 'open' | 'before_open' | 'after_close' | 'deep_night';

export interface SchoolGateResult {
  isOpen: boolean;
  state: SchoolGateState;
  openTime: string;
  closeTime: string;
  override: 'auto' | 'force_open' | 'force_closed';
  cairoTimeStr: string;
  secondsUntilOpen: number;
  nextOpenTimestampMs: number;
}

// In-memory cache for settings to keep middleware sub-millisecond fast
let cachedSettings: SchoolHoursConfig = {
  open: '07:00',
  close: '14:30',
  override: (process.env.SCHOOL_HOURS_OVERRIDE as 'auto' | 'force_open' | 'force_closed') || 'force_open',
};
let lastCacheFetchTime = 0;
const CACHE_TTL_MS = 20 * 1000; // 20 seconds cache

/**
 * Extracts Cairo time components (UTC+2 / UTC+3 depending on Egyptian standard/daylight savings)
 */
export function getCairoDateComponents(date: Date = new Date()): {
  hours: number;
  minutes: number;
  seconds: number;
  timeStr: string;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const partMap: Record<string, string> = {};
  for (const p of parts) {
    partMap[p.type] = p.value;
  }

  const hours = parseInt(partMap.hour, 10);
  const minutes = parseInt(partMap.minute, 10);
  const seconds = parseInt(partMap.second, 10);

  const pad = (n: number) => n.toString().padStart(2, '0');
  const timeStr = `${pad(hours)}:${pad(minutes)}`;

  return { hours, minutes, seconds, timeStr };
}

/**
 * Computes exact gate status based on current Africa/Cairo time and settings
 */
export function computeSchoolGateState(
  config: SchoolHoursConfig = cachedSettings,
  nowDate: Date = new Date()
): SchoolGateResult {
  const { hours, minutes, seconds, timeStr } = getCairoDateComponents(nowDate);
  const nowMin = hours * 60 + minutes;

  const [openH, openM] = (config.open || '07:00').split(':').map((n) => parseInt(n, 10));
  const [closeH, closeM] = (config.close || '14:30').split(':').map((n) => parseInt(n, 10));

  const openMin = openH * 60 + openM;
  const closeMin = closeH * 60 + closeM;

  // 4 hours before opening time (240 minutes)
  const fourHoursBeforeOpenMin = (openMin - 240 + 1440) % 1440;

  // 0. Demo Mode Bypass (Presentation deployment)
  if (process.env.DEMO_MODE === 'true' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
    return {
      isOpen: true,
      state: 'open',
      openTime: config.open,
      closeTime: config.close,
      override: 'force_open',
      cairoTimeStr: timeStr,
      secondsUntilOpen: 0,
      nextOpenTimestampMs: Date.now(),
    };
  }

  // 1. Manual Overrides
  if (config.override === 'force_open') {
    return {
      isOpen: true,
      state: 'open',
      openTime: config.open,
      closeTime: config.close,
      override: 'force_open',
      cairoTimeStr: timeStr,
      secondsUntilOpen: 0,
      nextOpenTimestampMs: Date.now(),
    };
  }

  if (config.override === 'force_closed') {
    let state: SchoolGateState = 'after_close';
    if (nowMin >= closeMin) {
      state = 'after_close';
    } else if (nowMin >= fourHoursBeforeOpenMin && nowMin < openMin) {
      state = 'before_open';
    } else {
      state = 'deep_night';
    }

    // Default to opening next morning
    const minutesRemaining = (1440 - nowMin + openMin) % 1440;
    const secondsRemaining = minutesRemaining * 60 - seconds;
    return {
      isOpen: false,
      state,
      openTime: config.open,
      closeTime: config.close,
      override: 'force_closed',
      cairoTimeStr: timeStr,
      secondsUntilOpen: Math.max(0, secondsRemaining),
      nextOpenTimestampMs: Date.now() + Math.max(0, secondsRemaining) * 1000,
    };
  }

  // 2. Automatic Hours Check
  if (nowMin >= openMin && nowMin < closeMin) {
    return {
      isOpen: true,
      state: 'open',
      openTime: config.open,
      closeTime: config.close,
      override: 'auto',
      cairoTimeStr: timeStr,
      secondsUntilOpen: 0,
      nextOpenTimestampMs: Date.now(),
    };
  }

  // 3. School is Closed: Determine the 3 required states
  let state: SchoolGateState;
  let minutesUntilOpen = 0;

  if (nowMin >= closeMin) {
    // State 2: After close until midnight
    state = 'after_close';
    // Opens tomorrow at openMin
    minutesUntilOpen = 1440 - nowMin + openMin;
  } else if (nowMin < fourHoursBeforeOpenMin) {
    // State 3: Midnight until 4 hours before open
    state = 'deep_night';
    // Opens today at openMin
    minutesUntilOpen = openMin - nowMin;
  } else {
    // State 1: Before open, within 4 hours of opening
    state = 'before_open';
    // Opens today at openMin
    minutesUntilOpen = openMin - nowMin;
  }

  const secondsUntilOpen = Math.max(0, minutesUntilOpen * 60 - seconds);

  return {
    isOpen: false,
    state,
    openTime: config.open,
    closeTime: config.close,
    override: 'auto',
    cairoTimeStr: timeStr,
    secondsUntilOpen,
    nextOpenTimestampMs: Date.now() + secondsUntilOpen * 1000,
  };
}

/**
 * Fetches settings from Supabase REST with fallback and short TTL caching
 */
export async function getLiveSchoolConfig(): Promise<SchoolHoursConfig> {
  const now = Date.now();
  if (now - lastCacheFetchTime < CACHE_TTL_MS) {
    return cachedSettings;
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      return cachedSettings;
    }

    const res = await fetch(
      `${supabaseUrl}/rest/v1/settings?key=eq.school_hours&select=value`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        cache: 'no-store',
      }
    );

    if (res.ok) {
      const rows = await res.json();
      if (rows && rows.length > 0 && rows[0].value) {
        cachedSettings = {
          open: rows[0].value.open || '07:00',
          close: rows[0].value.close || '14:30',
          override: rows[0].value.override || 'auto',
        };
        lastCacheFetchTime = now;
      }
    }
  } catch (err) {
    console.warn('Error fetching live school config, using cached:', err);
  }

  return cachedSettings;
}

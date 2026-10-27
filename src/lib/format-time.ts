import { t } from './i18n';

/**
 * Formats a date string into friendly relative Arabic time
 */
export function formatRelativeTimeArabic(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (diffInSeconds < 60) {
    return t.time.justNow;
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes === 1) return t.time.minuteAgo;
  if (diffInMinutes === 2) return t.time.twoMinutesAgo;
  if (diffInMinutes < 11) return t.time.minutesAgo(diffInMinutes);
  if (diffInMinutes < 60) return `منذ ${diffInMinutes} دقيقة`;

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours === 1) return t.time.hourAgo;
  if (diffInHours === 2) return t.time.twoHoursAgo;
  if (diffInHours < 11) return t.time.hoursAgo(diffInHours);
  if (diffInHours < 24) return `منذ ${diffInHours} ساعة`;

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return t.time.dayAgo;
  if (diffInDays === 2) return t.time.twoDaysAgo;
  if (diffInDays < 11) return t.time.daysAgo(diffInDays);
  return `منذ ${diffInDays} يوم`;
}

/**
 * Formats seconds into friendly Arabic countdown string
 */
export function formatArabicCooldown(seconds: number): string {
  if (seconds <= 0) return 'الآن';

  const hours = Math.floor(seconds / 3600);
  const remainingSeconds = seconds % 3600;
  const minutes = Math.floor(remainingSeconds / 60);
  const sec = remainingSeconds % 60;

  return t.time.formatCountdown(hours, minutes, sec);
}

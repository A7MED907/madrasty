/**
 * مدرستي (Madrasty) - Brand Configuration & Design Tokens
 * Tactile School Bulletin Board
 */

export const brand = {
  schoolName: 'مدرستي',
  name: 'مدرستي',
  tagline: 'لوحة الحائط المدرسية',
  shortName: 'مدرستي',
  welcomeMessage: 'لوحة الفناء المدرسي التفاعلية للمفقودات والمقترحات والشكاوى',
  logo: '', // Empty by default so only the text wordmark is rendered
  colors: {
    background: '#F6F1E7',      // Warm cream corkboard canvas
    primary: '#5B6B3A',         // Olive green (primary buttons, active tabs, nav indicator, links)
    primaryHover: '#4A582E',    // Darker olive green (button/link hover state)
    accent: '#E0654B',          // Warm coral (like heart icon, active like button bg, alerts)
    text: '#2B2A26',            // Deep espresso charcoal (all primary headings & body text)
    mutedText: '#6E6A61',       // Warm slate gray (subtitles, empty state hints, footer text)
    border: '#DFD7C8',          // Section dividers, header/footer hairlines
    cards: {
      lost: '#FCF5DC',          // Soft yellow paper (مفقودات)
      complaint: '#F9E5DE',     // Soft terracotta paper (شكاوى)
      suggestion: '#E4EFE3',    // Soft sage paper (اقتراحات)
      neutral: '#FAF7F0',       // Warm ivory paper (news cards, event cards, empty states, modals, inputs)
    },
    // Backwards compatibility aliases
    bgBoard: '#F6F1E7',
    accentCoral: '#E0654B',
    textDark: '#2B2A26',
    textMuted: '#6E6A61',
    paperLost: '#FCF5DC',
    paperComplaint: '#F9E5DE',
    paperSuggestion: '#E4EFE3',
  },
  footer: {
    creditText: 'Made by Ahmed codes',
    creditUrl: 'https://ahmedcodes.online',
    licenseNote: 'مرخص تحت رخصة AGPL-3.0 مفتوحة المصدر',
  },
  creator: {
    name: 'Ahmed codes',
    url: 'https://ahmedcodes.online',
    label: 'Made by Ahmed codes',
  },
  license: {
    name: 'AGPL-3.0',
    url: 'https://www.gnu.org/licenses/agpl-3.0.html',
    note: 'مرخص تحت رخصة AGPL-3.0 مفتوحة المصدر',
  },
} as const;

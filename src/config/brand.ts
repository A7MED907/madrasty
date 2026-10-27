/**
 * مدرستي (Madrasty) - Brand Configuration
 * Easily swappable branding: change school name, colors, and logo here.
 * The logo field is optional and empty by default.
 */

export interface SchoolBrand {
  name: string;
  tagline: string;
  shortName: string;
  welcomeMessage: string;
  logo?: string;
  colors: {
    bgBoard: string;
    primary: string;
    primaryHover: string;
    accentCoral: string;
    textDark: string;
    textMuted: string;
    paperLost: string;
    paperComplaint: string;
    paperSuggestion: string;
  };
  creator: {
    name: string;
    url: string;
    label: string;
  };
  license: {
    name: string;
    url: string;
  };
}

export const brand: SchoolBrand = {
  name: 'مدرستي',
  tagline: 'لوحة الحائط المدرسية',
  shortName: 'مدرستي',
  welcomeMessage: 'لوحة الفناء المدرسي التفاعلية للمفقودات والمقترحات والشكاوى',
  logo: undefined,
  colors: {
    bgBoard: '#F6F1E7',
    primary: '#5B6B3A',
    primaryHover: '#4B592F',
    accentCoral: '#E0654B',
    textDark: '#2B2A26',
    textMuted: '#6E6B63',
    paperLost: '#FFF8DB',
    paperComplaint: '#FCECE6',
    paperSuggestion: '#EFF6EC',
  },
  creator: {
    name: 'Ahmed codes',
    url: 'https://ahmedcodes.online',
    label: 'Made by Ahmed codes',
  },
  license: {
    name: 'MIT License',
    url: 'https://github.com/your-username/madrasty/blob/main/LICENSE',
  },
};

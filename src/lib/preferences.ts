export type AppLanguage = 'en' | 'hi' | 'bn' | 'ta' | 'mr';
export type AppTheme = 'system' | 'light' | 'dark';

export interface UserPreferences {
  language: AppLanguage;
  reduceMotion: boolean;
  guestName: string;
  theme: AppTheme;
}

export const PREFERENCES_STORAGE_KEY = 'nomado_preferences_v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  language: 'en',
  reduceMotion: false,
  guestName: '',
  theme: 'system',
};

export function resolveIsDark(theme: AppTheme): boolean {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export const LANGUAGE_OPTIONS: Array<{ value: AppLanguage; label: string; nativeLabel: string }> = [
  { value: 'en', label: 'English', nativeLabel: 'English' },
  { value: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { value: 'bn', label: 'Bengali', nativeLabel: 'বাংলা' },
  { value: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { value: 'mr', label: 'Marathi', nativeLabel: 'मराठी' },
];

export interface UiCopy {
  navHome: string;
  navPlan: string;
  navRoutes: string;
  navMyTrips: string;
  navSettings: string;
  navLogin: string;
  navLogout: string;
  heroTitle: string;
  heroSubtitle: string;
  planCta: string;
}

const COPY_MAP: Record<AppLanguage, UiCopy> = {
  en: {
    navHome: 'Home',
    navPlan: 'Plan',
    navRoutes: 'Routes',
    navMyTrips: 'My Trips',
    navSettings: 'Settings',
    navLogin: 'Log in',
    navLogout: 'Log out',
    heroTitle: 'Plan India, your way.',
    heroSubtitle: 'Day-by-day plans with real photos and honest INR budgets.',
    planCta: 'Plan this trip',
  },
  hi: {
    navHome: 'होम',
    navPlan: 'प्लान',
    navRoutes: 'रूट्स',
    navMyTrips: 'मेरी यात्राएँ',
    navSettings: 'सेटिंग्स',
    navLogin: 'लॉग इन',
    navLogout: 'लॉग आउट',
    heroTitle: 'अपनी तरह भारत घूमिए।',
    heroSubtitle: 'असली तस्वीरों और INR बजट के साथ दिन-प्रतिदिन की योजना।',
    planCta: 'यात्रा प्लान करें',
  },
  bn: {
    navHome: 'হোম',
    navPlan: 'প্ল্যান',
    navRoutes: 'রুট',
    navMyTrips: 'আমার ট্রিপ',
    navSettings: 'সেটিংস',
    navLogin: 'লগ ইন',
    navLogout: 'লগ আউট',
    heroTitle: 'নিজের মতো ভারত ঘুরুন।',
    heroSubtitle: 'আসল ছবি ও INR বাজেটসহ প্রতিদিনের ভ্রমণসূচি।',
    planCta: 'ট্রিপ প্ল্যান করুন',
  },
  ta: {
    navHome: 'முகப்பு',
    navPlan: 'திட்டம்',
    navRoutes: 'வழிகள்',
    navMyTrips: 'என் பயணங்கள்',
    navSettings: 'அமைப்புகள்',
    navLogin: 'உள்நுழைக',
    navLogout: 'வெளியேறு',
    heroTitle: 'உங்கள் பாணியில் இந்தியா.',
    heroSubtitle: 'உண்மையான படங்கள் மற்றும் INR பட்ஜெட்டுடன் பயணத் திட்டம்.',
    planCta: 'பயணத்தைத் திட்டமிடு',
  },
  mr: {
    navHome: 'होम',
    navPlan: 'प्लॅन',
    navRoutes: 'मार्ग',
    navMyTrips: 'माझ्या ट्रिप्स',
    navSettings: 'सेटिंग्ज',
    navLogin: 'लॉग इन',
    navLogout: 'लॉग आउट',
    heroTitle: 'तुमच्या पद्धतीने भारत फिरा.',
    heroSubtitle: 'खऱ्या फोटोंसह आणि INR बजेटसह दिवसनिहाय नियोजन.',
    planCta: 'ट्रिप प्लॅन करा',
  },
};

export function getUiCopy(language: AppLanguage): UiCopy {
  return COPY_MAP[language] || COPY_MAP.en;
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    const validLang = LANGUAGE_OPTIONS.some((l) => l.value === parsed.language)
      ? (parsed.language as AppLanguage)
      : 'en';
    const validTheme: AppTheme =
      parsed.theme === 'dark' || parsed.theme === 'light' || parsed.theme === 'system'
        ? parsed.theme
        : 'system';
    return {
      language: validLang,
      reduceMotion: Boolean(parsed.reduceMotion),
      guestName: typeof parsed.guestName === 'string' ? parsed.guestName.slice(0, 60) : '',
      theme: validTheme,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

import { ar } from './ar';
import { en, TranslationKey } from './en';
import { fr } from './fr';

export type { TranslationKey } from './en';

export type Locale = 'en' | 'fr' | 'ar';
export const LOCALES: Locale[] = ['en', 'fr', 'ar'];

/** Display names in their own language, for the language picker. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
  en: 'English',
  fr: 'Français',
  ar: 'العربية',
};

const dictionaries: Record<Locale, Record<TranslationKey, string>> = { en, fr, ar };

export const isLocale = (value: string | null | undefined): value is Locale =>
  value === 'en' || value === 'fr' || value === 'ar';

/** First launch language: the device language when supported, otherwise English. */
export function detectLocale(): Locale {
  try {
    const tag = Intl.DateTimeFormat().resolvedOptions().locale;
    const lang = tag?.split('-')[0];
    return isLocale(lang) ? lang : 'en';
  } catch {
    return 'en';
  }
}

export type TranslationParams = Record<string, string | number>;

/**
 * Translates `key` for `locale`, filling `{name}` placeholders from params.
 * With a `count` param of 1, a `key_one` variant is used when it exists.
 */
export function translate(locale: Locale, key: TranslationKey, params?: TranslationParams): string {
  const dict = dictionaries[locale] ?? en;
  let template: string | undefined;
  if (params?.count === 1) template = (dict as Record<string, string>)[`${key}_one`];
  template ??= dict[key] ?? (en as Record<string, string>)[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    params[name] !== undefined ? String(params[name]) : match,
  );
}

/** BCP-47 tag for Intl APIs. Arabic uses Latin digits, like the rest of the app's numbers. */
export const localeTag = (locale: Locale): string =>
  locale === 'fr' ? 'fr-FR' : locale === 'ar' ? 'ar-u-nu-latn' : 'en-US';

export const formatNumber = (locale: Locale, value: number): string =>
  new Intl.NumberFormat(localeTag(locale)).format(value);

/** Single-letter weekday ("M", "L", "ن"…) for week strips. */
export const weekdayNarrow = (locale: Locale, date: Date): string =>
  new Intl.DateTimeFormat(localeTag(locale), { weekday: 'narrow' }).format(date);

/**
 * Built-in program/day/goal names are stored in English (they are ids in
 * history too), so they are translated at display time by exact match.
 * Anything the user typed falls back to itself, untouched.
 */
const KNOWN_NAMES: Record<Locale, Record<string, string>> = {
  en: {},
  fr: {
    'Push / Pull / Legs': 'Push / Pull / Legs',
    'Upper / Lower': 'Haut / Bas du corps',
    'Full Body 3x': 'Full Body 3x',
    '5×5 Strength': '5×5 Force',
    'Bodyweight at home': 'Poids du corps à la maison',
    'Dumbbells only': 'Haltères uniquement',
    'Beginner gym (machines)': 'Débutant en salle (machines)',
    'Push Day A': 'Jour Push A',
    'Pull Day A': 'Jour Pull A',
    'Legs Day A': 'Jour Legs A',
    Upper: 'Haut du corps',
    Lower: 'Bas du corps',
    'Full Body': 'Full Body',
    'Workout A': 'Séance A',
    'Workout B': 'Séance B',
    'Home A': 'Maison A',
    'Home B': 'Maison B',
    'Dumbbell A': 'Haltères A',
    'Dumbbell B': 'Haltères B',
    'Machines A': 'Machines A',
    'Machines B': 'Machines B',
    Muscle: 'Muscle',
    Strength: 'Force',
    Beginner: 'Débutant',
    'Fat loss': 'Perte de gras',
    Custom: 'Personnalisé',
  },
  ar: {
    'Push / Pull / Legs': 'دفع / سحب / أرجل',
    'Upper / Lower': 'الجزء العلوي / السفلي',
    'Full Body 3x': 'كامل الجسم 3x',
    '5×5 Strength': 'قوة 5×5',
    'Bodyweight at home': 'تمارين منزلية بدون معدات',
    'Dumbbells only': 'بالدمبل فقط',
    'Beginner gym (machines)': 'للمبتدئين في الصالة (آلات)',
    'Push Day A': 'يوم الدفع A',
    'Pull Day A': 'يوم السحب A',
    'Legs Day A': 'يوم الأرجل A',
    Upper: 'العلوي',
    Lower: 'السفلي',
    'Full Body': 'الجسم الكامل',
    'Workout A': 'الحصة A',
    'Workout B': 'الحصة B',
    'Home A': 'المنزل A',
    'Home B': 'المنزل B',
    'Dumbbell A': 'دمبل A',
    'Dumbbell B': 'دمبل B',
    'Machines A': 'الآلات A',
    'Machines B': 'الآلات B',
    Muscle: 'عضلات',
    Strength: 'قوة',
    Beginner: 'مبتدئ',
    'Fat loss': 'خسارة الدهون',
    Custom: 'مخصص',
  },
};

export function translateKnownName(locale: Locale, name: string): string {
  const dayMatch = /^Day (\d+)$/.exec(name);
  if (dayMatch) return translate(locale, 'validate.dayFallback', { n: dayMatch[1] });
  return KNOWN_NAMES[locale][name] ?? name;
}

/** Translates a catalog term ("lower back", "barbell", "beginner"…) with a raw-value fallback. */
export function translateTerm(
  locale: Locale,
  kind: 'muscle' | 'equipment' | 'level' | 'category',
  value: string,
): string {
  const key = `${kind}.${value.toLowerCase()}` as TranslationKey;
  const text = (dictionaries[locale] as Record<string, string>)[key];
  return text ?? value;
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { detectLocale, Locale, translate, TranslationKey, TranslationParams } from '@/lib/i18n';

type LocaleState = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: detectLocale(),
      setLocale: (locale) => set({ locale }),
    }),
    { name: 'fitforge-locale', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export function useLocale(): Locale {
  return useLocaleStore((s) => s.locale);
}

export type TranslateFn = (key: TranslationKey, params?: TranslationParams) => string;

/** Hook form of translate(): re-renders the component when the language changes. */
export function useT(): TranslateFn {
  const locale = useLocale();
  return useCallback<TranslateFn>((key, params) => translate(locale, key, params), [locale]);
}

/** For non-component code (error messages): the current language at call time. */
export function translateCurrent(key: TranslationKey, params?: TranslationParams): string {
  return translate(useLocaleStore.getState().locale, key, params);
}

export function getLocale(): Locale {
  return useLocaleStore.getState().locale;
}

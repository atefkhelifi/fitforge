import { DarkTheme, DefaultTheme, ThemeProvider, Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { I18nManager, Platform } from 'react-native';

import { AppTabBar } from '@/components/app-tab-bar';
import { Icon, IconName } from '@/components/icon';
import { AuthProvider } from '@/features/auth/auth-provider';
import { useLocale, useT } from '@/features/i18n/store';
import { TranslationKey } from '@/lib/i18n';
import { SyncOnSignIn } from '@/features/sync/sync-on-sign-in';
import { useIsWide } from '@/theme/use-layout';
import { useColors, useIsDark } from '@/theme/use-theme';

const tabs: { name: string; titleKey: TranslationKey; icon: IconName }[] = [
  { name: 'index', titleKey: 'nav.today', icon: 'home' },
  { name: 'train', titleKey: 'nav.train', icon: 'train' },
  { name: 'progress', titleKey: 'nav.progress', icon: 'progress' },
  { name: 'nutrition', titleKey: 'nav.nutrition', icon: 'nutrition' },
  { name: 'profile', titleKey: 'nav.profile', icon: 'profile' },
];

export default function RootLayout() {
  const t = useT();
  const locale = useLocale();
  const colors = useColors();
  const isDark = useIsDark();
  const wide = useIsWide();

  // Arabic reads right-to-left: flip the web document direction (on native,
  // forceRTL takes effect from the next app launch).
  useEffect(() => {
    const rtl = locale === 'ar';
    if (Platform.OS === 'web') {
      if (typeof document !== 'undefined') {
        document.documentElement.dir = rtl ? 'rtl' : 'ltr';
        document.documentElement.lang = locale;
      }
    } else {
      I18nManager.allowRTL(true);
      if (I18nManager.isRTL !== rtl) I18nManager.forceRTL(rtl);
    }
  }, [locale]);

  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, background: colors.bg, card: colors.surface, border: colors.surface2, primary: colors.primary, text: colors.text },
    };
  }, [isDark, colors]);

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AuthProvider>
        <SyncOnSignIn />
        <Tabs
          // Custom bar: bottom bar on phones, sidebar on wide windows
          // (AppTabBar switches itself).
          tabBar={(props) => <AppTabBar {...props} />}
          // 'left' places the sidebar on the start side: left in LTR, right in RTL.
          // Without this, the sidebar stacks below the screen instead of beside it.
          screenOptions={{ headerShown: false, tabBarPosition: wide ? 'left' : 'bottom' }}>
          {tabs.map((tab) => (
            <Tabs.Screen
              key={tab.name}
              name={tab.name}
              options={{
                title: t(tab.titleKey),
                tabBarIcon: ({ color }) => <Icon name={tab.icon} color={String(color)} />,
              }}
            />
          ))}
          {/* Hidden from the tab bar; declared last so index stays the initial tab. */}
          <Tabs.Screen name="onboarding" options={{ href: null }} />
        </Tabs>
      </AuthProvider>
    </ThemeProvider>
  );
}

import { ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from './icon';
import { useLocale, useLocaleStore, useT } from '@/features/i18n/store';
import { LANGUAGE_NAMES, LOCALES, Locale } from '@/lib/i18n';
import { radius } from '@/theme/tokens';
import { useIsWide } from '@/theme/use-layout';
import { createStyles, useColors } from '@/theme/use-theme';

type TabBarDescriptor = {
  options: {
    title?: string;
    href?: unknown;
    tabBarIcon?: (props: { focused: boolean; color: string; size: number }) => ReactNode;
  };
};

type AppTabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  descriptors: Record<string, TabBarDescriptor>;
  // Expo Router's JS tabs pass navigateToTab(routeKey); classic React
  // Navigation passes navigation.navigate(routeName). Support both.
  navigation?: { navigate: (name: string) => void };
  navigateToTab?: (routeKey: string) => void;
  insets?: { bottom: number; top: number; left: number; right: number };
};

/**
 * The app's bottom bar (a sidebar on wide windows). Wide windows also get a
 * language pill at the end of the sidebar; on phones the five tabs take the
 * full width and the language is chosen on the Profile screen instead.
 */
export function AppTabBar({ state, descriptors, navigation, navigateToTab }: AppTabBarProps) {
  const t = useT();
  const locale = useLocale();
  const setLocale = useLocaleStore((s) => s.setLocale);
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const styles = useStyles();
  const [open, setOpen] = useState(false);

  const visible = state.routes.filter((r) => descriptors[r.key]?.options?.href !== null);

  const rtl = locale === 'ar';

  const menu = (
    <View
      style={
        wide
          ? [styles.menu, styles.menuWide, rtl ? { right: 104 } : { left: 104 }, { bottom: insets.bottom + 54 }]
          : styles.menu
      }
      accessibilityRole="menu">
      {LOCALES.map((l) => {
        const selected = l === locale;
        return (
          <Pressable
            key={l}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={LANGUAGE_NAMES[l]}
            onPress={() => {
              setLocale(l as Locale);
              setOpen(false);
            }}
            style={({ pressed }) => [styles.menuRow, selected && { backgroundColor: colors.primary }, pressed && !selected && { backgroundColor: colors.surface }]}>
            <Text style={[styles.menuName, selected && { color: colors.onPrimary }]}>{LANGUAGE_NAMES[l]}</Text>
            <Text style={[styles.menuCode, selected && { color: colors.onPrimary, opacity: 0.75 }]}>{l.toUpperCase()}</Text>
            {selected && <Icon name="check" size={16} color={colors.onPrimary} strokeWidth={3} />}
          </Pressable>
        );
      })}
    </View>
  );

  const languageButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('profile.language')}: ${LANGUAGE_NAMES[locale]}`}
      accessibilityState={{ expanded: open }}
      onPress={() => setOpen((v) => !v)}
      style={[styles.languageButton, open && { backgroundColor: colors.primary }]}>
      <Icon name="globe" size={17} color={open ? colors.onPrimary : colors.accentText} strokeWidth={2} />
      <Text style={[styles.languageCode, open && { color: colors.onPrimary }]}>{locale.toUpperCase()}</Text>
    </Pressable>
  );

  const tabItems = visible.map((route) => {
    const descriptor = descriptors[route.key];
    const focused = state.routes[state.index]?.key === route.key;
    const color = focused ? colors.primary : colors.textMuted;
    const title = descriptor?.options?.title ?? route.name;
    return (
      <Pressable
        key={route.key}
        accessibilityRole="button"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={title}
        onPress={() => (navigateToTab ? navigateToTab(route.key) : navigation?.navigate(route.name))}
        style={[styles.tab, wide ? styles.tabWide : styles.tabNarrow, focused && { backgroundColor: colors.surface2 }]}>
        {descriptor?.options?.tabBarIcon?.({ focused, color, size: 24 })}
        <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
          {title}
        </Text>
      </Pressable>
    );
  });

  if (wide) {
    return (
      <View
        style={[
          styles.barWide,
          rtl ? { borderRightWidth: 0, borderLeftWidth: 1, borderLeftColor: colors.surface2 } : null,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 12 },
        ]}>
        {tabItems}
        <View style={{ flex: 1 }} />
        {open && menu}
        {languageButton}
      </View>
    );
  }

  return (
    <View style={[styles.barNarrow, { paddingBottom: insets.bottom }]}>
      <View style={styles.barRow}>{tabItems}</View>
    </View>
  );
}

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    barNarrow: {
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.surface2,
      paddingHorizontal: 4,
      paddingTop: 6,
    },
    barRow: { flexDirection: 'row', alignItems: 'stretch', gap: 2 },
    barWide: {
      width: 96,
      zIndex: 20,
      backgroundColor: colors.surface,
      borderRightWidth: 1,
      borderRightColor: colors.surface2,
      paddingHorizontal: 8,
      gap: 2,
    },
    tab: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
    tabNarrow: { flex: 1, paddingVertical: 6, gap: 3 },
    tabWide: { paddingVertical: 10, gap: 4 },
    tabLabel: { fontSize: 9.5, fontWeight: '700' },
    languageButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      alignSelf: 'center',
      marginStart: 2,
      paddingHorizontal: 9,
      paddingVertical: 8,
      borderRadius: radius.pill,
      backgroundColor: colors.surface2,
    },
    languageCode: { color: colors.text, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
    menu: {
      alignSelf: 'flex-end',
      width: 224,
      gap: 2,
      marginBottom: 8,
      padding: 6,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.surface,
      backgroundColor: colors.surface2,
      shadowColor: '#000000',
      shadowOpacity: 0.28,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 8,
    },
    menuWide: { position: 'absolute', marginBottom: 0, zIndex: 10 },
    menuRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 10, borderRadius: radius.md },
    menuName: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '700' },
    menuCode: { color: colors.textMuted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  }),
);

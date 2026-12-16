import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { Card, Chip, Label, Num, PrimaryButton } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-provider';
import { useLocale, useLocaleStore, useT } from '@/features/i18n/store';
import { formatNumber, LANGUAGE_NAMES, LOCALES, Locale, localeTag, TranslationKey } from '@/lib/i18n';
import { PrivacyCard } from '@/features/privacy/privacy-card';
import { useUnitsStore } from '@/features/units/store';
import { hasSharedGeminiKey } from '@/lib/meal-ai';
import { formatHeight, formatWeight, Units } from '@/lib/units';
import { useProfile, useTargets } from '@/features/profile/store';
import { syncAll, useSyncStatus } from '@/features/sync/sync';
import { radius, space } from '@/theme/tokens';
import { createStyles, ThemeMode, useColors, useThemeMode } from '@/theme/use-theme';

export default function ProfileScreen() {
  const t = useT();
  const locale = useLocale();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const profile = useProfile((s) => s.profile);
  const targets = useTargets();
  const sync = useSyncStatus();
  const units = useUnitsStore((s) => s.units);
  const setUnits = useUnitsStore((s) => s.setUnits);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const themeMode = useThemeMode((s) => s.mode);
  const setThemeMode = useThemeMode((s) => s.setMode);
  const { configured, loading, session, recovering, signIn, signUp, signOut, resetPassword, resendConfirmation, updatePassword, clearRecovery } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (mode: 'in' | 'up') => {
    setBusy(true);
    setMessage(null);
    const error = await (mode === 'in' ? signIn(email.trim(), password) : signUp(email.trim(), password));
    setMessage(error ? { text: error, error: true } : null);
    setBusy(false);
  };

  const forgotPassword = async () => {
    const address = email.trim();
    if (!address) {
      setMessage({ text: t('profile.enterEmail'), error: true });
      return;
    }
    setBusy(true);
    setMessage(null);
    const error = await resetPassword(address);
    setMessage(error ? { text: error, error: true } : { text: t('profile.resetSent'), error: false });
    setBusy(false);
  };

  const resend = async () => {
    const address = email.trim();
    if (!address) {
      setMessage({ text: t('profile.enterEmail'), error: true });
      return;
    }
    setBusy(true);
    setMessage(null);
    const error = await resendConfirmation(address);
    setMessage(error ? { text: error, error: true } : { text: t('profile.resendSent'), error: false });
    setBusy(false);
  };

  const saveNewPassword = async () => {
    if (newPassword.length < 6) {
      setMessage({ text: t('profile.passwordTooShort'), error: true });
      return;
    }
    setBusy(true);
    setMessage(null);
    const error = await updatePassword(newPassword);
    setNewPassword('');
    setMessage(error ? { text: error, error: true } : { text: t('profile.passwordUpdated'), error: false });
    setBusy(false);
  };

  const macros: { key: TranslationKey; value: number; color: string }[] = [
    { key: 'macro.protein', value: targets.protein_g, color: colors.protein },
    { key: 'macro.carbs', value: targets.carbs_g, color: colors.carbs },
    { key: 'macro.fat', value: targets.fat_g, color: colors.fat },
  ];
  const aiReady = hasSharedGeminiKey() || session;
  const syncDot =
    sync.status === 'done' ? colors.accent : sync.status === 'syncing' ? colors.primary : sync.status === 'error' ? colors.danger : colors.textMuted;

  return (
    <Screen>
      <Text style={styles.title}>{t('profile.title')}</Text>

      <Card style={styles.card}>
        <Label>{t('profile.dailyTargets')}</Label>
        <View style={styles.kcalRow}>
          <Num style={styles.kcal}>{formatNumber(locale, targets.kcal)}</Num>
          <Text style={styles.kcalUnit}>kcal</Text>
        </View>
        <View style={styles.macroList}>
          {macros.map((m) => (
            <View key={m.key} style={styles.macroRow}>
              <View style={[styles.macroDot, { backgroundColor: m.color }]} />
              <Text style={styles.macroName}>{t(m.key)}</Text>
              <Num style={styles.macroValue}>
                {formatNumber(locale, m.value)} g
              </Num>
            </View>
          ))}
        </View>
        {profile && (
          <View style={styles.chipRow}>
            <Chip>{formatWeight(profile.weightKg, units)}</Chip>
            <Chip>{formatHeight(profile.heightCm, units)}</Chip>
            <Chip>{t('profile.years', { age: profile.age })}</Chip>
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/onboarding')}
          style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
          <Text style={styles.secondaryText}>{profile ? t('profile.edit') : t('profile.setupTargets')}</Text>
        </Pressable>
      </Card>

      <Card style={styles.card}>
        <Label>{t('profile.appearance')}</Label>
        <View style={styles.segmented}>
          {(['system', 'light', 'dark'] as ThemeMode[]).map((m) => (
            <Pressable
              key={m}
              accessibilityRole="button"
              accessibilityState={{ selected: themeMode === m }}
              onPress={() => setThemeMode(m)}
              style={({ pressed }) => [
                styles.segment,
                themeMode === m && { backgroundColor: colors.primary },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.segmentText, themeMode === m && { color: colors.onPrimary }]}>{t(`theme.${m}` as TranslationKey)}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={styles.card}>
        <Label>{t('profile.language')}</Label>
        <View style={styles.segmented}>
          {LOCALES.map((l) => (
            <Pressable
              key={l}
              accessibilityRole="button"
              accessibilityState={{ selected: locale === l }}
              accessibilityLabel={LANGUAGE_NAMES[l]}
              onPress={() => setLocale(l as Locale)}
              style={({ pressed }) => [
                styles.segment,
                locale === l && { backgroundColor: colors.primary },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.segmentText, locale === l && { color: colors.onPrimary }]}>{LANGUAGE_NAMES[l]}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={styles.card}>
        <Label>{t('profile.unitsLabel')}</Label>
        <View style={styles.unitList}>
          {(['metric', 'imperial'] as Units[]).map((u) => (
            <Pressable
              key={u}
              accessibilityRole="button"
              accessibilityState={{ selected: units === u }}
              onPress={() => setUnits(u)}
              style={({ pressed }) => [
                styles.unitRow,
                units === u && { backgroundColor: colors.primary },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.unitLabel, units === u && { color: colors.onPrimary }]}>
                {t(u === 'metric' ? 'units.metric' : 'units.imperial')}
              </Text>
              {units === u && <Icon name="check" size={18} color={colors.onPrimary} strokeWidth={2.6} />}
            </Pressable>
          ))}
        </View>
        <Text style={styles.note}>{t('units.note')}</Text>
      </Card>

      <Card style={styles.card}>
        <Label>{t('profile.aiMealScan')}</Label>
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: aiReady ? colors.accent : colors.carbs }]} />
          <Text style={styles.note}>{aiReady ? t('profile.aiConfigured') : t('profile.aiSignIn')}</Text>
        </View>
      </Card>

      <PrivacyCard />

      {!configured && (
        <Card style={styles.card}>
          <Label>{t('profile.localMode')}</Label>
          <Text style={styles.note}>{t('profile.localModeBody')}</Text>
        </Card>
      )}

      {configured && loading && (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      )}

      {configured && !loading && session && recovering && (
        <Card style={styles.card}>
          <Label>{t('profile.resetTitle')}</Label>
          <Text style={styles.note}>{t('profile.resetIntro')}</Text>
          <TextInput
            accessibilityLabel={t('profile.newPassword')}
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            autoComplete="new-password"
            placeholder={t('profile.passwordPlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          {message && <Text style={[styles.message, !message.error && styles.success]}>{message.text}</Text>}
          <PrimaryButton title={busy ? t('profile.pleaseWait') : t('profile.savePassword')} onPress={busy ? undefined : saveNewPassword} />
          <Pressable
            accessibilityRole="button"
            onPress={busy ? undefined : clearRecovery}
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
            <Text style={styles.secondaryText}>{t('profile.cancel')}</Text>
          </Pressable>
        </Card>
      )}

      {configured && !loading && session && !recovering && (
        <Card style={styles.card}>
          <Label>{t('profile.signedIn')}</Label>
          <View style={styles.accountRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(session.user.email?.[0] ?? '?').toUpperCase()}</Text>
            </View>
            <Text style={styles.email} numberOfLines={1}>
              {session.user.email}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: syncDot }]} />
            <Text style={styles.note}>
              {sync.status === 'syncing' && t('profile.syncing')}
              {sync.status === 'done' && sync.lastAt !== null && t('profile.syncedAt', { time: new Date(sync.lastAt).toLocaleTimeString(localeTag(locale)) })}
              {sync.status === 'error' && t('profile.syncFailed', { error: sync.error ?? '' })}
              {sync.status === 'idle' && t('profile.notSynced')}
            </Text>
          </View>
          <PrimaryButton title={t('profile.syncNow')} onPress={() => syncAll()} />
          <Pressable accessibilityRole="button" onPress={signOut} style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
            <Text style={styles.dangerText}>{t('profile.signOut')}</Text>
          </Pressable>
        </Card>
      )}

      {configured && !loading && !session && (
        <Card style={styles.card}>
          <Label>{t('profile.account')}</Label>
          <TextInput
            accessibilityLabel={t('profile.email')}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder={t('profile.email')}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          <TextInput
            accessibilityLabel={t('profile.password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            placeholder={t('profile.passwordPlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          {message && <Text style={[styles.message, !message.error && styles.success]}>{message.text}</Text>}
          <PrimaryButton title={busy ? t('profile.pleaseWait') : t('profile.signIn')} onPress={busy ? undefined : () => submit('in')} />
          <Pressable
            accessibilityRole="button"
            onPress={busy ? undefined : () => submit('up')}
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
            <Text style={styles.secondaryText}>{t('profile.createAccount')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={busy ? undefined : forgotPassword}
            style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}>
            <Text style={styles.linkText}>{t('profile.forgotPassword')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={busy ? undefined : resend}
            style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}>
            <Text style={styles.linkText}>{t('profile.resendEmail')}</Text>
          </Pressable>
        </Card>
      )}
    </Screen>
  );
}

const useStyles = createStyles((colors) => StyleSheet.create({
  title: { color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  card: { gap: space.md },
  note: { color: colors.textMuted, fontSize: 15, lineHeight: 22, flexShrink: 1 },
  email: { color: colors.text, fontSize: 17, fontWeight: '700', flexShrink: 1 },
  kcalRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  kcal: { fontSize: 38, fontWeight: '800', letterSpacing: -0.5 },
  kcalUnit: { color: colors.textMuted, fontSize: 15, fontWeight: '700' },
  macroList: { gap: space.sm },
  macroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.surface2,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    minHeight: 44,
  },
  macroDot: { width: 9, height: 9, borderRadius: 5 },
  macroName: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' },
  macroValue: { fontSize: 16, fontWeight: '800' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  input: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surface2,
    backgroundColor: colors.surface2,
    color: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
  message: { color: colors.danger, fontSize: 14, lineHeight: 20 },
  success: { color: colors.accent },
  linkButton: { minHeight: 36, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  linkText: { color: colors.primary, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  segmented: { flexDirection: 'row', backgroundColor: colors.surface2, borderRadius: radius.md, padding: 4, gap: 2 },
  segment: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm, paddingVertical: space.sm },
  segmentText: { color: colors.textMuted, fontSize: 14, fontWeight: '700', textAlign: 'center', textTransform: 'capitalize' },
  unitList: { backgroundColor: colors.surface2, borderRadius: radius.md, padding: 4, gap: 2 },
  unitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 48,
    borderRadius: 11,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  unitLabel: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '700' },
  secondary: { minHeight: 48, borderRadius: radius.md, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 10 },
  secondaryText: { color: colors.text, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  dangerText: { color: colors.danger, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.85 },
  loading: { alignItems: 'center', paddingVertical: space.lg },
  statusRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  statusDot: { width: 9, height: 9, borderRadius: 5, marginTop: 6 },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.onPrimary, fontSize: 18, fontWeight: '800' },
}));

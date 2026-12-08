import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { GlassCard } from '../../../components/GlassCard';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { Screen } from '../../../components/Screen';
import { normalizeCompany } from '../../../lib/normalizeCompany';
import { supabase } from '../../../lib/supabase';
import { colors, fonts, glassShadow, loadedFont, radii, spacing } from '../../../theme/tokens';
import type { Company, FlexibleStartSalary, HiresJuniors } from '../../../types';

const HIRES_JUNIORS_OPTIONS: { label: string; value: HiresJuniors }[] = [
  { label: 'Yes', value: 'yes' },
  { label: 'Sometimes', value: 'sometimes' },
  { label: 'Rarely', value: 'rarely' },
  { label: 'Unknown', value: 'unknown' },
];

const SALARY_OPTIONS: { label: string; value: FlexibleStartSalary }[] = [
  { label: 'Yes', value: 'yes' },
  { label: 'Maybe', value: 'maybe' },
  { label: 'No', value: 'no' },
  { label: 'Unknown', value: 'unknown' },
];

type SegmentOption<T extends string> = {
  label: string;
  value: T;
};

function searchParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || raw.length === 0) {
    return undefined;
  }
  return raw;
}

function asHiresJuniors(value: string | null | undefined): HiresJuniors {
  if (
    value === 'yes' ||
    value === 'sometimes' ||
    value === 'rarely' ||
    value === 'unknown'
  ) {
    return value;
  }
  return 'unknown';
}

function asFlexibleStartSalary(value: string | null | undefined): FlexibleStartSalary {
  if (value === 'yes' || value === 'maybe' || value === 'no' || value === 'unknown') {
    return value;
  }
  return 'unknown';
}

function optionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function BackIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" accessible={false} importantForAccessibility="no">
      <Path
        d="M11.5 3.5 6 9l5.5 5.5"
        stroke={colors.ink}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled,
  accessibilityLabel,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled: boolean;
  accessibilityLabel: string;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={[styles.segments, disabled ? styles.disabledGroup : null]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => {
              onChange(option.value);
            }}
            style={({ pressed }) => [
              styles.segment,
              selected ? styles.segmentSelected : null,
              pressed && !disabled ? styles.pressed : null,
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[
                styles.segmentText,
                selected ? styles.segmentTextSelected : null,
                loadedFont(fonts.body, '600'),
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function SwitchRow({
  label,
  value,
  onValueChange,
  disabled,
}: {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => {
        onValueChange(!value);
      }}
      style={({ pressed }) => [styles.switchRow, pressed && !disabled ? styles.pressed : null]}
    >
      <Text style={[styles.switchLabel, loadedFont(fonts.body, '500')]}>{label}</Text>
      <Switch
        accessible={false}
        importantForAccessibility="no"
        pointerEvents="none"
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.neutral, true: colors.blue }}
        thumbColor={colors.white}
      />
    </Pressable>
  );
}

export default function CompanyFormScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    id?: string | string[];
    name?: string | string[];
  }>();
  const companyId = searchParam(params.id);
  const prefillName = searchParam(params.name);

  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [hiresJuniors, setHiresJuniors] = useState<HiresJuniors>('unknown');
  const [portfolioOverExperience, setPortfolioOverExperience] = useState(false);
  const [flexibleStartSalary, setFlexibleStartSalary] =
    useState<FlexibleStartSalary>('unknown');
  const [offersInternships, setOffersInternships] = useState(false);
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deletingRef = useRef(false);
  const busy = saving || deleting;

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setLoadError(null);
      setSaveError(null);

      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (!active) {
        return;
      }
      if (sessionError) {
        setLoadError(sessionError.message);
        setLoading(false);
        return;
      }

      const nextUserId = sessionData.session?.user.id ?? null;
      if (!nextUserId) {
        setLoadError('You are not signed in.');
        setLoading(false);
        return;
      }

      if (!companyId) {
        setUserId(nextUserId);
        setName(prefillName ?? '');
        setHiresJuniors('unknown');
        setPortfolioOverExperience(false);
        setFlexibleStartSalary('unknown');
        setOffersInternships(false);
        setSource('');
        setNotes('');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('companies')
        .select(
          'id, user_id, name, name_normalized, hires_juniors, portfolio_over_experience, flexible_start_salary, offers_internships, source, notes, created_at',
        )
        .eq('id', companyId)
        .eq('user_id', nextUserId)
        .maybeSingle();

      if (!active) {
        return;
      }
      if (error) {
        setLoadError(error.message);
        setLoading(false);
        return;
      }

      const row = data as Company | null;
      if (!row) {
        setLoadError('Company not found.');
        setLoading(false);
        return;
      }

      setUserId(nextUserId);
      setName(row.name ?? '');
      setHiresJuniors(asHiresJuniors(row.hires_juniors));
      setPortfolioOverExperience(row.portfolio_over_experience === true);
      setFlexibleStartSalary(asFlexibleStartSalary(row.flexible_start_salary));
      setOffersInternships(row.offers_internships === true);
      setSource(row.source ?? '');
      setNotes(row.notes ?? '');
      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, [companyId, prefillName, reloadKey]);

  async function onSave() {
    if (!userId) {
      setSaveError('You are not signed in.');
      return;
    }

    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      setSaveError('Name is required.');
      return;
    }

    setSaving(true);
    setSaveError(null);

    const payload = {
      user_id: userId,
      name: trimmedName,
      name_normalized: normalizeCompany(trimmedName),
      hires_juniors: hiresJuniors,
      portfolio_over_experience: portfolioOverExperience,
      flexible_start_salary: flexibleStartSalary,
      offers_internships: offersInternships,
      source: optionalText(source),
      notes: optionalText(notes),
    };

    const { error } = companyId
      ? await supabase
          .from('companies')
          .update(payload)
          .eq('id', companyId)
          .eq('user_id', userId)
      : await supabase.from('companies').insert(payload);

    setSaving(false);
    if (error) {
      setSaveError(error.message);
      return;
    }

    router.replace('/companies');
  }

  function closeConfirm() {
    if (deletingRef.current) {
      return;
    }
    setConfirmVisible(false);
  }

  async function removeCompany() {
    if (deletingRef.current) {
      return;
    }
    if (!companyId) {
      return;
    }
    if (!userId) {
      setDeleteError('You are not signed in.');
      return;
    }

    deletingRef.current = true;
    setDeleting(true);
    setDeleteError(null);

    const { error } = await supabase
      .from('companies')
      .delete()
      .eq('id', companyId)
      .eq('user_id', userId);

    deletingRef.current = false;
    setDeleting(false);

    if (error) {
      setDeleteError(error.message);
      return;
    }

    setConfirmVisible(false);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/companies');
    }
  }

  const deleteLabel = name.trim();
  const deleteMessage = deleteLabel ? `Delete ${deleteLabel}?` : 'Delete this company?';

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.blue} />
          </View>
        ) : loadError ? (
          <View style={styles.centered}>
            <Text style={[styles.error, loadedFont(fonts.body, '400')]}>{loadError}</Text>
            <PrimaryButton
              label="Retry"
              accessibilityLabel="Retry"
              onPress={() => {
                setReloadKey((value) => value + 1);
              }}
            />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.content,
              {
                paddingTop: insets.top + spacing.md,
                paddingBottom: insets.bottom + spacing.xl,
              },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={() => {
                  router.back();
                }}
                style={({ pressed }) => [styles.back, pressed ? styles.pressed : null]}
              >
                <BackIcon />
              </Pressable>
              <Text style={[styles.title, loadedFont(fonts.display, '800')]}>Company</Text>
            </View>

            <View style={styles.block}>
              <GlassCard>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Name</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  editable={!busy}
                  placeholder="Company name"
                  placeholderTextColor={colors.neutralText}
                  accessibilityLabel="Name"
                  style={[styles.input, loadedFont(fonts.body, '400')]}
                />
              </GlassCard>
            </View>

            <View style={styles.block}>
              <GlassCard>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Hires juniors</Text>
                <SegmentedControl
                  accessibilityLabel="Hires juniors"
                  options={HIRES_JUNIORS_OPTIONS}
                  value={hiresJuniors}
                  onChange={setHiresJuniors}
                  disabled={busy}
                />
              </GlassCard>
            </View>

            <View style={styles.block}>
              <GlassCard contentStyle={styles.switchCard}>
                <SwitchRow
                  label="Portfolio over experience"
                  value={portfolioOverExperience}
                  onValueChange={setPortfolioOverExperience}
                  disabled={busy}
                />
              </GlassCard>
            </View>

            <View style={styles.block}>
              <GlassCard>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Flexible start salary</Text>
                <SegmentedControl
                  accessibilityLabel="Flexible start salary"
                  options={SALARY_OPTIONS}
                  value={flexibleStartSalary}
                  onChange={setFlexibleStartSalary}
                  disabled={busy}
                />
              </GlassCard>
            </View>

            <View style={styles.block}>
              <GlassCard contentStyle={styles.switchCard}>
                <SwitchRow
                  label="Offers internships"
                  value={offersInternships}
                  onValueChange={setOffersInternships}
                  disabled={busy}
                />
              </GlassCard>
            </View>

            <View style={styles.block}>
              <GlassCard>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Source</Text>
                <TextInput
                  value={source}
                  onChangeText={setSource}
                  editable={!busy}
                  placeholder="Where you heard this"
                  placeholderTextColor={colors.neutralText}
                  accessibilityLabel="Source"
                  style={[styles.input, loadedFont(fonts.body, '400')]}
                />
              </GlassCard>
            </View>

            <View style={styles.block}>
              <GlassCard>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Notes</Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  editable={!busy}
                  placeholder="Optional notes"
                  placeholderTextColor={colors.neutralText}
                  accessibilityLabel="Notes"
                  textAlignVertical="top"
                  style={[styles.input, styles.multiline, loadedFont(fonts.body, '400')]}
                />
              </GlassCard>
            </View>

            {saveError ? (
              <Text style={[styles.error, styles.saveError, loadedFont(fonts.body, '400')]}>
                {saveError}
              </Text>
            ) : null}
            <PrimaryButton
              label="Save"
              accessibilityLabel="Save"
              disabled={busy}
              onPress={() => {
                void onSave();
              }}
            />
            {saving ? <ActivityIndicator color={colors.blue} style={styles.saving} /> : null}
            {companyId ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete company"
                disabled={busy}
                onPress={() => {
                  setDeleteError(null);
                  setConfirmVisible(true);
                }}
                style={({ pressed }) => [
                  styles.deleteButton,
                  pressed && !busy ? styles.pressed : null,
                  busy ? styles.disabledGroup : null,
                ]}
              >
                <Text style={[styles.deleteText, loadedFont(fonts.body, '600')]}>Delete company</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeConfirm}
      >
        <View style={styles.modalRoot}>
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            style={[StyleSheet.absoluteFill, styles.backdrop]}
            onPress={closeConfirm}
          />
          <View style={[styles.dialog, glassShadow]}>
            <Text style={[styles.dialogTitle, loadedFont(fonts.body, '600')]}>Delete company</Text>
            <Text style={[styles.dialogMessage, loadedFont(fonts.body, '400')]}>{deleteMessage}</Text>
            {deleteError ? (
              <Text style={[styles.error, loadedFont(fonts.body, '400')]}>{deleteError}</Text>
            ) : null}
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                disabled={deleting}
                onPress={closeConfirm}
                style={({ pressed }) => [
                  styles.modalButton,
                  styles.cancelButton,
                  pressed && !deleting ? styles.pressed : null,
                ]}
              >
                <Text style={[styles.cancelText, loadedFont(fonts.body, '600')]}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete"
                disabled={deleting}
                onPress={() => {
                  void removeCompany();
                }}
                style={({ pressed }) => [
                  styles.modalButton,
                  styles.confirmDelete,
                  pressed && !deleting ? styles.pressed : null,
                ]}
              >
                {deleting ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={[styles.confirmDeleteText, loadedFont(fonts.body, '600')]}>Delete</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.xl,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral,
  },
  title: {
    flex: 1,
    color: colors.ink,
    fontSize: 32,
  },
  block: {
    marginBottom: spacing.md,
  },
  label: {
    color: colors.ink,
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  input: {
    minHeight: 44,
    color: colors.ink,
    fontSize: 16,
    paddingVertical: spacing.sm,
  },
  multiline: {
    minHeight: 120,
  },
  segments: {
    flexDirection: 'row',
    backgroundColor: colors.neutral,
    borderRadius: radii.sm,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    minWidth: 44,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  segmentSelected: {
    backgroundColor: colors.ink,
  },
  segmentText: {
    color: colors.ink,
    fontSize: 13,
    textAlign: 'center',
  },
  segmentTextSelected: {
    color: colors.white,
  },
  switchCard: {
    paddingVertical: spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 44,
  },
  switchLabel: {
    flex: 1,
    color: colors.ink,
    fontSize: 16,
  },
  error: {
    color: colors.scoreLowText,
    textAlign: 'center',
  },
  saveError: {
    marginBottom: spacing.md,
  },
  saving: {
    marginTop: spacing.sm,
  },
  deleteButton: {
    minHeight: 52,
    minWidth: 44,
    marginTop: spacing.md,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.rejected,
    paddingHorizontal: spacing.lg,
  },
  deleteText: {
    color: colors.scoreLowText,
    fontSize: 16,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  disabledGroup: {
    opacity: 0.55,
  },
  modalRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  backdrop: {
    backgroundColor: 'rgba(14, 21, 48, 0.45)',
  },
  dialog: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.white,
    padding: spacing.xl,
  },
  dialogTitle: {
    color: colors.ink,
    fontSize: 18,
    textAlign: 'center',
  },
  dialogMessage: {
    color: colors.neutralText,
    fontSize: 16,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  modalButton: {
    flex: 1,
    minHeight: 44,
    minWidth: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  cancelButton: {
    backgroundColor: colors.neutral,
  },
  cancelText: {
    color: colors.ink,
    fontSize: 16,
  },
  confirmDelete: {
    backgroundColor: colors.coral,
  },
  confirmDeleteText: {
    color: colors.white,
    fontSize: 16,
  },
});

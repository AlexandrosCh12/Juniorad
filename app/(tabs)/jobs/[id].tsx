import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { normalizeCompany } from '../../../lib/normalizeCompany';
import { supabase } from '../../../lib/supabase';
import type { CompanyRecommendation, CompanySignals, Job, JobStatus } from '../../../types';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { GlassCard } from '../../../components/GlassCard';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { ScoreBadge } from '../../../components/ScoreBadge';
import { Screen } from '../../../components/Screen';
import { StatusPill } from '../../../components/StatusPill';
import { StatusSheet } from '../../../components/StatusSheet';
import { colors, fonts, loadedFont, radii, spacing } from '../../../theme/tokens';

type JobDetail = Pick<
  Job,
  | 'id'
  | 'title'
  | 'company'
  | 'score'
  | 'matched_keywords'
  | 'missing_keywords'
  | 'red_flags'
  | 'summary'
  | 'status'
  | 'recommendation'
  | 'signals'
>;

const ERROR_COLOR = '#B3261E';

const STATUS_LABELS: Record<JobStatus, string> = {
  saved: 'Saved',
  applied: 'Applied',
  interview: 'Interview',
  rejected: 'Rejected',
  offer: 'Offer',
};

const RECOMMENDATION_LABELS: Record<CompanyRecommendation, string> = {
  apply: 'Apply',
  maybe: 'Maybe',
  skip: 'Skip',
};

function searchParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || raw.length === 0) {
    return undefined;
  }
  return raw;
}

function asJobStatus(value: string | null | undefined): JobStatus {
  if (
    value === 'saved' ||
    value === 'applied' ||
    value === 'interview' ||
    value === 'rejected' ||
    value === 'offer'
  ) {
    return value;
  }
  return 'saved';
}

function filledItems(items: string[] | null): string[] {
  return (items ?? []).map((item) => item.trim()).filter((item) => item.length > 0);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isRecommendation(value: unknown): value is CompanyRecommendation {
  return value === 'apply' || value === 'maybe' || value === 'skip';
}

function parseSignals(value: unknown): CompanySignals | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const { positives, cautions, adjusted_red_flags, recommendation, reason } = record;
  if (
    !isStringArray(positives) ||
    !isStringArray(cautions) ||
    !isStringArray(adjusted_red_flags) ||
    !isRecommendation(recommendation) ||
    typeof reason !== 'string'
  ) {
    return null;
  }

  return { positives, cautions, adjusted_red_flags, recommendation, reason };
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

function SignalLines({ items, flag }: { items: string[]; flag?: boolean }) {
  if (items.length === 0) {
    return <Text style={[styles.muted, loadedFont(fonts.body, '400')]}>None</Text>;
  }

  return (
    <View style={styles.stack}>
      {items.map((item, index) => (
        <Text
          key={`${item}-${index}`}
          style={[flag ? styles.flag : styles.body, loadedFont(fonts.body, '400')]}
        >
          {item}
        </Text>
      ))}
    </View>
  );
}

function KeywordChips({ items, tone }: { items: string[] | null; tone: 'matched' | 'missing' }) {
  const values = filledItems(items);
  if (values.length === 0) {
    return <Text style={[styles.muted, loadedFont(fonts.body, '400')]}>None</Text>;
  }
  return (
    <View style={styles.chips}>
      {values.map((item, index) => (
        <View
          key={`${item}-${index}`}
          style={[styles.chip, tone === 'matched' ? styles.chipMatched : styles.chipMissing]}
        >
          <Text
            style={[
              styles.chipText,
              tone === 'matched' ? styles.chipTextMatched : styles.chipTextMissing,
              loadedFont(fonts.body, '500'),
            ]}
          >
            {item}
          </Text>
        </View>
      ))}
    </View>
  );
}

export default function JobDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const jobId = searchParam(params.id);

  const [userId, setUserId] = useState<string | null>(null);
  const [job, setJob] = useState<JobDetail | null>(null);
  const [status, setStatus] = useState<JobStatus>('saved');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [companyCheck, setCompanyCheck] = useState<{ key: string; missing: boolean } | null>(
    null,
  );
  const updatingRef = useRef(false);
  const deletingRef = useRef(false);
  const companyCheckRef = useRef(0);
  const companyName = job?.company?.trim() ?? '';
  const companyKey = `${userId ?? ''}\0${companyName}`;
  const showAddCompany =
    companyName.length > 0 && companyCheck?.key === companyKey && companyCheck.missing;

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setLoadError(null);
      setStatusError(null);
      setDeleteError(null);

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

      if (!jobId) {
        setLoadError('Job not found.');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('jobs')
        .select(
          'id, title, company, score, matched_keywords, missing_keywords, red_flags, summary, status, recommendation, signals',
        )
        .eq('id', jobId)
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

      const row = data as JobDetail | null;
      if (!row) {
        setLoadError('Job not found.');
        setLoading(false);
        return;
      }

      setUserId(nextUserId);
      setJob(row);
      setStatus(asJobStatus(row.status));
      setLoading(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, [jobId, reloadKey]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const request = companyCheckRef.current + 1;
      companyCheckRef.current = request;

      async function checkCompany() {
        if (!userId || companyName.length === 0) {
          return;
        }

        const { data, error } = await supabase
          .from('companies')
          .select('id')
          .eq('user_id', userId)
          .eq('name_normalized', normalizeCompany(companyName))
          .maybeSingle();

        if (!active || companyCheckRef.current !== request || error) {
          return;
        }

        setCompanyCheck({ key: companyKey, missing: data == null });
      }

      void checkCompany();

      return () => {
        active = false;
      };
    }, [userId, companyName, companyKey]),
  );

  async function onStatusChange(next: JobStatus) {
    if (updatingRef.current || deletingRef.current) {
      return;
    }
    if (!userId || !job || next === status) {
      return;
    }

    updatingRef.current = true;
    setUpdating(true);
    setStatusError(null);

    const { error } = await supabase
      .from('jobs')
      .update({ status: next })
      .eq('id', job.id)
      .eq('user_id', userId);

    updatingRef.current = false;
    setUpdating(false);

    if (error) {
      setStatusError(error.message);
      return;
    }

    setStatus(next);
  }

  async function removeJob() {
    if (deletingRef.current) {
      return;
    }
    if (!userId || !job) {
      setDeleteError('You are not signed in.');
      return;
    }

    deletingRef.current = true;
    setDeleting(true);
    setDeleteError(null);

    const { error } = await supabase
      .from('jobs')
      .delete()
      .eq('id', job.id)
      .eq('user_id', userId);

    deletingRef.current = false;
    setDeleting(false);

    if (error) {
      setDeleteError(error.message);
      return;
    }

    router.replace('/jobs');
  }

  function confirmDelete() {
    if (!job || deletingRef.current) {
      return;
    }
    setStatusOpen(false);
    setDeleteOpen(true);
  }

  function closeDelete() {
    setDeleteOpen(false);
  }

  const busy = updating || deleting;
  const ready = !loading && !loadError && job != null;
  const summary = job?.summary?.trim() ?? '';
  const flags = filledItems(job?.red_flags ?? null);
  const signals = job ? parseSignals(job.signals) : null;
  const recommendationReason = signals?.reason.trim() ?? '';
  const recommendationLine = signals
    ? recommendationReason.length === 0
      ? RECOMMENDATION_LABELS[signals.recommendation]
      : `${RECOMMENDATION_LABELS[signals.recommendation]} — ${recommendationReason}`
    : '';
  const deleteLabel = job?.title?.trim() ?? '';
  const deleteMessage = deleteLabel.length > 0 ? `Delete ${deleteLabel}?` : 'Delete this job?';

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.frame}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={() => {
                router.back();
              }}
              style={({ pressed }) => [styles.backHit, pressed ? styles.pressed : null]}
            >
              <GlassCard radius={radii.sm} style={styles.backCard} contentStyle={styles.backInner}>
                <BackIcon />
              </GlassCard>
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={colors.blue} />
            </View>
          ) : loadError || !job ? (
            <View style={styles.centered}>
              <Text style={[styles.error, loadedFont(fonts.body, '400')]}>
                {loadError ?? 'Job not found.'}
              </Text>
              <PrimaryButton
                label="Retry"
                accessibilityLabel="Retry"
                onPress={() => {
                  setReloadKey((key) => key + 1);
                }}
              />
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.content}>
              <GlassCard contentStyle={styles.section}>
                <Text
                  accessibilityRole="header"
                  style={[styles.title, loadedFont(fonts.display, '800')]}
                >
                  {job.title?.trim() || 'Untitled'}
                </Text>
                <Text style={[styles.company, loadedFont(fonts.body, '400')]}>
                  {job.company?.trim() || 'No company'}
                </Text>
                <View style={styles.matchRow}>
                  <Text style={[styles.sectionLabel, loadedFont(fonts.body, '600')]}>
                    Keyword match
                  </Text>
                  <ScoreBadge score={job.score} />
                </View>
                <View style={styles.statusLine}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Status, ${STATUS_LABELS[status]}`}
                    accessibilityState={{ disabled: busy }}
                    disabled={busy}
                    onPress={() => {
                      setStatusOpen(true);
                    }}
                    style={({ pressed }) => [
                      styles.statusHit,
                      pressed && !busy ? styles.statusPressed : null,
                      busy ? styles.busyControl : null,
                    ]}
                  >
                    <Text style={[styles.sectionLabel, loadedFont(fonts.body, '600')]}>Status</Text>
                    <StatusPill status={status} />
                  </Pressable>
                </View>
                {statusError ? (
                  <Text style={[styles.inlineError, loadedFont(fonts.body, '400')]}>{statusError}</Text>
                ) : null}
              </GlassCard>

              <GlassCard contentStyle={styles.section}>
                <Text style={[styles.sectionLabel, loadedFont(fonts.body, '600')]}>Summary</Text>
                <Text
                  style={[
                    summary.length === 0 ? styles.muted : styles.body,
                    loadedFont(fonts.body, '400'),
                  ]}
                >
                  {summary.length === 0 ? 'No summary.' : summary}
                </Text>
              </GlassCard>

              <GlassCard contentStyle={styles.section}>
                <Text style={[styles.sectionLabel, loadedFont(fonts.body, '600')]}>
                  Matched keywords
                </Text>
                <KeywordChips items={job.matched_keywords} tone="matched" />
              </GlassCard>

              <GlassCard contentStyle={styles.section}>
                <Text style={[styles.sectionLabel, loadedFont(fonts.body, '600')]}>
                  Missing keywords
                </Text>
                <KeywordChips items={job.missing_keywords} tone="missing" />
              </GlassCard>

              <GlassCard contentStyle={styles.section}>
                <Text style={[styles.sectionLabel, loadedFont(fonts.body, '600')]}>Red flags</Text>
                {flags.length === 0 ? (
                  <Text style={[styles.muted, loadedFont(fonts.body, '400')]}>None</Text>
                ) : (
                  <View style={styles.stack}>
                    {flags.map((flag, index) => (
                      <Text
                        key={`${flag}-${index}`}
                        style={[styles.flag, loadedFont(fonts.body, '400')]}
                      >
                        {flag}
                      </Text>
                    ))}
                  </View>
                )}
              </GlassCard>

              <GlassCard contentStyle={styles.section}>
                <Text style={[styles.cardTitle, loadedFont(fonts.body, '600')]}>Company signals</Text>
                {signals == null ? (
                  <Text style={[styles.muted, loadedFont(fonts.body, '400')]}>No company signals.</Text>
                ) : (
                  <>
                    <Text style={[styles.sectionLabel, loadedFont(fonts.body, '600')]}>
                      Recommendation
                    </Text>
                    <Text style={[styles.body, loadedFont(fonts.body, '400')]}>{recommendationLine}</Text>
                    <Text style={[styles.sectionLabel, loadedFont(fonts.body, '600')]}>Positives</Text>
                    <SignalLines items={signals.positives} />
                    <Text style={[styles.sectionLabel, loadedFont(fonts.body, '600')]}>Cautions</Text>
                    <SignalLines items={signals.cautions} />
                    <Text style={[styles.sectionLabel, loadedFont(fonts.body, '600')]}>
                      Adjusted red flags
                    </Text>
                    <SignalLines items={signals.adjusted_red_flags} flag />
                  </>
                )}
                {showAddCompany ? (
                  <PrimaryButton
                    label="Πρόσθεσε εταιρεία"
                    accessibilityLabel="Πρόσθεσε εταιρεία"
                    onPress={() => {
                      router.push({
                        pathname: '/companies/form',
                        params: { name: companyName },
                      });
                    }}
                  />
                ) : null}
              </GlassCard>

              {deleteError ? (
                <Text style={[styles.error, loadedFont(fonts.body, '400')]}>{deleteError}</Text>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete"
                disabled={busy}
                onPress={confirmDelete}
                style={({ pressed }) => [
                  styles.deleteButton,
                  pressed && !busy ? styles.pressed : null,
                  busy ? styles.busyControl : null,
                ]}
              >
                {deleting ? (
                  <ActivityIndicator color={ERROR_COLOR} />
                ) : (
                  <Text style={[styles.deleteText, loadedFont(fonts.body, '600')]}>Delete</Text>
                )}
              </Pressable>
            </ScrollView>
          )}
        </View>
      </SafeAreaView>

      {ready && job ? (
        <>
          <StatusSheet
            visible={statusOpen}
            status={status}
            disabled={busy}
            onClose={() => {
              setStatusOpen(false);
            }}
            onSelect={(next) => {
              setStatusOpen(false);
              void onStatusChange(next);
            }}
          />
          <ConfirmModal
            visible={deleteOpen}
            title="Delete job"
            message={deleteMessage}
            confirmLabel="Delete"
            cancelLabel="Cancel"
            busy={deleting}
            error={deleteError}
            onConfirm={() => {
              void removeJob();
            }}
            onClose={closeDelete}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    alignItems: 'flex-start',
  },
  backHit: {
    minWidth: 44,
    minHeight: 44,
  },
  backCard: {
    width: 44,
    height: 44,
    overflow: 'hidden',
  },
  backInner: {
    padding: 0,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
    width: '100%',
  },
  section: {
    gap: spacing.sm,
  },
  title: {
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  company: {
    fontSize: 16,
    lineHeight: 22,
    color: colors.neutralText,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 44,
  },
  sectionLabel: {
    fontSize: 13,
    color: colors.neutralText,
  },
  statusLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusHit: {
    flex: 1,
    minHeight: 44,
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderRadius: 16,
    paddingVertical: spacing.xs,
    paddingRight: spacing.xs,
  },
  statusPressed: {
    opacity: 0.72,
    backgroundColor: colors.applied,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
  },
  muted: {
    fontSize: 16,
    lineHeight: 22,
    color: colors.neutralText,
  },
  stack: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipMatched: {
    backgroundColor: colors.applied,
  },
  chipMissing: {
    backgroundColor: colors.neutral,
  },
  chipText: {
    fontSize: 13,
  },
  chipTextMatched: {
    color: colors.appliedText,
  },
  chipTextMissing: {
    color: colors.neutralText,
  },
  flag: {
    fontSize: 16,
    lineHeight: 22,
    color: ERROR_COLOR,
  },
  cardTitle: {
    fontSize: 18,
    color: colors.ink,
  },
  inlineError: {
    color: ERROR_COLOR,
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    color: ERROR_COLOR,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
  deleteButton: {
    minHeight: 52,
    minWidth: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.rejected,
    paddingHorizontal: spacing.lg,
  },
  deleteText: {
    color: ERROR_COLOR,
    fontSize: 16,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  busyControl: {
    opacity: 0.55,
  },
});

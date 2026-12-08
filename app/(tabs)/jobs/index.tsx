import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../../../lib/supabase';
import type { Job, JobStatus } from '../../../types';
import { GlassCard } from '../../../components/GlassCard';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { ScoreBadge } from '../../../components/ScoreBadge';
import { Screen } from '../../../components/Screen';
import { StatusPill } from '../../../components/StatusPill';
import { colors, fonts, glassShadow, loadedFont, spacing } from '../../../theme/tokens';

type JobListItem = Pick<Job, 'id' | 'title' | 'company' | 'status' | 'score'>;

type StatusFilter = 'all' | JobStatus;

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'saved', label: 'Saved' },
  { id: 'applied', label: 'Applied' },
  { id: 'interview', label: 'Interview' },
  { id: 'offer', label: 'Offer' },
  { id: 'rejected', label: 'Rejected' },
];

const STATUS_LABELS: Record<JobStatus, string> = {
  saved: 'Saved',
  applied: 'Applied',
  interview: 'Interview',
  rejected: 'Rejected',
  offer: 'Offer',
};

const TAB_BAR_CLEARANCE = 68 + 20 + spacing.lg;

function jobTitle(job: JobListItem): string {
  return job.title?.trim() || 'Untitled';
}

function jobCompany(job: JobListItem): string {
  return job.company?.trim() || 'No company';
}

function EmptyRadar() {
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.radar}
    >
      <View style={[styles.ring, styles.ringOuter]} />
      <View style={[styles.ring, styles.ringMiddle]} />
      <View style={[styles.ring, styles.ringInner]} />
      <View style={styles.coreHalo}>
        <View style={styles.core} />
      </View>
      <View style={styles.blip} />
    </View>
  );
}

export default function JobsScreen() {
  const insets = useSafeAreaInsets();
  const [jobs, setJobs] = useState<JobListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('all');
  const requestRef = useRef(0);
  const hasLoadedRef = useRef(false);

  const loadJobs = useCallback(async (mode: 'full' | 'quiet') => {
    const request = requestRef.current + 1;
    requestRef.current = request;

    if (mode === 'full') {
      setLoading(true);
    }
    setLoadError(null);

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (requestRef.current !== request) {
      return;
    }
    if (sessionError) {
      setLoadError(sessionError.message);
      setLoading(false);
      return;
    }

    const userId = sessionData.session?.user.id ?? null;
    if (!userId) {
      setLoadError('You are not signed in.');
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('jobs')
      .select('id, title, company, status, score')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (requestRef.current !== request) {
      return;
    }
    if (error) {
      setLoadError(error.message);
      setLoading(false);
      return;
    }

    setJobs((data ?? []) as JobListItem[]);
    hasLoadedRef.current = true;
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadJobs(hasLoadedRef.current ? 'quiet' : 'full');
    }, [loadJobs]),
  );

  const tracked = jobs.length;
  const applied = jobs.filter((job) => job.status === 'applied').length;
  const interview = jobs.filter((job) => job.status === 'interview').length;
  const visibleJobs = filter === 'all' ? jobs : jobs.filter((job) => job.status === filter);

  const screenPadding = {
    paddingTop: insets.top + spacing.md,
    paddingBottom: insets.bottom + TAB_BAR_CLEARANCE,
  };

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      {loading ? (
        <View style={[styles.centered, screenPadding]}>
          <ActivityIndicator color={colors.blue} />
        </View>
      ) : loadError ? (
        <View style={[styles.centered, screenPadding]}>
          <Text style={[styles.error, loadedFont(fonts.body, '400')]}>{loadError}</Text>
          <PrimaryButton
            label="Retry"
            accessibilityLabel="Retry"
            onPress={() => {
              void loadJobs('full');
            }}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.content, screenPadding]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text
              accessibilityRole="header"
              style={[styles.title, loadedFont(fonts.display, '800')]}
            >
              Jobs
            </Text>
            {jobs.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add job"
                onPress={() => {
                  router.push('/jobs/add');
                }}
                style={({ pressed }) => [styles.addLink, pressed && styles.addLinkPressed]}
              >
                <Text style={[styles.addLinkText, loadedFont(fonts.body, '600')]}>Add job</Text>
              </Pressable>
            ) : null}
          </View>

          {jobs.length === 0 ? (
            <View style={styles.emptyWrap}>
              <EmptyRadar />
              <Text style={[styles.emptyHeadline, loadedFont(fonts.display, '800')]}>
                No saved jobs yet.
              </Text>
              <PrimaryButton
                label="Add job"
                accessibilityLabel="Add job"
                onPress={() => {
                  router.push('/jobs/add');
                }}
                style={styles.emptyButton}
              />
            </View>
          ) : (
            <>
              <View
                accessible
                accessibilityLabel={`Tracked ${tracked}. Applied ${applied}. Interview ${interview}.`}
              >
                <GlassCard radius={24} contentStyle={styles.statsContent}>
                  <View style={styles.statsRow}>
                    <View style={styles.stat}>
                      <Text style={[styles.statValue, loadedFont(fonts.mono, '600')]}>{tracked}</Text>
                      <Text style={[styles.statLabel, loadedFont(fonts.body, '500')]}>Tracked</Text>
                    </View>
                    <View style={styles.stat}>
                      <Text style={[styles.statValue, loadedFont(fonts.mono, '600')]}>{applied}</Text>
                      <Text style={[styles.statLabel, loadedFont(fonts.body, '500')]}>Applied</Text>
                    </View>
                    <View style={styles.stat}>
                      <Text style={[styles.statValue, styles.statAccent, loadedFont(fonts.mono, '600')]}>
                        {interview}
                      </Text>
                      <Text style={[styles.statLabel, loadedFont(fonts.body, '500')]}>Interview</Text>
                    </View>
                  </View>
                </GlassCard>
              </View>

              <ScrollView
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                accessibilityRole="tablist"
                accessibilityLabel="Filter by status"
                style={styles.filters}
                contentContainerStyle={styles.filtersContent}
              >
                {FILTERS.map((item) => {
                  const selected = filter === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                      accessibilityLabel={item.label}
                      onPress={() => {
                        setFilter(item.id);
                      }}
                      style={({ pressed }) => [
                        styles.filter,
                        selected ? styles.filterSelected : styles.filterIdle,
                        pressed && styles.filterPressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterLabel,
                          selected ? styles.filterLabelSelected : styles.filterLabelIdle,
                          loadedFont(fonts.body, '600'),
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {visibleJobs.length === 0 ? (
                <Text style={[styles.filterEmpty, loadedFont(fonts.body, '400')]}>
                  No listings with this status.
                </Text>
              ) : (
                <View style={styles.list}>
                  {visibleJobs.map((job) => {
                    const title = jobTitle(job);
                    const company = jobCompany(job);
                    const scoreLabel = job.score == null ? 'No score' : `Score ${job.score}`;
                    return (
                      <Pressable
                        key={job.id}
                        accessibilityRole="button"
                        accessibilityLabel={`${title}, ${company}, ${STATUS_LABELS[job.status]}, ${scoreLabel}`}
                        onPress={() => {
                          router.push({
                            pathname: '/jobs/[id]',
                            params: { id: job.id },
                          });
                        }}
                        style={({ pressed }) => [styles.cardHit, pressed && styles.cardPressed]}
                      >
                        <GlassCard contentStyle={styles.cardInner}>
                          <View style={styles.cardAside}>
                            <ScoreBadge score={job.score} />
                          </View>
                          <View style={styles.cardText}>
                            <Text
                              numberOfLines={1}
                              style={[styles.cardTitle, loadedFont(fonts.body, '600')]}
                            >
                              {title}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={[styles.cardCompany, loadedFont(fonts.body, '400')]}
                            >
                              {company}
                            </Text>
                          </View>
                          <View style={styles.cardAside}>
                            <StatusPill status={job.status} />
                          </View>
                        </GlassCard>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

const pageInset = spacing.lg + spacing.xs;

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  content: {
    paddingHorizontal: pageInset,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: spacing.md,
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    flexShrink: 1,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1.2,
    color: colors.ink,
  },
  addLink: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  addLinkPressed: {
    backgroundColor: colors.applied,
    opacity: 0.85,
  },
  addLinkText: {
    color: colors.blue,
    fontSize: 16,
  },
  emptyWrap: {
    alignItems: 'center',
  },
  radar: {
    width: 240,
    height: 240,
    marginTop: 56,
    borderRadius: 120,
    borderWidth: 1,
    borderColor: colors.white,
    backgroundColor: colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
    ...glassShadow,
  },
  ring: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(47, 91, 255, 0.25)',
  },
  ringOuter: {
    top: 28,
    right: 28,
    bottom: 28,
    left: 28,
  },
  ringMiddle: {
    top: 62,
    right: 62,
    bottom: 62,
    left: 62,
  },
  ringInner: {
    top: 96,
    right: 96,
    bottom: 96,
    left: 96,
  },
  coreHalo: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(47, 91, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  core: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.blue,
  },
  blip: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.lime,
    borderWidth: 2,
    borderColor: colors.ink,
    left: 58,
    top: 70,
  },
  emptyHeadline: {
    marginTop: 40,
    textAlign: 'center',
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.8,
    color: colors.ink,
  },
  emptyButton: {
    alignSelf: 'center',
    marginTop: 28,
    paddingHorizontal: 26,
  },
  statsContent: {
    padding: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stat: {
    flex: 1,
  },
  statValue: {
    fontSize: 26,
    lineHeight: 30,
    color: colors.ink,
  },
  statAccent: {
    color: colors.blue,
  },
  statLabel: {
    marginTop: 2,
    fontSize: 12,
    color: colors.neutralText,
  },
  filters: {
    marginHorizontal: -pageInset,
    flexGrow: 0,
  },
  filtersContent: {
    paddingHorizontal: pageInset,
    gap: spacing.sm,
    alignItems: 'center',
  },
  filter: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterIdle: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderColor: 'rgba(14, 21, 48, 0.1)',
  },
  filterSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  filterPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }],
  },
  filterLabel: {
    fontSize: 13,
  },
  filterLabelIdle: {
    color: colors.neutralText,
  },
  filterLabelSelected: {
    color: colors.white,
  },
  filterEmpty: {
    marginVertical: spacing.xl,
    textAlign: 'center',
    fontSize: 14,
    color: colors.neutralText,
  },
  list: {
    gap: 10,
  },
  cardHit: {
    width: '100%',
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
  },
  cardAside: {
    flexShrink: 0,
  },
  cardText: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 19,
    color: colors.ink,
  },
  cardCompany: {
    marginTop: 3,
    fontSize: 13,
    lineHeight: 17,
    color: colors.neutralText,
  },
  error: {
    color: colors.scoreLowText,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
});

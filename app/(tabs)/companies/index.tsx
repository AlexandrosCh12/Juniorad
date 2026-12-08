import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { GlassCard } from '../../../components/GlassCard';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { Screen } from '../../../components/Screen';
import { supabase } from '../../../lib/supabase';
import { colors, fonts, loadedFont, spacing } from '../../../theme/tokens';
import type { Company, HiresJuniors } from '../../../types';

type CompanyListItem = Pick<
  Company,
  | 'id'
  | 'name'
  | 'hires_juniors'
  | 'flexible_start_salary'
  | 'portfolio_over_experience'
  | 'offers_internships'
>;

const TAB_BAR_HEIGHT = 68;
const TAB_BAR_BOTTOM = 20;

const HIRES_LABELS: Record<HiresJuniors, string> = {
  yes: 'Yes',
  sometimes: 'Sometimes',
  rarely: 'Rarely',
  unknown: 'Unknown',
};

function foldAccents(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function matchesQuery(name: string | null, query: string): boolean {
  const needle = foldAccents(query.trim());
  if (needle.length === 0) {
    return true;
  }
  return foldAccents(name ?? '').includes(needle);
}

function hiresLabel(value: string): string {
  if (value === 'yes' || value === 'sometimes' || value === 'rarely' || value === 'unknown') {
    return HIRES_LABELS[value];
  }
  return value;
}

function displayName(name: string | null): string {
  const trimmed = name?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : 'Untitled';
}

function initialLetter(name: string | null): string {
  const first = Array.from(displayName(name))[0] ?? '';
  return first.toLocaleUpperCase('el');
}

function companyTags(company: CompanyListItem): string[] {
  const tags = [`Juniors: ${hiresLabel(company.hires_juniors)}`];
  if (company.portfolio_over_experience === true) {
    tags.push('Portfolio over experience');
  }
  if (company.offers_internships === true) {
    tags.push('Offers internships');
  }
  return tags;
}

function PlusIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" accessible={false} importantForAccessibility="no">
      <Path
        d="M9 3.5v11M3.5 9h11"
        stroke={colors.white}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default function CompaniesScreen() {
  const insets = useSafeAreaInsets();
  const [companies, setCompanies] = useState<CompanyListItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const requestRef = useRef(0);
  const hasLoadedRef = useRef(false);

  const loadCompanies = useCallback(async (mode: 'full' | 'quiet') => {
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

    const nextUserId = sessionData.session?.user.id ?? null;
    if (!nextUserId) {
      setLoadError('You are not signed in.');
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('companies')
      .select(
        'id, name, hires_juniors, flexible_start_salary, portfolio_over_experience, offers_internships',
      )
      .eq('user_id', nextUserId)
      .order('created_at', { ascending: false });

    if (requestRef.current !== request) {
      return;
    }
    if (error) {
      setLoadError(error.message);
      setLoading(false);
      return;
    }

    setCompanies((data ?? []) as CompanyListItem[]);
    hasLoadedRef.current = true;
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadCompanies(hasLoadedRef.current ? 'quiet' : 'full');
    }, [loadCompanies]),
  );

  const visibleCompanies = useMemo(
    () => companies.filter((company) => matchesQuery(company.name, query)),
    [companies, query],
  );

  return (
    <Screen>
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
              void loadCompanies('full');
            }}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + spacing.lg,
              paddingBottom: insets.bottom + TAB_BAR_BOTTOM + TAB_BAR_HEIGHT + spacing.lg,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.header}>
            <Text style={[styles.title, loadedFont(fonts.display, '800')]}>Companies</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add company"
              onPress={() => {
                router.push('/companies/form');
              }}
              style={({ pressed }) => [styles.plus, pressed ? styles.pressed : null]}
            >
              <PlusIcon />
            </Pressable>
          </View>
          <Text style={[styles.note, loadedFont(fonts.body, '400')]}>
            Αυτές είναι δικές σου εκτιμήσεις, όχι επίσημα στοιχεία.
          </Text>
          <GlassCard contentStyle={styles.searchContent}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor={colors.neutralText}
              accessibilityLabel="Search"
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.searchInput, loadedFont(fonts.body, '400')]}
            />
          </GlassCard>
          {companies.length === 0 ? (
            <Text style={[styles.empty, loadedFont(fonts.body, '400')]}>No companies yet.</Text>
          ) : (
            visibleCompanies.map((company) => {
              const name = displayName(company.name);
              return (
                <Pressable
                  key={company.id}
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  onPress={() => {
                    router.push({
                      pathname: '/companies/form',
                      params: { id: company.id },
                    });
                  }}
                  style={({ pressed }) => [styles.cardPress, pressed ? styles.pressed : null]}
                >
                  <GlassCard>
                    <View style={styles.cardRow}>
                      <View style={styles.letter}>
                        <Text style={[styles.letterText, loadedFont(fonts.display, '800')]}>
                          {initialLetter(company.name)}
                        </Text>
                      </View>
                      <View style={styles.cardCopy}>
                        <Text
                          numberOfLines={2}
                          style={[styles.cardTitle, loadedFont(fonts.body, '600')]}
                        >
                          {name}
                        </Text>
                        <View style={styles.tags}>
                          {companyTags(company).map((tag) => (
                            <View key={tag} style={styles.tag}>
                              <Text style={[styles.tagText, loadedFont(fonts.body, '500')]}>{tag}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    </View>
                  </GlassCard>
                </Pressable>
              );
            })
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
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
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  title: {
    flex: 1,
    color: colors.ink,
    fontSize: 32,
  },
  plus: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  note: {
    color: colors.neutralText,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  searchContent: {
    paddingVertical: 0,
    paddingHorizontal: spacing.lg,
    minHeight: 52,
    justifyContent: 'center',
  },
  searchInput: {
    minHeight: 44,
    color: colors.ink,
    fontSize: 16,
  },
  empty: {
    marginTop: spacing.lg,
    textAlign: 'center',
    color: colors.neutralText,
    fontSize: 16,
  },
  cardPress: {
    marginTop: spacing.md,
    minHeight: 44,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  letter: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    color: colors.lime,
    fontSize: 18,
  },
  cardCopy: {
    flex: 1,
    gap: spacing.sm,
  },
  cardTitle: {
    color: colors.ink,
    fontSize: 16,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tag: {
    backgroundColor: colors.neutral,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    color: colors.neutralText,
    fontSize: 12,
  },
  error: {
    color: colors.scoreLowText,
    textAlign: 'center',
  },
});

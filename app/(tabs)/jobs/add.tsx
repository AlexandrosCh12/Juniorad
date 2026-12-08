import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { router } from 'expo-router';
import { analyzeJob } from '../../../lib/analyzeJob';
import { getCompanySignals } from '../../../lib/getCompanySignals';
import { normalizeCompany } from '../../../lib/normalizeCompany';
import { supabase } from '../../../lib/supabase';
import type { Company, Profile } from '../../../types';
import { GlassCard } from '../../../components/GlassCard';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { Screen } from '../../../components/Screen';
import { colors, fonts, loadedFont, radii, spacing } from '../../../theme/tokens';

export default function AddJobScreen() {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [description, setDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<'title' | 'company' | 'description' | null>(null);

  async function onAnalyze() {
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    if (trimmedTitle.length === 0) {
      setAnalyzeError('Title is required.');
      return;
    }
    if (trimmedDescription.length === 0) {
      setAnalyzeError('Description is required.');
      return;
    }

    setAnalyzing(true);
    setAnalyzeError(null);

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      setAnalyzeError(sessionError.message);
      setAnalyzing(false);
      return;
    }

    const userId = sessionData.session?.user.id ?? null;
    if (!userId) {
      setAnalyzeError('You are not signed in.');
      setAnalyzing(false);
      return;
    }

    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('id, skills, experience_summary, target_roles')
      .eq('id', userId)
      .maybeSingle();

    if (profileError) {
      setAnalyzeError(profileError.message);
      setAnalyzing(false);
      return;
    }

    const profile = data as Profile | null;
    if (!profile) {
      setAnalyzeError('Profile not found.');
      setAnalyzing(false);
      return;
    }

    const analysis = analyzeJob(trimmedDescription, profile);
    const trimmedCompany = company.trim();
    const normalizedCompany = normalizeCompany(company);

    let matchedCompany: Company | null = null;
    if (trimmedCompany.length > 0 && normalizedCompany.length > 0) {
      const { data: companyData, error: companyError } = await supabase
        .from('companies')
        .select(
          'id, user_id, name, name_normalized, hires_juniors, portfolio_over_experience, flexible_start_salary, offers_internships, source, notes, created_at',
        )
        .eq('user_id', userId)
        .eq('name_normalized', normalizedCompany)
        .maybeSingle();

      if (companyError) {
        setAnalyzeError(companyError.message);
        setAnalyzing(false);
        return;
      }

      matchedCompany = companyData as Company | null;
    }

    const signals = getCompanySignals(matchedCompany, {
      score: analysis.score,
      red_flags: analysis.red_flags,
    });

    const { error: insertError } = await supabase.from('jobs').insert({
      user_id: userId,
      title: trimmedTitle,
      company: trimmedCompany.length === 0 ? null : trimmedCompany,
      raw_text: trimmedDescription,
      score: analysis.score,
      matched_keywords: analysis.matched_keywords,
      missing_keywords: analysis.missing_keywords,
      red_flags: analysis.red_flags,
      summary: analysis.summary,
      status: 'saved',
      recommendation: signals.recommendation,
      signals,
    });

    setAnalyzing(false);
    if (insertError) {
      setAnalyzeError(insertError.message);
      return;
    }

    router.replace('/jobs');
  }

  return (
    <Screen>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={() => {
                router.back();
              }}
              style={({ pressed }) => [styles.closeHit, pressed ? styles.pressed : null]}
            >
              <GlassCard radius={radii.sm} style={styles.closeCard} contentStyle={styles.closeInner}>
                <Svg width={16} height={16} viewBox="0 0 16 16" accessible={false}>
                  <Path
                    d="M3 3 L13 13 M13 3 L3 13"
                    fill="none"
                    stroke={colors.ink}
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                </Svg>
              </GlassCard>
            </Pressable>
          </View>
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <GlassCard radius={radii.md} contentStyle={styles.card}>
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Title</Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  autoCapitalize="sentences"
                  editable={!analyzing}
                  placeholder="Junior frontend developer"
                  placeholderTextColor={colors.disabled}
                  accessibilityLabel="Title"
                  selectionColor={colors.blue}
                  onFocus={() => {
                    setFocusedField('title');
                  }}
                  onBlur={() => {
                    setFocusedField((current) => (current === 'title' ? null : current));
                  }}
                  style={[
                    styles.input,
                    focusedField === 'title' ? styles.inputFocused : null,
                    loadedFont(fonts.body, '500'),
                  ]}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Company</Text>
                <TextInput
                  value={company}
                  onChangeText={setCompany}
                  autoCapitalize="words"
                  editable={!analyzing}
                  placeholder="Company name"
                  placeholderTextColor={colors.disabled}
                  accessibilityLabel="Company"
                  selectionColor={colors.blue}
                  onFocus={() => {
                    setFocusedField('company');
                  }}
                  onBlur={() => {
                    setFocusedField((current) => (current === 'company' ? null : current));
                  }}
                  style={[
                    styles.input,
                    focusedField === 'company' ? styles.inputFocused : null,
                    loadedFont(fonts.body, '500'),
                  ]}
                />
              </View>
            </GlassCard>
            <GlassCard radius={radii.md} contentStyle={styles.card}>
              <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Description</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                multiline
                editable={!analyzing}
                placeholder="Paste the job posting"
                placeholderTextColor={colors.disabled}
                textAlignVertical="top"
                accessibilityLabel="Description"
                selectionColor={colors.blue}
                onFocus={() => {
                  setFocusedField('description');
                }}
                onBlur={() => {
                  setFocusedField((current) => (current === 'description' ? null : current));
                }}
                style={[
                  styles.input,
                  styles.multiline,
                  focusedField === 'description' ? styles.inputFocused : null,
                  loadedFont(fonts.body, '400'),
                ]}
              />
            </GlassCard>
            {analyzeError ? (
              <Text accessibilityLiveRegion="polite" style={[styles.error, loadedFont(fonts.body, '500')]}>
                {analyzeError}
              </Text>
            ) : null}
          </ScrollView>
          <View style={styles.footer}>
            {analyzing ? (
              <View accessibilityRole="progressbar" accessibilityLabel="Analyze" style={styles.busy}>
                <ActivityIndicator color={colors.ink} />
              </View>
            ) : (
              <PrimaryButton
                label="Analyze"
                accessibilityLabel="Analyze"
                onPress={() => {
                  void onAnalyze();
                }}
              />
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    alignItems: 'flex-start',
  },
  closeHit: {
    minWidth: 44,
    minHeight: 44,
  },
  closeCard: {
    width: 44,
    height: 44,
    overflow: 'hidden',
  },
  closeInner: {
    padding: 0,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  card: {
    gap: spacing.md + 2,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.neutralText,
  },
  input: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(14, 21, 48, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.ink,
  },
  inputFocused: {
    borderColor: colors.blue,
    boxShadow: '0px 0px 0px 4px rgba(47, 91, 255, 0.18)',
  },
  multiline: {
    minHeight: 180,
    fontSize: 14,
    lineHeight: 21,
  },
  error: {
    color: colors.scoreLowText,
    textAlign: 'center',
    fontSize: 14,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  busy: {
    minHeight: 52,
    minWidth: 44,
    borderRadius: radii.sm,
    backgroundColor: colors.disabled,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

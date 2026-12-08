import { useCallback, useEffect, useState } from 'react';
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
import { supabase } from '../../lib/supabase';
import type { Profile } from '../../types';
import { GlassCard } from '../../components/GlassCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { colors, fonts, loadedFont, radii, spacing } from '../../theme/tokens';

const tabBarClearance = 120;

function listToText(values: string[] | null): string {
  return values?.join(', ') ?? '';
}

function textToList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export default function ProfileScreen() {
  const [userId, setUserId] = useState<string | null>(null);
  const [skillsText, setSkillsText] = useState('');
  const [experience, setExperience] = useState('');
  const [targetRolesText, setTargetRolesText] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [focusedField, setFocusedField] = useState<'skills' | 'experience' | 'roles' | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setSaved(false);

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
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
      .from('profiles')
      .select('id, skills, experience_summary, target_roles')
      .eq('id', nextUserId)
      .maybeSingle();

    if (error) {
      setLoadError(error.message);
      setLoading(false);
      return;
    }

    const row = data as Profile | null;
    setUserId(nextUserId);
    setSkillsText(listToText(row?.skills ?? null));
    setExperience(row?.experience_summary ?? '');
    setTargetRolesText(listToText(row?.target_roles ?? null));
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function onSave() {
    if (!userId) {
      setSaveError('You are not signed in.');
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSaved(false);

    const experienceSummary = experience.trim();
    const { error } = await supabase.from('profiles').upsert({
      id: userId,
      skills: textToList(skillsText),
      experience_summary: experienceSummary.length === 0 ? null : experienceSummary,
      target_roles: textToList(targetRolesText),
    });

    setSaving(false);
    if (error) {
      setSaveError(error.message);
      return;
    }
    setSaved(true);
  }

  async function onSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setSaveError(error.message);
    }
  }

  return (
    <Screen>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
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
              <Text style={[styles.error, loadedFont(fonts.body, '500')]}>{loadError}</Text>
              <PrimaryButton
                label="Retry"
                accessibilityLabel="Retry"
                onPress={() => {
                  void loadProfile();
                }}
              />
              <SignOutButton
                disabled={false}
                onPress={() => {
                  void onSignOut();
                }}
              />
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
              <GlassCard radius={radii.md} contentStyle={styles.card}>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Skills</Text>
                <TextInput
                  value={skillsText}
                  onChangeText={(value) => {
                    setSkillsText(value);
                    setSaved(false);
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!saving}
                  placeholder="React, TypeScript"
                  placeholderTextColor={colors.disabled}
                  accessibilityLabel="Skills"
                  selectionColor={colors.blue}
                  onFocus={() => {
                    setFocusedField('skills');
                  }}
                  onBlur={() => {
                    setFocusedField((current) => (current === 'skills' ? null : current));
                  }}
                  style={[
                    styles.input,
                    focusedField === 'skills' ? styles.inputFocused : null,
                    loadedFont(fonts.body, '500'),
                  ]}
                />
              </GlassCard>
              <GlassCard radius={radii.md} contentStyle={styles.card}>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Experience</Text>
                <TextInput
                  value={experience}
                  onChangeText={(value) => {
                    setExperience(value);
                    setSaved(false);
                  }}
                  multiline
                  editable={!saving}
                  placeholder="What you've built so far"
                  placeholderTextColor={colors.disabled}
                  textAlignVertical="top"
                  accessibilityLabel="Experience"
                  selectionColor={colors.blue}
                  onFocus={() => {
                    setFocusedField('experience');
                  }}
                  onBlur={() => {
                    setFocusedField((current) => (current === 'experience' ? null : current));
                  }}
                  style={[
                    styles.input,
                    styles.multiline,
                    focusedField === 'experience' ? styles.inputFocused : null,
                    loadedFont(fonts.body, '400'),
                  ]}
                />
              </GlassCard>
              <GlassCard radius={radii.md} contentStyle={styles.card}>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Target roles</Text>
                <TextInput
                  value={targetRolesText}
                  onChangeText={(value) => {
                    setTargetRolesText(value);
                    setSaved(false);
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!saving}
                  placeholder="Junior frontend developer"
                  placeholderTextColor={colors.disabled}
                  accessibilityLabel="Target roles"
                  selectionColor={colors.blue}
                  onFocus={() => {
                    setFocusedField('roles');
                  }}
                  onBlur={() => {
                    setFocusedField((current) => (current === 'roles' ? null : current));
                  }}
                  style={[
                    styles.input,
                    focusedField === 'roles' ? styles.inputFocused : null,
                    loadedFont(fonts.body, '500'),
                  ]}
                />
              </GlassCard>
              {saveError ? (
                <Text accessibilityLiveRegion="polite" style={[styles.error, loadedFont(fonts.body, '500')]}>
                  {saveError}
                </Text>
              ) : null}
              {saved ? (
                <View style={styles.savedRow}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" accessible={false}>
                    <Path
                      d="m5 12 5 5 9-10"
                      fill="none"
                      stroke="#2F6B1F"
                      strokeWidth={2.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                  <Text style={[styles.saved, loadedFont(fonts.body, '500')]}>Saved</Text>
                </View>
              ) : null}
              {saving ? (
                <View accessibilityRole="progressbar" accessibilityLabel="Save" style={styles.busy}>
                  <ActivityIndicator color={colors.ink} />
                </View>
              ) : (
                <PrimaryButton
                  label="Save"
                  accessibilityLabel="Save"
                  onPress={() => {
                    void onSave();
                  }}
                />
              )}
              <SignOutButton
                disabled={saving}
                onPress={() => {
                  void onSignOut();
                }}
              />
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Screen>
  );
}

function SignOutButton({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Sign out"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.signOut,
        pressed && !disabled ? styles.signOutPressed : null,
        disabled ? styles.signOutDisabled : null,
      ]}
    >
      <Text style={[styles.signOutText, loadedFont(fonts.body, '600')]}>Sign out</Text>
    </Pressable>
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: tabBarClearance,
    gap: spacing.md,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: tabBarClearance,
    gap: spacing.lg,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  card: {
    gap: 10,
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
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.ink,
  },
  inputFocused: {
    borderColor: colors.blue,
    boxShadow: '0px 0px 0px 4px rgba(47, 91, 255, 0.18)',
  },
  multiline: {
    minHeight: 120,
    fontSize: 14,
    lineHeight: 21,
  },
  error: {
    color: colors.scoreLowText,
    textAlign: 'center',
    fontSize: 14,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
  },
  saved: {
    color: '#2F6B1F',
    fontSize: 13,
  },
  busy: {
    minHeight: 52,
    minWidth: 44,
    borderRadius: radii.sm,
    backgroundColor: colors.disabled,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOut: {
    minHeight: 52,
    minWidth: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderWidth: 1,
    borderColor: colors.white,
  },
  signOutPressed: {
    backgroundColor: colors.neutral,
  },
  signOutDisabled: {
    opacity: 0.6,
  },
  signOutText: {
    color: colors.ink,
    fontSize: 16,
  },
});

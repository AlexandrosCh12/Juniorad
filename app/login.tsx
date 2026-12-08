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
import { supabase } from '../lib/supabase';
import { GlassCard } from '../components/GlassCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { colors, fonts, loadedFont, radii, spacing } from '../theme/tokens';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);

  async function onSubmit() {
    const trimmedEmail = email.trim();
    if (trimmedEmail.length === 0 || password.length === 0) {
      setErrorMessage('Enter an email and password.');
      setConfirmation(null);
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      setConfirmation(null);
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setConfirmation(null);

    if (creatingAccount) {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
      });
      setSubmitting(false);
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      if (!data.session && data.user) {
        setConfirmation('Check your email to confirm your account.');
      }
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    setSubmitting(false);
    if (error) {
      setErrorMessage(error.message);
    }
  }

  function toggleMode() {
    setCreatingAccount((current) => !current);
    setErrorMessage(null);
    setConfirmation(null);
  }

  const submitLabel = creatingAccount ? 'Create account' : 'Sign in';

  return (
    <Screen>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <GlassCard radius={radii.lg} contentStyle={styles.card}>
              <View
                accessibilityRole="tablist"
                accessibilityLabel="Account"
                style={styles.tabs}
              >
                <ModeTab
                  label="Sign in"
                  selected={!creatingAccount}
                  disabled={submitting}
                  onPress={() => {
                    if (creatingAccount) {
                      toggleMode();
                    }
                  }}
                />
                <ModeTab
                  label="Create account"
                  selected={creatingAccount}
                  disabled={submitting}
                  onPress={() => {
                    if (!creatingAccount) {
                      toggleMode();
                    }
                  }}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  autoComplete="email"
                  editable={!submitting}
                  accessibilityLabel="Email"
                  placeholderTextColor={colors.disabled}
                  selectionColor={colors.blue}
                  onFocus={() => {
                    setFocusedField('email');
                  }}
                  onBlur={() => {
                    setFocusedField((current) => (current === 'email' ? null : current));
                  }}
                  style={[
                    styles.input,
                    focusedField === 'email' ? styles.inputFocused : null,
                    loadedFont(fonts.body, '500'),
                  ]}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, loadedFont(fonts.body, '600')]}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType={creatingAccount ? 'newPassword' : 'password'}
                  autoComplete={creatingAccount ? 'password-new' : 'password'}
                  editable={!submitting}
                  accessibilityLabel="Password"
                  placeholderTextColor={colors.disabled}
                  selectionColor={colors.blue}
                  onFocus={() => {
                    setFocusedField('password');
                  }}
                  onBlur={() => {
                    setFocusedField((current) => (current === 'password' ? null : current));
                  }}
                  style={[
                    styles.input,
                    focusedField === 'password' ? styles.inputFocused : null,
                    loadedFont(fonts.body, '500'),
                  ]}
                />
              </View>
              {errorMessage ? (
                <Text accessibilityLiveRegion="polite" style={[styles.error, loadedFont(fonts.body, '500')]}>
                  {errorMessage}
                </Text>
              ) : null}
              {confirmation ? (
                <Text
                  accessibilityLiveRegion="polite"
                  style={[styles.confirmation, loadedFont(fonts.body, '500')]}
                >
                  {confirmation}
                </Text>
              ) : null}
              {submitting ? (
                <View
                  accessibilityRole="progressbar"
                  accessibilityLabel={submitLabel}
                  style={styles.busy}
                >
                  <ActivityIndicator color={colors.ink} />
                </View>
              ) : (
                <PrimaryButton
                  label={submitLabel}
                  accessibilityLabel={submitLabel}
                  onPress={() => {
                    void onSubmit();
                  }}
                />
              )}
            </GlassCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Screen>
  );
}

function ModeTab({
  label,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tab,
        selected ? styles.tabActive : null,
        pressed ? styles.pressed : null,
        disabled ? styles.tabDisabled : null,
      ]}
    >
      <Text
        accessible={false}
        style={[
          styles.tabLabel,
          selected ? styles.tabLabelActive : null,
          loadedFont(fonts.body, selected ? '600' : '500'),
        ]}
      >
        {label}
      </Text>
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
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  card: {
    gap: spacing.md + 2,
    padding: 20,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(14, 21, 48, 0.06)',
    borderRadius: 14,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    minWidth: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tabActive: {
    backgroundColor: colors.white,
    boxShadow: '0px 2px 8px rgba(14, 21, 48, 0.08)',
  },
  tabDisabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.72,
  },
  tabLabel: {
    fontSize: 14,
    color: colors.neutralText,
    textAlign: 'center',
  },
  tabLabelActive: {
    color: colors.ink,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    color: colors.neutralText,
  },
  input: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(14, 21, 48, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.ink,
  },
  inputFocused: {
    borderColor: colors.blue,
    boxShadow: '0px 0px 0px 4px rgba(47, 91, 255, 0.18)',
  },
  error: {
    color: colors.scoreLowText,
    textAlign: 'center',
    fontSize: 14,
  },
  confirmation: {
    color: '#047857',
    textAlign: 'center',
    fontSize: 14,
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

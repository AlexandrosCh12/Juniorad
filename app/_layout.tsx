import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useFonts, type FontFamilyDefinition } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import type { AuthSession } from '@supabase/supabase-js';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist';
import { GeistMono_500Medium, GeistMono_600SemiBold } from '@expo-google-fonts/geist-mono';
import { supabase } from '../lib/supabase';
import { fonts } from '../theme/tokens';

SplashScreen.preventAutoHideAsync();

const appFonts: FontFamilyDefinition[] = [
  {
    fontFamily: fonts.display,
    fontDefinitions: [{ path: BricolageGrotesque_800ExtraBold, weight: 800 }],
  },
  {
    fontFamily: fonts.body,
    fontDefinitions: [
      { path: Geist_400Regular, weight: 400 },
      { path: Geist_500Medium, weight: 500 },
      { path: Geist_600SemiBold, weight: 600 },
    ],
  },
  {
    fontFamily: fonts.mono,
    fontDefinitions: [
      { path: GeistMono_500Medium, weight: 500 },
      { path: GeistMono_600SemiBold, weight: 600 },
    ],
  },
];

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) {
          return;
        }
        if (error) {
          setErrorMessage(error.message);
        } else {
          setSession(data.session);
        }
        setReady(true);
      })
      .catch((caught: unknown) => {
        if (!active) {
          return;
        }
        setErrorMessage(
          caught instanceof Error ? caught.message : 'Could not load the session.',
        );
        setReady(true);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  if (!ready || errorMessage) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={session != null} redirectTo="/login">
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={session == null} redirectTo="/">
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#ffffff',
  },
  error: {
    marginTop: 12,
    textAlign: 'center',
    color: '#b91c1c',
  },
});

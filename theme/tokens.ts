import { isLoaded } from 'expo-font';
import type { TextStyle, ViewStyle } from 'react-native';

export const colors = {
  background: '#F2F4FA',
  ink: '#0E1530',
  blue: '#2F5BFF',
  bluePressed: '#1E3FD1',
  coral: '#FF5A4E',
  lime: '#C6F432',
  white: '#FFFFFF',
  glass: 'rgba(255,255,255,0.6)',
  disabled: '#AEB6D6',
  scoreMid: '#FFD37A',
  scoreLow: '#FFD2CD',
  scoreLowText: '#8A1C12',
  neutral: '#E6E9F2',
  neutralText: '#3D4663',
  applied: '#DCE6FF',
  appliedText: '#1E3FD1',
  rejected: '#FFD2CD',
  rejectedText: '#8A1C12',
} as const;

export const radii = {
  sm: 22,
  md: 24,
  lg: 26,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const fonts = {
  display: 'BricolageGrotesque',
  body: 'Geist',
  mono: 'GeistMono',
} as const;

export const glassShadow: ViewStyle = {
  shadowColor: colors.ink,
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.08,
  shadowRadius: 24,
  elevation: 4,
  boxShadow: '0px 8px 24px rgba(14, 21, 48, 0.08)',
};

export function loadedFont(family: string, weight?: TextStyle['fontWeight']): TextStyle {
  return {
    ...(isLoaded(family) ? { fontFamily: family } : null),
    ...(weight != null ? { fontWeight: weight } : null),
  };
}

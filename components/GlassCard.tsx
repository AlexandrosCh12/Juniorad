import { useContext, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { BlurTargetContext } from './Screen';
import { colors, glassShadow, radii, spacing } from '../theme/tokens';

type GlassRadius = (typeof radii)[keyof typeof radii];

type GlassCardProps = {
  children: ReactNode;
  radius?: GlassRadius;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

export function GlassCard({ children, radius = radii.sm, style, contentStyle }: GlassCardProps) {
  const blurTarget = useContext(BlurTargetContext);
  const androidBlur =
    Platform.OS === 'android' && blurTarget
      ? ({ blurTarget, blurMethod: 'dimezisBlurView' } as const)
      : null;

  return (
    <View style={[styles.frame, glassShadow, { borderRadius: radius }, style]}>
      <BlurView
        intensity={50}
        tint="light"
        blurTarget={androidBlur?.blurTarget}
        blurMethod={androidBlur?.blurMethod}
        style={[styles.blur, { borderRadius: radius }]}
      >
        <View style={[styles.overlay, { borderRadius: radius }, contentStyle]}>{children}</View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1,
    borderColor: colors.white,
    backgroundColor: 'transparent',
  },
  blur: {
    overflow: 'hidden',
  },
  overlay: {
    backgroundColor: colors.glass,
    padding: spacing.lg,
  },
});

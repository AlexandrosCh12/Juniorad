import {
  createContext,
  useId,
  useRef,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { colors } from '../theme/tokens';

export const BlurTargetContext = createContext<RefObject<ComponentRef<typeof View> | null> | null>(
  null,
);

type ScreenProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

type BlobProps = {
  color: string;
  size: number;
  style: StyleProp<ViewStyle>;
};

function Blob({ color, size, style }: BlobProps) {
  const id = `blob${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <Svg width={size} height={size} style={style} pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={color} stopOpacity={0.95} />
          <Stop offset="42%" stopColor={color} stopOpacity={0.55} />
          <Stop offset="100%" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

export function Screen({ children, style }: ScreenProps) {
  const blurTargetRef = useRef<ComponentRef<typeof View> | null>(null);

  return (
    <BlurTargetContext.Provider value={blurTargetRef}>
      <View style={[styles.root, style]}>
        <BlurTargetView
          ref={blurTargetRef}
          collapsable={false}
          pointerEvents="none"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={StyleSheet.absoluteFill}
        >
          <View style={styles.background}>
            <Blob color={colors.blue} size={360} style={styles.blobBlue} />
            <Blob color={colors.coral} size={300} style={styles.blobCoral} />
            <Blob color={colors.lime} size={280} style={styles.blobLime} />
          </View>
        </BlurTargetView>
        <View style={styles.content}>{children}</View>
      </View>
    </BlurTargetContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  background: {
    flex: 1,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
  },
  blobBlue: {
    position: 'absolute',
    top: -120,
    right: -80,
  },
  blobCoral: {
    position: 'absolute',
    top: 260,
    left: -120,
  },
  blobLime: {
    position: 'absolute',
    right: -40,
    bottom: 20,
  },
});

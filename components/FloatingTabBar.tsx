import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, usePathname, useSegments } from 'expo-router';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { GlassCard } from './GlassCard';
import { colors, fonts, loadedFont, radii, spacing } from '../theme/tokens';

const BAR_HEIGHT = 68;
const PLUS_SIZE = 48;

type TabName = 'jobs' | 'companies' | 'profile';

function normalizePath(pathname: string): string {
  const withoutQuery = pathname.split('?')[0] ?? '';
  const trimmed = withoutQuery.replace(/\/+$/, '');
  if (!trimmed) {
    return '/';
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function shouldHideFloatingTabBar(pathname: string, segments: readonly string[]): boolean {
  const path = normalizePath(pathname);
  if (/\/jobs\/[^/]+$/.test(path) || /\/companies\/form$/.test(path)) {
    return true;
  }

  for (let index = 0; index < segments.length; index += 1) {
    const next = segments[index + 1];
    if (segments[index] === 'jobs' && next && next !== 'index') {
      return true;
    }
    if (segments[index] === 'companies' && next === 'form') {
      return true;
    }
  }

  return false;
}

function activeTab(pathname: string, segments: readonly string[]): TabName | null {
  const path = normalizePath(pathname);
  if (segments.includes('jobs') || path === '/jobs' || path.startsWith('/jobs/')) {
    return 'jobs';
  }
  if (segments.includes('companies') || path === '/companies' || path.startsWith('/companies/')) {
    return 'companies';
  }
  if (segments.includes('profile') || path === '/profile' || path.startsWith('/profile/')) {
    return 'profile';
  }
  return null;
}

type IconProps = {
  color: string;
  label: string;
};

function JobsIcon({ color, label }: IconProps) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" accessibilityLabel={label} accessibilityRole="image">
      <Rect x={3} y={7} width={18} height={13} rx={2.5} stroke={color} strokeWidth={1.8} fill="none" />
      <Path
        d="M8 7V5.5A1.5 1.5 0 0 1 9.5 4h5A1.5 1.5 0 0 1 16 5.5V7"
        stroke={color}
        strokeWidth={1.8}
        fill="none"
        strokeLinecap="round"
      />
      <Path d="M3 12.5h18" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function CompaniesIcon({ color, label }: IconProps) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" accessibilityLabel={label} accessibilityRole="image">
      <Path
        d="M4 20.5h16M6 20.5V5.5A1.5 1.5 0 0 1 7.5 4h5A1.5 1.5 0 0 1 14 5.5V20.5M14 10.5h3.5A1.5 1.5 0 0 1 19 12v8.5"
        stroke={color}
        strokeWidth={1.8}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M8.5 8h2M8.5 11.5h2M8.5 15h2" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function ProfileIcon({ color, label }: IconProps) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" accessibilityLabel={label} accessibilityRole="image">
      <Circle cx={12} cy={8} r={3.2} stroke={color} strokeWidth={1.8} fill="none" />
      <Path
        d="M5.2 19.2c1.1-3 3.3-4.5 6.8-4.5s5.7 1.5 6.8 4.5"
        stroke={color}
        strokeWidth={1.8}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function PlusIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" accessibilityLabel="Add job" accessibilityRole="image">
      <Path d="M12 5v14M5 12h14" stroke={colors.lime} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

type TabItemProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon: (color: string) => ReactNode;
};

function TabItem({ label, selected, onPress, icon }: TabItemProps) {
  const color = selected ? colors.blue : colors.ink;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed ? styles.pressed : null]}
    >
      {icon(color)}
      <Text
        numberOfLines={1}
        style={[styles.label, { color }, loadedFont(fonts.body, '500')]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function FloatingTabBar() {
  const pathname = usePathname();
  const segments = useSegments();
  const segmentList = segments as readonly string[];

  if (shouldHideFloatingTabBar(pathname, segmentList)) {
    return null;
  }

  const current = activeTab(pathname, segmentList);

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.overlay]}>
      <GlassCard radius={radii.lg} style={styles.bar} contentStyle={styles.inner}>
        <View style={styles.slot}>
          <TabItem
            label="Jobs"
            selected={current === 'jobs'}
            onPress={() => router.navigate('/jobs')}
            icon={(color) => <JobsIcon color={color} label="Jobs" />}
          />
        </View>
        <View style={styles.slot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add job"
            onPress={() => router.push('/jobs/add')}
            style={({ pressed }) => [styles.plus, pressed ? styles.plusPressed : null]}
          >
            <PlusIcon />
          </Pressable>
        </View>
        <View style={styles.slot}>
          <TabItem
            label="Companies"
            selected={current === 'companies'}
            onPress={() => router.navigate('/companies')}
            icon={(color) => <CompaniesIcon color={color} label="Companies" />}
          />
        </View>
        <View style={styles.slot}>
          <TabItem
            label="Profile"
            selected={current === 'profile'}
            onPress={() => router.navigate('/profile')}
            icon={(color) => <ProfileIcon color={color} label="Profile" />}
          />
        </View>
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 10,
  },
  bar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: 20,
    height: BAR_HEIGHT,
    zIndex: 10,
    elevation: 12,
  },
  inner: {
    height: BAR_HEIGHT,
    padding: 0,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  slot: {
    flex: 1,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    flex: 1,
    alignSelf: 'stretch',
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pressed: {
    opacity: 0.55,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
  },
  plus: {
    width: PLUS_SIZE,
    height: PLUS_SIZE,
    minWidth: 44,
    minHeight: 44,
    borderRadius: PLUS_SIZE / 2,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusPressed: {
    backgroundColor: '#243056',
    opacity: 0.85,
  },
});

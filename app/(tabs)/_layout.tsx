import { useRef, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { BlurTargetView } from 'expo-blur';
import { BlurTargetContext } from '../../components/Screen';
import { FloatingTabBar } from '../../components/FloatingTabBar';
import { colors } from '../../theme/tokens';

// Expo Router 58 reads this anchor as the tabs initial route. The <Tabs initialRouteName> prop is ignored.
export const unstable_settings = {
  anchor: 'jobs',
};

export default function TabsLayout() {
  const blurTargetRef = useRef<ComponentRef<typeof View> | null>(null);

  return (
    <BlurTargetContext.Provider value={blurTargetRef}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTargetRef} collapsable={false} style={styles.fill}>
          <Tabs screenOptions={{ headerShown: false }} tabBar={() => null}>
            <Tabs.Screen name="index" options={{ href: null, headerShown: false }} />
            <Tabs.Screen name="jobs" options={{ title: 'Jobs', headerShown: false }} />
            <Tabs.Screen name="companies" options={{ title: 'Companies', headerShown: false }} />
            <Tabs.Screen name="profile" options={{ title: 'Profile', headerShown: false }} />
          </Tabs>
        </BlurTargetView>
        <FloatingTabBar />
      </View>
    </BlurTargetContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  fill: {
    flex: 1,
  },
});

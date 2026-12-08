import { Stack } from 'expo-router';

export default function CompaniesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ title: 'Companies' }} />
      <Stack.Screen name="form" options={{ title: 'Company' }} />
    </Stack>
  );
}

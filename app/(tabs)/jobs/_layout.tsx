import { Stack } from 'expo-router';

export default function JobsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ title: 'Jobs' }} />
      <Stack.Screen name="add" options={{ title: 'Add job' }} />
      <Stack.Screen name="[id]" options={{ title: 'Job' }} />
    </Stack>
  );
}

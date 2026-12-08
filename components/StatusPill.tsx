import { StyleSheet, Text, View } from 'react-native';
import type { JobStatus } from '../types';
import { colors, fonts, loadedFont } from '../theme/tokens';

type StatusPillProps = {
  status: JobStatus;
};

const labels: Record<JobStatus, string> = {
  saved: 'Saved',
  applied: 'Applied',
  interview: 'Interview',
  rejected: 'Rejected',
  offer: 'Offer',
};

const tones: Record<JobStatus, { backgroundColor: string; color: string; strike: boolean }> = {
  saved: { backgroundColor: colors.neutral, color: colors.neutralText, strike: false },
  applied: { backgroundColor: colors.applied, color: colors.appliedText, strike: false },
  interview: { backgroundColor: colors.ink, color: colors.lime, strike: false },
  offer: { backgroundColor: colors.lime, color: colors.ink, strike: false },
  rejected: { backgroundColor: colors.rejected, color: colors.rejectedText, strike: true },
};

export function StatusPill({ status }: StatusPillProps) {
  const tone = tones[status];

  return (
    <View style={[styles.pill, { backgroundColor: tone.backgroundColor }]}>
      <Text
        style={[
          styles.label,
          { color: tone.color },
          tone.strike ? styles.strike : null,
          loadedFont(fonts.body, '500'),
        ]}
      >
        {labels[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 14,
  },
  strike: {
    textDecorationLine: 'line-through',
  },
});

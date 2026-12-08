import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, loadedFont } from '../theme/tokens';

type ScoreBadgeProps = {
  score: number | null;
};

function scoreTone(score: number | null): { backgroundColor: string; color: string } {
  if (score == null) {
    return { backgroundColor: colors.neutral, color: colors.ink };
  }
  if (score >= 60) {
    return { backgroundColor: colors.lime, color: colors.ink };
  }
  if (score >= 40) {
    return { backgroundColor: colors.scoreMid, color: colors.ink };
  }
  return { backgroundColor: colors.scoreLow, color: colors.scoreLowText };
}

export function ScoreBadge({ score }: ScoreBadgeProps) {
  const tone = scoreTone(score);
  const label = score == null ? '—' : String(score);

  return (
    <View
      style={[styles.badge, { backgroundColor: tone.backgroundColor }]}
      accessibilityLabel={score == null ? 'No score' : `Score ${score}`}
    >
      <Text style={[styles.label, { color: tone.color }, loadedFont(fonts.mono, '600')]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 15,
  },
});

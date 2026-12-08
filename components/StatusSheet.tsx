import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import type { JobStatus } from '../types';
import { colors, fonts, glassShadow, loadedFont, radii, spacing } from '../theme/tokens';

const OPTIONS: { label: string; value: JobStatus }[] = [
  { label: 'Saved', value: 'saved' },
  { label: 'Applied', value: 'applied' },
  { label: 'Interview', value: 'interview' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Offer', value: 'offer' },
];

type StatusSheetProps = {
  visible: boolean;
  status: JobStatus;
  disabled?: boolean;
  onSelect: (status: JobStatus) => void;
  onClose: () => void;
};

export function StatusSheet({
  visible,
  status,
  disabled = false,
  onSelect,
  onClose,
}: StatusSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={onClose}
        />
        <View style={[styles.sheet, glassShadow, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <Text
            accessibilityRole="header"
            style={[styles.title, loadedFont(fonts.body, '600')]}
          >
            Change status
          </Text>
          {OPTIONS.map((option) => {
            const selected = option.value === status;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                accessibilityState={{ selected, disabled }}
                disabled={disabled}
                onPress={() => {
                  onSelect(option.value);
                }}
                style={({ pressed }) => [
                  styles.row,
                  selected ? styles.rowSelected : null,
                  pressed && !disabled ? styles.pressed : null,
                ]}
              >
                <Text
                  style={[
                    styles.rowLabel,
                    selected ? styles.rowLabelSelected : null,
                    loadedFont(fonts.body, selected ? '600' : '500'),
                  ]}
                >
                  {option.label}
                </Text>
                {selected ? (
                  <Svg
                    width={18}
                    height={18}
                    viewBox="0 0 18 18"
                    accessible={false}
                    importantForAccessibility="no"
                  >
                    <Path
                      d="M4 9.2 7.4 12.6 14 5.4"
                      fill="none"
                      stroke={colors.blue}
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                ) : (
                  <View style={styles.checkSpacer} />
                )}
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            onPress={onClose}
            style={({ pressed }) => [styles.cancel, pressed ? styles.pressed : null]}
          >
            <Text style={[styles.cancelLabel, loadedFont(fonts.body, '600')]}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: 'rgba(14, 21, 48, 0.45)',
  },
  sheet: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    backgroundColor: colors.white,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    color: colors.ink,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  row: {
    minHeight: 48,
    minWidth: 44,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rowSelected: {
    backgroundColor: colors.applied,
  },
  rowLabel: {
    flex: 1,
    color: colors.ink,
    fontSize: 16,
  },
  rowLabelSelected: {
    color: colors.appliedText,
  },
  checkSpacer: {
    width: 18,
    height: 18,
  },
  cancel: {
    minHeight: 52,
    minWidth: 44,
    marginTop: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: colors.neutral,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  cancelLabel: {
    color: colors.ink,
    fontSize: 16,
  },
  pressed: {
    opacity: 0.72,
  },
});

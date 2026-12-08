import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, glassShadow, loadedFont, radii, spacing } from '../theme/tokens';

const ERROR_COLOR = '#B3261E';

type ConfirmModalProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  busy = false,
  error,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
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
        <View pointerEvents="box-none" style={styles.center}>
          <View style={[styles.dialog, glassShadow]}>
            <Text
              accessibilityRole="header"
              style={[styles.title, loadedFont(fonts.body, '600')]}
            >
              {title}
            </Text>
            <Text style={[styles.message, loadedFont(fonts.body, '400')]}>{message}</Text>
            {error ? (
              <Text style={[styles.error, loadedFont(fonts.body, '400')]}>{error}</Text>
            ) : null}
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={cancelLabel}
                onPress={onClose}
                style={({ pressed }) => [styles.button, styles.cancel, pressed ? styles.pressed : null]}
              >
                <Text style={[styles.cancelLabel, loadedFont(fonts.body, '600')]}>{cancelLabel}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={confirmLabel}
                accessibilityState={{ disabled: busy, busy }}
                disabled={busy}
                onPress={onConfirm}
                style={({ pressed }) => [
                  styles.button,
                  styles.confirm,
                  pressed && !busy ? styles.pressed : null,
                  busy ? styles.busy : null,
                ]}
              >
                {busy ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={[styles.confirmLabel, loadedFont(fonts.body, '600')]}>
                    {confirmLabel}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    backgroundColor: 'rgba(14, 21, 48, 0.45)',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  dialog: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.white,
    padding: spacing.xl,
  },
  title: {
    color: colors.ink,
    fontSize: 18,
    textAlign: 'center',
  },
  message: {
    color: colors.neutralText,
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  error: {
    color: ERROR_COLOR,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  button: {
    flex: 1,
    minHeight: 44,
    minWidth: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  cancel: {
    backgroundColor: colors.neutral,
  },
  cancelLabel: {
    color: colors.ink,
    fontSize: 16,
    textAlign: 'center',
  },
  confirm: {
    backgroundColor: ERROR_COLOR,
  },
  confirmLabel: {
    color: colors.white,
    fontSize: 16,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  busy: {
    opacity: 0.72,
  },
});

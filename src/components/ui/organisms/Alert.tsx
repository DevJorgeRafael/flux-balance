import React, { memo } from 'react';
import { Modal, Text, TouchableWithoutFeedback, View } from 'react-native';
import { createStyles } from '../theme/createStyles';
import { useAllowFontScaling, useColors, useLabels } from '../theme/UIProvider';
import Check from 'lucide-react-native/icons/check';
import CircleAlert from 'lucide-react-native/icons/circle-alert';
import Info from 'lucide-react-native/icons/info';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import type { LucideIcon } from 'lucide-react-native';
import { Button, type ButtonVariant } from '../atoms/Button';

export type AlertType = 'success' | 'error' | 'warning' | 'info' | 'question';

export interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'cancel' | 'default' | 'destructive';
  variant?: ButtonVariant;
}

export interface AlertProps {
  visible: boolean;
  title: string;
  message?: string;
  type?: AlertType;
  onClose?: () => void;
  buttons?: AlertButton[];
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  inline?: boolean;
}

const ICON_BY_TYPE: Record<AlertType, LucideIcon> = {
  success: Check,
  error: CircleAlert,
  warning: TriangleAlert,
  question: Info,
  info: Info,
};

const useStyles = createStyles((theme) => ({
  overlay: { flex: 1, backgroundColor: theme.colors.overlay, justifyContent: 'center', alignItems: 'center', padding: theme.tokens.spacing.xl },
  overlayInline: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999 },
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.tokens.radius.card,
    padding: theme.tokens.spacing.xxl,
    width: '100%',
    maxWidth: 420,
    ...theme.tokens.shadow.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.tokens.spacing.md, marginBottom: theme.tokens.spacing.lg },
  iconContainer: { width: 44, height: 44, borderRadius: theme.tokens.radius.full, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: theme.tokens.fontSize.xl, fontWeight: '800', letterSpacing: -0.3, color: theme.colors.text, textAlign: 'left' },
  message: { fontSize: theme.tokens.fontSize.md, fontWeight: '500', color: theme.colors.textLight, textAlign: 'left', lineHeight: theme.tokens.lineHeight.lg },
  buttonContainer: { flexDirection: 'row', justifyContent: 'center', gap: theme.tokens.spacing.md, width: '100%', marginTop: theme.tokens.spacing.lg },
  buttonContainerVertical: { flexDirection: 'column' },
  buttonHorizontal: { flex: 1 },
  buttonVertical: { width: '100%' },
}));

/** Deriva la lista de botones a partir de props, sin mutar `buttons` recibido por props. */
function resolveButtons(props: AlertProps, labels: { confirm: string; cancel: string; close: string }): AlertButton[] {
  const { buttons, confirmText, cancelText, onConfirm, onCancel, onClose } = props;
  if (buttons && buttons.length > 0) return buttons;

  if (confirmText || onConfirm) {
    const list: AlertButton[] = [];
    if (cancelText || onCancel) {
      list.push({ text: cancelText || labels.cancel, onPress: onCancel || onClose, variant: 'outline', style: 'cancel' });
    }
    list.push({ text: confirmText || labels.confirm, onPress: onConfirm, variant: 'primary' });
    return list;
  }

  return [{ text: labels.close, onPress: onClose, variant: 'outline' }];
}

function isSecondaryButton(button: AlertButton): boolean {
  return button.style === 'cancel' || button.variant === 'outline';
}

function arrangeButtons(buttons: AlertButton[]): { buttons: AlertButton[]; stacked: boolean } {
  if (buttons.length !== 2) return { buttons, stacked: buttons.length > 2 };

  const secondaryIndex = buttons.findIndex(isSecondaryButton);
  const primaryIndex = buttons.findIndex((button) => !isSecondaryButton(button));
  if (secondaryIndex === -1 || primaryIndex === -1) return { buttons, stacked: false };

  return { buttons: [buttons[primaryIndex], buttons[secondaryIndex]], stacked: true };
}

/**
 * Alert
 * Componente declarativo de diálogo. Para uso imperativo (mostrar desde
 * un handler sin levantar estado propio), usar AlertProvider + useAlert().
 */
export const Alert = memo((props: AlertProps) => {
  const { visible, title, message, type = 'info', onClose, inline = false } = props;
  const colors = useColors();
  const styles = useStyles();
  const labels = useLabels();
  const allowFontScaling = useAllowFontScaling();

  if (!visible) return null;

  const iconColor: Record<AlertType, string> = {
    // Íconos sobre la superficie del diálogo: rol `*Text`, no el acento pleno.
    success: colors.successText,
    error: colors.errorText,
    warning: colors.warningText,
    question: colors.primaryText,
    info: colors.secondaryText,
  };

  const arranged = arrangeButtons(
    resolveButtons(props, { confirm: labels.confirm, cancel: labels.cancel, close: labels.close })
  );
  const effectiveButtons = arranged.buttons;
  const vertical = arranged.stacked;
  const isDestructive = effectiveButtons.some(
    (button) => button.style === 'destructive' || button.variant === 'destructive'
  );
  const IconComponent: LucideIcon = isDestructive ? TriangleAlert : ICON_BY_TYPE[type];
  const iconBackground = isDestructive
    ? colors.errorSoft
    : type === 'success'
      ? colors.successSoft
      : type === 'error'
        ? colors.errorSoft
        : type === 'warning'
          ? colors.warningSoft
          : colors.primarySoft;
  const iconColorByType = isDestructive ? colors.errorText : iconColor[type];

  const content = (
    <TouchableWithoutFeedback onPress={onClose} accessibilityRole="none">
      <View style={[styles.overlay, inline && styles.overlayInline]}>
        <TouchableWithoutFeedback>
          <View style={styles.container} accessibilityRole="alert" accessibilityViewIsModal>
            <View style={styles.header}>
              <View style={[styles.iconContainer, { backgroundColor: iconBackground }]}>
                <IconComponent size={22} color={iconColorByType} strokeWidth={2.2} />
              </View>
              <Text allowFontScaling={allowFontScaling} style={styles.title}>
                {title}
              </Text>
            </View>

            {!!message && (
              <Text allowFontScaling={allowFontScaling} style={styles.message}>
                {message}
              </Text>
            )}

            <View style={[styles.buttonContainer, vertical && styles.buttonContainerVertical]}>
              {effectiveButtons.map((btn, index) => {
                const isCancel = btn.style === 'cancel';
                let variant: ButtonVariant = btn.variant || 'primary';
                if (!btn.variant && isCancel) variant = 'outline';
                if (!btn.variant && btn.style === 'destructive') variant = 'destructive';

                return (
                  <Button
                    key={index}
                    title={btn.text}
                    onPress={btn.onPress || onClose || (() => {})}
                    variant={variant}
                    style={[vertical ? styles.buttonVertical : styles.buttonHorizontal]}
                    textStyle={{ fontSize: 14, fontWeight: '800' }}
                  />
                );
              })}
            </View>
          </View>
        </TouchableWithoutFeedback>
      </View>
    </TouchableWithoutFeedback>
  );

  if (inline) {
    return (
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="box-none">
        {content}
      </View>
    );
  }

  return (
    <Modal transparent visible={visible} animationType="fade" statusBarTranslucent presentationStyle="overFullScreen" onRequestClose={onClose || (() => {})}>
      {content}
    </Modal>
  );
});
Alert.displayName = 'Alert';

import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { Card } from '@/components/ui/Card';
import {
  fontSize,
  lineHeight,
  radius,
  spacing,
  useColors,
  useInsets,
} from '@/components/ui/theme';
import type { AccountDeletionSummary } from '@/core/models/account';
import { isResetConfirmationValid } from '@/core/services/reset-data-confirmation';
import { useTranslation } from '@/core/i18n/useTranslation';

type DeleteStep = 'warning' | 'confirm';

interface AccountDeleteModalProps {
  visible: boolean;
  accountName: string;
  summary: AccountDeletionSummary | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

interface DialogButtonProps {
  label: string;
  onPress: () => void;
  variant: 'secondary' | 'primary' | 'destructive';
  disabled?: boolean;
  loading?: boolean;
}

function DialogButton({
  label,
  onPress,
  variant,
  disabled = false,
  loading = false,
}: DialogButtonProps) {
  const colors = useColors();
  const backgroundColor =
    variant === 'primary'
      ? colors.primary
      : variant === 'destructive'
        ? colors.error
        : colors.surfaceMuted;
  const textColor =
    variant === 'primary'
      ? colors.onPrimary
      : variant === 'destructive'
        ? colors.onError
        : colors.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.border },
        disabled && !loading && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.buttonLabel, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function AccountDeleteModal({
  visible,
  accountName,
  summary,
  onClose,
  onConfirm,
}: AccountDeleteModalProps) {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();

  const [step, setStep] = useState<DeleteStep>('warning');
  const [confirmation, setConfirmation] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const confirmationWord = t('resetConfirmationWord');
  const isConfirmationValid = isResetConfirmationValid(confirmation, confirmationWord);
  const canDelete = isConfirmationValid && !isDeleting;

  const warningMessage =
    summary?.transactionCount === 0
      ? t('deleteAccountMessageLinked')
      : summary?.transactionCount === 1
        ? t('deleteAccountMessageOne', { name: accountName })
        : t('deleteAccountMessageMany', {
            name: accountName,
            count: summary?.transactionCount ?? 0,
          });

  const resetState = () => {
    setStep('warning');
    setConfirmation('');
    setIsDeleting(false);
  };

  const handleClose = () => {
    if (isDeleting) return;
    resetState();
    onClose();
  };

  const handleConfirm = async () => {
    if (!canDelete) return;
    setIsDeleting(true);
    try {
      await onConfirm();
      resetState();
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBackToWarning = () => {
    setStep('warning');
    setConfirmation('');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[
          styles.overlay,
          {
            backgroundColor: colors.overlay,
            paddingTop: insets.top + spacing.xxl,
            paddingBottom: insets.bottom + spacing.xxl,
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          accessible={false}
          accessibilityElementsHidden
        />

        <View style={styles.dialogWrapper} pointerEvents="box-none">
          <ScrollView
            style={styles.dialogScroll}
            contentContainerStyle={styles.dialogScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Card style={styles.dialog}>
              <View style={[styles.iconCircle, { backgroundColor: colors.errorSoft }]}>
                <TriangleAlert size={22} color={colors.errorText} strokeWidth={2.2} />
              </View>

              {step === 'warning' ? (
                <>
                  <Text style={[styles.title, { color: colors.text }]}>
                    {t('deleteAccountTitle')}
                  </Text>
                  <Text style={[styles.message, { color: colors.textLight }]}>
                    {warningMessage}
                  </Text>

                  <View style={styles.actions}>
                    <DialogButton
                      label={t('cancel')}
                      onPress={handleClose}
                      variant="secondary"
                      disabled={isDeleting}
                    />
                    <DialogButton
                      label={t('resetDataContinue')}
                      onPress={() => setStep('confirm')}
                      variant="primary"
                    />
                  </View>
                </>
              ) : (
                <>
                  <Text style={[styles.title, { color: colors.text }]}>
                    {t('deleteAccountConfirmTitle')}
                  </Text>
                  <Text style={[styles.message, { color: colors.textLight }]}>
                    {t('deleteAccountConfirmMessage', {
                      word: confirmationWord,
                      name: accountName,
                    })}
                  </Text>

                  <TextInput
                    value={confirmation}
                    onChangeText={setConfirmation}
                    placeholder={confirmationWord}
                    placeholderTextColor={colors.textLight}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    autoFocus
                    editable={!isDeleting}
                    returnKeyType="done"
                    onSubmitEditing={() => {
                      if (canDelete) void handleConfirm();
                    }}
                    accessibilityLabel={t('deleteAccountConfirmMessage', {
                      word: confirmationWord,
                      name: accountName,
                    })}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.inputBackground,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />

                  <View style={styles.actions}>
                    <DialogButton
                      label={t('goBack')}
                      onPress={handleBackToWarning}
                      variant="secondary"
                      disabled={isDeleting}
                    />
                    <DialogButton
                      label={t('deleteAccount')}
                      onPress={() => void handleConfirm()}
                      variant="destructive"
                      disabled={!canDelete}
                      loading={isDeleting}
                    />
                  </View>
                </>
              )}
            </Card>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  dialogWrapper: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
  },
  dialogScroll: {
    flexGrow: 0,
    flexShrink: 1,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  dialogScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  dialog: {
    padding: spacing.xxl,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: spacing.sm,
  },
  message: {
    fontSize: fontSize.md,
    fontWeight: '500',
    lineHeight: lineHeight.lg,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: fontSize.lg,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xxl,
  },
  button: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonPressed: {
    opacity: 0.75,
  },
  buttonLabel: {
    fontSize: fontSize.md,
    fontWeight: '800',
  },
});

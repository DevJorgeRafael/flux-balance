import React, { useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  TextInput,
} from 'react-native';
import X from 'lucide-react-native/icons/x';
import Animated, { FadeIn } from 'react-native-reanimated';
import { appAlert } from '@/components/ui/alert/appAlert';
import { AccountType } from '@/core/models/account';
import {
  fontSize,
  fontWeight,
  radius,
  spacing,
  useColors,
  useThemeMode,
} from '@/components/ui/theme';
import { Button } from '@/components/ui/atoms/Button';
import { HelpButton } from '@/components/ui/HelpButton';
import { SqliteAccountRepository } from '@/infrastructure/repositories';
import {
  calculateDailyProjection,
  calculateFixedTermMaturity,
} from '@/core/services/interest-calculator';
import { AccountProjectionPreview } from '@/components/dashboard/AccountProjectionPreview';
import { AccountTypeSelector } from '@/components/dashboard/AccountTypeSelector';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useCurrency } from '@/core/currency/useCurrency';
import { BottomSheetModal, SheetScrollView } from '@/components/ui/BottomSheetModal';
import { getCurrencyDecimals } from '@/core/constants/currencies';
import {
  MAX_ACCOUNT_NAME_LENGTH,
  MAX_AMOUNT,
  MAX_ANNUAL_RATE_PERCENT,
  MAX_TERM_MONTHS,
} from '@/core/constants/inputLimits';
import { parseAmountInput } from '@/core/utils/money';
import { validateAccountForm } from './accountFormValidation';
import {
  cancelAccountCreation,
  publishCreatedAccount,
} from './accountCreationHandoff';

interface CreateAccountModalProps {
  visible: boolean;
  onClose: () => void;
  onAccountCreated: () => void;
  blurTarget: React.RefObject<React.ComponentRef<typeof View> | null>;
}

const accountRepo = new SqliteAccountRepository();

export function CreateAccountModal({
  visible,
  onClose,
  onAccountCreated,
  blurTarget,
}: CreateAccountModalProps) {
  const colors = useColors();
  const { isDark } = useThemeMode();
  const { currency, format, locale } = useCurrency();
  const { t } = useTranslation();
  const submittingRef = useRef(false);

  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<AccountType>('CHECKING');
  const [accBalance, setAccBalance] = useState('');
  const [accTNA, setAccTNA] = useState('');
  const [accTermMonths, setAccTermMonths] = useState('3');
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);

  const resetForm = () => {
    setAccName('');
    setAccType('CHECKING');
    setAccBalance('');
    setAccTNA('');
    setAccTermMonths('3');
  };

  const handleCreate = async () => {
    if (submittingRef.current) return;

    const validation = validateAccountForm({
      name: accName,
      type: accType,
      balance: accBalance,
      annualRate: accTNA,
      termMonths: accTermMonths,
      locale,
      currency,
    });
    if (!validation.ok) {
      const params = {
        ...validation.params,
        ...(validation.maxAmount
          ? { max: format(MAX_AMOUNT, { showCurrency: false }) }
          : {}),
      };
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t(validation.errorKey, params),
        buttons: [{ text: t('accept') }],
      });
      return;
    }

    submittingRef.current = true;
    try {
      setIsCreatingAccount(true);

      const fixedDeposit =
        accType === 'FIXED_TERM'
          ? {
              principalAmount: validation.balance,
              annualRate: validation.annualRate ?? 0.4,
              termMonths: validation.termMonths,
            }
          : undefined;

      const created = await accountRepo.create({
        name: validation.name,
        type: accType,
        initialBalance: validation.balance,
        annualRate: validation.annualRate,
        initialFixedTermDeposit: fixedDeposit,
      });

      publishCreatedAccount(created);
      resetForm();
      onClose();
      onAccountCreated();
    } catch (err) {
      console.error('Error creating account:', err);
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('createAccountError'),
        buttons: [{ text: t('accept') }],
      });
    } finally {
      submittingRef.current = false;
      setIsCreatingAccount(false);
    }
  };

  const previewBalance = parseAmountInput(
    accBalance,
    locale,
    getCurrencyDecimals(currency),
    { allowZero: true }
  );
  const previewCapital = previewBalance.ok ? previewBalance.value : 0;
  const previewRateResult = parseAmountInput(accTNA, locale, 2, {
    allowZero: true,
  });
  const enteredPreviewRate = previewRateResult.ok
    ? previewRateResult.value
    : NaN;
  const previewRate = Math.min(
    MAX_ANNUAL_RATE_PERCENT,
    Math.max(
      0,
      Number.isFinite(enteredPreviewRate)
        ? enteredPreviewRate
        : accType === 'FIXED_TERM'
          ? 40
          : 0
    )
  );
  const previewMonthsValue = Number(accTermMonths);
  const previewMonths = Math.min(
    MAX_TERM_MONTHS,
    Math.max(
      1,
      Number.isInteger(previewMonthsValue) ? previewMonthsValue : 3
    )
  );
  const previewFixedMaturity =
    accType === 'FIXED_TERM'
      ? calculateFixedTermMaturity(previewCapital, previewRate, previewMonths)
      : null;
  const previewFlexibleMaturity =
    accType === 'FLEXIBLE_SAVINGS'
      ? calculateDailyProjection(previewCapital, previewRate, 365).at(-1)?.balance ?? previewCapital
      : null;

  const handleClose = () => {
    cancelAccountCreation();
    onClose();
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={handleClose}
      blurTarget={blurTarget}
      maxHeight="88%"
      bottomPaddingExtra={20}
    >
      <View style={styles.modalTopBar}>
        <Text style={[styles.modalHeading, { color: colors.text }]}>{t('newAccountTitle')}</Text>
        <Pressable
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel={t('close')}
          hitSlop={14}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <X size={22} color={colors.textLight} strokeWidth={2} />
        </Pressable>
      </View>

      <SheetScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 32 }}
      >
            <AccountTypeSelector value={accType} onChange={setAccType} />

            {/* Nombre de la Cuenta */}
            <Text style={[styles.formLabel, { color: colors.textLight, marginTop: 14 }]}>{t('accountName')}</Text>
            <TextInput
              style={[
                styles.formTextInput,
                { backgroundColor: colors.inputBackground, color: colors.text },
              ]}
              placeholder={t('accountNamePlaceholder')}
              placeholderTextColor={colors.textLight}
              value={accName}
              onChangeText={setAccName}
              maxLength={MAX_ACCOUNT_NAME_LENGTH}
            />

            {/* Saldo Inicial / Capital */}
            <Text style={[styles.formLabel, { color: colors.textLight, marginTop: 14 }]}>
              {accType === 'FIXED_TERM'
                ? t('investedCapital', { currency })
                : t('initialBalance', { currency })}
            </Text>
            <TextInput
              style={[
                styles.formTextInput,
                { backgroundColor: colors.inputBackground, color: colors.text },
              ]}
              placeholder="0.00"
              placeholderTextColor={colors.textLight}
              keyboardType="decimal-pad"
              value={accBalance}
              onChangeText={setAccBalance}
            />

            {/* Tasa Nominal Anual con fade in */}
            {(accType === 'FLEXIBLE_SAVINGS' || accType === 'FIXED_TERM') && (
              <Animated.View entering={FadeIn.duration(150)}>
                <View style={styles.formLabelRow}>
                  <Text style={[styles.formLabel, { color: colors.textLight, marginTop: 14, flex: 1 }]}>
                    {t('annualRate')}
                  </Text>
                  <HelpButton
                    title={t('helpTnaTitle')}
                    message={t('helpTnaMessage')}
                  />
                </View>
                <TextInput
                  style={[
                    styles.formTextInput,
                    { backgroundColor: colors.inputBackground, color: colors.text },
                  ]}
                  placeholder={
                    accType === 'FLEXIBLE_SAVINGS'
                      ? t('annualRateFlexiblePlaceholder')
                      : t('annualRateFixedPlaceholder')
                  }
                  placeholderTextColor={colors.textLight}
                  keyboardType="decimal-pad"
                  value={accTNA}
                  onChangeText={setAccTNA}
                />
              </Animated.View>
            )}

            {/* Plazo en Meses con fade in */}
            {accType === 'FIXED_TERM' && (
              <Animated.View entering={FadeIn.duration(150)}>
                <Text style={[styles.formLabel, { color: colors.textLight, marginTop: 14 }]}>{t('maturityTerm')}</Text>
                <View style={styles.termMonthsRow}>
                  {['1', '3', '6', '12'].map((m) => {
                    const selected = accTermMonths === m;
                    const label = `${m} ${m === '1' ? t('month') : t('months')}`;

                    return (
                      <Pressable
                        key={m}
                        style={({ pressed }) => [
                          styles.termMonthPill,
                          {
                            backgroundColor: selected
                              ? colors.primary
                              : isDark
                                ? colors.surfaceMuted
                                : colors.inputBackground,
                            borderColor: selected ? colors.primary : colors.border,
                          },
                          pressed && styles.pressed,
                        ]}
                        onPress={() => setAccTermMonths(m)}
                        accessibilityRole="button"
                        accessibilityLabel={label}
                        accessibilityState={{ selected }}
                        hitSlop={2}
                      >
                        <Text
                          style={[
                            styles.termMonthPillText,
                            { color: selected ? colors.onPrimary : colors.text },
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Animated.View>
            )}

            {(accType === 'FIXED_TERM' || accType === 'FLEXIBLE_SAVINGS') && (
              <AccountProjectionPreview
                accountType={accType}
                rate={previewRate}
                finalAmount={previewFixedMaturity ?? previewFlexibleMaturity ?? previewCapital}
              />
            )}

            <Button
              title={t('createAccount')}
              onPress={handleCreate}
              loading={isCreatingAccount}
              style={styles.submitTransactionButton}
            />
      </SheetScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  modalTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalHeading: {
    fontSize: 20,
    fontWeight: '800',
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  formLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  formTextInput: {
    minHeight: 52,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.xs,
  },
  termMonthsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  termMonthPill: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  termMonthPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitTransactionButton: {
    marginTop: 24,
  },
  pressed: {
    opacity: 0.85,
  },
});

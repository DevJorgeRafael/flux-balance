import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  findNodeHandle,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { appAlert, appConfirm } from '@/components/ui/alert/appAlert';
import { Button } from '@/components/ui/atoms/Button';
import { useColors, useInsets } from '@/components/ui/theme';
import { getCurrencyDecimals } from '@/core/constants/currencies';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { ReminderType } from '@/core/models/reminder';
import {
  clearReminderDraft,
  loadReminderDraft,
  saveReminderDraft,
} from '@/core/services/reminderDraftStorage';
import { useDashboard } from '@/context/DashboardContext';
import { useReminderNotifications } from '@/context/ReminderNotificationsProvider';
import { SqliteReminderRepository } from '@/infrastructure/repositories';
import {
  ReminderFormFields,
  type ReminderFormErrors,
  type ReminderFieldKey,
  type ReminderFormValues,
} from './ReminderFormFields';
import { ReminderScreenHeader } from './ReminderScreenHeader';
import {
  getReminderSaveError,
  hasReminderFormErrors,
  validateReminderForm,
} from './reminderFormValidation';

const reminderRepo = new SqliteReminderRepository();

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function defaultFormValues(): ReminderFormValues {
  const next = new Date(Date.now() + 60 * 60 * 1000);
  next.setMinutes(0, 0, 0);

  return {
    title: '',
    description: '',
    amount: '',
    type: 'EXPENSE',
    accountId: '',
    categoryId: '',
    recurrence: 'MONTHLY',
    startDate: `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`,
    time: `${pad(next.getHours())}:00`,
  };
}

export function ReminderForm() {
  const rawParams = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(rawParams.id) ? rawParams.id[0] : rawParams.id;
  const colors = useColors();
  const insets = useInsets();
  const { currency, format, locale } = useCurrency();
  const { t } = useTranslation();
  const { accounts, categories } = useDashboard();
  const { refreshReminderNotifications } = useReminderNotifications();

  const [values, setValues] = useState<ReminderFormValues>(defaultFormValues);
  const [errors, setErrors] = useState<ReminderFormErrors>({});
  const [hasReminder, setHasReminder] = useState(false);
  const [isArchived, setIsArchived] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const submittingRef = useRef(false);
  const draftClearedRef = useRef(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const handleFieldFocus = (
    input: React.ComponentRef<typeof TextInput> | null
  ) => {
    if (!input) return;
    const node = findNodeHandle(input);
    if (node == null) return;
    scrollRef.current
      ?.getScrollResponder()
      .scrollResponderScrollNativeHandleToKeyboard(
        node,
        footerHeight + 16,
        true
      );
  };

  useEffect(() => {
    let isCancelled = false;
    draftClearedRef.current = false;

    const load = async () => {
      try {
        const draft = await loadReminderDraft(id);
        if (isCancelled) return;

        if (id) {
          const reminder = await reminderRepo.getById(id);
          if (isCancelled) return;
          if (!reminder) {
            setNotFound(true);
            return;
          }

          setValues(
            draft ?? {
              title: reminder.title,
              description: reminder.description ?? '',
              amount:
                reminder.amount != null
                  ? format(reminder.amount, { showCurrency: false })
                  : '',
              type: reminder.type,
              accountId: reminder.accountId ?? '',
              categoryId: reminder.categoryId ?? '',
              recurrence: reminder.recurrence,
              startDate: reminder.startDate,
              time: reminder.time,
            }
          );
          setIsArchived(reminder.isArchived);
          setHasReminder(true);
        } else if (draft) {
          setValues(draft);
        }
        setErrors({});
      } catch (error) {
        console.error('Error loading reminder:', error);
        if (!isCancelled) setNotFound(true);
      } finally {
        if (!isCancelled) setIsReady(true);
      }
    };

    void load();
    return () => {
      isCancelled = true;
    };
  }, [format, id]);

  useEffect(() => {
    if (!isReady || notFound || draftClearedRef.current) return;
    void saveReminderDraft(values, id);
  }, [id, isReady, notFound, values]);

  const clearFieldError = (key: ReminderFieldKey) => {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const updateField = <K extends keyof ReminderFormValues>(
    key: K,
    value: ReminderFormValues[K]
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (key !== 'type' && key !== 'recurrence') {
      clearFieldError(key as ReminderFieldKey);
    }
  };

  const handleTypeChange = (type: ReminderType) => {
    setErrors({});
    setValues((current) => ({
      ...current,
      type,
      categoryId: categories.some(
        (category) =>
          category.id === current.categoryId && category.type === type
      )
        ? current.categoryId
        : '',
    }));
  };

  const showPermissionAlert = async () => {
    const confirmed = await appConfirm({
      title: t('reminderNotificationsDisabledTitle'),
      message: t('reminderNotificationsDisabledMessage'),
      confirmText: t('openSettings'),
      cancelText: t('notNow'),
    });
    if (confirmed) void Linking.openSettings();
  };

  const showSaveError = (error: unknown) => {
    const result = getReminderSaveError(error, t);
    if (result.field) {
      const field = result.field;
      setErrors((current) => ({ ...current, [field]: result.message }));
      return;
    }

    void appAlert({
      type: 'error',
      title: t('error'),
      message: result.message,
      buttons: [{ text: t('accept') }],
    });
  };

  const handleSave = async () => {
    if (submittingRef.current || isSaving || isArchiving) return;

    const validation = validateReminderForm(
      values,
      getCurrencyDecimals(currency),
      locale,
      format,
      t
    );
    if (hasReminderFormErrors(validation.errors)) {
      setErrors(validation.errors);
      return;
    }
    const parsedAmount = validation.amount;

    const payload = {
      title: values.title,
      type: values.type,
      description: values.description.trim() || null,
      amount: parsedAmount,
      accountId: values.accountId || null,
      categoryId: values.categoryId || null,
      recurrence: values.recurrence,
      startDate: values.startDate,
      time: values.time,
    };

    submittingRef.current = true;
    try {
      setIsSaving(true);
      const saved = hasReminder
        ? await reminderRepo.update(id!, payload)
        : await reminderRepo.create(payload);
      draftClearedRef.current = true;
      await clearReminderDraft(id).catch((error) => {
        console.error('Error clearing reminder draft:', error);
      });
      const permission = await refreshReminderNotifications(saved.id, {
        requestPermission: !hasReminder,
      });
      router.back();
      if (permission !== 'granted') {
        showPermissionAlert();
      }
    } catch (error) {
      console.error('Error saving reminder:', error);
      showSaveError(error);
    } finally {
      submittingRef.current = false;
      setIsSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!hasReminder || submittingRef.current || isSaving || isArchiving) {
      return;
    }

    submittingRef.current = true;
    try {
      setIsArchiving(true);
      await reminderRepo.update(id!, { isArchived: !isArchived });
      await refreshReminderNotifications(id);
      router.back();
    } catch (error) {
      console.error('Error archiving reminder:', error);
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('errorArchivingReminder'),
        buttons: [{ text: t('accept') }],
      });
    } finally {
      submittingRef.current = false;
      setIsArchiving(false);
    }
  };

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <ReminderScreenHeader
        title={hasReminder ? t('editReminder') : t('newReminder')}
        onBack={() => router.back()}
      />

      {notFound ? (
        <View style={styles.centered}>
          <Text style={[styles.centeredText, { color: colors.textLight }]}>
            {t('reminderNotFound')}
          </Text>
        </View>
      ) : !isReady ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <ReminderFormFields
              values={values}
              errors={errors}
              onChange={updateField}
              onTypeChange={handleTypeChange}
              accounts={accounts}
              categories={categories}
              onFieldFocus={handleFieldFocus}
            />

            {hasReminder ? (
              <View style={styles.archiveAction}>
                <Button
                  title={t(isArchived ? 'unarchiveReminder' : 'archiveReminder')}
                  onPress={handleArchive}
                  loading={isArchiving}
                  disabled={isSaving}
                  variant="outline"
                  style={styles.actionButton}
                />
              </View>
            ) : null}
          </ScrollView>

          <View
            onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
            style={[
              styles.footer,
              {
                backgroundColor: colors.background,
                paddingBottom: insets.bottom + 12,
              },
            ]}
          >
            <Button
              title={t('saveReminder')}
              onPress={handleSave}
              loading={isSaving}
              disabled={isArchiving}
              style={styles.actionButton}
            />
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  centeredText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 32,
  },
  archiveAction: {
    marginTop: 28,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  actionButton: {
    width: '100%',
  },
});

import React, { useState } from 'react';
import { router } from 'expo-router';
import {
  PreferenceSelectorScreen,
  type PreferenceOption,
} from '@/components/settings/PreferenceSelectorScreen';
import { getFeedbackMode, setFeedbackMode } from '@/components/ui/feedback/feedback';
import { useTranslation } from '@/core/i18n/useTranslation';
import {
  FEEDBACK_PREFERENCES,
  type FeedbackPreference,
} from '@/core/preferences/preferences';
import { saveFeedbackPreference } from '@/core/preferences/preferencesStorage';

export default function FeedbackSelectorScreen() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<FeedbackPreference>(() => getFeedbackMode());

  const labelFor = (preference: FeedbackPreference): string =>
    preference === 'sound'
      ? t('feedbackSound')
      : preference === 'haptics'
        ? t('feedbackHaptics')
        : preference === 'both'
          ? t('feedbackBoth')
          : t('feedbackNone');

  const options: PreferenceOption<FeedbackPreference>[] = FEEDBACK_PREFERENCES.map(
    (preference) => ({
      value: preference,
      label: labelFor(preference),
      description: preference === 'sound' ? t('feedbackSoundDescription') : undefined,
    })
  );

  const handleSelect = (preference: FeedbackPreference) => {
    setSelected(preference);
    setFeedbackMode(preference);
    void saveFeedbackPreference(preference).catch((error) => {
      console.error('Error saving feedback preference:', error);
    });
    router.back();
  };

  return (
    <PreferenceSelectorScreen
      title={t('feedbackTitle')}
      options={options}
      selectedValue={selected}
      onSelect={handleSelect}
    />
  );
}

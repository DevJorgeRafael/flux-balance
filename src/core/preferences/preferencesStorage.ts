import { getAppSetting, setAppSetting } from '@/infrastructure/database/appSettings';
import {
  DEFAULT_SCREEN_CAPTURE_PROTECTION,
  DEFAULT_SECURITY_LOCK_ENABLED,
  SCREEN_CAPTURE_PROTECTION_KEY,
  SECURITY_LOCK_PREFERENCE_KEY,
  parseScreenCaptureProtectionEnabled,
  parseSecurityLockEnabled,
  serializeSecurityLockEnabled,
} from '@/core/security/lockPreferences';
import {
  DEFAULT_FEEDBACK_PREFERENCE,
  DEFAULT_HOME_CARD_VISIBILITY,
  DEFAULT_LANGUAGE_PREFERENCE,
  DEFAULT_THEME_PREFERENCE,
  FEEDBACK_PREFERENCE_KEY,
  HOME_CARD_KEYS,
  HOME_CARD_PREFERENCE_KEYS,
  LANGUAGE_PREFERENCE_KEY,
  THEME_PREFERENCE_KEY,
  parseFeedbackPreference,
  parseHomeCardVisibility,
  parseLanguagePreference,
  parseThemePreference,
  type FeedbackPreference,
  type HomeCardKey,
  type LanguagePreference,
  type ThemePreference,
} from './preferences';

export interface StoredPreferences {
  themePreference: ThemePreference;
  languagePreference: LanguagePreference;
  feedbackPreference: FeedbackPreference;
  homeCardVisibility: Record<HomeCardKey, boolean>;
  securityLockEnabled: boolean;
  screenCaptureProtectionEnabled: boolean;
}

export const DEFAULT_PREFERENCES: StoredPreferences = {
  themePreference: DEFAULT_THEME_PREFERENCE,
  languagePreference: DEFAULT_LANGUAGE_PREFERENCE,
  feedbackPreference: DEFAULT_FEEDBACK_PREFERENCE,
  homeCardVisibility: { ...DEFAULT_HOME_CARD_VISIBILITY },
  securityLockEnabled: DEFAULT_SECURITY_LOCK_ENABLED,
  screenCaptureProtectionEnabled: DEFAULT_SCREEN_CAPTURE_PROTECTION,
};

export async function loadStoredPreferences(): Promise<StoredPreferences> {
  try {
    const savedHomeCards = await Promise.all(
      HOME_CARD_KEYS.map((key) => getAppSetting(HOME_CARD_PREFERENCE_KEYS[key]))
    );

    const [
      savedTheme,
      savedLanguage,
      savedFeedback,
      savedSecurityLock,
      savedCaptureProtection,
    ] = await Promise.all([
      getAppSetting(THEME_PREFERENCE_KEY),
      getAppSetting(LANGUAGE_PREFERENCE_KEY),
      getAppSetting(FEEDBACK_PREFERENCE_KEY),
      getAppSetting(SECURITY_LOCK_PREFERENCE_KEY),
      getAppSetting(SCREEN_CAPTURE_PROTECTION_KEY),
    ]);

    return {
      themePreference: parseThemePreference(savedTheme),
      languagePreference: parseLanguagePreference(savedLanguage),
      feedbackPreference: parseFeedbackPreference(savedFeedback),
      homeCardVisibility: Object.fromEntries(
        HOME_CARD_KEYS.map((key, index) => [
          key,
          savedHomeCards[index] == null
            ? DEFAULT_HOME_CARD_VISIBILITY[key]
            : parseHomeCardVisibility(savedHomeCards[index]),
        ])
      ) as Record<HomeCardKey, boolean>,
      securityLockEnabled: parseSecurityLockEnabled(savedSecurityLock),
      screenCaptureProtectionEnabled: parseScreenCaptureProtectionEnabled(
        savedCaptureProtection
      ),
    };
  } catch (error) {
    console.error('Error loading preferences:', error);
    return DEFAULT_PREFERENCES;
  }
}

export async function saveThemePreference(preference: ThemePreference): Promise<void> {
  await setAppSetting(THEME_PREFERENCE_KEY, preference);
}

export async function saveLanguagePreference(preference: LanguagePreference): Promise<void> {
  await setAppSetting(LANGUAGE_PREFERENCE_KEY, preference);
}

export async function saveFeedbackPreference(preference: FeedbackPreference): Promise<void> {
  await setAppSetting(FEEDBACK_PREFERENCE_KEY, preference);
}

export async function saveHomeCardPreference(
  key: HomeCardKey,
  visible: boolean
): Promise<void> {
  await setAppSetting(HOME_CARD_PREFERENCE_KEYS[key], visible ? '1' : '0');
}

export async function saveSecurityLockPreference(enabled: boolean): Promise<void> {
  await setAppSetting(
    SECURITY_LOCK_PREFERENCE_KEY,
    serializeSecurityLockEnabled(enabled)
  );
}

export async function saveScreenCaptureProtectionPreference(
  enabled: boolean
): Promise<void> {
  await setAppSetting(
    SCREEN_CAPTURE_PROTECTION_KEY,
    serializeSecurityLockEnabled(enabled)
  );
}

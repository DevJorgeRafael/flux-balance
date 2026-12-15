import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Bell from 'lucide-react-native/icons/bell';
import FileSpreadsheet from 'lucide-react-native/icons/file-spreadsheet';
import Info from 'lucide-react-native/icons/info';
import X from 'lucide-react-native/icons/x';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { Card } from '@/components/ui/Card';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { spacing, useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

interface PendingOptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  onImport: () => void;
  onCapture: () => void;
}

export function PendingOptionsSheet({
  visible,
  onClose,
  onImport,
  onCapture,
}: PendingOptionsSheetProps) {
  const colors = useColors();
  const { t } = useTranslation();
  const [showHelp, setShowHelp] = useState(false);

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      maxHeight="80%"
      bottomPaddingExtra={16}
    >
      <View style={styles.header}>
        <Text
          style={[styles.title, { color: colors.text }]}
          numberOfLines={2}
        >
          {t('pendingOptions')}
        </Text>
        <IconButton
          icon={<X size={20} color={colors.textLight} strokeWidth={2} />}
          accessibilityLabel={t('close')}
          onPress={onClose}
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Card style={styles.card}>
          <SettingsRow
            icon={FileSpreadsheet}
            label={t('importMovements')}
            showChevron
            onPress={onImport}
          />
          <SettingsRow
            icon={Bell}
            label={t('notificationCaptureTitle')}
            showChevron
            onPress={onCapture}
          />
          <SettingsRow
            icon={Info}
            label={t('pendingHowItWorks')}
            showChevron
            onPress={() => setShowHelp((current) => !current)}
          />
        </Card>

        {showHelp ? (
          <View style={styles.help}>
            <Text style={[styles.helpTitle, { color: colors.text }]}>
              {t('pendingHowItWorks')}
            </Text>
            <Text style={[styles.helpText, { color: colors.textLight }]}>
              {t('pendingHowItWorksBody')}
            </Text>
            <Text style={[styles.helpText, { color: colors.textLight }]}>
              {t('pendingInstructions')}
            </Text>
            <Text style={[styles.helpText, { color: colors.textLight }]}>
              {t('pendingBackupNote')}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 25,
  },
  card: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    overflow: 'hidden',
  },
  help: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  helpTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  helpText: {
    fontSize: 13,
    lineHeight: 19,
  },
});

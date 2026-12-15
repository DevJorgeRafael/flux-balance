import { StyleSheet } from 'react-native';

import { radius, spacing } from '@/components/ui/theme';

export const styles = StyleSheet.create({
  form: { paddingBottom: spacing.xl },
  reviewHint: { fontSize: 13, fontWeight: '700', marginBottom: spacing.sm },
  customFields: { marginBottom: spacing.sm },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  dateRow: {
    minHeight: 52,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    justifyContent: 'center',
  },
  dateText: { fontSize: 16, fontWeight: '600' },
  dateHint: { fontSize: 12, marginTop: spacing.xs },
  pickerWrap: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.card,
    borderWidth: 1,
  },
  pickerButton: { marginTop: spacing.sm },
  footer: { marginTop: spacing.lg, gap: spacing.sm },
  confirm: { alignSelf: 'stretch' },
  discardLink: { alignSelf: 'center', paddingVertical: spacing.sm },
  discardLinkText: { fontSize: 14, fontWeight: '700' },
});

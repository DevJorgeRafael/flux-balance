import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
} from 'react-native';
import CreditCard from 'lucide-react-native/icons/credit-card';
import Plus from 'lucide-react-native/icons/plus';
import Layers from 'lucide-react-native/icons/layers';
import { Account, AccountType } from '@/core/models/account';
import { fontSize, lineHeight, radius, spacing, useColors, useThemeMode } from '@/components/ui/theme';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/molecules/SectionHeading';
import { useCurrency } from '@/core/currency/useCurrency';
import { AccountCard, ACCOUNT_CARD_HEIGHT } from './AccountCard';
import { useTranslation } from '@/core/i18n/useTranslation';

interface AccountCarouselProps {
  accounts: Account[];
  totalBalance: number;
  isBalanceVisible: boolean;
  selectedFilterAccountId?: string | null;
  onSelectAccountFilter?: (id: string | null) => void;
  onOpenCreateAccountModal: () => void;
  showNewAccount?: boolean;
  showHeader?: boolean;
  showAllFilter?: boolean;
  onPressAccount?: (id: string) => void;
}

export function AccountCarousel({
  accounts,
  totalBalance,
  isBalanceVisible,
  selectedFilterAccountId = null,
  onSelectAccountFilter,
  onOpenCreateAccountModal,
  showNewAccount = true,
  showHeader = true,
  showAllFilter = true,
  onPressAccount,
}: AccountCarouselProps) {
  const colors = useColors();
  const { isDark } = useThemeMode();
  const { format } = useCurrency();
  const { t } = useTranslation();
  // Descripción corta de la card «Todas»: tipos de cuenta incluidos en el filtro,
  // con las mismas keys del selector de creación. Dato derivado, sin copy nuevo.
  const typeLabelByType = {
    CHECKING: t('checking'),
    FLEXIBLE_SAVINGS: t('flexible'),
    FIXED_TERM: t('fixedTerm'),
  } as const;
  const includedTypesLabel = (Object.keys(typeLabelByType) as AccountType[])
    .filter((type) => accounts.some((account) => account.type === type))
    .map((type) => typeLabelByType[type])
    .join(' · ');

  return (
    <>
      {showHeader && (
        <View style={styles.sectionHeaderRow}>
          <SectionHeading title={t('accounts')} count={accounts.length} color={colors.text} />

          {showNewAccount && (
            <Pressable
              style={({ pressed }) => [
                styles.addAccountHeaderBtn,
                {
                  backgroundColor: isDark ? colors.cardRaised : colors.primarySoft,
                  borderColor: isDark ? colors.border : colors.primarySoft,
                },
                pressed && styles.pressed,
              ]}
              onPress={onOpenCreateAccountModal}
              accessibilityRole="button"
              accessibilityLabel={t('newAccount')}
              hitSlop={2}
            >
              <Plus size={15} color={colors.primaryText} strokeWidth={2.5} />
              <Text style={[styles.addAccountHeaderText, { color: colors.primaryText }]}>{t('newAccount')}</Text>
            </Pressable>
          )}
        </View>
      )}

      {accounts.length === 0 ? (
        <Card style={styles.emptyContainer}>
          <View style={{ marginBottom: 12 }}>
            <CreditCard size={36} color={colors.textLight} strokeWidth={1.5} />
          </View>
          <Text style={[styles.emptyHeading, { color: colors.text }]}>{t('noAccounts')}</Text>
          <Text style={[styles.emptySubtext, { color: colors.textLight }]}>
            {t('createFirstAccount')}
          </Text>
          {showNewAccount && (
            <Pressable
              style={({ pressed }) => [
                styles.createAccountPrimaryBtn,
                { backgroundColor: colors.primary },
                pressed && styles.pressed,
              ]}
              onPress={onOpenCreateAccountModal}
              accessibilityRole="button"
              accessibilityLabel={t('createFirstAccount')}
            >
              <Plus size={18} color={colors.onPrimary} strokeWidth={2.5} />
              <Text style={[styles.createAccountPrimaryBtnText, { color: colors.onPrimary }]}>
                {t('createFirstAccount')}
              </Text>
            </Pressable>
          )}
        </Card>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalCardsScroll}
          contentContainerStyle={styles.horizontalCardsTrack}
        >
          {showAllFilter && accounts.length > 1 && (
            <Card
              variant={selectedFilterAccountId === null ? 'raised' : 'default'}
              shadowSize="sm"
              style={styles.allAccountsCard}
              onPress={() => onSelectAccountFilter?.(null)}
              accessibilityLabel={`${t('allAccounts')}, ${format(totalBalance, {
                hidden: !isBalanceVisible,
              })}`}
              accessibilityState={{ selected: selectedFilterAccountId === null }}
              >
                {/* Mismo esqueleto de 3 filas que las cards de cuenta: título junto
                    al logo pero con el estilo gris del nombre de las hermanas,
                    descripción derivada (tipos incluidos) y saldo un pelín mayor.
                    Sin pill de conteo (ya está el badge del encabezado) ni
                    «Consolidado» del hero. */}
                <View style={styles.allAccountsTitleRow}>
                  <Layers size={16} color={colors.primaryText} />
                  <Text
                    style={[styles.allAccountsTitle, { color: colors.textLight }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {t('allAccounts')}
                  </Text>
                </View>

                <Text
                  style={[styles.allAccountsDescription, { color: colors.textLight }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {includedTypesLabel}
                </Text>

                <Text
                  style={[
                    styles.allAccountsBalance,
                    {
                      color:
                        selectedFilterAccountId === null ? colors.primaryText : colors.text,
                    },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {format(totalBalance, { hidden: !isBalanceVisible })}
                </Text>
            </Card>
          )}

          {/* Tarjetas individuales de Cuentas */}
          {accounts.map((acc) => (
            <AccountCard
              key={acc.id}
              account={acc}
              isBalanceVisible={isBalanceVisible}
              isSelected={showAllFilter && selectedFilterAccountId === acc.id}
              onPress={() => {
                if (onPressAccount) {
                  onPressAccount(acc.id);
                } else {
                  onSelectAccountFilter?.(acc.id);
                }
              }}
            />
          ))}

          {/* Tarjeta para Añadir Otra Cuenta */}
          {showNewAccount && (
            <Card
              borderStyle="dashed"
              style={styles.addAccountDashedCard}
              onPress={onOpenCreateAccountModal}
              accessibilityLabel={t('newAccount')}
            >
              <View style={[styles.addAccountIconCircle, { backgroundColor: colors.primarySoft }]}>
                <Plus size={20} color={colors.primaryText} strokeWidth={2.5} />
              </View>
              <Text style={[styles.addAccountDashedTitle, { color: colors.text }]}>{t('newAccount')}</Text>
              <Text style={[styles.addAccountDashedSubtext, { color: colors.textLight }]}>
                {t('addAnother')}
              </Text>
            </Card>
          )}
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addAccountHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  addAccountHeaderText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyContainer: {
    padding: 28,
    alignItems: 'center',
    textAlign: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  emptyHeading: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtext: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  createAccountPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: radius.lg,
    marginTop: 8,
  },
  createAccountPrimaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
  horizontalCardsScroll: {
    flexGrow: 0,
    // Carrusel a sangre: cancela el margen de la hoja para que las cards se
    // recorten contra el borde de la pantalla y no contra el margen interior.
    marginHorizontal: -24,
  },
  horizontalCardsTrack: {
    // Margen de reposo: la primera y la última card alinean con el resto.
    paddingHorizontal: 24,
    // 16px verticales: aire para la sombra (offsetY 2 + blur 6) para que el
    // ScrollView no la recorte.
    paddingVertical: spacing.lg,
    gap: 14,
  },
  allAccountsCard: {
    width: 220,
    minHeight: ACCOUNT_CARD_HEIGHT,
    padding: spacing.lg,
  },
  // Fila de 28px (spacing.xxl + spacing.xs) con solo spacing.xs abajo: el aire
  // título→descripción queda igual al de descripción→saldo, y 28+4 compensa el
  // 24+8 de las hermanas, así el saldo arranca a la misma altura en todas.
  allAccountsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: spacing.xxl + spacing.xs,
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  // Mismo estilo que el nombre de las cards de cuenta (16/700, color textLight).
  allAccountsTitle: {
    flexShrink: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  allAccountsDescription: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    // Mismo lineHeight que el nombre de AccountCard: con el default, el texto de
    // 12px mide ~16px contra ~21px del nombre de 16px y el saldo sube unos px.
    lineHeight: lineHeight.md,
    marginBottom: spacing.xs,
  },
  // Un pelín mayor que el saldo de las hermanas (20px), solo en esta card: con la
  // menor separación de arriba, los dos aireados se ven iguales.
  allAccountsBalance: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  addAccountDashedCard: {
    width: 140,
    minHeight: ACCOUNT_CARD_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: 6,
  },
  addAccountIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  addAccountDashedTitle: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  addAccountDashedSubtext: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
});

import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { Account, AccountType } from '@/core/models/account';
import { fontSize, lineHeight, radius, spacing, useColors } from '@/components/ui/theme';
import { Card } from '@/components/ui/Card';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';

interface AccountCardProps {
  account: Account;
  isBalanceVisible: boolean;
  isSelected: boolean;
  onPress: () => void;
}

/** Alto común de todas las cards del carrusel de cuentas. */
export const ACCOUNT_CARD_HEIGHT = 112;

export function AccountCard({
  account,
  isBalanceVisible,
  isSelected,
  onPress,
}: AccountCardProps) {
  const colors = useColors();
  const { format } = useCurrency();
  const { t } = useTranslation();
  const getAccountTypeLabel = (type: AccountType) => {
    switch (type) {
      case 'CHECKING':
        return t('checking');
      case 'FLEXIBLE_SAVINGS':
        return t('flexible');
      case 'FIXED_TERM':
        return t('fixedTerm');
      default:
        return t('checking');
    }
  };
  const isFlexible = account.type === 'FLEXIBLE_SAVINGS';
  const isFixed = account.type === 'FIXED_TERM';
  // Badge único de rendimiento, con los mismos parámetros que la creación:
  // flexible usa su TNA; plazo fijo, el promedio ponderado por capital de sus
  // depósitos activos. Sin tasa cargada no hay badge (el slot queda reservado).
  // La selección no se anuncia acá: ya la marcan la variant `raised`, el saldo
  // en azul y `accessibilityState`.
  const fixedRate = (() => {
    if (!isFixed) return null;
    const deposits = account.fixedTermDeposits ?? [];
    const active = deposits.filter((d) => d.status === 'ACTIVE');
    const pool = active.length > 0 ? active : deposits;
    if (pool.length === 0) return account.annualRate ?? null;
    const principal = pool.reduce((sum, d) => sum + d.principalAmount, 0);
    if (principal > 0) {
      return pool.reduce((sum, d) => sum + d.annualRate * d.principalAmount, 0) / principal;
    }
    return pool[0].annualRate;
  })();
  const badgeRate = isFlexible ? account.annualRate ?? null : fixedRate;
  const rateBadgeText =
    badgeRate !== null && badgeRate > 0 ? `${(badgeRate * 100).toFixed(1)}%` : null;

  return (
    <Card
      variant={isSelected ? 'raised' : 'default'}
      shadowSize="sm"
      style={styles.card}
      onPress={onPress}
      accessibilityLabel={`${getAccountTypeLabel(account.type)}, ${account.name}, ${format(account.balance, {
        hidden: !isBalanceVisible,
      })}`}
      accessibilityState={{ selected: isSelected }}
    >
        <View style={styles.accountCardHeader}>
          <Text
            style={[styles.accountTypeHeader, { color: colors.textLight }]}
            numberOfLines={1}
          >
            {getAccountTypeLabel(account.type)}
          </Text>

          {/* Slot reservado aunque no haya badge: nombre y saldo quedan siempre a la misma altura. */}
          {rateBadgeText ? (
            <View style={[styles.tnaBadge, { backgroundColor: colors.primarySoft }]}>
              <Text
                style={[styles.tnaBadgeText, { color: colors.primaryText }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {rateBadgeText}
              </Text>
            </View>
          ) : (
            <View style={styles.badgeSlot} />
          )}
        </View>

        <Text style={[styles.accountCardTitle, { color: colors.textLight }]} numberOfLines={1}>
          {account.name}
        </Text>

        <Text
          style={[
            styles.accountCardBalance,
            { color: isSelected ? colors.primaryText : colors.text },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {format(account.balance, { hidden: !isBalanceVisible })}
        </Text>

    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 220,
    minHeight: ACCOUNT_CARD_HEIGHT,
    padding: spacing.lg,
  },
  // Alto fijo (spacing.xxl): sin badge, la fila no se achica y el resto no salta.
  accountCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: spacing.xxl,
    gap: 8,
    marginBottom: spacing.sm,
  },
  accountTypeHeader: {
    flexShrink: 1,
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  tnaBadge: {
    flexShrink: 0,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.lg,
  },
  tnaBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: '800',
  },
  badgeSlot: {
    width: 1,
    height: spacing.xxl,
  },
  accountCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    // Explícito e igual al de la descripción de «Todas»: si la fila 2 mide distinto,
    // el saldo de esa card queda unos px más arriba que el de las demás.
    lineHeight: lineHeight.md,
    marginBottom: spacing.xs,
  },
  accountCardBalance: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
});

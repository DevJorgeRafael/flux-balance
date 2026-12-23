import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import { appAlert } from '@/components/ui/alert/appAlert';
import { Button } from '@/components/ui/atoms/Button';
import { CategoryListRow } from '@/components/categories/CategoryListRow';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';
import { spacing, useColors, useInsets } from '@/components/ui/theme';
import { Card } from '@/components/ui/Card';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { Category } from '@/core/models/category';
import { parseCategoryType } from '@/core/services/category-management';
import { SqliteCategoryRepository } from '@/infrastructure/repositories';

const categoryRepo = new SqliteCategoryRepository();

export default function CategoryListScreen() {
  const rawParams = useLocalSearchParams<{ type?: string | string[] }>();
  const rawType = Array.isArray(rawParams.type) ? rawParams.type[0] : rawParams.type;
  const type = parseCategoryType(rawType);
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();

  const [categories, setCategories] = useState<Category[] | null>(null);

  const loadCategories = useCallback(async () => {
    if (!type) return;

    try {
      const result = await categoryRepo.getAll(type);
      setCategories(result);
    } catch (error) {
      console.error('Error loading categories:', error);
      setCategories((current) => current ?? []);
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('errorLoadingCategories'),
        buttons: [{ text: t('accept') }],
      });
    }
  }, [t, type]);

  useFocusEffect(
    useCallback(() => {
      void loadCategories();
    }, [loadCategories])
  );

  const title = type === 'INCOME' ? t('incomeCategories') : t('expenseCategories');

  const handleCreate = () => {
    if (!type) return;
    router.push({ pathname: '/settings/category-form', params: { type } });
  };

  const handleEdit = (category: Category) => {
    if (!type) return;
    router.push({
      pathname: '/settings/category-form',
      params: { type, id: category.id },
    });
  };

  const handleDelete = (category: Category) => {
    if (!type) return;
    router.push({
      pathname: '/settings/category-form',
      params: { type, id: category.id, action: 'delete' },
    });
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={type ? title : t('categories')} />

      {!type ? (
        <View style={styles.centered}>
          <Text style={[styles.emptyText, { color: colors.textLight }]}>
            {t('invalidCategoryType')}
          </Text>
        </View>
      ) : categories === null ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {categories.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Text style={[styles.emptyText, { color: colors.textLight }]}>
                  {t('noCategories')}
                </Text>
              </Card>
            ) : (
              categories.map((category) => (
                <CategoryListRow
                  key={category.id}
                  category={category}
                  onEdit={() => handleEdit(category)}
                  onDelete={() => handleDelete(category)}
                />
              ))
            )}
          </ScrollView>

          <View
            style={[
              styles.footer,
              { paddingBottom: insets.bottom + 16, backgroundColor: colors.background },
            ]}
          >
            <Button
              title={t('newCategory')}
              onPress={handleCreate}
              leftIcon={
                <View style={styles.buttonIcon}>
                  <Plus size={19} color={colors.onPrimary} strokeWidth={2.8} />
                </View>
              }
              style={styles.actionButton}
            />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  listContent: {
    gap: 8,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
  },
  emptyCard: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  actionButton: {
    minHeight: 56,
  },
  buttonIcon: {
    marginRight: spacing.sm,
  },
});

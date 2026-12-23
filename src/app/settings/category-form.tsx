import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import Trash from 'lucide-react-native/icons/trash';
import { appAlert } from '@/components/ui/alert/appAlert';
import { Button } from '@/components/ui/atoms/Button';
import { CategoryDeleteSheet } from '@/components/categories/CategoryDeleteSheet';
import { useCategoryDeletion } from '@/components/categories/useCategoryDeletion';
import { CategoryColorGrid } from '@/components/categories/CategoryColorGrid';
import { publishCreatedCategory, useRestoreTransactionModalOnUnmount } from '@/components/settings/categoryHandoff';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';
import { fontWeight, radius, spacing, useColors, useInsets } from '@/components/ui/theme';
import { pickUnusedPaletteColor } from '@/core/constants/categoryPalettes';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { Category } from '@/core/models/category';
import {
  normalizeCategoryName,
  parseCategoryType,
  type CategoryNameError,
  validateCategoryName,
} from '@/core/services/category-management';
import { SqliteCategoryRepository } from '@/infrastructure/repositories';

const categoryRepo = new SqliteCategoryRepository();

export default function CategoryFormScreen() {
  useRestoreTransactionModalOnUnmount();

  const rawParams = useLocalSearchParams<{
    type?: string | string[];
    id?: string | string[];
    action?: string | string[];
  }>();
  const rawType = Array.isArray(rawParams.type) ? rawParams.type[0] : rawParams.type;
  const id = Array.isArray(rawParams.id) ? rawParams.id[0] : rawParams.id;
  const action = Array.isArray(rawParams.action) ? rawParams.action[0] : rawParams.action;
  const type = parseCategoryType(rawType);

  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();

  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [isReady, setIsReady] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [showNameError, setShowNameError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const {
    showSheet: showDeleteSheet,
    usageCount: deleteUsageCount,
    isDeleting,
    requestDelete,
    confirmDelete,
    closeSheet,
  } = useCategoryDeletion({
    category,
    type: type ?? null,
    onDeleted: () => router.back(),
  });

  const autoDeleteRequested = useRef(false);

  // La papelera de la lista navega aquí con action=delete: la hoja de
  // eliminación se abre sola en cuanto la categoría está lista.
  useEffect(() => {
    if (
      action !== 'delete' ||
      !isReady ||
      !category ||
      autoDeleteRequested.current
    ) {
      return;
    }
    autoDeleteRequested.current = true;
    void requestDelete();
  }, [action, category, isReady, requestDelete]);

  useEffect(() => {
    let isCancelled = false;

    if (!type) return;

    const load = async () => {
      try {
        const result = await categoryRepo.getAll(type);
        if (isCancelled) return;

        setCategories(result);

        if (id) {
          const current = result.find((item) => item.id === id);
          if (!current) {
            setNotFound(true);
            return;
          }

          const fallbackColor = pickUnusedPaletteColor(
            type,
            new Set(
              result
                .map((item) => item.color?.toLowerCase())
                .filter((color): color is string => Boolean(color))
            )
          );
          setCategory(current);
          setName(current.name);
          setSelectedColor(current.color ?? fallbackColor);
          return;
        }

        setSelectedColor(
          pickUnusedPaletteColor(
            type,
            new Set(
              result
                .map((item) => item.color?.toLowerCase())
                .filter((color): color is string => Boolean(color))
            )
          )
        );
      } catch (error) {
        console.error('Error loading category form:', error);
        if (!isCancelled) {
          setNotFound(true);
        }
      } finally {
        if (!isCancelled) {
          setIsReady(true);
        }
      }
    };

    void load();

    return () => {
      isCancelled = true;
    };
  }, [id, type]);

  const validationError = useMemo<CategoryNameError | null>(() => {
    if (!type) return null;
    return validateCategoryName(name, categories, type, id);
  }, [categories, id, name, type]);

  const nameErrorText =
    validationError === 'required'
      ? t('categoryNameRequired')
      : validationError === 'duplicate'
        ? t('categoryNameDuplicate')
        : null;

  const handleSave = async () => {
    if (!type) return;

    const normalizedName = normalizeCategoryName(name);
    setName(normalizedName);
    setShowNameError(true);

    if (validateCategoryName(normalizedName, categories, type, id)) {
      return;
    }

    try {
      setIsSaving(true);

      if (category) {
        await categoryRepo.update(
          category.id,
          { name: normalizedName, color: selectedColor },
          type
        );
      } else {
        const created = await categoryRepo.create({
          name: normalizedName,
          type,
          color: selectedColor,
        });
        publishCreatedCategory(created);
      }

      router.back();
    } catch (error) {
      console.error('Error saving category:', error);
      if (error instanceof Error && error.message === 'CATEGORY_NAME_DUPLICATE') {
        setShowNameError(true);
      } else {
        void appAlert({
          type: 'error',
          title: t('error'),
          message: t('errorSavingCategory'),
          buttons: [{ text: t('accept') }],
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const title = category ? t('editCategory') : t('newCategory');

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={!type ? t('categories') : title} />

      {!type || notFound ? (
        <View style={styles.centered}>
          <Text style={[styles.emptyText, { color: colors.textLight }]}>
            {!type ? t('invalidCategoryType') : t('categoryNotFound')}
          </Text>
        </View>
      ) : !isReady ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + 32 },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <Text style={[styles.label, { color: colors.textLight }]}>
              {t('categoryName')}
            </Text>
            <TextInput
              value={name}
              onChangeText={(value) => {
                setName(value);
                if (showNameError) setShowNameError(false);
              }}
              onBlur={() => {
                setName((current) => normalizeCategoryName(current));
                setShowNameError(true);
              }}
              placeholder={t('categoryNamePlaceholder')}
              placeholderTextColor={colors.textLight}
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.inputBackground,
                },
              ]}
              autoCapitalize="sentences"
              autoCorrect={false}
              returnKeyType="done"
            />
            {showNameError && nameErrorText ? (
              <Text style={[styles.errorText, { color: colors.errorText }]}>
                {nameErrorText}
              </Text>
            ) : null}

            <Text style={[styles.label, styles.colorLabel, { color: colors.textLight }]}>
              {t('selectColor')}
            </Text>
            <CategoryColorGrid
              type={type}
              selectedColor={selectedColor}
              onSelect={setSelectedColor}
            />

            {category?.isDefault ? (
              <Text style={[styles.defaultHint, { color: colors.textLight }]}>
                {t('defaultCategoryHint')}
              </Text>
            ) : null}

            <Button
              title={category ? t('saveChanges') : t('createCategory')}
              onPress={() => void handleSave()}
              loading={isSaving}
              disabled={isSaving}
              leftIcon={
                <View style={styles.buttonIcon}>
                  <Check size={19} color={colors.onPrimary} strokeWidth={2.8} />
                </View>
              }
              style={styles.primaryButton}
            />

            {category ? (
              <Pressable
                onPress={() => void requestDelete()}
                disabled={isDeleting}
                accessibilityRole="button"
                accessibilityLabel={t('deleteCategory')}
                style={({ pressed }) => [
                  styles.deleteButton,
                  { backgroundColor: colors.errorSoft, opacity: isDeleting ? 0.6 : pressed ? 0.75 : 1 },
                ]}
              >
                {isDeleting ? (
                  <ActivityIndicator color={colors.errorText} />
                ) : (
                  <>
                    <Trash size={18} color={colors.errorText} strokeWidth={2.4} />
                    <Text style={[styles.deleteButtonText, { color: colors.errorText }]}>
                      {t('deleteCategory')}
                    </Text>
                  </>
                )}
              </Pressable>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {category && type ? (
        <CategoryDeleteSheet
          visible={showDeleteSheet}
          category={category}
          categories={categories}
          usageCount={deleteUsageCount}
          onClose={closeSheet}
          onConfirm={confirmDelete}
        />
      ) : null}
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
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  colorLabel: {
    marginTop: 24,
  },
  input: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
  },
  defaultHint: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  primaryButton: {
    minHeight: 56,
    marginTop: 28,
  },
  buttonIcon: {
    marginRight: spacing.sm,
  },
  deleteButton: {
    minHeight: 52,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: fontWeight.extraBold,
  },
  pressed: {
    opacity: 0.72,
  },
});

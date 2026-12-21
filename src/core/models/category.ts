export type CategoryType = 'INCOME' | 'EXPENSE';

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon?: string | null;
  color?: string | null;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface CreateCategoryDTO {
  name: string;
  type: CategoryType;
  icon?: string;
  color?: string;
}

export interface UpdateCategoryDTO {
  name?: string;
  icon?: string;
  color?: string;
}

/**
 * Qué pasa con los movimientos de la categoría al eliminarla:
 * - `uncategorize`: quedan sin categoría (comportamiento histórico).
 * - `reassign`: se mueven a otra categoría del mismo tipo.
 * - `deleteMovements`: se eliminan los movimientos completos.
 */
export type CategoryDeletionMode =
  | { kind: 'uncategorize' }
  | { kind: 'reassign'; targetCategoryId: string }
  | { kind: 'deleteMovements' };

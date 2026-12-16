import type { Migration } from '../migrationRunner';
import presets from '../../../core/capture/presets/ec.json' with { type: 'json' };

interface ColumnRow {
  name: string;
}

export const migration: Migration = {
  version: 9,
  name: 'capture_rules_synthetic',
  up: async (db) => {
    const columns = await db.getAllAsync<ColumnRow>('PRAGMA table_info(capture_rules)');
    if (!columns.some((column) => column.name === 'synthetic')) {
      await db.execAsync(
        'ALTER TABLE capture_rules ADD COLUMN synthetic INTEGER NOT NULL DEFAULT 0'
      );
    }

    for (const bank of presets.banks) {
      for (const rule of bank.rules) {
        await db.runAsync(
          `UPDATE capture_rules
           SET enabled = ?, synthetic = ?
           WHERE id = ?`,
          [bank.enabled ? 1 : 0, bank.synthetic ? 1 : 0, rule.id]
        );
      }
    }
  },
};

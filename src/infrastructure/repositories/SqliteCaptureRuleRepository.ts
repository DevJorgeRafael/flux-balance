import type { SQLiteDatabase } from 'expo-sqlite';

import type { NotificationRule } from '@/core/capture/notification-rules';
import { getDatabase } from '../database/db';

type DatabaseProvider = () => Promise<SQLiteDatabase>;

interface RuleRow {
  id: string;
  source: 'NOTIFICATION';
  bank_id: string;
  package_pattern: string;
  title_pattern: string | null;
  pattern: string;
  flags: string;
  expected_type: 'INCOME' | 'EXPENSE' | null;
  kind: string | null;
  amount_format: string;
  date_format: string;
  currency_hint: string | null;
  priority: number;
  enabled: number;
  synthetic: number;
  version: number;
}

export class SqliteCaptureRuleRepository {
  private readonly getDb: DatabaseProvider;

  constructor(getDb: DatabaseProvider = getDatabase) {
    this.getDb = getDb;
  }

  async getAll(): Promise<NotificationRule[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<RuleRow>(
      `SELECT * FROM capture_rules
       WHERE source = 'NOTIFICATION'
       ORDER BY priority DESC, bank_id, id`
    );
    return rows.map((row) => ({
      id: row.id,
      source: row.source,
      bankId: row.bank_id,
      packagePattern: row.package_pattern,
      titlePattern: row.title_pattern,
      pattern: row.pattern,
      flags: row.flags,
      expectedType: row.expected_type,
      kind: row.kind,
      amountFormat: row.amount_format,
      dateFormat: row.date_format,
      currencyHint: row.currency_hint,
      priority: row.priority,
      enabled: row.enabled === 1,
      synthetic: row.synthetic === 1,
      version: row.version,
    }));
  }
}

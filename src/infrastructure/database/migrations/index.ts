import type { Migration } from '../migrationRunner';
import { migration as baseline } from './001_baseline';
import { migration as appSettings } from './002_app_settings';
import { migration as reminders } from './003_reminders';
import { migration as budgets } from './004_budgets';
import { migration as categoryRules } from './005_category_rules';
import { migration as goals } from './006_goals';
import { migration as capture } from './007_capture';
import { migration as captureRules } from './008_capture_rules';
import { migration as captureRulesSynthetic } from './009_capture_rules_synthetic';
import { migration as pendingTransfers } from './010_pending_transfers';
import { migration as transactionRunningBalances } from './011_transaction_running_balances';
import { migration as orphanSplitsCleanup } from './012_orphan_splits_cleanup';

export const MIGRATIONS: readonly Migration[] = [
  baseline,
  appSettings,
  reminders,
  budgets,
  categoryRules,
  goals,
  capture,
  captureRules,
  captureRulesSynthetic,
  pendingTransfers,
  transactionRunningBalances,
  orphanSplitsCleanup,
];

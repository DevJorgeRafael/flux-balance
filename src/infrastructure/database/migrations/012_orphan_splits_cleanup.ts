import type { Migration } from '../migrationRunner';

/**
 * Limpia `transaction_splits` huérfanas: filas cuyo movimiento o cuenta ya
 * no existe. Son legado de versiones anteriores a la activación de
 * `foreign_keys` (o del rebuild de la baseline, que copió las filas tal
 * cual): con FK activas ningún camino actual las crea, porque todo borrado
 * de movimientos/cuentas las elimina antes o en cascada dentro de su
 * transacción. Sin FK, cada arranque las reportaba en el
 * `foreign_key_check` de `runMigrations`.
 *
 * Borrarlas no toca saldos ni residuales: los cálculos unen splits con
 * movimientos y cuentas (INNER JOIN), así que una huérfana ya era invisible
 * para ellos. Corre una sola vez, gobernada por `user_version`.
 */
const ORPHAN_SPLITS_CLEANUP = `
DELETE FROM transaction_splits
WHERE transaction_id NOT IN (SELECT id FROM transactions)
   OR account_id NOT IN (SELECT id FROM accounts);
`;

export const migration: Migration = {
  version: 12,
  name: 'orphan_splits_cleanup',
  up: async (db) => {
    await db.execAsync(ORPHAN_SPLITS_CLEANUP);
  },
};

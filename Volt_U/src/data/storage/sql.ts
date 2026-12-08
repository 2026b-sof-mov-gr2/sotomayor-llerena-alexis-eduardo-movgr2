import type { Inventory } from '../aulas.ts';
import {
  applyChanges,
  fromRecords,
  type InventoryStore,
  type Patch,
  type Table,
} from './changes.ts';

export interface SqlConnection {
  execAsync(query: string): Promise<void>;
  getFirstAsync<T>(query: string): Promise<T | null>;
  getAllAsync<T>(query: string): Promise<T[]>;
  runAsync(query: string, ...parameters: (string | number)[]): Promise<unknown>;
}
export interface SqlDatabase extends SqlConnection {
  withExclusiveTransactionAsync(
    action: (connection: SqlConnection) => Promise<void>,
  ): Promise<void>;
}

export async function createSqlStore(db: SqlDatabase): Promise<InventoryStore> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS inventory_records (
      kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL,
      PRIMARY KEY (kind,id)
    );
    CREATE TABLE IF NOT EXISTS inventory_version (id INTEGER PRIMARY KEY CHECK (id=1), revision INTEGER NOT NULL);
    INSERT OR IGNORE INTO inventory_version (id,revision) VALUES (1,0);
  `);
  async function read(connection: SqlConnection): Promise<Inventory> {
    const version = await connection.getFirstAsync<{ revision: number }>(
      'SELECT revision FROM inventory_version WHERE id=1',
    );
    if (!version) throw Error('No se pudo leer la revisión del inventario.');
    const rows = await connection.getAllAsync<{ table: Table; body: string }>(
      'SELECT kind AS "table", body FROM inventory_records ORDER BY rowid',
    );
    return fromRecords(version.revision, rows);
  }
  return {
    async read() {
      let state: Inventory | undefined;
      await db.withExclusiveTransactionAsync(async connection => {
        state = await read(connection);
      });
      return state!;
    },
    async commit(revision: number, patch: Patch[]) {
      await db.withExclusiveTransactionAsync(async connection => {
        applyChanges(await read(connection), revision, patch);
        for (const row of patch) {
          if (row.body)
            await connection.runAsync(
              'INSERT INTO inventory_records (kind,id,body) VALUES (?,?,?) ON CONFLICT(kind,id) DO UPDATE SET body=excluded.body',
              row.table,
              row.id,
              JSON.stringify(row.body),
            );
          else
            await connection.runAsync(
              'DELETE FROM inventory_records WHERE kind=? AND id=?',
              row.table,
              row.id,
            );
        }
        await connection.runAsync(
          'UPDATE inventory_version SET revision=revision+1 WHERE id=1',
        );
      });
    },
  };
}

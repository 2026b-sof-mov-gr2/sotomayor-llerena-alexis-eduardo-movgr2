import {
  blank,
  type Aula,
  type Entry,
  type Inventory,
  type Issue,
} from '../aulas.ts';

export const tables = ['points', 'issues', 'history'] as const;
export type Table = (typeof tables)[number];
export type RecordValue = Aula | Issue | Entry;
export type Patch = { table: Table; id: string; body?: RecordValue };
export interface InventoryStore {
  read(): Promise<Inventory>;
  commit(revision: number, changes: Patch[]): Promise<void>;
}
export function difference(before: Inventory, after: Inventory): Patch[] {
  const patch: Patch[] = [];
  for (const table of tables) {
    const old = new Map<string, RecordValue>(
      before[table].map(row => [row.id, row]),
    );
    for (const row of after[table]) {
      if (old.get(row.id) !== row) patch.push({ table, id: row.id, body: row });
      old.delete(row.id);
    }
    for (const id of old.keys()) patch.push({ table, id });
  }
  return patch;
}
export function checkRevision(actual: number, expected: number) {
  if (actual !== expected)
    throw Error('El inventario cambió. Vuelve a abrir la pantalla.');
}
export function applyChanges(
  before: Inventory,
  revision: number,
  patch: Patch[],
): Inventory {
  checkRevision(before.revision, revision);
  const records = {
    points: new Map<string, RecordValue>(
      before.points.map(row => [row.id, row]),
    ),
    issues: new Map<string, RecordValue>(
      before.issues.map(row => [row.id, row]),
    ),
    history: new Map<string, RecordValue>(
      before.history.map(row => [row.id, row]),
    ),
  };
  for (const change of patch) {
    if (
      !tables.includes(change.table) ||
      !change.id ||
      (change.body && change.id !== change.body.id)
    )
      throw Error('Registro de inventario inválido.');
    if (change.body) records[change.table].set(change.id, change.body);
    else records[change.table].delete(change.id);
  }
  const next: Inventory = {
    revision: revision + 1,
    points: [...records.points.values()] as Aula[],
    issues: [...records.issues.values()] as Issue[],
    history: [...records.history.values()] as Entry[],
  };
  const ports = new Map<string, string>();
  for (const point of next.points) {
    for (const port of point.ports) {
      if (port.pointId !== point.id || ports.has(port.id))
        throw Error('El conector debe pertenecer a un único punto.');
      ports.set(port.id, point.id);
    }
  }
  if (next.issues.some(issue => ports.get(issue.portId) !== issue.pointId))
    throw Error('La incidencia debe estar asociada a un conector existente.');
  return next;
}
export function fromRecords(
  revision: number,
  rows: { table: Table; body: string }[],
): Inventory {
  const state = blank();
  state.revision = revision;
  for (const row of rows) {
    if (!tables.includes(row.table))
      throw Error('Formato de inventario desconocido.');
    const value = JSON.parse(row.body) as RecordValue;
    (state[row.table] as RecordValue[]).push(value);
  }
  return state;
}

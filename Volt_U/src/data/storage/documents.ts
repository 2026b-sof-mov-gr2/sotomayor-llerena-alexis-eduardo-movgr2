import Loki from 'lokijs';
import {
  applyChanges,
  fromRecords,
  tables,
  type InventoryStore,
  type Patch,
  type Table,
} from './changes.ts';

export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
type Document = { id: string; body: string };
type Version = { id: string; revision: number };
const databaseKey = '@voltu/documents/v1';
let queue: Promise<unknown> = Promise.resolve();

export function createDocumentStore(storage: KeyValueStore): InventoryStore {
  function exclusive<T>(action: () => Promise<T>): Promise<T> {
    const result = queue.then(action);
    queue = result.catch(() => undefined);
    return result;
  }
  async function open() {
    const db = new Loki('voltu-documents', { env: 'NA', autosave: false });
    const serialized = await storage.getItem(databaseKey);
    if (serialized !== null) db.loadJSON(serialized);
    for (const name of tables) {
      if (!db.getCollection<Document>(name))
        db.addCollection<Document>(name, { unique: ['id'] });
    }
    if (!db.getCollection<Version>('version'))
      db.addCollection<Version>('version').insert({
        id: 'revision',
        revision: 0,
      });
    return db;
  }
  function state(db: Loki) {
    const revision = db
      .getCollection<Version>('version')
      .findOne({ id: 'revision' });
    if (!revision)
      throw Error('No se pudo leer la revisión de los documentos.');
    const rows: { table: Table; body: string }[] = tables.flatMap(table =>
      db
        .getCollection<Document>(table)
        .find()
        .map(row => ({ table, body: row.body })),
    );
    return fromRecords(revision.revision, rows);
  }
  return {
    read: () => exclusive(async () => state(await open())),
    commit: (revision: number, patch: Patch[]) =>
      exclusive(async () => {
        const db = await open();
        const next = applyChanges(state(db), revision, patch);
        for (const row of patch) {
          const collection = db.getCollection<Document>(row.table);
          const previous = collection.findOne({ id: row.id });
          if (!row.body) {
            if (previous) collection.remove(previous);
          } else if (previous)
            collection.update({ ...previous, body: JSON.stringify(row.body) });
          else
            collection.insert({ id: row.id, body: JSON.stringify(row.body) });
        }
        const version = db.getCollection<Version>('version');
        version.update({
          ...version.findOne({ id: 'revision' })!,
          revision: next.revision,
        });
        await storage.setItem(databaseKey, db.serialize());
      }),
  };
}

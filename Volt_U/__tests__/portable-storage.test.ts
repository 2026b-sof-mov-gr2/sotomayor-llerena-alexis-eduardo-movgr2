import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { blank, removePoint, updatePorts } from '../src/data/aulas.ts';
import { addDemo } from '../src/data/demo.ts';
import {
  difference,
  type InventoryStore,
} from '../src/data/storage/changes.ts';
import {
  createSqlStore,
  type SqlConnection,
  type SqlDatabase,
} from '../src/data/storage/sql.ts';
import { createDocumentStore } from '../src/data/storage/documents.ts';

const timestamp = '2026-12-06T12:00:00.000Z';
function demo() {
  let id = 0;
  return addDemo(blank(), timestamp, () => String(++id));
}
function sqlite() {
  const native = new DatabaseSync(':memory:');
  const connection: SqlConnection = {
    execAsync: async query => {
      native.exec(query);
    },
    getFirstAsync: async <T>(query: string) =>
      (native.prepare(query).get() as T | undefined) ?? null,
    getAllAsync: async <T>(query: string) => native.prepare(query).all() as T[],
    runAsync: async (query, ...values) => native.prepare(query).run(...values),
  };
  const db: SqlDatabase = {
    ...connection,
    async withExclusiveTransactionAsync(action) {
      native.exec('BEGIN IMMEDIATE');
      try {
        await action(connection);
        native.exec('COMMIT');
      } catch (error) {
        native.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return { native, db };
}
function keyValues() {
  const values = new Map<string, string>();
  return {
    values,
    async getItem(key: string) {
      return values.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      values.set(key, value);
    },
  };
}
async function verify(
  store: InventoryStore,
  reopen: () => Promise<InventoryStore>,
) {
  assert.deepEqual(await store.read(), blank());
  const initial = demo();
  await store.commit(0, difference(blank(), initial));
  let saved = await (await reopen()).read();
  assert.deepEqual(saved, { ...initial, revision: 1 });
  await assert.rejects(store.commit(0, []), /inventario cambió/);
  assert.equal((await store.read()).revision, 1);
  const coordinate = { latitude: -0.204543, longitude: -78.491234 };
  const changedLocation = {
    ...saved,
    points: saved.points.map((point, index) =>
      index === 0 ? { ...point, coordinates: coordinate } : point,
    ),
  };
  await store.commit(1, difference(saved, changedLocation));
  saved = await (await reopen()).read();
  assert.deepEqual(saved.points[0].coordinates, coordinate);
  const ids = saved.points.flatMap(point => point.ports).map(port => port.id);
  const maintenance = updatePorts(saved, ids, 'En mantenimiento', timestamp);
  await store.commit(2, difference(saved, maintenance));
  saved = await store.read();
  assert.ok(
    saved.points.every(point =>
      point.ports.every(port => port.status === 'En mantenimiento'),
    ),
  );
  const issue = saved.issues[0];
  const badPoint = {
    ...saved.points.find(point => point.id === issue.pointId)!,
    ports: [],
  };
  await assert.rejects(
    store.commit(3, [{ table: 'points', id: badPoint.id, body: badPoint }]),
    /conector existente/,
  );
  assert.equal((await store.read()).revision, 3);
  const removed = removePoint(saved, issue.pointId);
  await store.commit(3, difference(saved, removed));
  const final = await (await reopen()).read();
  assert.equal(final.issues.length, 0);
  assert.equal(final.points.length, 2);
}
test('SQLite conserva CRUD, relaciones y selección masiva al reabrir', async () => {
  const { native, db } = sqlite();
  try {
    await verify(await createSqlStore(db), () => createSqlStore(db));
  } finally {
    native.close();
  }
});
test('LokiJS conserva CRUD, relaciones y selección masiva al reabrir', async () => {
  const storage = keyValues();
  await verify(createDocumentStore(storage), async () =>
    createDocumentStore(storage),
  );
});
test('los inventarios SQL y documental mantienen registros independientes', async () => {
  const { native, db } = sqlite(),
    storage = keyValues();
  try {
    const sql = await createSqlStore(db),
      documents = createDocumentStore(storage),
      initial = demo();
    await sql.commit(0, difference(blank(), initial));
    assert.deepEqual(await documents.read(), blank());
    await documents.commit(
      0,
      difference(blank(), {
        ...initial,
        points: initial.points.slice(0, 1),
        issues: [],
      }),
    );
    assert.equal((await sql.read()).points.length, 3);
    assert.equal((await documents.read()).points.length, 1);
  } finally {
    native.close();
  }
});
test('un fallo de persistencia documental conserva el último lote confirmado', async () => {
  const storage = keyValues(),
    initial = demo();
  const store = createDocumentStore(storage);
  await store.commit(0, difference(blank(), initial));
  const broken = createDocumentStore({
    ...storage,
    setItem: async () => {
      throw Error('Sin espacio');
    },
  });
  await assert.rejects(
    broken.commit(1, [{ table: 'points', id: initial.points[0].id }]),
    /Sin espacio/,
  );
  assert.equal((await store.read()).points.length, 3);
  assert.equal((await store.read()).revision, 1);
});
test('dos escritores documentales con la misma revisión no se sobrescriben', async () => {
  const storage = keyValues(),
    first = createDocumentStore(storage),
    second = createDocumentStore(storage),
    initial = demo();
  const result = await Promise.allSettled([
    first.commit(0, difference(blank(), initial)),
    second.commit(0, []),
  ]);
  assert.equal(result.filter(row => row.status === 'fulfilled').length, 1);
  assert.equal((await first.read()).revision, 1);
});

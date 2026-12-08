import AsyncStorage from '@react-native-async-storage/async-storage';
import { openDatabaseAsync } from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import type { Source } from '../aulas';
import { createSqlStore } from './sql';
import { createDocumentStore } from './documents';
import type { InventoryStore } from './changes';

let sql: Promise<InventoryStore> | undefined;
function sqlStore() {
  if (!sql)
    sql = openDatabaseAsync('voltu-inventory-v1.db')
      .then(createSqlStore)
      .catch(error => {
        sql = undefined;
        throw error;
      });
  return sql;
}
const documents = createDocumentStore(AsyncStorage);
export async function inventoryStore(source: Source) {
  return source === 'SQLite' ? sqlStore() : documents;
}
export const portableEngines = [
  'Preferencias locales',
  'Preferencias SQLite',
  'Almacenamiento protegido',
] as const;
export type PortableEngine = (typeof portableEngines)[number];
const plainKey = (key: string) => '@voltu/preferences/v1/' + key;
const protectedKey = (key: string) =>
  'voltu.' +
  Array.from(key, char => char.codePointAt(0)!.toString(16)).join('-');
let preferenceDb: ReturnType<typeof openDatabaseAsync> | undefined;
function preferences() {
  if (!preferenceDb)
    preferenceDb = openDatabaseAsync('voltu-preferences-v1.db')
      .then(async db => {
        await db.execAsync(
          'CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)',
        );
        return db;
      })
      .catch(error => {
        preferenceDb = undefined;
        throw error;
      });
  return preferenceDb;
}

export async function readValue(
  engine: PortableEngine,
  key: string,
): Promise<string | null> {
  if (!key.trim()) throw Error('Ingresa la llave.');
  switch (engine) {
    case 'Preferencias locales':
      return AsyncStorage.getItem(plainKey(key));
    case 'Preferencias SQLite': {
      const row = await (
        await preferences()
      ).getFirstAsync<{ value: string }>(
        'SELECT value FROM preferences WHERE key=?',
        key,
      );
      return row?.value ?? null;
    }
    case 'Almacenamiento protegido':
      return SecureStore.getItemAsync(protectedKey(key));
  }
}
export async function writeValue(
  engine: PortableEngine,
  key: string,
  value: string,
) {
  if (!key.trim()) throw Error('Ingresa la llave.');
  switch (engine) {
    case 'Preferencias locales':
      return AsyncStorage.setItem(plainKey(key), value);
    case 'Preferencias SQLite':
      await (
        await preferences()
      ).runAsync(
        'INSERT INTO preferences (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
        key,
        value,
      );
      return;
    case 'Almacenamiento protegido':
      return SecureStore.setItemAsync(protectedKey(key), value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
  }
}

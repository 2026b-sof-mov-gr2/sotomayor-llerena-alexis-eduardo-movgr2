import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import type { Inventory, Source } from './aulas';
import { difference } from './storage/changes';
import type { PortableEngine } from './storage/portable';

const androidEngines = [
  'SharedPreferences',
  'Preferences DataStore',
  'EncryptedSharedPreferences',
] as const;
const portableEngines = [
  'Preferencias locales',
  'Preferencias SQLite',
  'Almacenamiento protegido',
] as const;
type AndroidEngine = (typeof androidEngines)[number];
export type Engine = AndroidEngine | PortableEngine;
interface AndroidStorage {
  load(source: Source): Promise<string>;
  commit(source: Source, revision: number, patch: string): Promise<void>;
  readValue(engine: AndroidEngine, key: string): Promise<string | null>;
  writeValue(engine: AndroidEngine, key: string, value: string): Promise<void>;
}
const native =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<AndroidStorage>('VoltStorage')
    : null;
export const engines: readonly Engine[] = native
  ? androidEngines
  : portableEngines;
export const sourceLabel = (source: Source) =>
  source === 'SQLite'
    ? 'SQLite'
    : native
      ? 'NoSQL · Couchbase Lite'
      : 'NoSQL · LokiJS';
export const labTitle = native
  ? 'Mecanismo Android'
  : Platform.OS === 'ios'
    ? 'Almacenamiento en iOS'
    : 'Almacenamiento local';
function isAndroid(engine: Engine): engine is AndroidEngine {
  return androidEngines.includes(engine as AndroidEngine);
}
export const labStorage = {
  async read(engine: Engine, key: string) {
    if (isAndroid(engine)) {
      if (!native)
        throw Error(
          'Este mecanismo requiere la compilación Android del taller.',
        );
      return native.readValue(engine, key);
    }
    return (await import('./storage/portable')).readValue(engine, key);
  },
  async write(engine: Engine, key: string, value: string) {
    if (isAndroid(engine)) {
      if (!native)
        throw Error(
          'Este mecanismo requiere la compilación Android del taller.',
        );
      return native.writeValue(engine, key, value);
    }
    return (await import('./storage/portable')).writeValue(engine, key, value);
  },
};
export async function load(source: Source): Promise<Inventory> {
  if (native) return JSON.parse(await native.load(source)) as Inventory;
  return (
    await (await import('./storage/portable')).inventoryStore(source)
  ).read();
}
export async function persist(
  source: Source,
  before: Inventory,
  after: Inventory,
) {
  const patch = difference(before, after);
  if (native)
    await native.commit(source, before.revision, JSON.stringify(patch));
  else
    await (
      await (await import('./storage/portable')).inventoryStore(source)
    ).commit(before.revision, patch);
  return { ...after, revision: before.revision + 1 };
}

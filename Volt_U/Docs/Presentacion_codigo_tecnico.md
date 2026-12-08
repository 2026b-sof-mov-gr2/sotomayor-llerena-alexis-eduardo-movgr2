# VoltU — fragmentos de código para la presentación

Fragmentos tomados de la implementación actual. Están acotados para que se lean en una diapositiva. Cada sección incluye la ruta del archivo y una narración sugerida.

## Diapositiva 3 — Petición REST asíncrona

**Archivo:** `src/screens/Laboratory.tsx`

```ts
const response = await fetch(endpoint + id, {
  method,
  signal: signal.signal,
  ...(method === 'PUT'
    ? {
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ id: Number(id), title, body, userId: 1 }),
      }
    : {}),
});

const payload = await response.text();
setResult(method + ' · HTTP ' + response.status + '\n' + payload);
```

**Qué explicar:** `fetch` ejecuta GET o PUT contra JSONPlaceholder. En PUT se serializa el formulario como JSON. La respuesta y el código HTTP se muestran en pantalla. JSONPlaceholder no persiste el cambio del PUT.

## Diapositiva 4 — Validación, carga y cancelación

**Archivo:** `src/screens/Laboratory.tsx`

```ts
if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 100) {
  setResult('Elige un recurso del 1 al 100.');
  return;
}

const signal = new AbortController();
controller.current = signal;
setLoading(true);
const timeout = setTimeout(() => signal.abort(), 15000);
```

**Qué explicar:** se valida el ID antes de consultar. `AbortController` permite cancelar la petición, el timeout limita la espera y `loading` bloquea los botones mientras se procesa.

## Diapositiva 5 — Repository y puente Android

**Archivo:** `src/data/repository.ts`

```ts
const native =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<AndroidStorage>('VoltStorage')
    : null;

export async function load(source: Source): Promise<Inventory> {
  if (native) return JSON.parse(await native.load(source)) as Inventory;
  return (
    await (await import('./storage/portable')).inventoryStore(source)
  ).read();
}
```

**Qué explicar:** la interfaz usa el Repository. En Android, este delega al módulo Kotlin `VoltStorage`; en iOS carga el adaptador compatible con iOS. Así se separa la lógica de pantalla de los motores de persistencia.

## Diapositiva 6 — Selección del motor local

**Archivo:** `src/data/storage/portable.ts`

```ts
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
```

**Qué explicar:** en iOS, SQLite se abre con `expo-sqlite` y la alternativa documental usa LokiJS con AsyncStorage. En Android, los motores son SQLite y Couchbase Lite.

## Diapositiva 7 — Escritura atómica en SQLite

**Archivo:** `src/data/storage/sql.ts`

```ts
async commit(revision: number, patch: Patch[]) {
  await db.withExclusiveTransactionAsync(async connection => {
    applyChanges(await read(connection), revision, patch);

    for (const row of patch) {
      if (row.body) {
        await connection.runAsync(
          'INSERT INTO inventory_records (kind,id,body) VALUES (?,?,?) ' +
            'ON CONFLICT(kind,id) DO UPDATE SET body=excluded.body',
          row.table,
          row.id,
          JSON.stringify(row.body),
        );
      } else {
        await connection.runAsync(
          'DELETE FROM inventory_records WHERE kind=? AND id=?',
          row.table,
          row.id,
        );
      }
    }
  });
}
```

**Qué explicar:** el lote se valida y escribe dentro de una transacción exclusiva. Los registros del inventario se insertan o eliminan como parte de la misma operación.

## Diapositiva 8 — Persistencia NoSQL nativa en Android

**Archivo:** `modules/volt-storage/android/src/main/java/epn/voltu/Inventory.kt`

```kotlin
"NoSQL" -> documents.inBatch<Exception> {
  val collection = documents.defaultCollection
  checkRevision(
    collection.getDocument("version")?.getInt("revision") ?: 0,
    expected
  )

  applyRows { table, id, body ->
    val key = "$table/$id"
    if (body == null) collection.getDocument(key)?.let { collection.delete(it) }
    else collection.save(MutableDocument(key, JSONObject()
      .put("body", body).toString()))
  }

  collection.save(MutableDocument("version").setInt("revision", expected + 1))
}
```

**Qué explicar:** Couchbase Lite guarda documentos por entidad. El lote verifica la revisión y actualiza los documentos y la versión dentro de `inBatch`.

## Diapositiva 9 — Mecanismos nativos para secretos

**Archivo:** `modules/volt-storage/android/src/main/java/epn/voltu/VoltStorageModule.kt`

```kotlin
private fun preferences(engine: String) = when (engine) {
  "SharedPreferences" ->
    context.getSharedPreferences("volt_plain", Context.MODE_PRIVATE)

  "EncryptedSharedPreferences" -> EncryptedSharedPreferences.create(
    context,
    "volt_encrypted",
    MasterKey.Builder(context)
      .setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
    EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
    EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
  )

  else -> error("Mecanismo desconocido")
}
```

**Qué explicar:** las opciones de Android son SharedPreferences, Preferences DataStore y EncryptedSharedPreferences. Keystore no se presenta como un mecanismo independiente; la configuración de la llave maestra forma parte del mecanismo cifrado.

## Diapositiva 10 — Recuperación por llave conocida

**Archivo:** `src/screens/Laboratory.tsx`

```ts
if (write) {
  await labStorage.write(engine, key.trim(), value);
  setResult('Valor guardado.');
} else {
  const stored = await labStorage.read(engine, key.trim());
  setResult(
    stored === null
      ? 'No existe un valor para esa llave.'
      : 'Valor recuperado · ' + stored,
  );
}
```

**Qué explicar:** la lectura necesita la llave y el mismo mecanismo elegido al guardar. La pantalla no enumera otras llaves almacenadas.

## Notas de precisión para la exposición

- La pantalla REST actual muestra el JSON de GET como respuesta; aún no rellena automáticamente los campos editables con `title` y `body`.
- El selector SQLite/NoSQL fue retirado de la pantalla **Puntos** en la versión actual. La capa de almacenamiento contempla ambos motores, pero no se debe afirmar que el switch es visible allí.
- Para mostrar SharedPreferences, Preferences DataStore y EncryptedSharedPreferences se necesita la compilación Android propia. En iPhone se muestran las implementaciones compatibles con iOS, no esas APIs Android.

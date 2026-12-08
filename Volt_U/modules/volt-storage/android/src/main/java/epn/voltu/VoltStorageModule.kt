package epn.voltu

import android.content.Context
import androidx.datastore.preferences.preferencesDataStore
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking

private val Context.labStore by preferencesDataStore("volt_lab")

class VoltStorageModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext).applicationContext
  private val inventory by lazy { Inventory(context) }

  @Suppress("DEPRECATION")
  private fun preferences(engine: String) = when (engine) {
    "SharedPreferences" -> context.getSharedPreferences("volt_plain", Context.MODE_PRIVATE)
    "EncryptedSharedPreferences" -> EncryptedSharedPreferences.create(
      context, "volt_encrypted",
      MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
      EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
      EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )
    else -> error("Mecanismo desconocido")
  }

  override fun definition() = ModuleDefinition {
    Name("VoltStorage")
    AsyncFunction("load") { source: String -> inventory.load(source) }
    AsyncFunction("commit") { source: String, revision: Int, patch: String ->
      inventory.commit(source, revision, patch)
    }
    AsyncFunction("writeValue") { engine: String, key: String, value: String ->
      require(key.isNotBlank())
      if (engine == "Preferences DataStore") {
        runBlocking { context.labStore.edit { it[stringPreferencesKey(key)] = value } }
      } else {
        check(preferences(engine).edit().putString(key, value).commit())
      }
      Unit
    }
    AsyncFunction("readValue") { engine: String, key: String ->
      require(key.isNotBlank())
      if (engine == "Preferences DataStore") {
        runBlocking { context.labStore.data.first()[stringPreferencesKey(key)] }
      } else preferences(engine).getString(key, null)
    }
  }
}

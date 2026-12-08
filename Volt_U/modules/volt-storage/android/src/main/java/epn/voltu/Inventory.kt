package epn.voltu

import android.content.Context
import com.couchbase.lite.CouchbaseLite
import com.couchbase.lite.Database
import com.couchbase.lite.MutableDocument
import com.couchbase.lite.QueryBuilder
import com.couchbase.lite.DataSource
import com.couchbase.lite.SelectResult
import com.couchbase.lite.Meta
import org.json.JSONArray
import org.json.JSONObject

private val tables = listOf("points", "issues", "history")

class Inventory(private val context: Context) {
  private val sql by lazy { SqlInventory(context) }
  private val documents by lazy { CouchbaseLite.init(context); Database("voltu_documents") }
  private fun checkRevision(actual: Int, expected: Int) =
    check(actual == expected) { "El inventario cambió. Vuelve a abrir la pantalla." }

  @Synchronized fun load(source: String): String {
    val state = JSONObject()
    tables.forEach { state.put(it, JSONArray()) }
    when (source) {
      "SQLite" -> sql.read(state)
      "NoSQL" -> {
        val collection = documents.defaultCollection
        state.put("revision", collection.getDocument("version")?.getInt("revision") ?: 0)
        QueryBuilder.select(SelectResult.expression(Meta.id)).from(DataSource.collection(collection)).execute().use { rows ->
          for (row in rows) {
            val key = requireNotNull(row.getString(0))
            if (key == "version") continue
            val group = key.substringBefore("/")
            require(group in tables)
            val doc = requireNotNull(collection.getDocument(key))
            state.getJSONArray(group).put(JSONObject(requireNotNull(doc.getDictionary("body")?.toJSON())))
          }
        }
      }
      else -> error("Origen desconocido")
    }
    return state.toString()
  }

  @Synchronized fun commit(source: String, expected: Int, json: String) {
    val changes = JSONArray(json)
    fun applyRows(write: (String, String, JSONObject?) -> Unit) {
      for (i in 0 until changes.length()) {
        val item = changes.getJSONObject(i)
        val table = item.getString("table")
        require(table in tables)
        write(table, item.getString("id"), item.optJSONObject("body"))
      }
    }
    when (source) {
      "SQLite" -> {
        val db = sql.writableDatabase
        db.beginTransaction()
        try {
          checkRevision(sql.revision(db), expected)
          applyRows { table, id, body -> sql.apply(db, table, id, body) }
          db.execSQL("UPDATE version SET revision = revision + 1")
          db.setTransactionSuccessful()
        } finally { db.endTransaction() }
      }
      "NoSQL" -> documents.inBatch<Exception> {
        val collection = documents.defaultCollection
        checkRevision(collection.getDocument("version")?.getInt("revision") ?: 0, expected)
        applyRows { table, id, body ->
          val key = "$table/$id"
          if (body == null) collection.getDocument(key)?.let { collection.delete(it) }
          else collection.save(MutableDocument(key, JSONObject().put("body", body).toString()))
        }
        collection.save(MutableDocument("version").setInt("revision", expected + 1))
      }
      else -> error("Origen desconocido")
    }
  }
}

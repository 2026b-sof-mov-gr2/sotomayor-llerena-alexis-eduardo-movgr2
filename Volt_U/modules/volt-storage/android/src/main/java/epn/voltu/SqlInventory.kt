package epn.voltu

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import org.json.JSONArray
import org.json.JSONObject

internal class SqlInventory(context: Context) : SQLiteOpenHelper(context, "voltu.db", null, 1) {
  override fun onConfigure(db: SQLiteDatabase) = db.setForeignKeyConstraintsEnabled(true)

  override fun onCreate(db: SQLiteDatabase) {
    db.execSQL("CREATE TABLE points (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL)")
    db.execSQL("""CREATE TABLE ports (id TEXT PRIMARY KEY NOT NULL, point_id TEXT NOT NULL
      REFERENCES points(id) ON DELETE CASCADE, position INTEGER NOT NULL, body TEXT NOT NULL)""")
    db.execSQL("CREATE INDEX ports_by_point ON ports(point_id, position)")
    db.execSQL("""CREATE TABLE issues (id TEXT PRIMARY KEY NOT NULL, port_id TEXT NOT NULL
      REFERENCES ports(id) ON DELETE CASCADE, body TEXT NOT NULL)""")
    db.execSQL("CREATE INDEX issues_by_port ON issues(port_id)")
    db.execSQL("CREATE TABLE history (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL)")
    db.execSQL("CREATE TABLE version (revision INTEGER NOT NULL)")
    db.execSQL("INSERT INTO version VALUES (0)")
  }

  override fun onUpgrade(db: SQLiteDatabase, old: Int, new: Int) = error("Versión no compatible")

  fun revision(db: SQLiteDatabase) = db.rawQuery("SELECT revision FROM version", null).use {
    check(it.moveToFirst())
    it.getInt(0)
  }

  fun read(state: JSONObject) {
    val db = readableDatabase
    db.beginTransactionNonExclusive()
    try {
      state.put("revision", revision(db))
      val points = mutableMapOf<String, JSONObject>()
      for (table in listOf("points", "issues", "history")) {
        db.rawQuery("SELECT body FROM $table", null).use { cursor ->
          while (cursor.moveToNext()) {
            val row = JSONObject(cursor.getString(0))
            state.getJSONArray(table).put(row)
            if (table == "points") {
              row.put("ports", JSONArray())
              points[row.getString("id")] = row
            }
          }
        }
      }
      db.rawQuery("SELECT point_id, body FROM ports ORDER BY point_id, position", null).use { cursor ->
        while (cursor.moveToNext()) {
          points.getValue(cursor.getString(0)).getJSONArray("ports").put(JSONObject(cursor.getString(1)))
        }
      }
      db.setTransactionSuccessful()
    } finally { db.endTransaction() }
  }

  private fun upsert(db: SQLiteDatabase, table: String, id: String, values: ContentValues) {
    if (db.update(table, values, "id = ?", arrayOf(id)) == 0) {
      values.put("id", id)
      db.insertOrThrow(table, null, values)
    }
  }

  fun apply(db: SQLiteDatabase, table: String, id: String, body: JSONObject?) {
    if (body == null) {
      db.delete(table, "id = ?", arrayOf(id))
      return
    }
    require(body.getString("id") == id)
    val ports = if (table == "points") body.remove("ports") as JSONArray else null
    val values = ContentValues().apply {
      put("body", body.toString())
      if (table == "issues") put("port_id", body.getString("portId"))
    }
    upsert(db, table, id, values)
    if (ports == null) return
    val obsolete = mutableSetOf<String>()
    db.rawQuery("SELECT id FROM ports WHERE point_id = ?", arrayOf(id)).use { cursor ->
      while (cursor.moveToNext()) obsolete.add(cursor.getString(0))
    }
    for (index in 0 until ports.length()) {
      val port = ports.getJSONObject(index)
      require(port.getString("pointId") == id)
      val portId = port.getString("id")
      upsert(db, "ports", portId, ContentValues().apply {
        put("point_id", id)
        put("position", index)
        put("body", port.toString())
      })
      obsolete.remove(portId)
    }
    for (portId in obsolete) db.delete("ports", "id = ?", arrayOf(portId))
  }
}

package epn.voltu

import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.UUID

@RunWith(AndroidJUnit4::class)
class InventoryTest {
  @Test fun commitsAreIsolatedAndAtomicInBothEngines() {
    val context = ApplicationProvider.getApplicationContext<android.content.Context>()
    val store = Inventory(context)
    val id = UUID.randomUUID().toString()
    val port = JSONObject().put("id", "$id-port").put("pointId", id)
    val point = JSONObject().put("id", id).put("ports", JSONArray().put(port))
    val row = JSONObject().put("table", "points").put("id", id).put("body", point)
    val add = JSONArray().put(row).toString()
    val remove = JSONObject().put("table", "points").put("id", id)
    fun snapshot(source: String) = JSONObject(store.load(source))
    fun hasPoint(state: JSONObject): Boolean {
      val points = state.getJSONArray("points")
      return (0 until points.length()).any { points.getJSONObject(it).getString("id") == id }
    }
    for ((source, other) in listOf("SQLite" to "NoSQL", "NoSQL" to "SQLite")) {
      val version = snapshot(source).getInt("revision")
      store.commit(source, version, add)
      assertFalse(hasPoint(snapshot(other)))
      assertTrue(hasPoint(JSONObject(Inventory(context).load(source))))
      val invalid = JSONObject().put("table", "invalid").put("id", id)
      val failed = runCatching { store.commit(source, version + 1, JSONArray().put(remove).put(invalid).toString()) }
      assertTrue(failed.isFailure)
      assertTrue(hasPoint(snapshot(source)))
      assertEquals(version + 1, snapshot(source).getInt("revision"))
      assertTrue(runCatching { store.commit(source, version, "[]") }.isFailure)
      store.commit(source, version + 1, JSONArray().put(remove).toString())
      assertFalse(hasPoint(snapshot(source)))
    }
  }
}

package com.example.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import org.json.JSONArray
import org.json.JSONObject

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "eko_sprint_prefs")

data class HighScoreStats(
  val bestScore: Int = 0,
  val bestDistanceMeters: Int = 0,
  val bestNaira: Int = 0,
  val bestTopSpeedKmh: Int = 0,
  val totalRuns: Int = 0,
  val isMuted: Boolean = false,
  val localRuns: List<LocalRunRecord> = emptyList(),
)

class HighScoreRepository(private val context: Context) {

  private object Keys {
    val BEST_SCORE = intPreferencesKey("best_score")
    val BEST_DISTANCE = intPreferencesKey("best_distance_meters")
    val BEST_NAIRA = intPreferencesKey("best_naira")
    val BEST_TOP_SPEED = intPreferencesKey("best_top_speed_kmh")
    val TOTAL_RUNS = intPreferencesKey("total_runs")
    val IS_MUTED = booleanPreferencesKey("is_muted")
    val LOCAL_RUNS_JSON = stringPreferencesKey("local_runs_json")
  }

  val statsFlow: Flow<HighScoreStats> =
    context.dataStore.data.map { prefs ->
      HighScoreStats(
        bestScore = prefs[Keys.BEST_SCORE] ?: 0,
        bestDistanceMeters = prefs[Keys.BEST_DISTANCE] ?: 0,
        bestNaira = prefs[Keys.BEST_NAIRA] ?: 0,
        bestTopSpeedKmh = prefs[Keys.BEST_TOP_SPEED] ?: 0,
        totalRuns = prefs[Keys.TOTAL_RUNS] ?: 0,
        isMuted = prefs[Keys.IS_MUTED] ?: false,
        localRuns = parseLocalRuns(prefs[Keys.LOCAL_RUNS_JSON]),
      )
    }

  suspend fun recordRunResult(
    distanceMeters: Int,
    score: Int,
    nairaCount: Int = 0,
    topSpeedKmh: Int,
  ): Boolean {
    var beatRecord = false
    context.dataStore.edit { prefs ->
      val currentBestScore = prefs[Keys.BEST_SCORE] ?: 0
      if (score > currentBestScore) {
        prefs[Keys.BEST_SCORE] = score
        beatRecord = true
      }
      val currentBestDist = prefs[Keys.BEST_DISTANCE] ?: 0
      if (distanceMeters > currentBestDist) {
        prefs[Keys.BEST_DISTANCE] = distanceMeters
      }
      val currentBestNaira = prefs[Keys.BEST_NAIRA] ?: 0
      if (nairaCount > currentBestNaira) {
        prefs[Keys.BEST_NAIRA] = nairaCount
      }
      val currentTopSpeed = prefs[Keys.BEST_TOP_SPEED] ?: 0
      if (topSpeedKmh > currentTopSpeed) {
        prefs[Keys.BEST_TOP_SPEED] = topSpeedKmh
      }
      val nextTotalRuns = (prefs[Keys.TOTAL_RUNS] ?: 0) + 1
      prefs[Keys.TOTAL_RUNS] = nextTotalRuns

      val existingRuns = parseLocalRuns(prefs[Keys.LOCAL_RUNS_JSON])
      val newRecord =
        LocalRunRecord(
          runNumber = nextTotalRuns,
          score = score,
          distanceMeters = distanceMeters,
          nairaCount = nairaCount,
          topSpeedKmh = topSpeedKmh,
          routeTag = computeRouteTag(distanceMeters),
          timestampMillis = System.currentTimeMillis(),
        )
      val updatedRuns =
        (existingRuns + newRecord)
          .sortedByDescending { it.score }
          .take(20)
      prefs[Keys.LOCAL_RUNS_JSON] = encodeLocalRuns(updatedRuns)
    }
    return beatRecord
  }

  suspend fun setMuted(muted: Boolean) {
    context.dataStore.edit { prefs ->
      prefs[Keys.IS_MUTED] = muted
    }
  }

  private fun parseLocalRuns(raw: String?): List<LocalRunRecord> {
    if (raw.isNullOrBlank()) return emptyList()
    return try {
      val array = JSONArray(raw)
      buildList {
        for (i in 0 until array.length()) {
          val obj = array.optJSONObject(i) ?: continue
          add(
            LocalRunRecord(
              runNumber = obj.optInt("runNumber", i + 1),
              score = obj.optInt("score", 0),
              distanceMeters = obj.optInt("distanceMeters", 0),
              nairaCount = obj.optInt("nairaCount", 0),
              topSpeedKmh = obj.optInt("topSpeedKmh", 59),
              routeTag = obj.optString("routeTag", "OSHODI").takeIf { it in VALID_ROUTE_TAGS } ?: "OSHODI",
              timestampMillis = obj.optLong("timestampMillis", 0L),
            )
          )
        }
      }.sortedByDescending { it.score }
    } catch (_: Exception) {
      emptyList()
    }
  }

  private fun encodeLocalRuns(runs: List<LocalRunRecord>): String {
    val array = JSONArray()
    for (run in runs) {
      array.put(
        JSONObject().apply {
          put("runNumber", run.runNumber)
          put("score", run.score)
          put("distanceMeters", run.distanceMeters)
          put("nairaCount", run.nairaCount)
          put("topSpeedKmh", run.topSpeedKmh)
          put("routeTag", run.routeTag)
          put("timestampMillis", run.timestampMillis)
        }
      )
    }
    return array.toString()
  }
}

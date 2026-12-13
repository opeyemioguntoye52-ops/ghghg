package com.example.data

import androidx.annotation.Keep
import com.google.firebase.Timestamp
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp

val VALID_ROUTE_TAGS = setOf("OSHODI", "3MB", "CMS", "EKO")

fun computeRouteTag(distanceMeters: Int): String =
  when {
    distanceMeters >= 3000 -> "EKO"
    distanceMeters >= 1500 -> "CMS"
    distanceMeters >= 500 -> "3MB"
    else -> "OSHODI"
  }

@Keep
@IgnoreExtraProperties
data class LeaderboardEntry(
  @DocumentId val id: String = "",
  val userId: String = "",
  val displayName: String = "",
  val bestScore: Long = 0L,
  val bestDistanceMeters: Long = 0L,
  val bestNaira: Long = 0L,
  val topSpeedKmh: Long = 0L,
  val totalRuns: Long = 0L,
  val routeTag: String = "OSHODI",
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null,
)

data class LocalRunRecord(
  val runNumber: Int,
  val score: Int,
  val distanceMeters: Int,
  val nairaCount: Int,
  val topSpeedKmh: Int,
  val routeTag: String,
  val timestampMillis: Long,
)

sealed interface LeaderboardUiState {
  data object Loading : LeaderboardUiState
  data class Success(val entries: List<LeaderboardEntry>) : LeaderboardUiState
  data class Error(val message: String) : LeaderboardUiState
}

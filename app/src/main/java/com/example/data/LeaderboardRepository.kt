package com.example.data

import android.content.Context
import com.example.R
import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.Query
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await

class LeaderboardRepository(private val db: FirebaseFirestore) {

  constructor(context: Context) : this(
    FirebaseFirestore.getInstance(
      context.applicationContext.getString(R.string.firestore_database_id)
    )
  )

  private val auth = Firebase.auth

  private fun requireUserId(): String {
    val uid = auth.currentUser?.uid
    if (uid.isNullOrBlank()) {
      throw IllegalStateException("User must be signed in with Google before accessing Firestore.")
    }
    return uid
  }

  fun observeGlobalLeaderboard(): Flow<List<LeaderboardEntry>> = flow {
    val uid = requireUserId()
    val path = "leaderboard"
    emitAll(
      db.collection(path)
        .whereGreaterThanOrEqualTo("bestScore", 0L)
        .orderBy("bestScore", Query.Direction.DESCENDING)
        .limit(50)
        .snapshots()
        .map { snapshot ->
          snapshot.toObjects(
            LeaderboardEntry::class.java,
            DocumentSnapshot.ServerTimestampBehavior.ESTIMATE,
          )
        }
        .catch { error ->
          val firestoreError =
            generateSequence(error) { it.cause }
              .filterIsInstance<FirebaseFirestoreException>()
              .firstOrNull()
          if (firestoreError == null && error is CancellationException) throw error
          val exceptionToLog = firestoreError ?: (error as? Exception)
          if (exceptionToLog != null && auth.currentUser?.uid == uid) {
            handleFirestoreError(exceptionToLog, OperationType.LIST, path)
          }
          throw error
        }
    )
  }

  suspend fun syncPersonalBest(
    displayName: String,
    bestScore: Int,
    bestDistanceMeters: Int,
    bestNaira: Int,
    topSpeedKmh: Int,
    totalRuns: Int,
  ): Result<Unit> {
    var docPath = "leaderboard/${auth.currentUser?.uid ?: "unauthenticated"}"
    return try {
      val uid = requireUserId()
      val docRef = db.collection("leaderboard").document(uid)
      docPath = docRef.path

      val sanitizedName = displayName.trim().ifBlank { "Lagos Runner" }.take(40)
      val candidateScore = bestScore.toLong().coerceIn(0L, 100_000_000L)
      val candidateDist = bestDistanceMeters.toLong().coerceIn(0L, 10_000_000L)
      val candidateNaira = bestNaira.toLong().coerceIn(0L, 10_000_000L)
      val candidateSpeed = topSpeedKmh.toLong().coerceIn(0L, 500L)
      val candidateRuns = totalRuns.toLong().coerceIn(0L, 1_000_000L)

      val existingSnap = docRef.get().await()
      if (!existingSnap.exists()) {
        val routeTag = computeRouteTag(candidateDist.toInt())
        val payload =
          mapOf(
            "userId" to uid,
            "displayName" to sanitizedName,
            "bestScore" to candidateScore,
            "bestDistanceMeters" to candidateDist,
            "bestNaira" to candidateNaira,
            "topSpeedKmh" to candidateSpeed,
            "totalRuns" to candidateRuns,
            "routeTag" to routeTag,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp(),
          )
        docRef.set(payload).await()
      } else {
        val existingData = existingSnap.data
        val existingScore = (existingData?.get("bestScore") as? Number)?.toLong() ?: 0L
        val existingDist = (existingData?.get("bestDistanceMeters") as? Number)?.toLong() ?: 0L
        val existingNaira = (existingData?.get("bestNaira") as? Number)?.toLong() ?: 0L
        val existingSpeed = (existingData?.get("topSpeedKmh") as? Number)?.toLong() ?: 0L
        val existingRuns = (existingData?.get("totalRuns") as? Number)?.toLong() ?: 0L

        val mergedScore = maxOf(existingScore, candidateScore).coerceIn(0L, 100_000_000L)
        val mergedDist = maxOf(existingDist, candidateDist).coerceIn(0L, 10_000_000L)
        val mergedNaira = maxOf(existingNaira, candidateNaira).coerceIn(0L, 10_000_000L)
        val mergedSpeed = maxOf(existingSpeed, candidateSpeed).coerceIn(0L, 500L)
        val mergedRuns = maxOf(existingRuns, candidateRuns).coerceIn(0L, 1_000_000L)
        val mergedRoute = computeRouteTag(mergedDist.toInt())

        val updateMap =
          mapOf(
            "displayName" to sanitizedName,
            "bestScore" to mergedScore,
            "bestDistanceMeters" to mergedDist,
            "bestNaira" to mergedNaira,
            "topSpeedKmh" to mergedSpeed,
            "totalRuns" to mergedRuns,
            "routeTag" to mergedRoute,
            "updatedAt" to FieldValue.serverTimestamp(),
          )
        docRef.update(updateMap).await()
      }
      Result.success(Unit)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.WRITE, docPath)
      Result.failure(e)
    }
  }
}

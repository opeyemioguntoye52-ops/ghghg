package com.example.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.HighScoreStats
import com.example.data.LeaderboardEntry
import com.example.data.LeaderboardRepository
import com.example.data.LeaderboardUiState
import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class LeaderboardViewModel(
  private val repository: LeaderboardRepository,
  val currentUserId: String,
) : ViewModel() {

  val globalLeaderboardState: StateFlow<LeaderboardUiState> =
    repository
      .observeGlobalLeaderboard()
      .map<List<LeaderboardEntry>, LeaderboardUiState> { entries ->
        LeaderboardUiState.Success(entries)
      }
      .catch { error ->
        val firestoreError =
          generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
        if (firestoreError == null && error is CancellationException) throw error
        val rootError = firestoreError ?: error
        emit(LeaderboardUiState.Error(rootError.message ?: "Unable to load global schedule board"))
      }
      .stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000L),
        initialValue = LeaderboardUiState.Loading,
      )

  private val _isSyncing = MutableStateFlow(false)
  val isSyncing: StateFlow<Boolean> = _isSyncing.asStateFlow()

  private val _syncMessage = MutableStateFlow<String?>(null)
  val syncMessage: StateFlow<String?> = _syncMessage.asStateFlow()

  fun syncPersonalBest(stats: HighScoreStats) {
    val user = Firebase.auth.currentUser
    if (user == null || user.uid != currentUserId || _isSyncing.value) return
    val name =
      user.displayName?.takeIf { it.isNotBlank() }
        ?: user.email?.substringBefore('@')?.takeIf { it.isNotBlank() }
        ?: "Lagos Runner"

    viewModelScope.launch {
      _isSyncing.value = true
      val result =
        repository.syncPersonalBest(
          displayName = name,
          bestScore = stats.bestScore,
          bestDistanceMeters = stats.bestDistanceMeters,
          bestNaira = stats.bestNaira,
          topSpeedKmh = stats.bestTopSpeedKmh,
          totalRuns = stats.totalRuns,
        )
      _isSyncing.value = false
      _syncMessage.value =
        result.fold(
          onSuccess = { "DISPATCH SYNCED TO LAGOS GRID" },
          onFailure = { err -> err.localizedMessage ?: "Sync paused — offline or denied" },
        )
    }
  }

  fun clearSyncMessage() {
    _syncMessage.value = null
  }
}

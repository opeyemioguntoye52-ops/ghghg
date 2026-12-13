package com.example.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.HighScoreRepository
import com.example.data.HighScoreStats
import com.example.data.LocalRunRecord
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class GameMode {
  IDLE,
  RUNNING,
  PAUSED,
  GAME_OVER,
}

data class EventBanner(
  val id: Long,
  val text: String,
  val kind: String,
)

data class PidginCallout(
  val id: Long,
  val text: String,
  val kind: String,
)

data class GameUiState(
  val mode: GameMode = GameMode.IDLE,
  val distanceMeters: Int = 0,
  val score: Int = 0,
  val nairaCount: Int = 0,
  val speedKmh: Int = 59,
  val multiplier: Int = 1,
  val waterSeconds: Int = 0,
  val multiplierSeconds: Int = 0,
  val okadaSeconds: Int = 0,
  val chaseSeconds: Int = 0,
  val chaserLabel: String = "",
  val bestScore: Int = 0,
  val bestDistanceMeters: Int = 0,
  val bestNaira: Int = 0,
  val bestTopSpeedKmh: Int = 0,
  val totalRuns: Int = 0,
  val localRuns: List<LocalRunRecord> = emptyList(),
  val highScoreStats: HighScoreStats = HighScoreStats(),
  val isNewRecord: Boolean = false,
  val isMuted: Boolean = false,
  val banner: EventBanner? = null,
  val pidginCallout: PidginCallout? = null,
)

class GameViewModel(application: Application) : AndroidViewModel(application) {
  private val repository = HighScoreRepository(application.applicationContext)

  private val _uiState = MutableStateFlow(GameUiState())
  val uiState: StateFlow<GameUiState> = _uiState.asStateFlow()

  private var bannerJob: Job? = null
  private var pidginJob: Job? = null

  init {
    viewModelScope.launch {
      repository.statsFlow.collect { stats ->
        _uiState.update { state ->
          state.copy(
            bestScore = stats.bestScore,
            bestDistanceMeters = stats.bestDistanceMeters,
            bestNaira = stats.bestNaira,
            bestTopSpeedKmh = stats.bestTopSpeedKmh,
            totalRuns = stats.totalRuns,
            localRuns = stats.localRuns,
            highScoreStats = stats,
            isMuted = stats.isMuted,
          )
        }
      }
    }
  }

  fun onJsStateUpdate(
    distanceMeters: Int,
    score: Int,
    nairaCount: Int,
    speedKmh: Int,
    multiplier: Int,
    waterSeconds: Int,
    multiplierSeconds: Int,
    okadaSeconds: Int,
    chaseSeconds: Int,
    chaserLabel: String,
    modeStr: String,
  ) {
    val parsedMode =
      when (modeStr) {
        "RUNNING" -> GameMode.RUNNING
        "PAUSED" -> GameMode.PAUSED
        "GAME_OVER" -> GameMode.GAME_OVER
        else -> GameMode.IDLE
      }
    _uiState.update { state ->
      val resetting =
        parsedMode == GameMode.RUNNING &&
          state.mode != GameMode.RUNNING &&
          state.mode != GameMode.PAUSED
      state.copy(
        mode = parsedMode,
        distanceMeters = distanceMeters,
        score = score,
        nairaCount = nairaCount,
        speedKmh = speedKmh,
        multiplier = multiplier,
        waterSeconds = waterSeconds,
        multiplierSeconds = multiplierSeconds,
        okadaSeconds = okadaSeconds,
        chaseSeconds = chaseSeconds,
        chaserLabel = chaserLabel,
        isNewRecord = if (resetting) false else state.isNewRecord,
        banner = if (resetting) null else state.banner,
        pidginCallout = if (resetting) null else state.pidginCallout,
      )
    }
  }

  fun onEventBanner(text: String, kind: String) {
    bannerJob?.cancel()
    val banner = EventBanner(id = System.currentTimeMillis(), text = text, kind = kind)
    _uiState.update { it.copy(banner = banner) }
    bannerJob =
      viewModelScope.launch {
        delay(1750L)
        _uiState.update { state ->
          if (state.banner?.id == banner.id) state.copy(banner = null) else state
        }
      }
  }

  fun onPidginCallout(text: String, kind: String) {
    pidginJob?.cancel()
    val callout = PidginCallout(id = System.currentTimeMillis(), text = text, kind = kind)
    _uiState.update { it.copy(pidginCallout = callout) }
    pidginJob =
      viewModelScope.launch {
        delay(1450L)
        _uiState.update { state ->
          if (state.pidginCallout?.id == callout.id) state.copy(pidginCallout = null) else state
        }
      }
  }

  fun onCrash(distanceMeters: Int, score: Int, nairaCount: Int, topSpeedKmh: Int) {
    viewModelScope.launch {
      val beatRecord =
        repository.recordRunResult(
          distanceMeters = distanceMeters,
          score = score,
          nairaCount = nairaCount,
          topSpeedKmh = topSpeedKmh,
        )
      _uiState.update { state ->
        state.copy(
          mode = GameMode.GAME_OVER,
          distanceMeters = distanceMeters,
          score = score,
          nairaCount = nairaCount,
          speedKmh = topSpeedKmh,
          isNewRecord = beatRecord,
        )
      }
    }
  }

  fun toggleMuted() {
    val nextMuted = !_uiState.value.isMuted
    _uiState.update { it.copy(isMuted = nextMuted) }
    viewModelScope.launch {
      repository.setMuted(nextMuted)
    }
  }
}

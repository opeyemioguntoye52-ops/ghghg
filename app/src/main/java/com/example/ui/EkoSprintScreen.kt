package com.example.ui

import android.annotation.SuppressLint
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.DirectionsRun
import androidx.compose.material.icons.automirrored.rounded.VolumeOff
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.DirectionsBus
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.TwoWheeler
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.focusTarget
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.R
import com.example.data.LeaderboardRepository
import com.example.ui.theme.AlertCrimson
import com.example.ui.theme.AsphaltDark
import com.example.ui.theme.DanfoYellow
import com.example.ui.theme.GoldenSunBright
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.LagosEmerald
import com.example.ui.theme.TextMuted
import com.example.ui.theme.TextPrimary
import com.example.ui.theme.TextSecondary
import com.google.firebase.Firebase
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import java.text.NumberFormat
import java.util.Locale

private val LagosBoardBlack = Color(0xFF0D1016)
private val LagosBoardSurface = Color(0xEA12151C)
private val LagosYellowBright = Color(0xFFFACC15)

private class EkoJsBridge(
  private val onState: (Int, Int, Int, Int, Int, Int, Int, Int, Int, String, String) -> Unit,
  private val onCrashCallback: (Int, Int, Int, Int) -> Unit,
  private val onBannerCallback: (String, String) -> Unit,
  private val onPidginCallback: (String, String) -> Unit,
) {
  @JavascriptInterface
  fun onGameState(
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
    mode: String,
  ) {
    onState(
      distanceMeters,
      score,
      nairaCount,
      speedKmh,
      multiplier,
      waterSeconds,
      multiplierSeconds,
      okadaSeconds,
      chaseSeconds,
      chaserLabel,
      mode,
    )
  }

  @JavascriptInterface
  fun onCrash(distanceMeters: Int, score: Int, nairaCount: Int, topSpeedKmh: Int) {
    onCrashCallback(distanceMeters, score, nairaCount, topSpeedKmh)
  }

  @JavascriptInterface
  fun onEventBanner(text: String, kind: String) {
    onBannerCallback(text, kind)
  }

  @JavascriptInterface
  fun onPidginCallout(text: String, kind: String) {
    onPidginCallback(text, kind)
  }
}

@OptIn(ExperimentalLayoutApi::class)
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun EkoSprintScreen(viewModel: GameViewModel) {
  val uiState by viewModel.uiState.collectAsStateWithLifecycle()
  val view = LocalView.current
  val lifecycleOwner = LocalLifecycleOwner.current
  val focusRequester = remember { FocusRequester() }
  var webViewRef by remember { mutableStateOf<WebView?>(null) }
  var pageLoaded by remember { mutableStateOf(false) }
  val appContext = androidx.compose.ui.platform.LocalContext.current
  val isFirebaseReady = remember(appContext) { FirebaseApp.getApps(appContext).isNotEmpty() }
  var showLeaderboard by rememberSaveable { mutableStateOf(false) }
  var signedInUser by remember(isFirebaseReady) {
    mutableStateOf(if (isFirebaseReady) Firebase.auth.currentUser else null)
  }

  DisposableEffect(isFirebaseReady) {
    if (!isFirebaseReady) {
      onDispose {}
    } else {
      val listener = FirebaseAuth.AuthStateListener { auth ->
        signedInUser = auth.currentUser
      }
      Firebase.auth.addAuthStateListener(listener)
      onDispose { Firebase.auth.removeAuthStateListener(listener) }
    }
  }

  val activeUser = signedInUser
  if (activeUser != null) {
    key(activeUser.uid) {
      val context = androidx.compose.ui.platform.LocalContext.current
      val syncViewModel: LeaderboardViewModel =
        viewModel(
          key = "sync_${activeUser.uid}",
          factory =
            viewModelFactory {
              initializer {
                LeaderboardViewModel(
                  repository = LeaderboardRepository(context),
                  currentUserId = activeUser.uid,
                )
              }
            },
        )
      LaunchedEffect(uiState.totalRuns, uiState.bestScore) {
        if (uiState.totalRuns > 0 || uiState.bestScore > 0) {
          syncViewModel.syncPersonalBest(uiState.highScoreStats)
        }
      }
    }
  }

  val numberFormatter = remember { NumberFormat.getIntegerInstance(Locale.US) }

  fun evalJs(script: String) {
    webViewRef?.post { webViewRef?.evaluateJavascript(script, null) }
  }

  LaunchedEffect(uiState.isMuted, pageLoaded) {
    if (pageLoaded) {
      evalJs("window.EkoGame && window.EkoGame.setMuted(${uiState.isMuted});")
    }
  }

  LaunchedEffect(Unit) {
    focusRequester.requestFocus()
  }

  BackHandler(enabled = uiState.mode == GameMode.RUNNING || uiState.mode == GameMode.PAUSED) {
    if (uiState.mode == GameMode.RUNNING) {
      evalJs("window.EkoGame && window.EkoGame.pause();")
    } else if (uiState.mode == GameMode.PAUSED) {
      evalJs("window.EkoGame && window.EkoGame.resume();")
    }
  }

  DisposableEffect(lifecycleOwner, webViewRef) {
    val observer = LifecycleEventObserver { _, event ->
      when (event) {
        Lifecycle.Event.ON_PAUSE -> {
          if (uiState.mode == GameMode.RUNNING) {
            evalJs("window.EkoGame && window.EkoGame.pause();")
          }
          webViewRef?.onPause()
        }
        Lifecycle.Event.ON_RESUME -> {
          webViewRef?.onResume()
        }
        else -> Unit
      }
    }
    lifecycleOwner.lifecycle.addObserver(observer)
    onDispose {
      lifecycleOwner.lifecycle.removeObserver(observer)
    }
  }

  Box(
    modifier =
      Modifier.fillMaxSize()
        .background(AsphaltDark)
        .focusRequester(focusRequester)
        .focusTarget()
        .onPreviewKeyEvent { keyEvent ->
          if (showLeaderboard || keyEvent.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
          when (keyEvent.key) {
            Key.DirectionLeft,
            Key.A -> {
              evalJs("window.EkoGame && window.EkoGame.action('left');")
              true
            }
            Key.DirectionRight,
            Key.D -> {
              evalJs("window.EkoGame && window.EkoGame.action('right');")
              true
            }
            Key.DirectionUp,
            Key.W,
            Key.Spacebar -> {
              if (uiState.mode == GameMode.IDLE || uiState.mode == GameMode.GAME_OVER) {
                evalJs("window.EkoGame && window.EkoGame.start();")
              } else {
                evalJs("window.EkoGame && window.EkoGame.action('jump');")
              }
              true
            }
            Key.DirectionDown,
            Key.S -> {
              evalJs("window.EkoGame && window.EkoGame.action('slide');")
              true
            }
            Key.Escape,
            Key.P -> {
              if (uiState.mode == GameMode.RUNNING) {
                evalJs("window.EkoGame && window.EkoGame.pause();")
              } else if (uiState.mode == GameMode.PAUSED) {
                evalJs("window.EkoGame && window.EkoGame.resume();")
              }
              true
            }
            else -> false
          }
        }
  ) {
    AndroidView(
      modifier = Modifier.fillMaxSize(),
      factory = { ctx ->
        WebView(ctx).apply {
          layoutParams =
            ViewGroup.LayoutParams(
              ViewGroup.LayoutParams.MATCH_PARENT,
              ViewGroup.LayoutParams.MATCH_PARENT,
            )
          setLayerType(View.LAYER_TYPE_HARDWARE, null)
          setBackgroundColor(android.graphics.Color.parseColor("#141821"))
          isFocusable = true
          isFocusableInTouchMode = true

          settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            mediaPlaybackRequiresUserGesture = false
            useWideViewPort = true
            loadWithOverviewMode = true
          }

          webChromeClient = WebChromeClient()
          webViewClient =
            object : WebViewClient() {
              override fun onPageFinished(view: WebView?, url: String?) {
                pageLoaded = true
              }
            }

          addJavascriptInterface(
            EkoJsBridge(
              onState = { dist, score, naira, spd, mult, water, multSec, okada, chase, chaserLbl, mode ->
                post {
                  viewModel.onJsStateUpdate(
                    dist,
                    score,
                    naira,
                    spd,
                    mult,
                    water,
                    multSec,
                    okada,
                    chase,
                    chaserLbl,
                    mode,
                  )
                }
              },
              onCrashCallback = { dist, score, naira, topSpd ->
                post {
                  view.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
                  viewModel.onCrash(dist, score, naira, topSpd)
                }
              },
              onBannerCallback = { text, kind ->
                post {
                  if (kind == "DANGER") {
                    view.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
                  } else if (kind == "CLOSE_CALL" || kind == "OKADA" || kind == "WATER") {
                    view.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
                  }
                  viewModel.onEventBanner(text, kind)
                }
              },
              onPidginCallback = { text, kind ->
                post { viewModel.onPidginCallout(text, kind) }
              },
            ),
            "EkoBridge",
          )

          loadUrl("file:///android_asset/index.html")
          webViewRef = this
        }
      },
      onRelease = { wv ->
        wv.removeJavascriptInterface("EkoBridge")
        wv.destroy()
      },
    )

    // Top Lagos-Yellow & Asphalt-Black HUD + Active Power-Up / Chaser Chips
    if (!showLeaderboard) {
      Column(
        modifier =
          Modifier.fillMaxWidth()
            .windowInsetsPadding(WindowInsets.statusBars)
            .padding(horizontal = 16.dp, vertical = 12.dp),
      ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.Top,
      ) {
        if (uiState.mode == GameMode.RUNNING || uiState.mode == GameMode.PAUSED) {
          LagosTelemetryHud(
            distanceText = "${numberFormatter.format(uiState.distanceMeters)}${stringResource(R.string.distance_unit)}",
            nairaText = "₦${numberFormatter.format(uiState.nairaCount)}",
            scoreText = numberFormatter.format(uiState.score),
            speedText = "${uiState.speedKmh} ${stringResource(R.string.speed_unit)}",
            multiplier = uiState.multiplier,
          )
        } else {
          Spacer(modifier = Modifier.width(1.dp))
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          Surface(
            shape = CircleShape,
            color = LagosBoardBlack.copy(alpha = 0.88f),
            border = BorderStroke(1.5.dp, DanfoYellow.copy(alpha = 0.7f)),
          ) {
            IconButton(
              onClick = { viewModel.toggleMuted() },
              modifier = Modifier.size(48.dp).testTag("mute_button"),
              colors = IconButtonDefaults.iconButtonColors(contentColor = LagosYellowBright),
            ) {
              Icon(
                imageVector =
                  if (uiState.isMuted) Icons.AutoMirrored.Rounded.VolumeOff
                  else Icons.AutoMirrored.Rounded.VolumeUp,
                contentDescription =
                  stringResource(
                    if (uiState.isMuted) R.string.sound_off_cd else R.string.sound_on_cd
                  ),
              )
            }
          }

          if (uiState.mode == GameMode.RUNNING) {
            Surface(
              shape = CircleShape,
              color = LagosBoardBlack.copy(alpha = 0.88f),
              border = BorderStroke(1.5.dp, DanfoYellow.copy(alpha = 0.7f)),
            ) {
              IconButton(
                onClick = { evalJs("window.EkoGame && window.EkoGame.pause();") },
                modifier = Modifier.size(48.dp).testTag("pause_button"),
                colors = IconButtonDefaults.iconButtonColors(contentColor = LagosYellowBright),
              ) {
                Icon(
                  imageVector = Icons.Rounded.Pause,
                  contentDescription = stringResource(R.string.pause_cd),
                )
              }
            }
          }
        }
      }

      if (uiState.mode == GameMode.RUNNING) {
        Spacer(modifier = Modifier.height(8.dp))
        FlowRow(
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
          if (uiState.waterSeconds > 0) {
            StatusChip(
              icon = Icons.Rounded.WaterDrop,
              label = "${stringResource(R.string.powerup_water)} ${uiState.waterSeconds}s",
              accent = Color(0xFF38BDF8),
            )
          }
          if (uiState.multiplierSeconds > 0) {
            StatusChip(
              icon = Icons.Rounded.Bolt,
              label = "${stringResource(R.string.powerup_combo)} ${uiState.multiplierSeconds}s",
              accent = LagosEmerald,
            )
          }
          if (uiState.okadaSeconds > 0) {
            StatusChip(
              icon = Icons.Rounded.TwoWheeler,
              label = "${stringResource(R.string.powerup_okada)} ${uiState.okadaSeconds}s",
              accent = LagosYellowBright,
            )
          }
          if (uiState.chaseSeconds > 0) {
            StatusChip(
              icon = Icons.Rounded.Warning,
              label = "${uiState.chaserLabel} • ${uiState.chaseSeconds}s",
              accent = AlertCrimson,
            )
          }
        }
      }
      }
    }

    // Event Banner Toast (Close Call / Power-Up / Stumble Alert)
    AnimatedVisibility(
      visible = uiState.banner != null && uiState.mode == GameMode.RUNNING,
      enter = slideInVertically { -it / 2 } + fadeIn(),
      exit = slideOutVertically { -it / 2 } + fadeOut(),
      modifier =
        Modifier.align(Alignment.TopCenter)
          .windowInsetsPadding(WindowInsets.statusBars)
          .padding(top = 112.dp, start = 24.dp, end = 24.dp),
    ) {
      uiState.banner?.let { banner ->
        val accentColor =
          when (banner.kind) {
            "CLOSE_CALL" -> LagosYellowBright
            "WATER" -> Color(0xFF38BDF8)
            "MULTIPLIER" -> LagosEmerald
            "OKADA" -> GoldenSunBright
            "DANGER" -> AlertCrimson
            else -> TextPrimary
          }
        Surface(
          shape = RoundedCornerShape(10.dp),
          color = LagosBoardBlack.copy(alpha = 0.92f),
          border = BorderStroke(1.5.dp, accentColor),
        ) {
          Text(
            text = banner.text,
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 7.dp),
            style = MaterialTheme.typography.labelLarge,
            color = accentColor,
            textAlign = TextAlign.Center,
          )
        }
      }
    }

    // Floating Nigerian Pidgin Combo Callout ("SHARP GUY!", "ODOGWU!", "NO GREE FOR ANYBODY!")
    AnimatedVisibility(
      visible = uiState.pidginCallout != null && uiState.mode == GameMode.RUNNING,
      enter =
        scaleIn(
          initialScale = 0.72f,
          animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
        ) + fadeIn(),
      exit = slideOutVertically { -it } + fadeOut(),
      modifier =
        Modifier.align(Alignment.TopCenter)
          .windowInsetsPadding(WindowInsets.statusBars)
          .padding(top = 166.dp, start = 20.dp, end = 20.dp),
    ) {
      uiState.pidginCallout?.let { callout ->
        Surface(
          shape = RoundedCornerShape(12.dp),
          color = LagosYellowBright,
          border = BorderStroke(2.dp, LagosBoardBlack),
          shadowElevation = 6.dp,
        ) {
          Text(
            text = callout.text,
            modifier = Modifier.padding(horizontal = 18.dp, vertical = 7.dp),
            style =
              MaterialTheme.typography.titleMedium.copy(
                fontWeight = FontWeight.ExtraBold,
                letterSpacing = 1.2.sp,
              ),
            color = LagosBoardBlack,
            textAlign = TextAlign.Center,
          )
        }
      }
    }

    // IDLE / Start Screen styled like a Classic Lagos Bus Destination Board
    AnimatedVisibility(
      visible = uiState.mode == GameMode.IDLE && !showLeaderboard,
      enter = fadeIn(),
      exit = fadeOut(),
      modifier = Modifier.fillMaxSize(),
    ) {
      DestinationStartOverlay(
        bestScore = uiState.bestScore,
        bestDistance = uiState.bestDistanceMeters,
        totalRuns = uiState.totalRuns,
        numberFormatter = numberFormatter,
        onStart = {
          view.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
          evalJs("window.EkoGame && window.EkoGame.start();")
        },
        onOpenLeaderboard = { showLeaderboard = true },
      )
    }

    // PAUSED Overlay
    AnimatedVisibility(
      visible = uiState.mode == GameMode.PAUSED && !showLeaderboard,
      enter = fadeIn() + scaleIn(initialScale = 0.94f),
      exit = fadeOut(),
      modifier = Modifier.fillMaxSize(),
    ) {
      PauseOverlay(
        score = uiState.score,
        distanceMeters = uiState.distanceMeters,
        numberFormatter = numberFormatter,
        onResume = { evalJs("window.EkoGame && window.EkoGame.resume();") },
        onRestart = { evalJs("window.EkoGame && window.EkoGame.restart();") },
      )
    }

    // GAME OVER Screen styled like a Classic Lagos Bus Destination Board
    AnimatedVisibility(
      visible = uiState.mode == GameMode.GAME_OVER && !showLeaderboard,
      enter = fadeIn() + scaleIn(initialScale = 0.94f),
      exit = fadeOut(),
      modifier = Modifier.fillMaxSize(),
    ) {
      DestinationGameOverOverlay(
        score = uiState.score,
        bestScore = uiState.bestScore,
        distanceMeters = uiState.distanceMeters,
        nairaCount = uiState.nairaCount,
        isNewRecord = uiState.isNewRecord,
        numberFormatter = numberFormatter,
        onRestart = {
          view.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
          evalJs("window.EkoGame && window.EkoGame.restart();")
        },
        onOpenLeaderboard = { showLeaderboard = true },
      )
    }

    AnimatedVisibility(
      visible = showLeaderboard,
      enter = fadeIn() + slideInVertically { it / 6 },
      exit = fadeOut() + slideOutVertically { it / 6 },
      modifier = Modifier.fillMaxSize(),
    ) {
      LeaderboardScreen(
        stats = uiState.highScoreStats,
        onClose = { showLeaderboard = false },
      )
    }
  }
}

@Composable
private fun DanfoHazardStripeBar(modifier: Modifier = Modifier) {
  Canvas(modifier = modifier.fillMaxWidth().height(10.dp)) {
    drawRect(color = LagosBoardBlack)
    val stripeWidth = 22.dp.toPx()
    val skew = 14.dp.toPx()
    var x = -size.height * 2
    while (x < size.width + size.height * 2) {
      val path =
        Path().apply {
          moveTo(x, 0f)
          lineTo(x + stripeWidth, 0f)
          lineTo(x + stripeWidth - skew, size.height)
          lineTo(x - skew, size.height)
          close()
        }
      drawPath(path = path, color = DanfoYellow)
      x += stripeWidth * 2f
    }
  }
}

@Composable
private fun LagosTelemetryHud(
  distanceText: String,
  nairaText: String,
  scoreText: String,
  speedText: String,
  multiplier: Int,
) {
  Surface(
    shape = RoundedCornerShape(14.dp),
    color = LagosBoardBlack.copy(alpha = 0.90f),
    border = BorderStroke(1.5.dp, if (multiplier > 1) LagosEmerald else DanfoYellow),
  ) {
    Column {
      // Iconic thin Lagos yellow top accent bar
      Box(
        modifier =
          Modifier.fillMaxWidth()
            .height(4.dp)
            .background(if (multiplier > 1) LagosEmerald else DanfoYellow)
      )
      Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Text(
            text = distanceText,
            style =
              MaterialTheme.typography.headlineMedium.copy(
                fontFamily = JetBrainsMonoFontFamily,
                fontWeight = FontWeight.ExtraBold,
                fontSize = 23.sp,
              ),
            color = LagosYellowBright,
          )
          Surface(
            shape = RoundedCornerShape(6.dp),
            color = if (multiplier > 1) LagosEmerald else Color(0xFF1F2633),
          ) {
            Text(
              text = "${multiplier}X",
              modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
              style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.ExtraBold),
              color = if (multiplier > 1) LagosBoardBlack else TextSecondary,
            )
          }
        }
        Spacer(modifier = Modifier.height(3.dp))
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Text(
            text = nairaText,
            style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
            color = LagosEmerald,
          )
          Text(text = "•", style = MaterialTheme.typography.labelSmall, color = TextMuted)
          Text(
            text = "$scoreText PTS",
            style = MaterialTheme.typography.labelSmall,
            color = TextPrimary,
          )
          Text(text = "•", style = MaterialTheme.typography.labelSmall, color = TextMuted)
          Text(
            text = speedText,
            style = MaterialTheme.typography.labelSmall,
            color = TextSecondary,
          )
        }
      }
    }
  }
}

@Composable
private fun StatusChip(
  icon: ImageVector,
  label: String,
  accent: Color,
) {
  Surface(
    shape = RoundedCornerShape(50),
    color = LagosBoardBlack.copy(alpha = 0.9f),
    border = BorderStroke(1.2.dp, accent),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
      Icon(
        imageVector = icon,
        contentDescription = null,
        tint = accent,
        modifier = Modifier.size(14.dp),
      )
      Text(
        text = label,
        style = MaterialTheme.typography.labelSmall,
        color = accent,
      )
    }
  }
}

@Composable
private fun DestinationStartOverlay(
  bestScore: Int,
  bestDistance: Int,
  totalRuns: Int,
  numberFormatter: NumberFormat,
  onStart: () -> Unit,
  onOpenLeaderboard: () -> Unit,
) {
  Box(
    modifier =
      Modifier.fillMaxSize()
        .background(
          Brush.verticalGradient(
            colors =
              listOf(
                Color(0x880B0E14),
                Color(0x200B0E14),
                Color(0xD80B0E14),
              )
          )
        )
        .windowInsetsPadding(WindowInsets.statusBars)
        .windowInsetsPadding(WindowInsets.navigationBars)
        .padding(horizontal = 20.dp, vertical = 20.dp),
  ) {
    // Top Classic Lagos Bus Destination Signboard Header
    Surface(
      modifier = Modifier.align(Alignment.TopCenter).padding(top = 42.dp).widthIn(max = 460.dp).fillMaxWidth(),
      shape = RoundedCornerShape(16.dp),
      color = LagosBoardSurface,
      border = BorderStroke(2.dp, DanfoYellow),
    ) {
      Column(horizontalAlignment = Alignment.CenterHorizontally) {
        DanfoHazardStripeBar()
        Column(
          modifier = Modifier.padding(horizontal = 18.dp, vertical = 14.dp),
          horizontalAlignment = Alignment.CenterHorizontally,
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.DirectionsBus,
              contentDescription = null,
              tint = LagosYellowBright,
              modifier = Modifier.size(18.dp),
            )
            Text(
              text = stringResource(R.string.route_code),
              style = MaterialTheme.typography.labelSmall,
              color = LagosYellowBright,
            )
          }
          Spacer(modifier = Modifier.height(6.dp))
          Text(
            text = stringResource(R.string.app_name).uppercase(),
            style = MaterialTheme.typography.displayLarge,
            color = TextPrimary,
            textAlign = TextAlign.Center,
          )
          Spacer(modifier = Modifier.height(6.dp))
          Surface(
            shape = RoundedCornerShape(6.dp),
            color = DanfoYellow,
          ) {
            Text(
              text = stringResource(R.string.destination_start),
              modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp),
              style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.ExtraBold),
              color = LagosBoardBlack,
            )
          }
          Spacer(modifier = Modifier.height(6.dp))
          Text(
            text = stringResource(R.string.subtitle_lagos_expressway),
            style = MaterialTheme.typography.labelSmall,
            color = TextSecondary,
          )
        }
        DanfoHazardStripeBar()
      }
    }

    // Bottom Boarding Controls & Records
    Column(
      modifier = Modifier.align(Alignment.BottomCenter).widthIn(max = 460.dp).fillMaxWidth(),
      horizontalAlignment = Alignment.CenterHorizontally,
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        StatBoardTile(
          label = stringResource(R.string.best_score_label),
          value = numberFormatter.format(bestScore),
          accent = LagosYellowBright,
          modifier = Modifier.weight(1f),
        )
        StatBoardTile(
          label = stringResource(R.string.best_distance_label),
          value = "${numberFormatter.format(bestDistance)}m",
          accent = TextPrimary,
          modifier = Modifier.weight(1f),
        )
        StatBoardTile(
          label = stringResource(R.string.runs_completed_label),
          value = numberFormatter.format(totalRuns),
          accent = LagosEmerald,
          modifier = Modifier.weight(1f),
        )
      }

      Spacer(modifier = Modifier.height(14.dp))

      Button(
        onClick = onStart,
        modifier = Modifier.fillMaxWidth().height(58.dp).testTag("start_run_button"),
        shape = RoundedCornerShape(14.dp),
        colors =
          ButtonDefaults.buttonColors(
            containerColor = DanfoYellow,
            contentColor = LagosBoardBlack,
          ),
      ) {
        Icon(
          imageVector = Icons.AutoMirrored.Rounded.DirectionsRun,
          contentDescription = null,
          modifier = Modifier.size(24.dp),
        )
        Spacer(modifier = Modifier.width(10.dp))
        Text(
          text = stringResource(R.string.start_run),
          style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.ExtraBold),
        )
      }

      Spacer(modifier = Modifier.height(10.dp))

      OutlinedButton(
        onClick = onOpenLeaderboard,
        modifier = Modifier.fillMaxWidth().height(50.dp).testTag("open_leaderboard_button"),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.5.dp, DanfoYellow.copy(alpha = 0.8f)),
        colors =
          ButtonDefaults.outlinedButtonColors(
            containerColor = LagosBoardBlack.copy(alpha = 0.86f),
            contentColor = LagosYellowBright,
          ),
      ) {
        Icon(
          imageVector = Icons.Rounded.EmojiEvents,
          contentDescription = null,
          modifier = Modifier.size(20.dp),
        )
        Spacer(modifier = Modifier.width(8.dp))
        Text(
          text = stringResource(R.string.leaderboard_button),
          style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
        )
      }

      Spacer(modifier = Modifier.height(10.dp))

      Surface(
        shape = RoundedCornerShape(10.dp),
        color = LagosBoardBlack.copy(alpha = 0.82f),
        border = BorderStroke(1.dp, Color(0x33FFFFFF)),
      ) {
        Column(
          modifier = Modifier.padding(horizontal = 14.dp, vertical = 9.dp),
          horizontalAlignment = Alignment.CenterHorizontally,
        ) {
          Text(
            text = stringResource(R.string.controls_hint_mobile),
            style = MaterialTheme.typography.bodyMedium,
            color = TextSecondary,
            textAlign = TextAlign.Center,
          )
          Spacer(modifier = Modifier.height(2.dp))
          Text(
            text = stringResource(R.string.controls_hint_keyboard),
            style = MaterialTheme.typography.labelSmall,
            color = TextMuted,
            textAlign = TextAlign.Center,
          )
        }
      }
    }
  }
}

@Composable
private fun PauseOverlay(
  score: Int,
  distanceMeters: Int,
  numberFormatter: NumberFormat,
  onResume: () -> Unit,
  onRestart: () -> Unit,
) {
  Box(
    modifier = Modifier.fillMaxSize().background(Color(0xB00A0D12)).padding(24.dp),
    contentAlignment = Alignment.Center,
  ) {
    Surface(
      modifier = Modifier.widthIn(max = 400.dp).fillMaxWidth(),
      shape = RoundedCornerShape(20.dp),
      color = LagosBoardBlack.copy(alpha = 0.96f),
      border = BorderStroke(2.dp, DanfoYellow),
    ) {
      Column(horizontalAlignment = Alignment.CenterHorizontally) {
        DanfoHazardStripeBar()
        Column(
          modifier = Modifier.padding(24.dp),
          horizontalAlignment = Alignment.CenterHorizontally,
        ) {
          Text(
            text = stringResource(R.string.paused_title),
            style = MaterialTheme.typography.headlineMedium,
            color = TextPrimary,
          )
          Spacer(modifier = Modifier.height(8.dp))
          Text(
            text = "${numberFormatter.format(score)} PTS • ${numberFormatter.format(distanceMeters)}m",
            style =
              MaterialTheme.typography.titleLarge.copy(fontFamily = JetBrainsMonoFontFamily),
            color = LagosYellowBright,
          )
          Spacer(modifier = Modifier.height(24.dp))
          Button(
            onClick = onResume,
            modifier = Modifier.fillMaxWidth().height(54.dp).testTag("resume_button"),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = DanfoYellow, contentColor = LagosBoardBlack),
          ) {
            Icon(imageVector = Icons.Rounded.PlayArrow, contentDescription = null)
            Spacer(modifier = Modifier.width(8.dp))
            Text(text = stringResource(R.string.resume_run), style = MaterialTheme.typography.labelLarge)
          }
          Spacer(modifier = Modifier.height(12.dp))
          OutlinedButton(
            onClick = onRestart,
            modifier = Modifier.fillMaxWidth().height(52.dp).testTag("restart_button"),
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, TextMuted.copy(alpha = 0.45f)),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
          ) {
            Icon(imageVector = Icons.Rounded.Refresh, contentDescription = null)
            Spacer(modifier = Modifier.width(8.dp))
            Text(text = stringResource(R.string.restart_run), style = MaterialTheme.typography.labelLarge)
          }
        }
      }
    }
  }
}

@Composable
private fun DestinationGameOverOverlay(
  score: Int,
  bestScore: Int,
  distanceMeters: Int,
  nairaCount: Int,
  isNewRecord: Boolean,
  numberFormatter: NumberFormat,
  onRestart: () -> Unit,
  onOpenLeaderboard: () -> Unit,
) {
  Box(
    modifier = Modifier.fillMaxSize().background(Color(0xC00A0D12)).padding(20.dp),
    contentAlignment = Alignment.Center,
  ) {
    Surface(
      modifier = Modifier.widthIn(max = 460.dp).fillMaxWidth(),
      shape = RoundedCornerShape(20.dp),
      color = LagosBoardBlack.copy(alpha = 0.97f),
      border = BorderStroke(2.dp, if (isNewRecord) LagosYellowBright else DanfoYellow),
    ) {
      Column(horizontalAlignment = Alignment.CenterHorizontally) {
        DanfoHazardStripeBar()
        Column(
          modifier = Modifier.padding(22.dp),
          horizontalAlignment = Alignment.CenterHorizontally,
        ) {
          Surface(
            shape = RoundedCornerShape(6.dp),
            color = DanfoYellow,
          ) {
            Text(
              text = stringResource(R.string.destination_gameover),
              modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp),
              style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.ExtraBold),
              color = LagosBoardBlack,
            )
          }
          Spacer(modifier = Modifier.height(10.dp))

          if (isNewRecord) {
            Surface(
              shape = RoundedCornerShape(50),
              color = DanfoYellow.copy(alpha = 0.16f),
              border = BorderStroke(1.dp, LagosYellowBright),
            ) {
              Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.EmojiEvents,
                  contentDescription = null,
                  tint = LagosYellowBright,
                  modifier = Modifier.size(16.dp),
                )
                Text(
                  text = stringResource(R.string.new_record_badge),
                  style = MaterialTheme.typography.labelSmall,
                  color = LagosYellowBright,
                )
              }
            }
            Spacer(modifier = Modifier.height(8.dp))
          }

          Text(
            text = stringResource(R.string.game_over_title),
            style = MaterialTheme.typography.headlineMedium,
            color = TextPrimary,
            textAlign = TextAlign.Center,
          )

          Spacer(modifier = Modifier.height(16.dp))

          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            StatBoardTile(
              label = stringResource(R.string.score_label),
              value = numberFormatter.format(score),
              accent = TextPrimary,
              modifier = Modifier.weight(1f),
            )
            StatBoardTile(
              label = stringResource(R.string.best_score_label),
              value = numberFormatter.format(bestScore),
              accent = LagosYellowBright,
              modifier = Modifier.weight(1f),
            )
          }

          Spacer(modifier = Modifier.height(8.dp))

          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            StatBoardTile(
              label = stringResource(R.string.distance_label),
              value = "${numberFormatter.format(distanceMeters)}m",
              accent = TextSecondary,
              modifier = Modifier.weight(1f),
            )
            StatBoardTile(
              label = stringResource(R.string.naira_label),
              value = "₦${numberFormatter.format(nairaCount)}",
              accent = LagosEmerald,
              modifier = Modifier.weight(1f),
            )
          }

          Spacer(modifier = Modifier.height(20.dp))

          Button(
            onClick = onRestart,
            modifier = Modifier.fillMaxWidth().height(56.dp).testTag("run_again_button"),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = DanfoYellow, contentColor = LagosBoardBlack),
          ) {
            Icon(imageVector = Icons.Rounded.Refresh, contentDescription = null)
            Spacer(modifier = Modifier.width(8.dp))
            Text(
              text = stringResource(R.string.restart_run),
              style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.ExtraBold),
            )
          }
          Spacer(modifier = Modifier.height(10.dp))
          OutlinedButton(
            onClick = onOpenLeaderboard,
            modifier = Modifier.fillMaxWidth().height(50.dp).testTag("gameover_leaderboard_button"),
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.5.dp, DanfoYellow.copy(alpha = 0.8f)),
            colors =
              ButtonDefaults.outlinedButtonColors(
                containerColor = Color(0xFF171B24),
                contentColor = LagosYellowBright,
              ),
          ) {
            Icon(imageVector = Icons.Rounded.EmojiEvents, contentDescription = null)
            Spacer(modifier = Modifier.width(8.dp))
            Text(
              text = stringResource(R.string.leaderboard_button),
              style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
            )
          }
        }
        DanfoHazardStripeBar()
      }
    }
  }
}

@Composable
private fun StatBoardTile(
  label: String,
  value: String,
  accent: Color,
  modifier: Modifier = Modifier,
) {
  Surface(
    modifier = modifier,
    shape = RoundedCornerShape(12.dp),
    color = Color(0xFF171B24),
    border = BorderStroke(1.dp, DanfoYellow.copy(alpha = 0.28f)),
  ) {
    Column(
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 11.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
    ) {
      Text(
        text = label,
        style = MaterialTheme.typography.labelSmall,
        color = TextMuted,
      )
      Spacer(modifier = Modifier.height(4.dp))
      Text(
        text = value,
        style =
          MaterialTheme.typography.titleLarge.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.Bold,
          ),
        color = accent,
      )
    }
  }
}

package com.example.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.CloudDone
import androidx.compose.material.icons.rounded.CloudSync
import androidx.compose.material.icons.rounded.DirectionsBus
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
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
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.credentials.CredentialManager
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.R
import com.example.auth.LagosGoogleSignInButton
import com.example.auth.attemptAutoSignIn
import com.example.auth.signOut
import com.example.data.HighScoreStats
import com.example.data.LeaderboardEntry
import com.example.data.LeaderboardRepository
import com.example.data.LeaderboardUiState
import com.example.data.LocalRunRecord
import com.example.ui.theme.AlertCrimson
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
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val BoardBg = Color(0xFF0A0D13)
private val BoardPanel = Color(0xFF121721)
private val BoardSlotDark = Color(0xFF171D2A)
private val BoardSlotAlt = Color(0xFF141925)
private val BoardYellowBright = Color(0xFFFACC15)

enum class ScheduleBoardTab {
  LOCAL,
  GLOBAL,
}

@Composable
fun LeaderboardScreen(
  stats: HighScoreStats,
  onClose: () -> Unit,
) {
  BackHandler(onBack = onClose)

  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val credentialManager = remember(context) { CredentialManager.create(context) }
  val numberFormatter = remember { NumberFormat.getIntegerInstance(Locale.US) }
  val timeFormatter = remember { SimpleDateFormat("MMM dd • HH:mm", Locale.US) }

  val isFirebaseReady = remember(context) { FirebaseApp.getApps(context).isNotEmpty() }
  var selectedTab by rememberSaveable { mutableStateOf(ScheduleBoardTab.LOCAL) }
  var currentUser by remember(isFirebaseReady) {
    mutableStateOf(if (isFirebaseReady) Firebase.auth.currentUser else null)
  }
  var authError by remember { mutableStateOf<String?>(null) }
  var attemptedSilentSignIn by rememberSaveable { mutableStateOf(false) }

  DisposableEffect(isFirebaseReady) {
    if (!isFirebaseReady) {
      onDispose {}
    } else {
      val listener = FirebaseAuth.AuthStateListener { auth ->
        currentUser = auth.currentUser
      }
      Firebase.auth.addAuthStateListener(listener)
      onDispose { Firebase.auth.removeAuthStateListener(listener) }
    }
  }

  LaunchedEffect(selectedTab, currentUser, isFirebaseReady) {
    if (
      isFirebaseReady &&
        selectedTab == ScheduleBoardTab.GLOBAL &&
        currentUser == null &&
        !attemptedSilentSignIn
    ) {
      attemptedSilentSignIn = true
      attemptAutoSignIn(
        context = context,
        credentialManager = credentialManager,
        onAuthSuccess = {
          authError = null
          currentUser = Firebase.auth.currentUser
        },
        onUnauthenticated = {
          // User stays on the interactive Google Sign-In boarding card
        },
        scope = scope,
      )
    }
  }

  Box(
    modifier =
      Modifier.fillMaxSize()
        .background(BoardBg)
        .windowInsetsPadding(WindowInsets.statusBars)
        .windowInsetsPadding(WindowInsets.navigationBars),
  ) {
    Column(
      modifier =
        Modifier.align(Alignment.TopCenter)
          .widthIn(max = 680.dp)
          .fillMaxSize()
          .padding(horizontal = 16.dp, vertical = 12.dp),
    ) {
      // LAMATA / Lagos State Transport Terminal Board Header
      Surface(
        shape = RoundedCornerShape(16.dp),
        color = BoardPanel,
        border = BorderStroke(2.dp, DanfoYellow),
      ) {
        Column {
          ScheduleHazardStripeBar()
          Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Surface(
              shape = CircleShape,
              color = BoardSlotDark,
              border = BorderStroke(1.5.dp, DanfoYellow.copy(alpha = 0.65f)),
            ) {
              IconButton(
                onClick = onClose,
                modifier = Modifier.size(48.dp).testTag("close_leaderboard_button"),
                colors = IconButtonDefaults.iconButtonColors(contentColor = BoardYellowBright),
              ) {
                Icon(
                  imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                  contentDescription = stringResource(R.string.back_cd),
                )
              }
            }

            Spacer(modifier = Modifier.width(12.dp))

            Column(modifier = Modifier.weight(1f)) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.DirectionsBus,
                  contentDescription = null,
                  tint = BoardYellowBright,
                  modifier = Modifier.size(16.dp),
                )
                Text(
                  text = stringResource(R.string.leaderboard_title),
                  style =
                    MaterialTheme.typography.titleMedium.copy(
                      fontWeight = FontWeight.ExtraBold,
                      letterSpacing = 0.8.sp,
                    ),
                  color = BoardYellowBright,
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis,
                )
              }
              Spacer(modifier = Modifier.height(2.dp))
              Text(
                text = stringResource(R.string.leaderboard_subtitle),
                style = MaterialTheme.typography.labelSmall,
                color = TextSecondary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
            }

            Surface(
              shape = RoundedCornerShape(8.dp),
              color = LagosEmerald.copy(alpha = 0.16f),
              border = BorderStroke(1.dp, LagosEmerald.copy(alpha = 0.7f)),
            ) {
              Row(
                modifier = Modifier.padding(horizontal = 8.dp, vertical = 5.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(5.dp),
              ) {
                Box(
                  modifier = Modifier.size(7.dp).clip(CircleShape).background(LagosEmerald),
                )
                Text(
                  text = "LIVE",
                  style =
                    MaterialTheme.typography.labelSmall.copy(
                      fontFamily = JetBrainsMonoFontFamily,
                      fontWeight = FontWeight.Bold,
                    ),
                  color = LagosEmerald,
                )
              }
            }
          }

          // Mechanical Transit Selector Tabs
          Row(
            modifier =
              Modifier.fillMaxWidth()
                .padding(start = 14.dp, end = 14.dp, bottom = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            BoardSelectorTab(
              label = stringResource(R.string.tab_local_board),
              icon = Icons.Rounded.Schedule,
              selected = selectedTab == ScheduleBoardTab.LOCAL,
              onClick = { selectedTab = ScheduleBoardTab.LOCAL },
              modifier = Modifier.weight(1f).testTag("tab_local_board"),
            )
            BoardSelectorTab(
              label = stringResource(R.string.tab_global_board),
              icon = Icons.Rounded.Public,
              selected = selectedTab == ScheduleBoardTab.GLOBAL,
              onClick = { selectedTab = ScheduleBoardTab.GLOBAL },
              modifier = Modifier.weight(1f).testTag("tab_global_board"),
            )
          }
        }
      }

      Spacer(modifier = Modifier.height(10.dp))

      // Schedule Board Content Area
      when (selectedTab) {
        ScheduleBoardTab.LOCAL -> {
          LocalScheduleBoardContent(
            stats = stats,
            numberFormatter = numberFormatter,
            timeFormatter = timeFormatter,
            modifier = Modifier.weight(1f),
          )
        }
        ScheduleBoardTab.GLOBAL -> {
          val user = currentUser
          if (!isFirebaseReady) {
            Surface(
              modifier = Modifier.weight(1f).fillMaxWidth(),
              shape = RoundedCornerShape(16.dp),
              color = BoardPanel,
              border = BorderStroke(1.dp, Color(0xFF283144)),
            ) {
              BoardEmptyState(
                title = "GLOBAL DISPATCH UNAVAILABLE IN THIS BUILD",
                body =
                  "This APK was built without Firebase google-services.json. Use the Local Terminal tab here, or download the full APK from AI Studio Settings.",
              )
            }
          } else if (user == null) {
            GlobalBoardAuthGate(
              authError = authError,
              onAuthSuccess = {
                authError = null
                currentUser = Firebase.auth.currentUser
              },
              onAuthError = { msg -> authError = msg },
              modifier = Modifier.weight(1f),
            )
          } else {
            key(user.uid) {
              val leaderboardViewModel: LeaderboardViewModel =
                viewModel(
                  key = user.uid,
                  factory =
                    viewModelFactory {
                      initializer {
                        LeaderboardViewModel(
                          repository = LeaderboardRepository(context),
                          currentUserId = user.uid,
                        )
                      }
                    },
                )
              val boardState by
                leaderboardViewModel.globalLeaderboardState.collectAsStateWithLifecycle()
              val isSyncing by leaderboardViewModel.isSyncing.collectAsStateWithLifecycle()
              val syncMessage by leaderboardViewModel.syncMessage.collectAsStateWithLifecycle()

              LaunchedEffect(user.uid, stats.bestScore, stats.totalRuns) {
                if (stats.totalRuns > 0 || stats.bestScore > 0) {
                  leaderboardViewModel.syncPersonalBest(stats)
                }
              }

              GlobalScheduleBoardContent(
                currentUserId = user.uid,
                operatorName =
                  user.displayName?.takeIf { it.isNotBlank() }
                    ?: user.email?.substringBefore('@')
                    ?: "Lagos Runner",
                stats = stats,
                boardState = boardState,
                isSyncing = isSyncing,
                syncMessage = syncMessage,
                numberFormatter = numberFormatter,
                onSyncClick = { leaderboardViewModel.syncPersonalBest(stats) },
                onSignOutClick = {
                  signOut(
                    credentialManager = credentialManager,
                    scope = scope,
                    onSignOutComplete = { currentUser = null },
                  )
                },
                modifier = Modifier.weight(1f),
              )
            }
          }
        }
      }
    }
  }
}

@Composable
private fun ScheduleHazardStripeBar(modifier: Modifier = Modifier) {
  Canvas(modifier = modifier.fillMaxWidth().height(8.dp)) {
    drawRect(color = BoardBg)
    val stripeWidth = 20.dp.toPx()
    val skew = 12.dp.toPx()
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
private fun BoardSelectorTab(
  label: String,
  icon: androidx.compose.ui.graphics.vector.ImageVector,
  selected: Boolean,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  Surface(
    modifier = modifier.height(48.dp).clip(RoundedCornerShape(10.dp)).clickable(onClick = onClick),
    shape = RoundedCornerShape(10.dp),
    color = if (selected) DanfoYellow else BoardSlotDark,
    border =
      BorderStroke(
        width = 1.5.dp,
        color = if (selected) BoardYellowBright else Color(0xFF2B3447),
      ),
  ) {
    Row(
      modifier = Modifier.fillMaxSize().padding(horizontal = 10.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.Center,
    ) {
      Icon(
        imageVector = icon,
        contentDescription = null,
        tint = if (selected) BoardBg else TextSecondary,
        modifier = Modifier.size(18.dp),
      )
      Spacer(modifier = Modifier.width(6.dp))
      Text(
        text = label,
        style =
          MaterialTheme.typography.labelMedium.copy(
            fontWeight = FontWeight.ExtraBold,
            letterSpacing = 0.6.sp,
          ),
        color = if (selected) BoardBg else TextSecondary,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}

@Composable
private fun ScheduleColumnHeader() {
  Surface(
    shape = RoundedCornerShape(topStart = 12.dp, topEnd = 12.dp),
    color = Color(0xFF1D2433),
    border = BorderStroke(1.dp, DanfoYellow.copy(alpha = 0.4f)),
  ) {
    Row(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 9.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Text(
        text = stringResource(R.string.col_pos),
        modifier = Modifier.width(40.dp),
        style =
          MaterialTheme.typography.labelSmall.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.Bold,
          ),
        color = BoardYellowBright,
      )
      Text(
        text = stringResource(R.string.col_runner),
        modifier = Modifier.weight(1f),
        style =
          MaterialTheme.typography.labelSmall.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.Bold,
          ),
        color = BoardYellowBright,
      )
      Text(
        text = stringResource(R.string.col_route),
        modifier = Modifier.width(66.dp),
        style =
          MaterialTheme.typography.labelSmall.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.Bold,
          ),
        color = BoardYellowBright,
        textAlign = TextAlign.Center,
      )
      Text(
        text = stringResource(R.string.col_dist),
        modifier = Modifier.width(64.dp),
        style =
          MaterialTheme.typography.labelSmall.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.Bold,
          ),
        color = BoardYellowBright,
        textAlign = TextAlign.End,
      )
      Text(
        text = stringResource(R.string.col_score),
        modifier = Modifier.width(74.dp),
        style =
          MaterialTheme.typography.labelSmall.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.Bold,
          ),
        color = BoardYellowBright,
        textAlign = TextAlign.End,
      )
    }
  }
}

@Composable
private fun LocalScheduleBoardContent(
  stats: HighScoreStats,
  numberFormatter: NumberFormat,
  timeFormatter: SimpleDateFormat,
  modifier: Modifier = Modifier,
) {
  Column(modifier = modifier.fillMaxWidth()) {
    // Terminal Summary Strip
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      MiniDispatchMetric(
        label = stringResource(R.string.best_score_label),
        value = numberFormatter.format(stats.bestScore),
        accent = BoardYellowBright,
        modifier = Modifier.weight(1f),
      )
      MiniDispatchMetric(
        label = stringResource(R.string.best_distance_label),
        value = "${numberFormatter.format(stats.bestDistanceMeters)}m",
        accent = TextPrimary,
        modifier = Modifier.weight(1f),
      )
      MiniDispatchMetric(
        label = stringResource(R.string.top_speed_label),
        value = "${stats.bestTopSpeedKmh} km/h",
        accent = LagosEmerald,
        modifier = Modifier.weight(1f),
      )
    }

    Spacer(modifier = Modifier.height(10.dp))
    ScheduleColumnHeader()

    Surface(
      modifier = Modifier.fillMaxWidth().weight(1f),
      shape = RoundedCornerShape(bottomStart = 14.dp, bottomEnd = 14.dp),
      color = BoardPanel,
      border = BorderStroke(1.dp, Color(0xFF283144)),
    ) {
      if (stats.localRuns.isEmpty()) {
        BoardEmptyState(
          title = stringResource(R.string.local_empty_title),
          body = stringResource(R.string.local_empty_body),
        )
      } else {
        LazyColumn(
          modifier = Modifier.fillMaxSize(),
          contentPadding = PaddingValues(vertical = 4.dp),
        ) {
          itemsIndexed(
            items = stats.localRuns,
            key = { index, item -> "${item.runNumber}_${item.timestampMillis}_$index" },
          ) { index, run ->
            LocalScheduleRow(
              rank = index + 1,
              run = run,
              numberFormatter = numberFormatter,
              timeFormatter = timeFormatter,
            )
            if (index < stats.localRuns.lastIndex) {
              HorizontalDivider(color = Color(0xFF212838), thickness = 1.dp)
            }
          }
        }
      }
    }
  }
}

@Composable
private fun LocalScheduleRow(
  rank: Int,
  run: LocalRunRecord,
  numberFormatter: NumberFormat,
  timeFormatter: SimpleDateFormat,
) {
  val rowBg = if (rank % 2 == 1) BoardSlotDark else BoardSlotAlt
  val timestampLabel =
    if (run.timestampMillis > 0L) timeFormatter.format(Date(run.timestampMillis)) else "EXPRESS"
  Row(
    modifier = Modifier.fillMaxWidth().background(rowBg).padding(horizontal = 12.dp, vertical = 10.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    RankFlapBadge(rank = rank, modifier = Modifier.width(40.dp))
    Column(modifier = Modifier.weight(1f).padding(end = 6.dp)) {
      Text(
        text = "RUN #${run.runNumber}",
        style =
          MaterialTheme.typography.bodyMedium.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.Bold,
          ),
        color = if (rank == 1) BoardYellowBright else TextPrimary,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
      Text(
        text = "₦${numberFormatter.format(run.nairaCount)} • ${run.topSpeedKmh} km/h • $timestampLabel",
        style = MaterialTheme.typography.labelSmall,
        color = TextMuted,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
    RouteTagPill(tag = run.routeTag, modifier = Modifier.width(66.dp))
    Text(
      text = "${numberFormatter.format(run.distanceMeters)}m",
      modifier = Modifier.width(64.dp),
      style =
        MaterialTheme.typography.bodyMedium.copy(
          fontFamily = JetBrainsMonoFontFamily,
          fontWeight = FontWeight.SemiBold,
        ),
      color = TextSecondary,
      textAlign = TextAlign.End,
    )
    Text(
      text = numberFormatter.format(run.score),
      modifier = Modifier.width(74.dp),
      style =
        MaterialTheme.typography.bodyLarge.copy(
          fontFamily = JetBrainsMonoFontFamily,
          fontWeight = FontWeight.ExtraBold,
        ),
      color = if (rank <= 3) BoardYellowBright else TextPrimary,
      textAlign = TextAlign.End,
    )
  }
}

@Composable
private fun GlobalBoardAuthGate(
  authError: String?,
  onAuthSuccess: () -> Unit,
  onAuthError: (String) -> Unit,
  modifier: Modifier = Modifier,
) {
  Surface(
    modifier = modifier.fillMaxWidth(),
    shape = RoundedCornerShape(16.dp),
    color = BoardPanel,
    border = BorderStroke(1.5.dp, DanfoYellow.copy(alpha = 0.55f)),
  ) {
    Column(
      modifier = Modifier.fillMaxSize().padding(24.dp),
      verticalArrangement = Arrangement.Center,
      horizontalAlignment = Alignment.CenterHorizontally,
    ) {
      Surface(
        shape = CircleShape,
        color = DanfoYellow.copy(alpha = 0.14f),
        border = BorderStroke(1.5.dp, DanfoYellow),
      ) {
        Icon(
          imageVector = Icons.Rounded.EmojiEvents,
          contentDescription = null,
          tint = BoardYellowBright,
          modifier = Modifier.padding(16.dp).size(34.dp),
        )
      }
      Spacer(modifier = Modifier.height(16.dp))
      Text(
        text = stringResource(R.string.global_auth_title),
        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
        color = TextPrimary,
        textAlign = TextAlign.Center,
      )
      Spacer(modifier = Modifier.height(8.dp))
      Text(
        text = stringResource(R.string.global_auth_body),
        style = MaterialTheme.typography.bodyMedium,
        color = TextSecondary,
        textAlign = TextAlign.Center,
      )
      if (!authError.isNullOrBlank()) {
        Spacer(modifier = Modifier.height(14.dp))
        Surface(
          shape = RoundedCornerShape(10.dp),
          color = AlertCrimson.copy(alpha = 0.16f),
          border = BorderStroke(1.dp, AlertCrimson),
        ) {
          Text(
            text = authError,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
            style = MaterialTheme.typography.labelMedium,
            color = AlertCrimson,
            textAlign = TextAlign.Center,
          )
        }
      }
      Spacer(modifier = Modifier.height(20.dp))
      LagosGoogleSignInButton(
        onAuthSuccess = onAuthSuccess,
        onAuthError = onAuthError,
        modifier = Modifier.widthIn(max = 320.dp),
      )
    }
  }
}

@Composable
private fun GlobalScheduleBoardContent(
  currentUserId: String,
  operatorName: String,
  stats: HighScoreStats,
  boardState: LeaderboardUiState,
  isSyncing: Boolean,
  syncMessage: String?,
  numberFormatter: NumberFormat,
  onSyncClick: () -> Unit,
  onSignOutClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  Column(modifier = modifier.fillMaxWidth()) {
    // Authenticated Operator Dispatch Strip
    Surface(
      shape = RoundedCornerShape(12.dp),
      color = BoardPanel,
      border = BorderStroke(1.dp, DanfoYellow.copy(alpha = 0.45f)),
    ) {
      Column(modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp)) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.SpaceBetween,
        ) {
          Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
            Text(
              text = "OPERATOR: ${operatorName.uppercase()}",
              style =
                MaterialTheme.typography.labelMedium.copy(
                  fontFamily = JetBrainsMonoFontFamily,
                  fontWeight = FontWeight.Bold,
                ),
              color = BoardYellowBright,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
            Text(
              text = "PERSONAL BEST: ${numberFormatter.format(stats.bestScore)} PTS • ${numberFormatter.format(stats.bestDistanceMeters)}m",
              style = MaterialTheme.typography.labelSmall,
              color = TextSecondary,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
          }
          Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Button(
              onClick = onSyncClick,
              enabled = !isSyncing,
              modifier = Modifier.height(48.dp).testTag("sync_record_button"),
              shape = RoundedCornerShape(10.dp),
              contentPadding = PaddingValues(horizontal = 10.dp),
              colors =
                ButtonDefaults.buttonColors(
                  containerColor = DanfoYellow,
                  contentColor = BoardBg,
                ),
            ) {
              Icon(
                imageVector = if (isSyncing) Icons.Rounded.CloudSync else Icons.Rounded.CloudDone,
                contentDescription = null,
                modifier = Modifier.size(16.dp),
              )
              Spacer(modifier = Modifier.width(5.dp))
              Text(
                text = stringResource(R.string.sync_best_label),
                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.ExtraBold),
              )
            }
            OutlinedButton(
              onClick = onSignOutClick,
              modifier = Modifier.height(48.dp).testTag("sign_out_button"),
              shape = RoundedCornerShape(10.dp),
              contentPadding = PaddingValues(horizontal = 10.dp),
              border = BorderStroke(1.dp, Color(0xFF3A4459)),
              colors = ButtonDefaults.outlinedButtonColors(contentColor = TextSecondary),
            ) {
              Icon(
                imageVector = Icons.AutoMirrored.Rounded.Logout,
                contentDescription = stringResource(R.string.sign_out_label),
                modifier = Modifier.size(16.dp),
              )
            }
          }
        }
        if (!syncMessage.isNullOrBlank()) {
          Spacer(modifier = Modifier.height(6.dp))
          Text(
            text = syncMessage,
            style =
              MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMonoFontFamily),
            color = LagosEmerald,
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(10.dp))
    ScheduleColumnHeader()

    Surface(
      modifier = Modifier.fillMaxWidth().weight(1f),
      shape = RoundedCornerShape(bottomStart = 14.dp, bottomEnd = 14.dp),
      color = BoardPanel,
      border = BorderStroke(1.dp, Color(0xFF283144)),
    ) {
      when (boardState) {
        is LeaderboardUiState.Loading -> {
          Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
              CircularProgressIndicator(color = DanfoYellow)
              Spacer(modifier = Modifier.height(10.dp))
              Text(
                text = "LOADING LAGOS EXPRESSWAY DISPATCH...",
                style =
                  MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMonoFontFamily),
                color = TextSecondary,
              )
            }
          }
        }
        is LeaderboardUiState.Error -> {
          Box(
            modifier = Modifier.fillMaxSize().padding(24.dp),
            contentAlignment = Alignment.Center,
          ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
              Icon(
                imageVector = Icons.Rounded.Warning,
                contentDescription = null,
                tint = AlertCrimson,
                modifier = Modifier.size(34.dp),
              )
              Spacer(modifier = Modifier.height(8.dp))
              Text(
                text = boardState.message,
                style = MaterialTheme.typography.bodyMedium,
                color = TextSecondary,
                textAlign = TextAlign.Center,
              )
            }
          }
        }
        is LeaderboardUiState.Success -> {
          if (boardState.entries.isEmpty()) {
            BoardEmptyState(
              title = "DISPATCH BOARD CLEAR",
              body = "Be the first Lagos runner to sync an official expressway score!",
            )
          } else {
            LazyColumn(
              modifier = Modifier.fillMaxSize(),
              contentPadding = PaddingValues(vertical = 4.dp),
            ) {
              itemsIndexed(
                items = boardState.entries,
                key = { _, entry -> entry.id.ifBlank { entry.userId } },
              ) { index, entry ->
                GlobalScheduleRow(
                  rank = index + 1,
                  entry = entry,
                  isCurrentUser = entry.userId == currentUserId,
                  numberFormatter = numberFormatter,
                )
                if (index < boardState.entries.lastIndex) {
                  HorizontalDivider(color = Color(0xFF212838), thickness = 1.dp)
                }
              }
            }
          }
        }
      }
    }
  }
}

@Composable
private fun GlobalScheduleRow(
  rank: Int,
  entry: LeaderboardEntry,
  isCurrentUser: Boolean,
  numberFormatter: NumberFormat,
) {
  val rowBg =
    when {
      isCurrentUser -> Color(0xFF212516)
      rank % 2 == 1 -> BoardSlotDark
      else -> BoardSlotAlt
    }
  Row(
    modifier = Modifier.fillMaxWidth().background(rowBg).padding(horizontal = 12.dp, vertical = 10.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    RankFlapBadge(rank = rank, modifier = Modifier.width(40.dp))
    Column(modifier = Modifier.weight(1f).padding(end = 6.dp)) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        Text(
          text = entry.displayName.ifBlank { "Lagos Runner" }.uppercase(),
          style =
            MaterialTheme.typography.bodyMedium.copy(
              fontFamily = JetBrainsMonoFontFamily,
              fontWeight = FontWeight.Bold,
            ),
          color = if (isCurrentUser || rank == 1) BoardYellowBright else TextPrimary,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
          modifier = Modifier.weight(1f, fill = false),
        )
        if (isCurrentUser) {
          Surface(
            shape = RoundedCornerShape(4.dp),
            color = DanfoYellow,
          ) {
            Text(
              text = "YOU",
              modifier = Modifier.padding(horizontal = 5.dp, vertical = 1.dp),
              style =
                MaterialTheme.typography.labelSmall.copy(
                  fontSize = 9.sp,
                  fontWeight = FontWeight.ExtraBold,
                ),
              color = BoardBg,
            )
          }
        }
      }
      Text(
        text = "₦${numberFormatter.format(entry.bestNaira)} • ${entry.topSpeedKmh} km/h • ${entry.totalRuns} runs",
        style = MaterialTheme.typography.labelSmall,
        color = TextMuted,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
    RouteTagPill(tag = entry.routeTag, modifier = Modifier.width(66.dp))
    Text(
      text = "${numberFormatter.format(entry.bestDistanceMeters)}m",
      modifier = Modifier.width(64.dp),
      style =
        MaterialTheme.typography.bodyMedium.copy(
          fontFamily = JetBrainsMonoFontFamily,
          fontWeight = FontWeight.SemiBold,
        ),
      color = TextSecondary,
      textAlign = TextAlign.End,
    )
    Text(
      text = numberFormatter.format(entry.bestScore),
      modifier = Modifier.width(74.dp),
      style =
        MaterialTheme.typography.bodyLarge.copy(
          fontFamily = JetBrainsMonoFontFamily,
          fontWeight = FontWeight.ExtraBold,
        ),
      color = if (rank <= 3) BoardYellowBright else TextPrimary,
      textAlign = TextAlign.End,
    )
  }
}

@Composable
private fun RankFlapBadge(
  rank: Int,
  modifier: Modifier = Modifier,
) {
  val bg =
    when (rank) {
      1 -> DanfoYellow
      2 -> Color(0xFF283448)
      3 -> Color(0xFF2F2418)
      else -> Color(0xFF1A202D)
    }
  val fg =
    when (rank) {
      1 -> BoardBg
      2 -> Color(0xFFE2E8F0)
      3 -> GoldenSunBright
      else -> TextSecondary
    }
  Box(modifier = modifier, contentAlignment = Alignment.CenterStart) {
    Surface(
      shape = RoundedCornerShape(6.dp),
      color = bg,
      border = BorderStroke(1.dp, if (rank == 1) BoardYellowBright else Color(0xFF333E52)),
    ) {
      Text(
        text = rank.toString().padStart(2, '0'),
        modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp),
        style =
          MaterialTheme.typography.labelMedium.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.ExtraBold,
          ),
        color = fg,
      )
    }
  }
}

@Composable
private fun RouteTagPill(
  tag: String,
  modifier: Modifier = Modifier,
) {
  val accent =
    when (tag) {
      "EKO" -> BoardYellowBright
      "CMS" -> LagosEmerald
      "3MB" -> GoldenSunBright
      else -> TextSecondary
    }
  Box(modifier = modifier, contentAlignment = Alignment.Center) {
    Surface(
      shape = RoundedCornerShape(5.dp),
      color = accent.copy(alpha = 0.14f),
      border = BorderStroke(1.dp, accent.copy(alpha = 0.5f)),
    ) {
      Text(
        text = tag,
        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
        style =
          MaterialTheme.typography.labelSmall.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 10.sp,
          ),
        color = accent,
      )
    }
  }
}

@Composable
private fun MiniDispatchMetric(
  label: String,
  value: String,
  accent: Color,
  modifier: Modifier = Modifier,
) {
  Surface(
    modifier = modifier,
    shape = RoundedCornerShape(10.dp),
    color = BoardPanel,
    border = BorderStroke(1.dp, DanfoYellow.copy(alpha = 0.25f)),
  ) {
    Column(
      modifier = Modifier.padding(horizontal = 8.dp, vertical = 8.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
    ) {
      Text(
        text = label,
        style = MaterialTheme.typography.labelSmall,
        color = TextMuted,
        maxLines = 1,
      )
      Spacer(modifier = Modifier.height(2.dp))
      Text(
        text = value,
        style =
          MaterialTheme.typography.titleSmall.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.Bold,
          ),
        color = accent,
        maxLines = 1,
      )
    }
  }
}

@Composable
private fun BoardEmptyState(
  title: String,
  body: String,
) {
  Box(
    modifier = Modifier.fillMaxSize().padding(28.dp),
    contentAlignment = Alignment.Center,
  ) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
      Icon(
        imageVector = Icons.Rounded.DirectionsBus,
        contentDescription = null,
        tint = DanfoYellow.copy(alpha = 0.7f),
        modifier = Modifier.size(38.dp),
      )
      Spacer(modifier = Modifier.height(10.dp))
      Text(
        text = title,
        style =
          MaterialTheme.typography.titleMedium.copy(
            fontFamily = JetBrainsMonoFontFamily,
            fontWeight = FontWeight.Bold,
          ),
        color = TextPrimary,
        textAlign = TextAlign.Center,
      )
      Spacer(modifier = Modifier.height(6.dp))
      Text(
        text = body,
        style = MaterialTheme.typography.bodyMedium,
        color = TextSecondary,
        textAlign = TextAlign.Center,
      )
    }
  }
}

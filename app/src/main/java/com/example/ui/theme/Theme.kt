package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val EkoColorScheme =
  darkColorScheme(
    primary = GoldenSun,
    onPrimary = AsphaltDark,
    primaryContainer = SunsetCoral,
    onPrimaryContainer = TextPrimary,
    secondary = LagosEmerald,
    onSecondary = AsphaltDark,
    tertiary = DanfoYellow,
    onTertiary = AsphaltDark,
    background = AsphaltDark,
    onBackground = TextPrimary,
    surface = AsphaltSurface,
    onSurface = TextPrimary,
    surfaceVariant = AsphaltElevated,
    onSurfaceVariant = TextSecondary,
    error = AlertCrimson,
    onError = TextPrimary,
    outline = HudBorder,
  )

@Composable
fun EkoSprintTheme(content: @Composable () -> Unit) {
  MaterialTheme(
    colorScheme = EkoColorScheme,
    typography = EkoSprintTypography,
    content = content,
  )
}

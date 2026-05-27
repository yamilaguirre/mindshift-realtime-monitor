package com.mindshift.anxiety.presentation.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val DarkColors = darkColorScheme(
    primary = Color(0xFF6FC0BE),
    onPrimary = Color(0xFF0B132B),
    secondary = Color(0xFF3A506B),
    background = Color(0xFF0B132B),
    surface = Color(0xFF1C2541),
    onBackground = Color(0xFFEAF0F6),
    onSurface = Color(0xFFEAF0F6),
)

private val LightColors = lightColorScheme(
    primary = Color(0xFF1C2541),
    onPrimary = Color(0xFFFFFFFF),
    secondary = Color(0xFF5BC0BE),
    background = Color(0xFFF4F6FA),
    surface = Color(0xFFFFFFFF),
)

@Composable
fun MindShiftTheme(
    useDarkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = if (useDarkTheme) DarkColors else LightColors,
        content = content,
    )
}

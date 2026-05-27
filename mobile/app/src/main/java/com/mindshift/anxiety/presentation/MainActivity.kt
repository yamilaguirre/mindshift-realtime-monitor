package com.mindshift.anxiety.presentation

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.mindshift.anxiety.presentation.theme.MindShiftTheme
import dagger.hilt.android.AndroidEntryPoint

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MindShiftTheme {
                Scaffold { padding ->
                    PlaceholderRoot(modifier = Modifier
                        .fillMaxSize()
                        .padding(padding))
                }
            }
        }
    }
}

@Composable
private fun PlaceholderRoot(modifier: Modifier = Modifier) {
    Column(
        modifier = modifier.padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = "MindShift",
            style = MaterialTheme.typography.headlineLarge,
        )
        Text(
            text = "Foundation listo. Las pantallas se conectan en feat/mobile-ui-sync.",
            style = MaterialTheme.typography.bodyMedium,
        )
    }
}

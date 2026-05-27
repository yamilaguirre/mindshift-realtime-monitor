package com.mindshift.anxiety.presentation.anxiety

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text

import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel

@Composable
fun AnxietyScreen(
    modifier: Modifier = Modifier,
    viewModel: AnxietyViewModel = hiltViewModel(),
    onOpenDashboard: () -> Unit,
    onLogout: () -> Unit,
) {
    val pendingCount by viewModel.pendingCount.collectAsState()

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(PaddingValues(24.dp)),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = "Como te sientes ahora?",
            style = MaterialTheme.typography.titleMedium,
        )
        Spacer(Modifier.height(32.dp))

        Button(
            onClick = viewModel::onAnxietyClick,
            modifier = Modifier.size(220.dp),
            shape = CircleShape,
            colors = ButtonDefaults.buttonColors(
                containerColor = MaterialTheme.colorScheme.primary,
            ),
        ) {
            Text(
                text = "Tengo ansiedad",
                style = MaterialTheme.typography.titleLarge,
            )
        }

        Spacer(Modifier.height(24.dp))
        Text(
            text = "Pendientes de sincronizar: $pendingCount",
            style = MaterialTheme.typography.bodyMedium,
        )

        Spacer(Modifier.height(48.dp))
        Button(onClick = onOpenDashboard) {
            Text("Abrir dashboard")
        }
        Spacer(Modifier.height(8.dp))
        OutlinedButton(onClick = onLogout) {
            Text("Salir")
        }
    }
}

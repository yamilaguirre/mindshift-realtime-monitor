package com.mindshift.anxiety.presentation.dashboard

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import com.mindshift.anxiety.data.remote.dto.TopPatientEntryDto

@Composable
fun DashboardScreen(
    modifier: Modifier = Modifier,
    viewModel: DashboardViewModel = hiltViewModel(),
    onBack: () -> Unit,
) {
    val state by viewModel.state.collectAsState()

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(PaddingValues(16.dp)),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                modifier = Modifier.weight(1f),
                text = "Dashboard",
                style = MaterialTheme.typography.headlineSmall,
            )
            Button(onClick = onBack) { Text("Volver") }
        }
        Spacer(Modifier.height(8.dp))

        OutlinedTextField(
            modifier = Modifier.fillMaxWidth(),
            value = state.selectedDate,
            onValueChange = viewModel::onDateChanged,
            label = { Text("Dia (YYYY-MM-DD)") },
            singleLine = true,
        )
        Spacer(Modifier.height(8.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Button(
                modifier = Modifier.weight(1f),
                enabled = !state.refreshing,
                onClick = viewModel::refresh,
            ) {
                Text(if (state.refreshing) "Actualizando..." else "Refrescar")
            }
            Spacer(Modifier.width(8.dp))
            Text(
                text = "Origen: ${state.source}",
                style = MaterialTheme.typography.bodySmall,
            )
        }

        Spacer(Modifier.height(16.dp))

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(text = "Clicks de hoy", style = MaterialTheme.typography.titleMedium)
                Text(
                    text = state.totalClicks.toString(),
                    style = MaterialTheme.typography.displayMedium,
                )
                Text(
                    text = state.selectedDate,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }

        Spacer(Modifier.height(16.dp))
        Text(text = "Top 10 pacientes", style = MaterialTheme.typography.titleMedium)
        HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))

        LazyColumn(modifier = Modifier.fillMaxWidth()) {
            items(state.top) { entry -> TopPatientRow(entry = entry) }
        }

        state.error?.let {
            Spacer(Modifier.height(8.dp))
            Text(text = it, color = MaterialTheme.colorScheme.error)
        }
    }
}

@Composable
private fun TopPatientRow(entry: TopPatientEntryDto) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(text = entry.fullName, style = MaterialTheme.typography.bodyLarge)
            Text(
                text = entry.email,
                style = MaterialTheme.typography.bodySmall,
            )
        }
        Text(text = entry.clickCount.toString(), style = MaterialTheme.typography.titleMedium)
    }
}

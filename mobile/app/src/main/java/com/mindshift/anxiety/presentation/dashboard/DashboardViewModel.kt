package com.mindshift.anxiety.presentation.dashboard

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mindshift.anxiety.data.realtime.RealtimeClient
import com.mindshift.anxiety.data.remote.MindShiftApi
import com.mindshift.anxiety.data.remote.dto.DashboardResponse
import com.mindshift.anxiety.data.remote.dto.TopPatientEntryDto
import dagger.hilt.android.lifecycle.HiltViewModel
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import javax.inject.Inject
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.launch

data class DashboardUiState(
    val selectedDate: String = LocalDate.now().format(DateTimeFormatter.ISO_DATE),
    val totalClicks: Long = 0L,
    val top: List<TopPatientEntryDto> = emptyList(),
    val source: String = "redis",
    val refreshing: Boolean = false,
    val error: String? = null,
)

@HiltViewModel
class DashboardViewModel @Inject constructor(
    private val api: MindShiftApi,
    private val realtime: RealtimeClient,
) : ViewModel() {

    private val _state = MutableStateFlow(DashboardUiState())
    val state: StateFlow<DashboardUiState> = _state.asStateFlow()

    init {
        refresh()
        observeRealtime()
    }

    fun onDateChanged(date: String) {
        _state.value = _state.value.copy(selectedDate = date)
        refresh()
    }

    fun refresh() {
        val date = _state.value.selectedDate
        _state.value = _state.value.copy(refreshing = true, error = null)
        viewModelScope.launch {
            runCatching { api.dashboard(date) }
                .onSuccess { applySnapshot(it) }
                .onFailure {
                    _state.value = _state.value.copy(
                        refreshing = false,
                        error = it.message ?: "Failed to load dashboard",
                    )
                }
        }
    }

    private fun observeRealtime() {
        viewModelScope.launch {
            realtime.observeMetrics()
                .catch { /* keep last good state; user can refresh manually */ }
                .onEach { update ->
                    if (update.bucketDate != _state.value.selectedDate) return@onEach
                    _state.value = _state.value.copy(
                        totalClicks = update.totalClicks,
                        source = "redis",
                    )
                }
                .collect {}
        }
    }

    private fun applySnapshot(response: DashboardResponse) {
        _state.value = DashboardUiState(
            selectedDate = response.bucketDate,
            totalClicks = response.totalClicks,
            top = response.top,
            source = response.source,
            refreshing = false,
            error = null,
        )
    }
}

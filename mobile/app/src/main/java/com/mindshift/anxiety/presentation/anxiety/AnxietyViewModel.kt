package com.mindshift.anxiety.presentation.anxiety

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mindshift.anxiety.data.clicks.ClickRepository
import com.mindshift.anxiety.sync.ClickSyncScheduler
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

@HiltViewModel
class AnxietyViewModel @Inject constructor(
    private val clickRepository: ClickRepository,
    private val syncScheduler: ClickSyncScheduler,
) : ViewModel() {

    val pendingCount: StateFlow<Int> = clickRepository.observePendingEventCount()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), 0)

    fun onAnxietyClick() {
        viewModelScope.launch {
            clickRepository.recordClick()
            syncScheduler.requestImmediateSync()
        }
    }
}

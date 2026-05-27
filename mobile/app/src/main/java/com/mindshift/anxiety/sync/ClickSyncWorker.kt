package com.mindshift.anxiety.sync

import android.content.Context
import android.util.Log
import androidx.hilt.work.HiltWorker
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.mindshift.anxiety.data.clicks.ClickRepository
import com.mindshift.anxiety.data.clicks.SyncOutcome
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject

@HiltWorker
class ClickSyncWorker @AssistedInject constructor(
    @Assisted appContext: Context,
    @Assisted params: WorkerParameters,
    private val clickRepository: ClickRepository,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        runCatching { clickRepository.prepareBatchForSync() }
            .onFailure {
                Log.w(TAG, "Failed to prepare batch", it)
                return Result.retry()
            }

        val pending = clickRepository.pendingBatches()
        if (pending.isEmpty()) {
            return Result.success()
        }

        var hadFailure = false
        for (batch in pending) {
            when (clickRepository.syncBatch(batch)) {
                SyncOutcome.Success -> Unit
                is SyncOutcome.Failure -> hadFailure = true
            }
        }
        return if (hadFailure) Result.retry() else Result.success()
    }

    companion object {
        const val UNIQUE_NAME = "mindshift-click-sync"
        private const val TAG = "ClickSyncWorker"
    }
}

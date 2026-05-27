package com.mindshift.anxiety.data.clicks

import com.mindshift.anxiety.data.auth.AuthRepository
import com.mindshift.anxiety.data.local.dao.ClickDao
import com.mindshift.anxiety.data.local.entity.BatchStatus
import com.mindshift.anxiety.data.local.entity.ClickBatchEntity
import com.mindshift.anxiety.data.local.entity.ClickEventEntity
import com.mindshift.anxiety.data.remote.MindShiftApi
import com.mindshift.anxiety.data.remote.dto.ClickBatchItem
import com.mindshift.anxiety.data.remote.dto.ClickBatchUpload
import java.time.Instant
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first

@Singleton
class ClickRepository @Inject constructor(
    private val clickDao: ClickDao,
    private val api: MindShiftApi,
    private val authRepository: AuthRepository,
) {

    fun observePendingEventCount(): Flow<Int> = clickDao.observeUnsyncedEventCount()

    fun observeRecentBatches(): Flow<List<ClickBatchEntity>> =
        clickDao.observeRecentBatches()

    suspend fun recordClick() {
        val session = authRepository.sessionFlow.first()
            ?: error("No active session, cannot record click")
        val now = System.currentTimeMillis()
        clickDao.insertEvent(
            ClickEventEntity(
                patientId = session.patient.id,
                createdAt = now,
            ),
        )
    }

    suspend fun prepareBatchForSync(): ClickBatchEntity? {
        val pendingEvents = clickDao.findUnbatchedEvents()
        if (pendingEvents.isEmpty()) return null
        val patientId = pendingEvents.first().patientId
        val timestamps = pendingEvents.map { it.createdAt }
        val batch = ClickBatchEntity(
            batchId = "batch-${UUID.randomUUID()}",
            patientId = patientId,
            clickCount = pendingEvents.size,
            firstClickAt = timestamps.min(),
            lastClickAt = timestamps.max(),
            status = BatchStatus.PENDING,
            createdAt = System.currentTimeMillis(),
            updatedAt = System.currentTimeMillis(),
        )
        clickDao.stageBatch(batch, pendingEvents.map { it.id })
        return batch
    }

    suspend fun pendingBatches(): List<ClickBatchEntity> = clickDao.findPendingBatches()

    suspend fun syncBatch(batch: ClickBatchEntity): SyncOutcome {
        val now = System.currentTimeMillis()
        clickDao.updateBatchStatus(
            batchId = batch.batchId,
            status = BatchStatus.SYNCING,
            attemptDelta = 1,
            error = null,
            updatedAt = now,
        )
        return try {
            api.uploadClickBatch(
                ClickBatchUpload(
                    batches = listOf(
                        ClickBatchItem(
                            localBatchId = batch.batchId,
                            clickCount = batch.clickCount,
                            firstClickAt = Instant.ofEpochMilli(batch.firstClickAt).toString(),
                            lastClickAt = Instant.ofEpochMilli(batch.lastClickAt).toString(),
                        ),
                    ),
                ),
            )
            clickDao.updateBatchStatus(
                batchId = batch.batchId,
                status = BatchStatus.SYNCED,
                attemptDelta = 0,
                error = null,
                updatedAt = System.currentTimeMillis(),
            )
            clickDao.deleteEventsForBatch(batch.batchId)
            SyncOutcome.Success
        } catch (err: Throwable) {
            clickDao.updateBatchStatus(
                batchId = batch.batchId,
                status = BatchStatus.FAILED,
                attemptDelta = 0,
                error = err.message?.take(255),
                updatedAt = System.currentTimeMillis(),
            )
            SyncOutcome.Failure(err)
        }
    }
}

sealed class SyncOutcome {
    data object Success : SyncOutcome()
    data class Failure(val error: Throwable) : SyncOutcome()
}

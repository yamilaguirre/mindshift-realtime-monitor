package com.mindshift.anxiety.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import com.mindshift.anxiety.data.local.entity.BatchStatus
import com.mindshift.anxiety.data.local.entity.ClickBatchEntity
import com.mindshift.anxiety.data.local.entity.ClickEventEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface ClickDao {

    @Insert
    suspend fun insertEvent(event: ClickEventEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertBatch(batch: ClickBatchEntity)

    @Query("SELECT * FROM click_events WHERE batchId IS NULL ORDER BY createdAt ASC")
    suspend fun findUnbatchedEvents(): List<ClickEventEntity>

    @Query("UPDATE click_events SET batchId = :batchId WHERE id IN (:ids)")
    suspend fun assignBatchId(batchId: String, ids: List<Long>)

    @Query("SELECT * FROM click_batches WHERE status IN ('PENDING', 'FAILED') ORDER BY createdAt ASC")
    suspend fun findPendingBatches(): List<ClickBatchEntity>

    @Query("SELECT * FROM click_batches ORDER BY createdAt DESC LIMIT 50")
    fun observeRecentBatches(): Flow<List<ClickBatchEntity>>

    @Query("SELECT COUNT(*) FROM click_events WHERE batchId IS NULL")
    fun observeUnsyncedEventCount(): Flow<Int>

    @Query(
        "UPDATE click_batches SET status = :status, attempts = attempts + :attemptDelta, " +
            "lastError = :error, updatedAt = :updatedAt WHERE batchId = :batchId",
    )
    suspend fun updateBatchStatus(
        batchId: String,
        status: BatchStatus,
        attemptDelta: Int,
        error: String?,
        updatedAt: Long,
    )

    @Query("DELETE FROM click_events WHERE batchId = :batchId")
    suspend fun deleteEventsForBatch(batchId: String)

    @Transaction
    suspend fun stageBatch(
        batch: ClickBatchEntity,
        eventIds: List<Long>,
    ) {
        upsertBatch(batch)
        if (eventIds.isNotEmpty()) {
            assignBatchId(batch.batchId, eventIds)
        }
    }
}

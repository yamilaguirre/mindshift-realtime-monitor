package com.mindshift.anxiety.data.local.entity

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

enum class BatchStatus { PENDING, SYNCING, SYNCED, FAILED }

@Entity(
    tableName = "click_batches",
    indices = [
        Index("status"),
        Index("patientId"),
    ],
)
data class ClickBatchEntity(
    @PrimaryKey
    val batchId: String,
    val patientId: String,
    val clickCount: Int,
    val firstClickAt: Long,
    val lastClickAt: Long,
    val status: BatchStatus,
    val attempts: Int = 0,
    val lastError: String? = null,
    val createdAt: Long,
    val updatedAt: Long,
)

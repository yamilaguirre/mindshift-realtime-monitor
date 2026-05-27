package com.mindshift.anxiety.data.local.entity

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "click_events",
    indices = [
        Index("patientId"),
        Index("batchId"),
        Index("createdAt"),
    ],
)
data class ClickEventEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0,
    val patientId: String,
    val createdAt: Long,
    val batchId: String? = null,
)

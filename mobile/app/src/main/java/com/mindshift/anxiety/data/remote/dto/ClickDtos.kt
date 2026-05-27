package com.mindshift.anxiety.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class ClickBatchItem(
    val localBatchId: String,
    val clickCount: Int,
    val firstClickAt: String,
    val lastClickAt: String,
)

@Serializable
data class ClickBatchUpload(
    val batches: List<ClickBatchItem>,
)

@Serializable
data class ClickBatchAck(
    val status: String,
    val patientId: String,
    val accepted: Int,
    val jobIds: List<String> = emptyList(),
)

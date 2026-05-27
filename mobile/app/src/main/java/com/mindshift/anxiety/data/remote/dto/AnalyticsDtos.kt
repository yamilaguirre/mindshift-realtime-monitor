package com.mindshift.anxiety.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class TopPatientEntryDto(
    val patientId: String,
    val fullName: String,
    val email: String,
    val clickCount: Long,
)

@Serializable
data class DashboardResponse(
    val bucketDate: String,
    val totalClicks: Long,
    val top: List<TopPatientEntryDto>,
    val source: String,
)

@Serializable
data class CounterResponse(
    val bucketDate: String,
    val totalClicks: Long,
)

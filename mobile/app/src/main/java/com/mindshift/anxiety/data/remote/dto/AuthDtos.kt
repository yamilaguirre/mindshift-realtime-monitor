package com.mindshift.anxiety.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class LoginRequest(
    val email: String,
    val password: String,
)

@Serializable
data class PatientPayload(
    val id: String,
    val email: String,
    val fullName: String,
)

@Serializable
data class LoginResponse(
    val accessToken: String,
    val patient: PatientPayload,
)

package com.mindshift.anxiety.data.auth

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.mindshift.anxiety.data.remote.MindShiftApi
import com.mindshift.anxiety.data.remote.dto.LoginRequest
import com.mindshift.anxiety.data.remote.dto.PatientPayload
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.authDataStore by preferencesDataStore(name = "mindshift_auth")

private object AuthKeys {
    val ACCESS_TOKEN = stringPreferencesKey("access_token")
    val PATIENT_ID = stringPreferencesKey("patient_id")
    val PATIENT_EMAIL = stringPreferencesKey("patient_email")
    val PATIENT_NAME = stringPreferencesKey("patient_name")
}

data class AuthSession(
    val accessToken: String,
    val patient: PatientPayload,
)

@Singleton
class AuthRepository @Inject constructor(
    @ApplicationContext private val context: Context,
    private val api: MindShiftApi,
) {

    val sessionFlow: Flow<AuthSession?> = context.authDataStore.data.map { prefs ->
        val token = prefs[AuthKeys.ACCESS_TOKEN] ?: return@map null
        val id = prefs[AuthKeys.PATIENT_ID] ?: return@map null
        val email = prefs[AuthKeys.PATIENT_EMAIL] ?: return@map null
        val fullName = prefs[AuthKeys.PATIENT_NAME] ?: ""
        AuthSession(
            accessToken = token,
            patient = PatientPayload(id = id, email = email, fullName = fullName),
        )
    }

    suspend fun currentToken(): String? = context.authDataStore.data
        .map { prefs -> prefs[AuthKeys.ACCESS_TOKEN] }
        .first()

    suspend fun login(email: String, password: String): AuthSession {
        val response = api.login(LoginRequest(email = email, password = password))
        persist(response.accessToken, response.patient)
        return AuthSession(response.accessToken, response.patient)
    }

    suspend fun logout() {
        context.authDataStore.edit { it.clear() }
    }

    private suspend fun persist(token: String, patient: PatientPayload) {
        context.authDataStore.edit { prefs ->
            prefs[AuthKeys.ACCESS_TOKEN] = token
            prefs[AuthKeys.PATIENT_ID] = patient.id
            prefs[AuthKeys.PATIENT_EMAIL] = patient.email
            prefs[AuthKeys.PATIENT_NAME] = patient.fullName
        }
    }
}

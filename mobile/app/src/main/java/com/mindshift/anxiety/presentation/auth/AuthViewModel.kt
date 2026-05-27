package com.mindshift.anxiety.presentation.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mindshift.anxiety.data.auth.AuthRepository
import com.mindshift.anxiety.data.auth.AuthSession
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class LoginUiState(
    val email: String = "",
    val password: String = "",
    val loading: Boolean = false,
    val error: String? = null,
)

@HiltViewModel
class AuthViewModel @Inject constructor(
    private val authRepository: AuthRepository,
) : ViewModel() {

    val session: StateFlow<AuthSession?> = authRepository.sessionFlow
        .stateIn(viewModelScope, SharingStarted.Eagerly, null)

    private val _login = MutableStateFlow(LoginUiState())
    val login: StateFlow<LoginUiState> = _login.asStateFlow()

    fun onEmailChanged(value: String) {
        _login.value = _login.value.copy(email = value, error = null)
    }

    fun onPasswordChanged(value: String) {
        _login.value = _login.value.copy(password = value, error = null)
    }

    fun submitLogin() {
        val state = _login.value
        if (state.loading) return
        _login.value = state.copy(loading = true, error = null)
        viewModelScope.launch {
            runCatching { authRepository.login(state.email.trim(), state.password) }
                .onSuccess {
                    _login.value = LoginUiState()
                }
                .onFailure {
                    _login.value = state.copy(
                        loading = false,
                        error = it.message ?: "Login failed",
                    )
                }
        }
    }

    fun logout() {
        viewModelScope.launch { authRepository.logout() }
    }
}

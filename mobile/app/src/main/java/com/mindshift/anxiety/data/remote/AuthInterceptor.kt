package com.mindshift.anxiety.data.remote

import javax.inject.Inject
import javax.inject.Provider
import kotlinx.coroutines.runBlocking
import okhttp3.Interceptor
import okhttp3.Response

class AuthInterceptor @Inject constructor(
    private val tokenProvider: Provider<TokenProvider>,
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val request = chain.request()
        if (request.url.encodedPath.endsWith("/api/auth/login")) {
            return chain.proceed(request)
        }
        val token = runBlocking { tokenProvider.get().getToken() }
        val authed = if (token.isNullOrBlank()) {
            request
        } else {
            request.newBuilder().addHeader("Authorization", "Bearer $token").build()
        }
        return chain.proceed(authed)
    }
}

fun interface TokenProvider {
    suspend fun getToken(): String?
}

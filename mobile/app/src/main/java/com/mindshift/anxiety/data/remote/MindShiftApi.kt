package com.mindshift.anxiety.data.remote

import com.mindshift.anxiety.data.remote.dto.ClickBatchAck
import com.mindshift.anxiety.data.remote.dto.ClickBatchUpload
import com.mindshift.anxiety.data.remote.dto.CounterResponse
import com.mindshift.anxiety.data.remote.dto.DashboardResponse
import com.mindshift.anxiety.data.remote.dto.LoginRequest
import com.mindshift.anxiety.data.remote.dto.LoginResponse
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Query

interface MindShiftApi {

    @POST("api/auth/login")
    suspend fun login(@Body request: LoginRequest): LoginResponse

    @POST("api/clicks/batch")
    suspend fun uploadClickBatch(@Body request: ClickBatchUpload): ClickBatchAck

    @GET("api/analytics/dashboard")
    suspend fun dashboard(@Query("date") date: String? = null): DashboardResponse

    @GET("api/analytics/counter")
    suspend fun counter(@Query("date") date: String? = null): CounterResponse
}

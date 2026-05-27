package com.mindshift.anxiety.data.realtime

import com.mindshift.anxiety.BuildConfig
import com.mindshift.anxiety.data.remote.dto.DashboardResponse
import io.socket.client.IO
import io.socket.client.Socket
import java.net.URI
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class TopPatientSnapshot(
    val patientId: String,
    val clickCount: Long,
)

@Serializable
data class MetricsUpdate(
    val bucketDate: String,
    val totalClicks: Long,
    @SerialName("topPatients") val topPatients: List<TopPatientSnapshot>,
    val emittedAt: String,
)

@Singleton
class RealtimeClient @Inject constructor(
    private val json: Json,
) {

    fun observeMetrics(): Flow<MetricsUpdate> = callbackFlow {
        val socket: Socket = IO.socket(URI.create(BuildConfig.WS_URL))

        socket.on(Socket.EVENT_CONNECT) {
            // socket established, nothing else to do here
        }
        socket.on("metrics:update") { args ->
            val raw = args.firstOrNull()?.toString() ?: return@on
            runCatching { json.decodeFromString(MetricsUpdate.serializer(), raw) }
                .onSuccess { trySend(it) }
        }
        socket.on(Socket.EVENT_CONNECT_ERROR) { args ->
            // surface as a close so collectors can re-subscribe
            args.firstOrNull()?.let { close(IllegalStateException("socket error: $it")) }
        }

        socket.connect()
        awaitClose {
            socket.off()
            socket.disconnect()
        }
    }

    fun mapToDashboard(update: MetricsUpdate): DashboardResponse = DashboardResponse(
        bucketDate = update.bucketDate,
        totalClicks = update.totalClicks,
        top = emptyList(),
        source = "redis",
    )
}

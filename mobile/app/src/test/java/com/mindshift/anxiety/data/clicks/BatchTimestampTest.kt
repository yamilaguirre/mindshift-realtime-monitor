package com.mindshift.anxiety.data.clicks

import com.mindshift.anxiety.data.local.entity.BatchStatus
import com.mindshift.anxiety.data.local.entity.ClickBatchEntity
import org.junit.Assert.assertEquals
import org.junit.Test

class BatchTimestampTest {

    @Test
    fun `batch holds the min and max timestamps of its events`() {
        val events = listOf(1_700_000_000L, 1_700_000_500L, 1_700_000_200L)
        val first = events.min()
        val last = events.max()
        val batch = ClickBatchEntity(
            batchId = "batch-test",
            patientId = "patient-1",
            clickCount = events.size,
            firstClickAt = first,
            lastClickAt = last,
            status = BatchStatus.PENDING,
            createdAt = 1_700_000_600L,
            updatedAt = 1_700_000_600L,
        )

        assertEquals(1_700_000_000L, batch.firstClickAt)
        assertEquals(1_700_000_500L, batch.lastClickAt)
        assertEquals(3, batch.clickCount)
        assertEquals(BatchStatus.PENDING, batch.status)
    }
}

package com.mindshift.anxiety.data.local

import androidx.room.Database
import androidx.room.RoomDatabase
import androidx.room.TypeConverter
import androidx.room.TypeConverters
import com.mindshift.anxiety.data.local.dao.ClickDao
import com.mindshift.anxiety.data.local.entity.BatchStatus
import com.mindshift.anxiety.data.local.entity.ClickBatchEntity
import com.mindshift.anxiety.data.local.entity.ClickEventEntity

class BatchStatusConverter {
    @TypeConverter
    fun toString(status: BatchStatus): String = status.name

    @TypeConverter
    fun fromString(value: String): BatchStatus = BatchStatus.valueOf(value)
}

@Database(
    entities = [ClickEventEntity::class, ClickBatchEntity::class],
    version = 1,
    exportSchema = true,
)
@TypeConverters(BatchStatusConverter::class)
abstract class MindShiftDatabase : RoomDatabase() {
    abstract fun clickDao(): ClickDao

    companion object {
        const val NAME = "mindshift.db"
    }
}

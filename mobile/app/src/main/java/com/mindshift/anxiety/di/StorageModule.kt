package com.mindshift.anxiety.di

import android.content.Context
import androidx.room.Room
import com.mindshift.anxiety.data.local.MindShiftDatabase
import com.mindshift.anxiety.data.local.dao.ClickDao
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object StorageModule {

    @Provides
    @Singleton
    fun provideDatabase(@ApplicationContext context: Context): MindShiftDatabase =
        Room.databaseBuilder(context, MindShiftDatabase::class.java, MindShiftDatabase.NAME)
            .fallbackToDestructiveMigration()
            .build()

    @Provides
    @Singleton
    fun provideClickDao(database: MindShiftDatabase): ClickDao = database.clickDao()
}

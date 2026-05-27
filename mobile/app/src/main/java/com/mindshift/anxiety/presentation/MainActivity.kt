package com.mindshift.anxiety.presentation

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.mindshift.anxiety.presentation.navigation.MindShiftNavGraph
import com.mindshift.anxiety.presentation.theme.MindShiftTheme
import dagger.hilt.android.AndroidEntryPoint

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MindShiftTheme {
                MindShiftNavGraph()
            }
        }
    }
}

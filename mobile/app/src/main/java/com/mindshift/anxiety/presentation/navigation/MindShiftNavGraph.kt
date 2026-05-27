package com.mindshift.anxiety.presentation.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.mindshift.anxiety.presentation.anxiety.AnxietyScreen
import com.mindshift.anxiety.presentation.auth.AuthViewModel
import com.mindshift.anxiety.presentation.auth.LoginScreen
import com.mindshift.anxiety.presentation.dashboard.DashboardScreen

object Routes {
    const val LOGIN = "login"
    const val ANXIETY = "anxiety"
    const val DASHBOARD = "dashboard"
}

@Composable
fun MindShiftNavGraph(authViewModel: AuthViewModel = hiltViewModel()) {
    val navController = rememberNavController()
    val session by authViewModel.session.collectAsState()

    LaunchedEffect(session) {
        val current = navController.currentDestination?.route
        when {
            session == null && current != Routes.LOGIN -> navController.navigate(Routes.LOGIN) {
                popUpTo(0) { inclusive = true }
            }
            session != null && current == Routes.LOGIN -> navController.navigate(Routes.ANXIETY) {
                popUpTo(0) { inclusive = true }
            }
        }
    }

    Scaffold { padding ->
        NavHost(
            navController = navController,
            startDestination = if (session == null) Routes.LOGIN else Routes.ANXIETY,
            modifier = Modifier.padding(padding),
        ) {
            composable(Routes.LOGIN) {
                LoginScreen()
            }
            composable(Routes.ANXIETY) {
                AnxietyScreen(
                    onOpenDashboard = { navController.navigate(Routes.DASHBOARD) },
                    onLogout = { authViewModel.logout() },
                )
            }
            composable(Routes.DASHBOARD) {
                DashboardScreen(
                    onBack = { navController.popBackStack() },
                )
            }
        }
    }
}

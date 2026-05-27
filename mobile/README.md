# MindShift Mobile (Android)

App Android escrita en Kotlin + Jetpack Compose. Sigue MVVM, usa Hilt para inyeccion de dependencias y Retrofit para hablar con el backend NestJS. Las capacidades offline-first (Room + WorkManager) y la UI definitiva se construyen en ramas posteriores.

## Stack

- Kotlin 2.0.20 + Jetpack Compose (BOM 2024.09.02)
- AGP 8.5.2 (Gradle 8.x)
- Hilt 2.52 (DI)
- Retrofit 2.11 + OkHttp 4.12 + kotlinx-serialization
- DataStore Preferences (sesion/token)
- Socket.IO 2.1.1 (se conecta en la rama UI)
- Room 2.6.1 + WorkManager 2.9.1 (incorporados en ramas siguientes)

## Estructura

```
mobile/
├── app/
│   ├── build.gradle.kts
│   └── src/main/java/com/mindshift/anxiety/
│       ├── MindShiftApplication.kt
│       ├── data/
│       │   ├── auth/AuthRepository.kt
│       │   └── remote/   (MindShiftApi, AuthInterceptor, dto/)
│       ├── di/NetworkModule.kt
│       └── presentation/
│           ├── MainActivity.kt
│           └── theme/Theme.kt
├── build.gradle.kts
├── settings.gradle.kts
├── gradle/libs.versions.toml
└── gradle.properties
```

## Generar el wrapper

Si tu maquina no tiene Gradle instalado, puedes generar el wrapper con Docker desde la carpeta `mobile/`:

```bash
docker run --rm -v "$PWD":/work -w /work gradle:8.10-jdk17 \
  gradle wrapper --gradle-version 8.10 --distribution-type bin
```

Despues:

```bash
./gradlew :app:assembleDebug
```

## Configuracion del backend

El build de debug apunta a `http://10.0.2.2:3000/` (loopback del emulador hacia la maquina host). Editar en `app/build.gradle.kts` para apuntar a un host real.

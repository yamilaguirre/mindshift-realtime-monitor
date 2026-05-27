# MindShift Realtime Anxiety Monitor

Plataforma distribuida (mobile + backend) que mide la ansiedad de los pacientes de la clinica MindShift a traves de un unico boton **"Tengo ansiedad"** y la visualiza en tiempo real en un dashboard. El sistema esta disenado para soportar 1.000.000 de pacientes concurrentes, rafagas de hasta 10.000 clicks por segundo y tolerancia cero a la perdida de datos.

## Tabla de contenidos

- [Planteamiento del problema](#planteamiento-del-problema)
- [Arquitectura](#arquitectura)
- [Stack](#stack)
- [Decisiones clave](#decisiones-clave)
- [Estrategia offline-first](#estrategia-offline-first)
- [Procesamiento en rafaga y tiempo real](#procesamiento-en-rafaga-y-tiempo-real)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Como ejecutarlo localmente](#como-ejecutarlo-localmente)
- [Como usar la app desde el emulador](#como-usar-la-app-desde-el-emulador)
- [Endpoints publicos del backend](#endpoints-publicos-del-backend)
- [Integracion continua](#integracion-continua)
- [Convenciones de ramas y commits](#convenciones-de-ramas-y-commits)
- [Licencia](#licencia)

## Planteamiento del problema

MindShift necesita una aplicacion movil ultra-simple con dos vistas:

1. Una pantalla con un unico boton "Tengo ansiedad".
2. Un dashboard que muestre el total acumulado del dia y un top 10 de pacientes mas activos, con un filtro por fecha en ambos.

El sistema cuenta cuantas veces presionan el boton todos los pacientes durante el dia y publica el resultado en tiempo real para los especialistas. La carga objetivo es de 1M de usuarios concurrentes con picos de 10k clicks/segundo y no se admite perdida de datos.

## Arquitectura

```
+--------------------+         (REST + WebSocket)            +-----------------------+
|   Android App      |  --------------------------------->   |     NestJS Backend     |
| (Kotlin + Compose) |                                       |   (modular monolith)   |
+--------------------+                                       +-----------+-----------+
   |        |                                                            |
   |        |  Room (offline batches)                                    | enqueue
   |        |  WorkManager (sync)                                        v
   |        |  Socket.IO (live dashboard)                          +----------+
   |        |                                                      | BullMQ   |
   |        +------------------------------------------------------+ workers  |
   |                                                                +-----+----+
   |                                                                      | persist
   |                                                                      v
   |                                                              +---------------+
   |                                                              |  PostgreSQL   |
   |                                                              | (source of    |
   |                                                              |   truth)      |
   |                                                              +---------------+
   |                                                                      ^
   |                                                                      |
   |                                                  realtime layer      |
   |                                                                      |
   |                                              +-----------------+     |
   +--------------------------------------------> |     Redis 7     |-----+
                                                  | counters/top/ps |
                                                  +-----------------+
```

- La app **nunca** depende de tener red para registrar un click: lo persiste en Room y lo agrupa en batches que sincroniza WorkManager.
- El backend recibe los batches, los encola en BullMQ (Redis) y responde 202 inmediatamente.
- Workers procesan cada batch de forma idempotente: insertan en Postgres (`click_batches` + `daily_stats` UPSERT con suma atomica) y actualizan los contadores en Redis (`INCRBY` global, sorted set `ZINCRBY` para el top).
- Tras cada batch persistido, el worker publica un mensaje en el canal `mindshift:channel:metrics`. Cualquier instancia Nest se suscribe a ese canal con su segundo cliente Redis y reemite por Socket.IO un evento `metrics:update` a los dashboards conectados.

## Stack

| Capa            | Tecnologia                                                                 |
| --------------- | -------------------------------------------------------------------------- |
| Mobile          | Kotlin 2.0, Jetpack Compose (BOM 2024.09), MVVM + ViewModel/StateFlow      |
| DI mobile       | Hilt 2.52, hilt-work, hilt-navigation-compose                              |
| Red mobile      | Retrofit 2.11 + OkHttp 4.12 + kotlinx-serialization                        |
| Offline mobile  | Room 2.6.1, DataStore Preferences, WorkManager 2.9.1                       |
| Realtime mobile | Socket.IO client 2.1                                                       |
| Backend         | NestJS 10 (modular), TypeORM 0.3 + PostgreSQL 16, Pino, class-validator    |
| Cola            | BullMQ 5 sobre Redis 7                                                     |
| Realtime        | @nestjs/websockets + Socket.IO + Redis Pub/Sub                             |
| Auth            | JWT (HS256) con Passport + bcrypt                                          |
| Devops local    | Docker Compose (postgres, redis, backend), GitHub Actions                  |

## Decisiones clave

- **Modular monolith en lugar de microservicios.** Para 10k clicks/segundo es suficiente y permite mantener una sola base de codigo, sin la complejidad operativa de microservicios.
- **Redis como capa de aceleracion, no como fuente de verdad.** Los contadores y el ZSET viven en Redis con TTL de 14 dias; PostgreSQL conserva el historial via `daily_stats` y `click_batches`.
- **BullMQ entre la API y los workers.** Aisla los picos de ingestion del procesamiento, permite reintentos automaticos con backoff exponencial y desacopla el writeback a Postgres del request lifecycle.
- **Idempotencia por `(patientId, localBatchId)`.** El cliente genera un `localBatchId` UUID por batch; el backend lo usa como `jobId` BullMQ y como llave UNIQUE en la tabla `click_batches`. Reintentos por red o por crash del worker no duplican ningun click.
- **Stateless.** No hay estado en memoria del proceso Nest; cualquier instancia puede escalar horizontalmente y todas reciben el mismo broadcast gracias a Redis Pub/Sub.
- **Mobile offline-first.** La operacion principal (registrar un click) escribe en Room en un solo paso; la red es una capa eventual sobre la que descansa la sincronizacion.

## Estrategia offline-first

```
       click()
          |
          v
   +---------------+   inserta evento
   |    Room       |   (click_events)
   +-------+-------+
           |
           v
+-----------------------+
|  ClickSyncWorker      |   enqueueUniqueWork (APPEND_OR_REPLACE)
|  (Hilt + WorkManager) |   - prepareBatchForSync agrupa eventos
+-----------+-----------+   - syncBatch hace POST /api/clicks/batch
            |
            v
   +-----------------+   exito -> batch SYNCED, eventos borrados
   |   Backend       |   fallo -> Result.retry (backoff exponencial)
   +-----------------+
```

- Cada click genera una fila `ClickEventEntity`.
- `prepareBatchForSync()` agrupa todos los eventos pendientes en un `ClickBatchEntity` con un `localBatchId` UUID, calculando `firstClickAt`/`lastClickAt` a partir de las marcas locales.
- WorkManager corre con constraint `NetworkType.CONNECTED` y backoff exponencial; si la red regresa, el sync arranca automaticamente.
- Cuando un batch llega al estado SYNCED se eliminan los eventos locales asociados para mantener el storage limitado.

## Procesamiento en rafaga y tiempo real

- El endpoint `POST /api/clicks/batch` valida un payload de hasta 100 batches con `class-validator`, calcula `bucketDate` (dia UTC), construye una lista de jobs BullMQ con `jobId = patientId--localBatchId` para idempotencia y responde `202 Accepted` inmediatamente.
- Los `ClickBatchProcessor` (workers) toman cada job y dentro de una transaccion:
  1. `INSERT ... ON CONFLICT DO NOTHING` en `click_batches`.
  2. `INSERT ... ON CONFLICT DO UPDATE SET clickCount = clickCount + EXCLUDED.clickCount` en `daily_stats`.
- Tras la persistencia, una pipeline Redis hace `INCRBY` del contador global, `ZINCRBY` del sorted set y `INCRBY` por paciente, todo con TTL de 14 dias.
- El worker publica el snapshot por el canal `mindshift:channel:metrics`. El `RealtimeGateway` se suscribe y reemite a todos los sockets conectados un evento `metrics:update`.
- Si se cae Redis, las escrituras a Postgres siguen intactas; los dashboards se rehidratan desde Postgres al expirar Redis.

## Estructura del repositorio

```
mindshift-realtime-monitor/
├── backend/                # API + workers NestJS
│   ├── src/
│   │   ├── analytics/      # counter / top / dashboard endpoints
│   │   ├── auth/           # JWT login y guards
│   │   ├── clicks/         # POST /clicks/batch + BullMQ processor
│   │   ├── config/         # configuration() factory + logger
│   │   ├── database/       # entidades, data-source y migraciones TypeORM
│   │   ├── health/         # /health
│   │   ├── patients/       # registro y lectura de pacientes
│   │   ├── queue/          # registro global de BullMQ
│   │   └── realtime/       # gateway WebSocket + Redis pub/sub
│   └── Dockerfile
├── mobile/                 # App Android
│   └── app/src/main/java/com/mindshift/anxiety/
│       ├── data/           # auth, local (Room), clicks, remote (Retrofit), realtime
│       ├── di/             # NetworkModule, StorageModule
│       ├── presentation/   # screens Compose + ViewModels + navigation
│       └── sync/           # WorkManager (ClickSyncWorker + Scheduler)
├── docs/architecture.md    # diagramas y notas de diseno
├── docker-compose.yml      # postgres, redis, backend
├── .env.example
├── .github/workflows/      # backend.yml, mobile.yml
└── README.md
```

## Como ejecutarlo localmente

### Pre-requisitos

- Docker 24+ con Docker Compose
- Node 20 (solo si quieres correr el backend fuera de Docker)
- JDK 17 y Android SDK 35 (para compilar el APK localmente)

### 1. Levantar postgres, redis y backend

```bash
cp .env.example .env
docker compose up -d postgres redis backend
```

Por defecto:

- Backend: `http://localhost:3000`
- Healthcheck: `curl http://localhost:3000/health`

### 2. Aplicar migraciones y datos de demo (primera vez)

```bash
cd backend
npm install
POSTGRES_HOST=localhost REDIS_HOST=localhost npm run migration:run
POSTGRES_HOST=localhost REDIS_HOST=localhost npm run seed
```

El seed crea tres pacientes: `patient1@mindshift.local` / `patient2@mindshift.local` / `patient3@mindshift.local`, todos con contrasena `mindshift123`.

### 3. Correr la app Android

Si tienes Gradle local (`brew install gradle`) o Android Studio, puedes saltarte el wrapper. Si no:

```bash
cd mobile
./gradlew :app:assembleDebug
```

El APK queda en `mobile/app/build/outputs/apk/debug/app-debug.apk`. Instalalo en el emulador y al iniciar sesion con uno de los pacientes podras presionar el boton y abrir el dashboard.

## Como usar la app desde el emulador

- El build de **debug** apunta a `http://10.0.2.2:3000/` (loopback de Android al host).
- Login con `patient1@mindshift.local` / `mindshift123`.
- Presiona "Tengo ansiedad" varias veces (puedes desactivar la red para confirmar que los clicks quedan en Room).
- Abre "Dashboard": veras `totalClicks` y el top 10 actualizandose en vivo via WebSocket.

## Endpoints publicos del backend

| Metodo | Ruta                          | Descripcion                                        | Auth |
| ------ | ----------------------------- | -------------------------------------------------- | ---- |
| GET    | `/health`                     | health-check liviano                               | -    |
| POST   | `/api/patients`               | crea un paciente                                   | -    |
| POST   | `/api/auth/login`             | login, devuelve `accessToken` JWT                  | -    |
| GET    | `/api/auth/me`                | datos del paciente autenticado                     | JWT  |
| POST   | `/api/clicks/batch`           | ingesta de batches (200 max), encola en BullMQ     | JWT  |
| GET    | `/api/analytics/counter?date` | contador global por dia                            | JWT  |
| GET    | `/api/analytics/top?date`     | top 10 pacientes por dia                           | JWT  |
| GET    | `/api/analytics/dashboard?date` | snapshot completo con `source` (`redis`/`postgres`) | JWT  |
| WS     | `/socket.io`                  | evento `metrics:update`                            | -    |

## Integracion continua

- `.github/workflows/backend.yml` -> levanta Postgres 16 y Redis 7 como service containers, corre `npm ci`, `lint`, `test`, `build`, `migration:run` y un smoke test contra `/health`.
- `.github/workflows/mobile.yml` -> JDK 17, valida el wrapper Gradle, ejecuta `:app:testDebugUnitTest`, `:app:assembleDebug` y publica el APK como artifact.

## Convenciones de ramas y commits

- `chore/...`  trabajo de bootstrap / infra del repositorio
- `feat/backend-...`  features del servicio NestJS
- `feat/mobile-...`  features de la app Android
- `ci/...`  pipelines de integracion continua
- `docs/...`  documentacion

Cada rama se mergea a `main` con `--no-ff` para preservar el historial. Los mensajes de commit siguen Conventional Commits (`feat`, `fix`, `chore`, `ci`, `docs`, `build`, `refactor`).

Para reproducir el historial:

```
git log --oneline --graph --all
```

## Licencia

MIT. Ver [LICENSE](./LICENSE).

# Arquitectura

Este documento amplia las decisiones clave del README y resume los flujos criticos del sistema.

## Modelo de datos (PostgreSQL)

### `patients`

| columna       | tipo            | nota                                            |
| ------------- | --------------- | ----------------------------------------------- |
| id            | uuid (PK)       | `gen_random_uuid()`                             |
| email         | varchar(120)    | unique                                          |
| fullName      | varchar(120)    |                                                 |
| passwordHash  | varchar(255)    | bcrypt cost 10, columna marcada `select: false` |
| createdAt     | timestamptz     | default `now()`                                 |

### `click_batches`

| columna       | tipo            | nota                                            |
| ------------- | --------------- | ----------------------------------------------- |
| id            | uuid (PK)       |                                                 |
| patientId     | uuid (FK)       | ON DELETE CASCADE                               |
| localBatchId  | varchar(80)     | generado por la app                             |
| clickCount    | integer         | numero total de clicks contenidos en el batch   |
| firstClickAt  | timestamptz     | menor timestamp del batch                       |
| lastClickAt   | timestamptz     | mayor timestamp                                 |
| bucketDate    | date            | derivado de `lastClickAt` (UTC)                 |
| receivedAt    | timestamptz     | default `now()`                                 |

UNIQUE `(patientId, localBatchId)` impone idempotencia: si BullMQ reintenta un job, el segundo `INSERT` retorna sin filas afectadas y el worker omite el resto del trabajo.

### `daily_stats`

| columna       | tipo            | nota                                          |
| ------------- | --------------- | --------------------------------------------- |
| id            | uuid (PK)       |                                               |
| patientId     | uuid (FK)       |                                               |
| bucketDate    | date            |                                               |
| clickCount    | bigint          | total acumulado del paciente para el dia      |
| updatedAt     | timestamptz     | default `now()`                               |

UNIQUE `(patientId, bucketDate)` permite el UPSERT atomico:

```sql
INSERT INTO daily_stats (patientId, bucketDate, clickCount, updatedAt)
VALUES ($1, $2, $3, now())
ON CONFLICT (patientId, bucketDate)
DO UPDATE SET clickCount = daily_stats.clickCount + EXCLUDED.clickCount,
              updatedAt  = now();
```

## Modelo de datos (Redis)

| llave                                   | tipo         | uso                                                          |
| --------------------------------------- | ------------ | ------------------------------------------------------------ |
| `mindshift:counter:YYYY-MM-DD`          | string       | `INCRBY` total de clicks del dia                             |
| `mindshift:top:YYYY-MM-DD`              | sorted set   | `ZINCRBY` por paciente, lectura via `ZREVRANGE 0 9 WITHSCORES` |
| `mindshift:patient:<patientId>:DATE`    | string       | contador por paciente, util para auditorias                  |
| `mindshift:channel:metrics`             | pub/sub      | snapshot publicado por workers, reemitido por gateway WS     |

Todas las llaves tienen TTL de 14 dias para que el "caliente" se mantenga acotado y el sistema se rehidrate desde Postgres si Redis pierde datos.

## Flujo de ingestion (camino feliz)

```
Mobile                Backend (API)            BullMQ            Worker            Redis           Postgres
  |                       |                      |                  |                |               |
  |--- POST /clicks/batch ->                     |                  |                |               |
  |       (JWT, hasta 100 batches)              |                  |                |               |
  |                       |--addBulk(jobs)--->  |                  |                |               |
  |  <--- 202 Accepted ---|                      |                  |                |               |
  |                       |                      |--process()-----> |                |               |
  |                       |                      |                  |--INSERT ON CONFLICT DO NOTHING ->|
  |                       |                      |                  |  (idempotente, retorna RETURNING id)|
  |                       |                      |                  |---------------------------- UPSERT daily_stats ->|
  |                       |                      |                  |--pipeline INCRBY/ZINCRBY ->|               |
  |                       |                      |                  |--PUBLISH metrics --->|                 |
  |                       |  <---- SUBSCRIBE ----|                  |                                       |
  |  <--- metrics:update -|  (Socket.IO emit a todos los sockets)  |                                       |
```

## Tolerancia a fallos

- **App offline**: los clicks viven en Room hasta que la red regrese; WorkManager hace backoff exponencial.
- **API caida**: la app puede acumular indefinidamente; el batch se reintenta hasta `SYNCED`.
- **Worker crash**: BullMQ reasigna el job; la combinacion `(patientId, localBatchId)` evita doble contabilizacion.
- **Redis caido**: las operaciones a Postgres siguen intactas; al volver Redis, la siguiente operacion repopula contadores. El endpoint `/api/analytics/dashboard` cae a `daily_stats` automaticamente.
- **Postgres caido**: el worker BullMQ falla la transaccion y reintenta; la API ya respondio `202` y los clicks siguen en la cola.

## Seguridad

- Login emite JWT firmado HS256 con expiracion configurable (`JWT_EXPIRES_IN`, por defecto 1d).
- Todas las rutas excepto `/health`, `POST /api/patients` y `POST /api/auth/login` exigen `Authorization: Bearer`.
- En produccion conviene cambiar `JWT_SECRET` (variables documentadas en `.env.example`).
- Sin TLS local: el backend permite `usesCleartextTraffic` en debug para usar `10.0.2.2` desde el emulador. En produccion se debe terminar TLS antes del backend.

## Decisiones explicitas que evite

- Kubernetes / Helm: complejidad innecesaria para la escala objetivo, Docker Compose alcanza.
- Microservicios: agregaria sobrecoste operativo sin beneficio para una sola team.
- Kafka: redundante teniendo BullMQ; el patron de procesamiento por batch + retries no requiere log-based event streaming.
- Clean Architecture exhaustiva: se prefirio una organizacion por modulos Nest y por capas (data/domain/presentation) en la app, claras y suficientes.
- Auth empresarial (OAuth2 con third-party): un JWT propio cumple el contrato de la prueba.

## Como escala (proyeccion)

1. Levantar N replicas del backend detras de un load balancer. Como cada instancia tiene su propio par de clientes Redis (commander + subscriber), todas reciben el mismo broadcast.
2. Aumentar `CLICKS_WORKER_CONCURRENCY` para que un mismo proceso consuma mas jobs en paralelo.
3. Si la base de datos se vuelve cuello de botella, mover `click_batches` a una tabla particionada por fecha (`bucketDate`) y dropear las particiones antiguas.
4. Para 100k clicks/s habria que separar workers en su propio deployment con replicas dedicadas (mismo binario, distinto comando de arranque).

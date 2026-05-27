# MindShift Backend

API NestJS 10 (modular monolith) que ingesta clicks de ansiedad, los procesa de forma asincrona a traves de BullMQ + Redis y persiste en PostgreSQL. Las metricas en tiempo real se publican por Socket.IO a partir del estado en Redis.

## Stack

- NestJS 10
- TypeORM 0.3 + PostgreSQL 16 (se incorpora en la rama `feat/backend-database-auth`)
- BullMQ + Redis 7 (se incorpora en `feat/backend-clicks-ingestion`)
- Socket.IO (se incorpora en `feat/backend-workers-realtime`)
- Pino para logging estructurado
- class-validator + ValidationPipe para DTOs

## Estructura

```
backend/
├── src/
│   ├── config/          # configuration() + logger config
│   ├── health/          # /health endpoint
│   ├── app.module.ts
│   └── main.ts
├── test/                # (e2e, se agrega cuando aplica)
├── Dockerfile
├── package.json
└── tsconfig*.json
```

## Scripts

| comando              | descripcion                                  |
| -------------------- | -------------------------------------------- |
| `npm run start:dev`  | servidor en watch mode (ts-node + nodemon)   |
| `npm run build`      | compila a `dist/`                            |
| `npm run start`      | corre `dist/main.js`                         |
| `npm run lint`       | ESLint sobre `src/` y `test/`                |
| `npm run test`       | jest unit                                    |

## Variables de entorno

Ver [`.env.example`](../.env.example) en la raiz del repositorio.

## Ejecucion local

Desde la raiz del repositorio:

```bash
cp .env.example .env
docker compose up -d postgres redis
cd backend
npm install
npm run start:dev
```

Endpoint de health-check:

```bash
curl http://localhost:3000/health
```

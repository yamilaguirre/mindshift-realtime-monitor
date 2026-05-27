# MindShift Realtime Anxiety Monitor

Plataforma distribuida (mobile + backend) para medir y visualizar en tiempo real la ansiedad de los pacientes de la clinica MindShift a traves de un unico boton "Tengo ansiedad". El sistema debe ser capaz de soportar 1M de pacientes concurrentes y rafagas de hasta 10.000 clicks por segundo sin perder un solo evento.

Este README inicial documenta el estado del bootstrap del repositorio. Cada rama de feature posterior amplia esta documentacion segun avanza la implementacion.

## Stack

- Backend: NestJS, PostgreSQL, Redis, BullMQ, Socket.IO
- Mobile: Android (Kotlin), Jetpack Compose, Room, WorkManager, Retrofit, Hilt
- Orquestacion local: Docker Compose
- CI: GitHub Actions

## Estructura del repositorio

```
mindshift-realtime-monitor/
├── backend/             # API NestJS (modular monolith)
├── mobile/              # App Android Kotlin + Compose
├── docs/                # Documentacion de arquitectura
├── docker-compose.yml   # Postgres + Redis + Backend
├── .env.example         # Plantilla de variables de entorno
├── LICENSE
└── README.md
```

## Como ejecutar (estado actual del bootstrap)

1. Clonar el repositorio.
2. Copiar el archivo de variables de entorno:
   ```bash
   cp .env.example .env
   ```
3. Levantar Postgres y Redis (el servicio `backend` aun no esta implementado en este punto):
   ```bash
   docker compose up -d postgres redis
   ```

Las instrucciones completas para correr el backend y la app mobile se documentan a medida que cada rama es integrada al `main`.

## Flujo de trabajo

Cada bloque del sistema se entrega en una rama dedicada con commits pequenos y un merge a `main` usando `--no-ff` para preservar el historial. Convencion de nombres:

- `chore/...` cambios de infraestructura del repositorio
- `feat/backend-...` features del servicio NestJS
- `feat/mobile-...` features de la app Android
- `ci/...` pipelines de integracion continua
- `docs/...` documentacion

## Licencia

MIT. Ver [LICENSE](./LICENSE).

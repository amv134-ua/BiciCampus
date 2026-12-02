# Proposal

## Why

El usuario necesita saber qué hay y dónde: cuántas bicis y patinetes disponibles y cuántos docks libres tiene cada estación (épica E1, US-1). Es la base de E2–E4 y, hoy, el repo no tiene código ni datos.

## What Changes

- Nuevo endpoint `GET /api/estaciones`: estaciones activas con `bicisDisponibles`, `patinetesDisponibles`, `docksLibres` y semáforo (`VACIA`/`LLENA`/`NORMAL`), ordenadas por nombre (E1 R1, R2, R3, R4, R7).
- CR1 (CA8): un vehículo `FUERA_DE_ESTACION` no ocupa dock ni cuenta como disponible.
- Scaffolding mínimo del monorepo (npm workspaces `apps/api` y `apps/web`), esquema SQLite y semilla E1 (8+1 estaciones, 60 bicis, 20 patinetes) más las 3 zonas de CR1 (`Z-01`, `Z-02`, `Z-03`).
- Reglas como funciones puras en `apps/api/src/domain/`.
- Fuera de alcance de este change: ficha de estación (US-2), búsqueda (US-3), batería baja (US-4), casos límite (US-5), crear zonas y los flujos de devolución libre de CR1 (US-6 a US-10; aquí solo se siembran las zonas), UI de listado.

## Capabilities

### New Capabilities
- `estaciones`: listado de estaciones activas con disponibilidad, docks libres y semáforo.

### Modified Capabilities

## Impact

- Código nuevo: `package.json` raíz, `apps/api` (Express 5, better-sqlite3, zod, Vitest + Supertest), `apps/web` (esqueleto Vite/React).
- Datos: `apps/api/data/bicicampus.db`, `npm run seed`.
- Contrato: enum `estado` de `Vehiculo` con `FUERA_DE_ESTACION` y campo `zonaId` (nullable, FK a la tabla `zona`, que la semilla puebla con 3 zonas).
- Decisiones aplicadas: Puerta 1 · E1 (puntos 1, 7 y 8).

# Tasks

## 1. Scaffolding

- [x] 1.1 Crear `package.json` raíz con workspaces `apps/api` y `apps/web` y scripts `dev`, `test`, `build`, `seed`; verificar con `npm install`.
- [x] 1.2 Crear `apps/api` (TS estricto, Express 5, better-sqlite3, zod, Vitest, Supertest; puerto 3001, prefijo `/api`); verificar con `npm run build -w apps/api`.
- [x] 1.3 Crear esqueleto `apps/web` (Vite + React, puerto 5173, proxy `/api`); verificar con `npm run build -w apps/web`.

## 2. Datos

- [x] 2.1 Esquema SQLite (`estacion`, `zona`, `vehiculo` con `FUERA_DE_ESTACION` y `zona_id` con FK) y función de semilla E1 + zonas `Z-01`/`Z-02`/`Z-03`; verificar con `it('[US-1] CA10 …')`: 9 estaciones, 80 vehículos, 112 docks activos, solo B-060 `AVERIADO` y las 3 zonas con su tipo.
- [x] 2.2 Script `npm run seed` idempotente a `apps/api/data/bicicampus.db`; verificar ejecutándolo dos veces con el mismo resultado.

## 3. Dominio y endpoint

- [x] 3.1 Funciones puras en `apps/api/src/domain/estaciones.ts` (docks libres, disponibles, semáforo); verificar con tests unitarios de R2, R3 y R4 (incl. LLENA gana a VACIA).
- [x] 3.2 `GET /api/estaciones` con repositorio, solo activas y orden con colación española; verificar con tests Supertest `it('[US-1] CA1 …')` a `CA7`.
- [x] 3.3 Tests `it('[US-1] CA8 …')` (P-017 `FUERA_DE_ESTACION` en `Z-01`) e `it('[US-1] CA9 …')` (B-060 averiada en `ST-08`); verificar que pasan.
- [x] 3.4 Verificación integral: hay un test `[US-1] CA1` a `CA10`, y `npm test` y `npm run build` en verde.

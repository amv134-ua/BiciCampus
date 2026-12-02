# Design

## Context

Repo sin código (ver proposal.md). Stack fijado en CLAUDE.md: Node 22, TypeScript estricto, Express 5, better-sqlite3, zod, Vitest + Supertest, npm workspaces. Fuente de verdad de datos: `docs/epicas/E1.md`; ampliación CR1 en `docs/epicas/CR1.md`.

## Goals / Non-Goals

**Goals:**
- Endpoint de listado correcto y testeable, con la lógica en funciones puras.
- Scaffolding mínimo que US-2 a US-5 reutilicen sin rehacer.

**Non-Goals:**
- UI de listado, tabla de zonas, ficha, búsqueda.

## Decisions

- **Dominio puro**: `apps/api/src/domain/estaciones.ts` con `calcularDisponibilidad(estacion, vehiculos)` y `semaforo(disponibles, docksLibres)`; sin acceso a BD ni reloj. Alternativa descartada: SQL agregado (reglas dispersas, difícil de testear).
- **Capas**: repositorio (SQLite) → dominio → ruta Express. La app se exporta como `createApp(db)` para Supertest con BD en memoria.
- **Esquema**: `estacion(id, nombre, capacidad, activa)`; `zona(id, nombre, tipo LIBRE|PROHIBIDA)`; `vehiculo(id, tipo, estacion_id NULL, estado, bateria NULL, zona_id NULL REFERENCES zona)`. `estado` incluye `FUERA_DE_ESTACION`. La semilla crea `Z-01`, `Z-02` y `Z-03` (CR1 C1) para que CA8 pueda poner P-017 en `Z-01` respetando la FK. Crear zonas por API queda para US-6.
- **Presentes**: `DISPONIBLE`, `RESERVADO`, `AVERIADO` con `estacion_id` = estación. Cualquier otro estado no ocupa dock.
- **Orden**: `Intl.Collator('es')` en memoria (8 filas), por decisión Puerta 1 nº 1; no `ORDER BY` de SQLite.
- **Semilla**: script `npm run seed` idempotente (borra y recrea); los tests usan BD en memoria con la misma función de semilla y modifican filas en su "Dado".
- **Respuesta**: `{ id, nombre, capacidad, bicisDisponibles, patinetesDisponibles, docksLibres, semaforo }[]`, 200. Sin errores de negocio en este endpoint.
- **Web**: solo el esqueleto de `apps/web` (Vite + React) con proxy `/api`, para que `npm run dev` arranque ambos.

## Risks / Trade-offs

- [Scaffolding amplio en la primera historia] → solo lo imprescindible; sin UI.
- [La tabla `zona` nace aquí, antes de US-6] → US-6 reutiliza la tabla y solo añade el endpoint de creación y su control de rol.

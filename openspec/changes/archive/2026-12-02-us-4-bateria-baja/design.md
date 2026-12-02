# Design

## Context

US-2 implementó `representarVehiculo` en `apps/api/src/domain/estaciones.ts`: batería baja si `tipo = PATINETE` y `bateria < 20`; `reservable = estado === 'DISPONIBLE' && !bateriaBaja`; `marca = 'batería baja'` o `null`. US-3 reutiliza esa función en `GET /api/vehiculos`. La ficha ya tiene tests (`[US-2] CA4`, unitarios de borde 19/20). La semilla fija P-017 = 20, P-018 = 19 y P-001 = 100 (E1).

## Goals / Non-Goals

**Goals:**
- Fijar R6 como requisito del catálogo, con los tres escenarios de US-4 como tests de aceptación.

**Non-Goals:**
- Cambiar la regla, validar filtros (US-5), UI.

## Decisions

- **Sin código de producción**: el comportamiento ya existe y está en el camino del catálogo; el change se reduce a spec y tests. Si un test falla, se corrige la función compartida y se avisa en el resumen.
- **Requisito en `vehiculos`** (ADDED), no en `estaciones`: describe el catálogo. El de la ficha ya vive en `estaciones` (US-2 CA4); ambos usan la misma función, por la decisión 5 de E1.
- **Tests**: `apps/api/test/vehiculos.api.test.ts`, usando la semilla, con `it('[US-4] CA1 …')` a `CA3`.

## Risks / Trade-offs

- [Change de poco código] → es lo correcto: duplicar la lógica rompería la decisión 5 de E1. La trazabilidad queda en los tests con id `[US-4]`.

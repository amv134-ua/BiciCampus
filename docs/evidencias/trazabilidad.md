# Trazabilidad

Cadena épica → historia → criterios de aceptación → spec → test → commit.

| Épica | Historia | Criterios | Spec | Test | Commit | CR |
|---|---|---|---|---|---|---|
| E1 · Estaciones y flota (`docs/epicas/E1.md`) | US-1 · Listar las estaciones con su disponibilidad (#1) | CA1 a CA10 (CA8 de CR1) | `openspec/specs/estaciones/spec.md` (requisitos: listar solo activas, orden por nombre, docks libres, disponibles por tipo, semáforo, datos semilla) | `apps/api/test/estaciones.api.test.ts` (`[US-1] CA1` a `CA9`); `apps/api/test/seed.test.ts` (`[US-1] CA10`); `apps/api/test/estaciones.domain.test.ts` (reglas R2 a R4, sin id de criterio) | `218298a` (implementación); `be53f79` (veredicto de revisión v1) | |
| E1 · Estaciones y flota (`docs/epicas/E1.md`) | US-2 · Consultar la ficha de una estación (#2) | CA1 a CA4 | `openspec/specs/estaciones/spec.md` (requisitos: ficha de una estación activa, vehículos de la ficha, batería baja en la ficha) | `apps/api/test/estaciones.api.test.ts` (`[US-2] CA1` a `CA4`); `apps/api/test/estaciones.domain.test.ts` (apoyo unitario, sin id de criterio) | `3596dc7` (implementación); `2884be3` (veredicto de revisión v1) | |
| E1 · Estaciones y flota (`docs/epicas/E1.md`) | US-3 · Buscar vehículos con filtros combinables (#3) | CA1 a CA6 (CA7 a CA10 pendientes de CR1) | `openspec/specs/vehiculos/spec.md` (requisitos: búsqueda con filtros combinables; orden por id) | `apps/api/test/vehiculos.api.test.ts` (`[US-3] CA1` a `CA6`); `apps/api/test/vehiculos.domain.test.ts` (apoyo unitario, sin id de criterio) | `cddf296` (implementación); `1bd2996` (veredicto de revisión v1) | |

Changes archivados: `openspec/changes/archive/2026-12-02-us-1-listar-estaciones/`; `openspec/changes/archive/2026-12-02-us-2-ficha-estacion/`; `openspec/changes/archive/2026-12-02-us-3-buscar-vehiculos/`.
Veredictos del revisor: `docs/trabajo/revision-US-1-v1.md` (APROBADO, vuelta 1); `docs/trabajo/revision-US-2-v1.md` (APROBADO, vuelta 1); `docs/trabajo/revision-US-3-v1.md` (APROBADO, vuelta 1). Puerta 3 de las tres en `.claude/memory/decisiones.md`.

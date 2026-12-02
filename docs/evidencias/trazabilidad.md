# Trazabilidad

Cadena épica → historia → criterios de aceptación → spec → test → commit.

| Épica | Historia | Criterios | Spec | Test | Commit |
|---|---|---|---|---|---|
| E1 · Estaciones y flota (`docs/epicas/E1.md`) | US-1 · Listar las estaciones con su disponibilidad (#1) | CA1 a CA10 (CA8 de CR1) | `openspec/specs/estaciones/spec.md` (requisitos: listar solo activas, orden por nombre, docks libres, disponibles por tipo, semáforo, datos semilla) | `apps/api/test/estaciones.api.test.ts` (`[US-1] CA1` a `CA9`); `apps/api/test/seed.test.ts` (`[US-1] CA10`); `apps/api/test/estaciones.domain.test.ts` (reglas R2 a R4, sin id de criterio) | `218298a` (implementación); `be53f79` (veredicto de revisión v1) |

Change archivado: `openspec/changes/archive/2026-12-02-us-1-listar-estaciones/`.
Veredicto del revisor: `docs/trabajo/revision-US-1-v1.md` (APROBADO, vuelta 1). Puerta 3 en `.claude/memory/decisiones.md`.

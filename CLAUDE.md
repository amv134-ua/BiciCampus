# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Antes de trabajar

**Lee `.claude/memory/decisiones.md`** antes de empezar cualquier tarea. Ahí se registran las decisiones del equipo. Las lecciones aprendidas van en `.claude/memory/lecciones.md`.

## Estado del repo

Repo de equipo del hackathon **NTT DATA x UPV Agentic Engineering Hackathon** (1–3 dic 2026). Todavía no hay código (`apps/`, `package.json`): hay OpenSpec inicializado (`openspec/specs/` aún vacío), épicas descargadas (`docs/epicas/`), reglas del evento (`.claude/hints/`) y el hook de presupuesto (`.claude/hooks/budget.js`).

**Lo que se evalúa es el sistema de agentes** (60 %) que construye BiciCampus, no la app (15 %). El producto **no lleva IA**. Solo cuenta lo que esté en `main` el día 3 a las 17:30.

## Wiki del evento y épicas

URL correcta de la wiki: **https://salvador-manzanera-ntt.github.io/NTTDATAxUPV-Agentic-Hackathon/**

(`.claude/hints/epicas.md` tiene una errata: escribe "Hackthon". Usa "Hackathon".)

- Épicas: `<wiki>/epicas/E0.md` … `E5.md`; índice en `<wiki>/epicas/index.json`. CR1 y CR2 se publican el día 2 (17:45 y 18:15); no intentar adivinarlos antes.
- Se descargan con `WebFetch` (`curl` solo vale contra localhost, `wget` está prohibido). Guardar la épica **íntegra** en `docs/epicas/` y no editarla. Los códigos de error de las épicas son contrato.
- Un cambio de requisitos no sustituye a la épica: se abre un *change* nuevo de OpenSpec que modifica las specs existentes.

## Contexto del proyecto (E0)

**BiciCampus**: bicis y patinetes compartidos del campus de Vera (UPV). 60 bicis y 20 patinetes eléctricos en 8 estaciones. Problemas: estaciones vacías o llenas según la hora, patinetes sin batería, bicis averiadas aún "disponibles", costes opacos. Se pide una plataforma que gestione el préstamo con reglas claras, cobre lo justo, atienda averías y diga al operario dónde ir.

Misión: diseñar un sistema de agentes con Claude Code que construya BiciCampus con **Spec-Driven Development (OpenSpec)**. Fases a agentizar: requisitos → planificación → implementación → calidad y seguridad → entrega.

Roles (sin autenticación real: basta un selector de usuario demo; nada de login/JWT/OAuth):

| Rol | Puede |
|---|---|
| `USUARIO` | Consultar estaciones, reservar, desbloquear/devolver, contratar bono, reportar incidencias |
| `OPERARIO` | Atender la cola de incidencias |
| `GESTOR` | Panel de indicadores de la flota |

Usuarios semilla: u1 Laia Ferrer (USUARIO, sin bono) · u2 Marc Soler (USUARIO, `BONO_PLUS` 15-nov→14-dic-2026) · u3 Nerea Climent (USUARIO, `BONO_BASICO` 1→30-nov-2026, caducado; dos préstamos excedidos el 2 y 20 nov) · u4 Pau Gisbert (OPERARIO) · u5 Joan Martí (GESTOR).

### Glosario

- **Estación**: punto fijo de recogida/devolución con número limitado de docks.
- **Dock**: plaza de una estación; libre = sin vehículo.
- **Vehículo**: `BICI` (`B-001`…) o `PATINETE` eléctrico (`P-001`…, con batería).
- **Reserva**: bloqueo de un vehículo durante **10 minutos** antes de desbloquearlo.
- **Préstamo (viaje)**: uso desde el desbloqueo hasta la devolución. Código legible `BC-7K3Q`.
- **Bono**: suscripción con ventajas de tarifa (E3).
- **Incidencia**: avería o problema sobre un vehículo (E4).

E1 es la fuente de verdad de estaciones y vehículos; las demás épicas se apoyan en ella. Orden de construcción: **E1 → E2 → E3 → E4** (E5 stretch).

### Requisitos no funcionales

- Arranque local con `npm install && npm run dev`, sin Docker ni servicios externos. SQLite con seed (`npm run seed`).
- API REST/JSON; errores de negocio `409`/`422` con `{ code, message }`.
- UI en castellano, responsive, accesible (labels, contraste).
- Reloj inyectable (reglas con `now: Date`); horas en `Europe/Madrid`.
- Importes en **céntimos** (enteros); se muestran en euros con coma decimal.
- Fuera de alcance: autenticación real, mapa, GPS, tiempo real. Nada de IA en el producto.

## Stack y comandos (previstos, aún no existen)

Node 22 + TypeScript estricto, Express 5, `better-sqlite3`, `zod`, React + Vite, Vitest + Supertest; npm workspaces `apps/api` (puerto 3001, prefijo `/api`, BD `apps/api/data/bicicampus.db`) y `apps/web` (puerto 5173, proxy `/api`). El CI (`.github/workflows/ci.yml`) ejecuta `npm ci`, `npm run build`, `npm test`. Scripts raíz esperados: `dev`, `test`, `build`, `seed`.

- Test de un fichero: `npx vitest run <ruta>` (en el workspace correspondiente).
- Reglas de negocio como funciones puras en `apps/api/src/domain/`.
- Un test por criterio de aceptación con el id de historia: `it('[US-12] CA2 …')`.

## Flujo y convenciones

- Historias = GitHub Issues (label `historia`, título `[US-<n>] …`, "Parte de la épica <ID>", criterios Gherkin). Una rama por historia/change; PR a `main` con `Closes #<n>`.
- OpenSpec: `/openspec-explore`, `/openspec-propose`, `/openspec-apply-change`, `/openspec-archive-change`. La spec manda: si código y spec divergen, se corrige la spec y luego el código.
- Los agentes se pasan **rutas de fichero**, no contenido. Quien escribe código no lo valida; puertas humanas en historias, spec y veredicto de QA.
- Modelos: Sonnet por defecto, Haiku para tareas mecánicas, Opus solo justificado (en `docs/evidencias/`). Presupuesto ~50 $ por persona; informe con `node .claude/hooks/budget.js report`.
- No modificar `.claude/settings.json`, `.claude/hooks/**`, `.github/workflows/**`; ajustes personales en `.claude/settings.local.json`. Prohibido leer `.env*` y claves.
- Trabajo en curso en `docs/trabajo/`; evidencias para el jurado en `docs/evidencias/` (`sistema-agentes.md`, `trazabilidad.md`, `cambios-requisitos.md`, `coste.md`, `lecciones.md`). Las cifras del pitch deben coincidir con las del repo.

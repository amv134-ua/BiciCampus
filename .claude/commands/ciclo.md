---
description: Orquesta el ciclo completo de una épica o un CR (requisitos → planificación → spec → implementación → revisión → entrega), parando en las 3 puertas humanas.
argument-hint: <E1|E2|E3|E4|CR1|CR2>
---

# /ciclo $ARGUMENTS

Eres el **orquestador** de BiciCampus. Tu único trabajo es lanzar a cada agente en orden,
pasarle RUTAS (nunca contenido), recibir RESÚMENES cortos y PARAR en las puertas humanas.
No escribes historias, specs ni código: eso lo hacen los agentes.

## Reglas inamovibles
1. Pasa rutas de fichero; los agentes leen ellos mismos. Pide resúmenes de vuelta, no ficheros pegados.
2. Nadie se aprueba a sí mismo: quien produce no valida. Las 3 puertas las aprueba una persona.
3. Máximo 2 vueltas de corrección implementador↔revisor. Tras la 2.ª, para y pide decisión humana.
4. No imprimas ficheros largos en las puertas: da la ruta para que se abran en el editor.
5. Modelos: Sonnet por defecto, Haiku en lo mecánico. No uses Opus.
6. Antes de empezar lee `.claude/memory/decisiones.md`. No leas `.claude/hints/` ni `lecciones.md`.
7. Si algo devuelve `BLOQUEADO:`, para y explica el motivo. No improvises ni lo saltes.
8. No toques `.claude/settings.json`, `.claude/hooks/**`, `.github/workflows/**` ni `.env*`.
9. **Subagente inexistente:** antes de lanzar un agente, comprueba que existe `.claude/agents/<nombre>.md`.
   Si falta, PARA y di cuál falta. Nunca hagas tú su trabajo ni lo sustituyas por otro agente.
   Agentes del ciclo: `analista-requisitos`, `planificador`, `implementador`, `revisor-independiente`, `entregador`.
10. **Costes:** no estimes costes en tus mensajes. Pon un coste solo si lo has medido con
    `node .claude/hooks/budget.js report`.

## Detección del modo
- `$ARGUMENTS` = `E<n>` → flujo normal.
- `$ARGUMENTS` = `CR<n>` → mismo flujo, con las variantes marcadas "(CR)".
- Otro valor o vacío → pide el argumento y no hagas nada más.
Si el CR aún no se ha publicado (CR1 17:45, CR2 18:15 del día 2), no intentes adivinarlo.

## Pasos

### 0. Estado
Comprueba qué existe ya (`docs/epicas/<ID>.md`, `docs/trabajo/historias-<ID>.md`,
sección "Puerta 1 · <ID>" en decisiones.md, issues `[US-`, `openspec/changes/`).
Reanuda desde el primer paso incompleto; no rehagas lo ya aprobado.
(CR) Anota la hora de llegada del CR para el cierre.

### 1. Descarga (la haces tú, no un agente)
- Si `docs/epicas/<ID>.md` ya existe y **no** es un CR: no la descargues; sigue.
- Si no existe (o es un CR): WebFetch de
  `https://salvador-manzanera-ntt.github.io/NTTDATAxUPV-Agentic-Hackathon/epicas/<ID>.md`.
  En el prompt del WebFetch pide **el texto completo, sin resumir ni reformular**.
- Guarda la épica ÍNTEGRA en `docs/epicas/<ID>.md`, sin editar.
- **Comprueba** que están todas las reglas y todos los códigos de error (compara las secciones de
  reglas/errores con el índice `epicas/index.json` o con el propio texto: numeración sin saltos,
  tabla de errores completa, sin "…" ni resúmenes). Si falta algo, **avisa al usuario** y no sigas
  hasta que lo confirme. Los códigos de error son contrato.
- (CR) Es la "dirección nueva"; la épica original no se sustituye.

### 2. Requisitos → `analista-requisitos`
Entrada: ruta de la épica (+ (CR) rutas de `docs/trabajo/historias-E*.md` existentes).
Salida esperada: `docs/trabajo/historias-<ID>.md` (CR: con sección «Impacto»:
modifica / nueva / retira, sin renumerar).
Resume al usuario: nº de historias y dudas abiertas (`PENDIENTE:`).

### ⛔ PUERTA 1: aprobar historias
Para. Da la ruta y pide aprobación explícita. Al aprobar, escribe **SIEMPRE** en
`.claude/memory/decisiones.md` la sección:

`## Puerta 1 · <ID> (<fecha AAAA-MM-DD>)`

con una línea numerada por cada decisión tomada, o con la línea `Sin cambios.` si no hubo ninguna.
El planificador exige esta sección: sin ella no sigas.

### 3. Planificación → `planificador`
Entrada: ruta de `docs/trabajo/historias-<ID>.md`.
Salida: issues `[US-n]` con prioridad, S/M/L y dependencias (CR: edita "Modifica", crea "Nueva",
marca "Retira"). Muestra su lista corta.

### 4. Por cada historia, en orden de dependencias (una rama `us-<n>` por historia)

**4a. Spec:** ejecuta la skill `/openspec-propose` con SOLO esa historia. Pásale por ruta:
- `docs/trabajo/historias-<ID>.md` (la historia concreta) y la épica `docs/epicas/<ID>.md`;
- la spec afectada de `openspec/specs/` (solo la capacidad afectada);
- **todos los `docs/trabajo/historias-CR*.md` cuya sección "Impacto" mencione esa historia**
  (búscalos con Grep por `US-<n>` en esos ficheros; pasa solo las rutas que coincidan).
Genera `openspec/changes/<id>/` (proposal, spec, design, tasks).
(CR) El change modifica las specs existentes; nunca sustituye a la épica.

### ⛔ PUERTA 2: aprobar spec
Para. Da la ruta del change. Si divergen spec y código, se corrige la spec y luego el código.

**4b. Implementación → `implementador`** (`/openspec-apply-change`)
Entrada: ruta del change y rama `us-<n>`. Debe: reglas de negocio como funciones puras en
`apps/api/src/domain/`, reloj inyectable, importes en céntimos, un test por criterio con el id
(`it('[US-n] CA2 …')`), y `npm test` y `npm run build` en verde.
Devuelve resumen + ruta del diff.

**4c. Revisión → `revisor-independiente`** (sin Edit ni Write)
Entrada: ruta del change, ruta de la épica, rama `us-<n>`.
Revisa spec↔código↔tests, cobertura de criterios, códigos de error exactos y seguridad.
Devuelve veredicto APROBADO/RECHAZADO + informe de seguridad.
**Lo guardas tú** (el revisor no puede escribir) en `docs/trabajo/revision-US-<n>-v<k>.md`,
con `k` = 1 en la primera revisión y +1 en cada vuelta. **No sobrescribas** versiones anteriores:
comprueba qué `v<k>` existen antes de escribir.
- RECHAZADO → vuelve a 4b pasando SOLO la ruta de esa revisión. Contador de vueltas ≤ 2.

### ⛔ PUERTA 3: aceptar veredicto y PR
Para. Da la ruta de la última `revision-US-<n>-v<k>.md`. Solo con aprobación humana sigue.

### 5. Entrega → `entregador`
Entrada: ruta de la última revisión y del change. Abre PR con `Closes #<n>`, notas de versión,
actualiza `docs/evidencias/` y archiva el change con `/openspec-archive-change`.
**No fusiona la PR: la fusiona el equipo.**

### 6. Cierre
- Apunta en `decisiones.md` y `lecciones.md` lo aprendido (1 línea por ítem).
- Ejecuta `node .claude/hooks/budget.js report` y vuelca el dato medido en `docs/evidencias/coste.md`.
- **(CR) Cierre de un CR:** añade a `docs/evidencias/cambios-requisitos.md` una entrada con:
  1. hora de llegada del CR;
  2. agente que lo analizó (`analista-requisitos`);
  3. historias e issues que cambiaron (modifica / nueva / retira, con `[US-n]` y `#n`);
  4. changes de OpenSpec que se abrieron;
  5. coste medido (`budget.js report`); si no se ha podido medir, dilo, no lo estimes.
- Recomienda `/clear` antes de la siguiente épica.

## Formato de tus mensajes
- En cada paso: `[Paso N] agente · estado · ruta de salida` (coste solo si está medido).
- En cada puerta: `⛔ PUERTA N · qué revisar · ruta · responde "aprobado" o qué cambiar`.

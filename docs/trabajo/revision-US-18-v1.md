# Revisión US-18 · v1

Veredicto del `revisor-independiente` (el orquestador lo guarda porque el revisor no tiene Write). Historia US-18 (agrupa US-19 y US-20) · change `us-18-completar-tareas` · rama `us-18-completar-tareas` · vuelta 1.

## VEREDICTO: APROBADO

La Puerta 2 consta en `decisiones.md`. El árbol estaba limpio y la rama es la correcta.

## Tests y build

- `npm run build` (api y web): OK.
- `npm test`: api 748 pasan / 0 fallan (68 ficheros); web 101 pasan / 0 fallan (10 ficheros).
- Sin `.skip`, `.only` ni `.todo` en los tests nuevos.

## Cobertura de criterios

| Criterio | Test | Estado |
|---|---|---|
| US-18 CA1 a CA15 | `completar-reponer-retirar.api.test.ts` (15 `it` con id; CA2 además con test de borde de docks exactos); dominio CA1, CA2, CA4 a CA11 en `completar-tareas.domain.test.ts` | OK |
| US-19 CA1 a CA7 | `completar-reponer-retirar.api.test.ts` (7 `it`); dominio CA1, CA2, CA4, CA6, CA7 | OK |
| US-20 CA1 a CA7 | `completar-recoger-recargar.api.test.ts` (7 `it`; CA1 y CA4 incluyen el hilo de P-017 y la ficha de ST-02) | OK |
| Interfaz | `[US-18] UI`, `[US-19] UI`, `[US-20] UI` en `SeccionTareas.test.tsx`; mensajes en `errores.test.tsx` | OK |

## Implementación contra la spec

- Orden rol → id → tarea → `ASIGNADA` → titular → cuerpo → vehículos → docks, en `app.ts` y `domain/rebalanceo.ts`. Códigos y estados HTTP coinciden con la spec.
- Atomicidad: `completarTarea` va en `db.transaction`; los rechazos devuelven antes de cualquier `UPDATE` y el `UPDATE` de la tarea es lo último. Los tests comprueban tarea y vehículos intactos tras un rechazo.
- `RECOGER` reutiliza `recogerVehiculo` con rol `OPERARIO`; no duplica `validarRecogida`.
- `hechaEn` sale del reloj inyectado (`ahora.toISOString()`); no hay `new Date()` ni `Date.now()` en las funciones puras nuevas.
- `zod` `.strict()` por tipo; `RECARGAR` ignora el cuerpo, como dice el design.

## Integridad

- `openspec/specs` sin cambios; el change es nuevo y sus ficheros solo se añaden.
- `tasks.md`: la 4.3 sigue SIN marcar; las demás casillas se corresponden con trabajo hecho.
- Sin cambios en `package.json`, `package-lock.json`, `.claude/` ni `.github/`.

## Hallazgos

- Bloqueantes: ninguno. Mayores: ninguno.
- MENOR-1 · `domain/rebalanceo.ts` (`validarMovimiento`, rama `!e.destino`): casi inalcanzable en `REPONER` (el destino es la estación de la tarea, que existe). Inofensivo y coherente con el design (decisión 5).
- MENOR-2 · `apps/web/src/errores.ts`: el mensaje de `NO_ES_TITULAR` es ahora genérico («el préstamo o la tarea»); pierde precisión pero no rompe tests ni normas. Se podría distinguir por contexto.

## Juicio de los puntos declarados por el implementador

1. `REPONER` con destino inexistente: no es desviación. La spec solo fija `ESTACION_NO_OPERATIVA` para `RETIRAR`; en `REPONER` el destino es la estación de la tarea y un origen inexistente da `VEHICULO_NO_DISPONIBLE`, como dice el design.
2. Texto de `NO_ES_TITULAR`: aceptable (ver MENOR-2); ningún test original lo asertaba.
3. `SeccionTareas.test.tsx`: con `--ignore-cr-at-eol`, las únicas líneas eliminadas son la firma de `abrir` y las llamadas con `[]` y con `'u4'` fijo, sustituidas por `ESTACIONES` y por el parámetro `usuario = 'u4'` (el valor por defecto conserva el comportamiento anterior). No se borró ni debilitó ningún `it` ni aserción. El paso a LF es solo de formato. En `errores.test.tsx` solo hay líneas añadidas.
4. Vehículo de `RECOGER` inexistente → `VEHICULO_NO_DISPONIBLE`: aceptable.

## Informe de seguridad

- Validación de entrada: OK (id y cuerpo con `zod`, cuerpo `.strict()`).
- SQL: OK, todo con `prepare` y `?`.
- Autorización por rol: OK; `exigirOperarioTareas` va primero y el titular debe coincidir con `asignadaA` (CA11 y CA12 lo prueban).
- Web: OK, sin `dangerouslySetInnerHTML`; los ids se envían como JSON.
- Secretos y ejecución: OK, sin `.env*`, `eval` ni acceso a ficheros.
- Mensajes de error: OK, solo `{ code, message }` fijos.
- Dependencias: `package-lock.json` no cambia; `npm audit` no necesario.

Spec desviada: ninguna.

# Revisión US-1 · change `ui-e1-e2` · v2

- Historia: US-1 (principal; el change cubre las pantallas de E1 y E2, sin historia nueva)
- Change: `openspec/changes/ui-e1-e2/`
- Rama: `us-1-ui-e1-e2` (diff: `git diff main...HEAD`)
- Vuelta de revisión de este change: 1 (la numeración `v2` continúa a `revision-US-1-v1.md`, del change original `us-1-listar-estaciones`)
- Puerta 2: `.claude/memory/decisiones.md`, sección «Puerta 2 · US-1 · ui-e1-e2»

## VEREDICTO: APROBADO

Sin hallazgos BLOQUEANTE ni MAYOR. Todos los escenarios con test automático están cubiertos con aserciones reales. El único sin test es el de desbordamiento en móvil (360 px), que es de verificación manual y está previsto (tarea 8.2).

## Tests y build (ejecutados por el revisor)

- `npm run build` en la raíz: OK (tsc y vite build).
- `npm test` en la raíz: api 33 ficheros y 251 tests pasan; web 5 ficheros y 33 tests pasan; 0 fallan.
- `npm audit --omit=dev`: 0 vulnerabilidades.

## Integridad

- El diff contra `main` no toca `apps/api`, `openspec/specs`, `.claude`, `.github` ni `docs`.
- `tasks.md` solo cambia por casillas; la 8.2 sigue sin marcar.
- `apps/web/package.json` añade exactamente las 5 devDependencies autorizadas (`@testing-library/jest-dom`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `vitest`); `package-lock.json` solo añade sus paquetes transitivos.
- Los 3 commits llevan prefijo `[US-1]`; árbol limpio; la Puerta 2 consta en `decisiones.md`.

## Cobertura de criterios (tests en `apps/web/src`)

| Escenario | Test | Estado |
|---|---|---|
| El selector ofrece los cinco usuarios demo | `App.test.tsx:75` | OK |
| Las peticiones llevan el usuario elegido | `App.test.tsx:88` | OK |
| Cada estación muestra su disponibilidad | `App.test.tsx:102` | OK |
| El semáforo se distingue por texto | `App.test.tsx:114` | OK |
| La ficha lista los vehículos de la estación | `App.test.tsx:124` | OK |
| Un patinete con batería baja lleva la marca | `App.test.tsx:131` | OK |
| Estación inexistente | `App.test.tsx:146` | OK |
| Buscar patinetes con batería mínima | `App.test.tsx:166` | OK |
| Búsqueda sin resultados | `App.test.tsx:179` | OK |
| Los filtros tienen etiqueta | `App.test.tsx:188` | OK |
| Batería fuera de rango | `App.test.tsx:198` | OK |
| Reservar un vehículo | `App.test.tsx:220` | OK |
| Desbloquear un vehículo | `App.test.tsx:234` | OK |
| Batería insuficiente al desbloquear | `App.test.tsx:247` | OK |
| Fuera de horario | `App.test.tsx:262` | OK |
| Código desconocido | `App.test.tsx:280`, `errores.test.tsx:25` | OK |
| Servidor no disponible | `App.test.tsx:290`, `errores.test.tsx:32` | OK |
| El préstamo en curso sobrevive a la recarga | `App.test.tsx:304` | OK |
| Sin préstamo no se muestra el panel | `App.test.tsx:312` | OK |
| Devolver en una estación | `App.test.tsx:319` | OK |
| Cambiar de usuario recarga el préstamo | `App.test.tsx:338` | OK |
| Estación llena al devolver | `App.test.tsx:353` | OK |
| Cada código de E1 y E2 tiene mensaje propio | `errores.test.tsx:14` | OK |
| Todos los controles tienen nombre accesible | `App.test.tsx:370` | OK |
| El contraste de la paleta cumple AA | `estilos.test.ts:32` | OK |
| La hoja de estilos se adapta a pantallas estrechas | `estilos.test.ts:40` | OK |
| Sin desbordamiento horizontal en móvil | verificación manual (tarea 8.2) | **no verificado** |

Los nombres de los tests coinciden con los de la spec; sin `.skip`, `.only` ni `.todo`; los mocks usan `Response` reales con los formatos de la API. `humo.test.tsx` es un test de humo sin escenario asociado (inocuo) y `api.test.ts` añade comprobaciones del cliente.

## Hallazgos

- H1 · MENOR · `apps/web/src/api.ts:91` · Un error HTTP sin `{ code }` (p. ej. un 500 con HTML) se muestra como «no se pudo contactar con el servidor». No incumple la spec, que solo define el caso sin respuesta. Opcional: mensaje genérico distinto.
- H2 · MENOR · `apps/web/src/estilos.test.ts:22-28` · El test de contraste solo evalúa reglas con color y fondo hexadecimales declarados a la vez; los pares con variables o heredados no se comprueban. Pasa con al menos 8 pares: cumple la spec, cobertura parcial.
- H3 · MENOR · `openspec/changes/ui-e1-e2/tasks.md` (8.2) · El escenario manual de 360 px y el flujo con la API sembrada siguen pendientes; no verificados por el revisor.

## Estándares

- `X-Usuario-Id` viaja en todas las peticiones (todas pasan por `pedir`, `api.ts:72`).
- Los 16 códigos tienen mensaje propio (`errores.ts:1-18`).
- Hora de reserva en `Europe/Madrid` (`App.tsx:19`); reloj inyectable con la prop `ahora`.
- Accesibilidad: etiquetas, `role="alert"` y `role="status"`, `:focus-visible` (`estilos.css:139`), botones con `min-height: 44px` y `@media (min-width: 640px)`.

## Informe de seguridad

- Entrada: OK. Sin `dangerouslySetInnerHTML`, `innerHTML`, `eval` ni `new Function` en `apps/web/src`.
- Render del `message` de la API: OK, como texto de React (`AvisoError.tsx:13`).
- URLs e ids: OK, `encodeURIComponent` en `api.ts:99`, `110`, `112` y `115` y `URLSearchParams` para los filtros.
- Secretos y `.env*`: ausentes del diff.
- SQL y autorización en servidor: no aplica (el change no toca `apps/api`).
- Dependencias: OK. `npm audit --omit=dev` da 0 vulnerabilidades; las nuevas son solo de desarrollo.
- Mensajes de error: sin datos internos; para códigos conocidos se usa un catálogo propio.

## SPEC-DESVIADA

Ninguna.

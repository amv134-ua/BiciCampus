# Revisión US-1 · change `ui-e1-e2` · v3 (vuelta 2: enmienda)

- Historia: US-1 (principal; el change cubre las pantallas de E1 y E2, sin historia nueva)
- Change: `openspec/changes/ui-e1-e2/`
- Rama: `us-1-ui-e1-e2` (diff completo: `git diff main...HEAD`; diff de la enmienda: `git show 13c5fc7`)
- Vuelta de revisión de este change: 2. No responde a un rechazo: revisa la corrección pedida por el usuario tras su verificación manual. Revisión anterior: `docs/trabajo/revision-US-1-v2.md` (APROBADO).
- Puerta 2: `.claude/memory/decisiones.md`, secciones «Puerta 2 · US-1 · ui-e1-e2» y «… · enmienda tras la revisión v2»

## VEREDICTO: APROBADO

Un APROBADO es una recomendación del revisor, no la aprobación de la Puerta 3.

## Tests y build (ejecutados por el revisor, en la raíz)

- `npm run build`: OK (tsc y vite).
- `npm test`: API 251 pasan, 0 fallan (33 ficheros); web 36 pasan, 0 fallan (5 ficheros): los 33 anteriores más 3 nuevos.

## Cobertura de la enmienda

- `[US-1] UI Singular con una sola unidad` (`App.test.tsx:114`): CPI con «1 bici» y «1 patinete», «0 patinetes» en ETSA, y que no aparezca «1 bicis». OK.
- `[US-23] UI El aviso de error queda a la vista`: `scrollIntoView` simulado con `vi.fn()`, se asierta que se llama y que `document.activeElement` es el aviso tras un 409 `BATERIA_INSUFICIENTE`. OK.
- `[US-23] UI Un segundo error también queda a la vista`: con un aviso ya visible, `blur()`, nueva acción fallida, y se espera más llamadas a scroll y el foco en el nuevo `alert`; no depende de un montaje nuevo. OK.
- El `afterEach` restaura `Element.prototype.scrollIntoView`. Sin `.skip`, `.only` ni `.todo`.

## Implementación

- `AvisoError.tsx`: `useEffect` con dependencia `[error]`; cada fallo crea un objeto nuevo con `comoError(e)`, así que el efecto se dispara también con un segundo error. `scrollIntoView?.()` y `focus()` sobre un `role="alert"` con `tabIndex={-1}`; texto y rol sin cambios.
- Singular: `plural.ts` es una única función (`plural`, con `bicis` y `patinetes` derivadas), usada por `ListaEstaciones.tsx` y `FichaEstacion.tsx`.
- `tasks.md`: solo cambian las casillas 9.1, 9.2 y 9.3. **La casilla 8.2 sigue SIN marcar** (`tasks.md:36`), como se pidió.
- Integridad: el diff contra `main` no toca `apps/api` ni `openspec/specs`; la enmienda no añade dependencias; todos los commits llevan `[US-1]`; el cambio de spec va en `4e725e6`, anterior al código.

## Hallazgos

- Sin BLOQUEANTE ni MAYOR.
- MENOR-1 · `AvisoError.tsx:12` usa `behavior: 'smooth'` sin respetar `prefers-reduced-motion`. No incumple ninguna norma del proyecto; valorable más adelante.
- MENOR-2 · La casilla 8.2 (prueba manual de reservar, desbloquear y devolver con la API real, hoy, 3-dic-2026, después de las 07:00 y antes del code freeze de las 17:30) sigue pendiente. Es deliberado y debe constar en la Puerta 3 y en la PR.

## Accesibilidad

- Foco programático correcto: `tabIndex={-1}` no entra en el orden de tabulación y no hay trampa de foco.
- No se elimina el contorno: `:focus-visible` mantiene 3 px (`estilos.css:139`).
- Se conserva `role="alert"`, así que el aviso sigue anunciándose.

## Informe de seguridad

- Entrada: OK (solo UI, sin endpoints nuevos). SQL y autorización por rol: OK (no se toca la API).
- DOM: OK; sin `dangerouslySetInnerHTML` ni `eval` en `apps/web/src`; el aviso es un nodo de texto de React.
- Secretos y `.env`: ausentes del diff. Mensajes de error del catálogo, sin trazas.
- Dependencias: la enmienda no añade ninguna; no hacía falta `npm audit`.

## SPEC-DESVIADA

Ninguna.

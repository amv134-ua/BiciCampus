# Revisión US-40 · v2

**VEREDICTO: APROBADO** (vuelta 2; la vuelta 1 es `docs/trabajo/revision-US-40-v1.md`, también APROBADO)

Historia: US-40 (change `us-40-reportar-incidencias`, US-40 a US-45) · rama `us-40-reportar-incidencias`. Revisor: `revisor-independiente`. Diff de la vuelta: `git diff 8aec6e6..HEAD`; completo: `git diff main...us-40-reportar-incidencias`.

## Comprobaciones previas
- La Puerta 2 y su enmienda constan en `.claude/memory/decisiones.md`.
- Rama correcta, árbol limpio.

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK.
- `npm test` API: 42 ficheros, 458 pasan / 0 fallan. Web: 7 ficheros, 67 pasan / 0 fallan. Sin fallos intermitentes.

## Cobertura de los escenarios de la enmienda
| Escenario | Test | Estado |
|---|---|---|
| `[US-40] UI Reportar desde el panel Tu préstamo` | `apps/web/src/App.test.tsx`: abre el panel, elige FRENOS, escribe la descripción, guarda; comprueba el POST a `/api/vehiculos/B-006/incidencias` con el cuerpo exacto y «Incidencia registrada: queda ABIERTA» | OK |
| `[US-41] UI Error al reportar desde el panel Tu préstamo` | `App.test.tsx`: `DESCRIPCION_INVALIDA`, mensaje en castellano y foco en el aviso | OK |
| `[US-2] UI Espacio entre patinetes y disponibles` | `App.test.tsx`: contiene «patinetes disponibles» y no «patinetesdisponibles» | OK |

## Regresión de la vuelta 1
- El diff de `App.test.tsx` en la vuelta 2 solo añade líneas. Sin `.skip`, `.only` ni `.todo` en `apps/web/src`.
- La extracción a `FormularioIncidencia.tsx` conserva el comportamiento (misma llamada, `AvisoError`, cierre al guardar); los tests de `TarjetaVehiculo` siguen en verde.

## Hallazgos
- Ningún BLOQUEANTE ni MAYOR.
- **M1 · MENOR** · `specs/interfaz-web/spec.md` del change termina con una línea en blanco sobrante.
- **M2 · MENOR** · `proposal.md`: dos paréntesis seguidos en la viñeta de interfaz («… ninguna ficha) (desplegable …»); solo redacción.
- **M3 · MENOR (arrastrados de la v1, aceptados por el usuario)** · límite diario filtrado en JS y `siguienteIdIncidencia` lee todos los ids.
- Las tareas 4.4 y 4.7 (pruebas manuales de una persona) quedan sin marcar a propósito y no son hallazgo.

## Integridad
- Commits de la vuelta 2 con prefijo `[US-40]`. Sin cambios en `apps/api`, `package*.json`, `.github` ni `settings.json`; sin dependencias nuevas. No se toca ninguna spec base de `openspec/specs`.
- `tasks.md` solo cambia con 4.5 y 4.6 marcadas y la sección 4 bis; esa sección y los cambios en `proposal.md`, `design.md` y la spec delta de `interfaz-web` son la enmienda autorizada en la Puerta 2.

## Informe de seguridad
- Validación de entrada: OK (la vuelta solo toca la web; la API no cambia; la descripción no se valida en el cliente, design 9).
- SQL, autorización, secretos, `eval`, ejecución de comandos y mensajes de error: OK, sin cambios en la API; sin `dangerouslySetInnerHTML`. `package-lock.json` no cambia.

**Spec desviada:** ninguna.

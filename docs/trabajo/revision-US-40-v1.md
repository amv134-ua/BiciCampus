# Revisión US-40 · v1

**VEREDICTO: APROBADO** (vuelta 1)

Historia: US-40 (cubre también US-41 a US-45) · change `us-40-reportar-incidencias` · rama `us-40-reportar-incidencias`. Revisor: `revisor-independiente`. Diff: `git diff main...us-40-reportar-incidencias`.

## Comprobaciones previas
- La Puerta 2 consta en `.claude/memory/decisiones.md` con el change exacto.
- Rama correcta, 3 commits `[US-40]` sobre `main`, árbol limpio.

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK.
- `npm test` API: 458 pasan / 0 fallan (42 ficheros). Web: 64 pasan / 0 fallan (7 ficheros).
- Sin fallos intermitentes.

## Cobertura de criterios
Todos los escenarios tienen test con id y la aserción pedida (`apps/api/test/incidencias.api.test.ts`, `incidencias.domain.test.ts`, `averia-devolucion.api.test.ts`, `seed.test.ts`; web en `App.test.tsx` y `errores.test.tsx`).
- US-40 CA1 a CA10 y CA11 (semilla, dos siembras sin duplicar).
- US-41 CA1 a CA7 (límites 4/5/200/201, ausente, solo espacios).
- US-42 CA1 a CA9.
- US-43 CA1 a CA9 (devolución con avería grave).
- US-44 CA1 a CA6.
- US-45 CA1 a CA7, con un test extra del día en Europe/Madrid.
- 7 tests `[US-4x] UI …`, uno por escenario de `interfaz-web`.
- Sin `.skip`, `.only` ni `.todo`; ningún test original modificado ni debilitado.

## Hallazgos
- Ningún BLOQUEANTE ni MAYOR.
- **M1 · MENOR** · `apps/api/src/repositorio.ts` (`reportarIncidencia`): el límite diario carga todas las incidencias del usuario y filtra en JS. Correcto; volumen bajo.
- **M2 · MENOR** · `apps/api/src/repositorio.ts` (`reportarIncidencia`): `siguienteIdIncidencia` lee todos los ids. Correcto dentro de la transacción síncrona de `better-sqlite3`.
- La tarea 4.4 (prueba manual) sin marcar es intencionada y no cuenta como hallazgo.

## Integridad
- `openspec/specs` sin tocar; en `tasks.md` solo cambian casillas (11 de 12).
- Sin cambios en `.claude`, `.github`, `docs/epicas`, `package.json` ni `package-lock.json`; sin dependencias nuevas.
- Reglas puras en `domain/incidencias.ts`; el reloj se inyecta (`ahora`), sin `new Date()` ni `Date.now()` en `domain/`.
- Códigos y estados: `ROL_NO_AUTORIZADO` 422, `VEHICULO_NO_ENCONTRADO` 404, `PETICION_INVALIDA`, `DESCRIPCION_INVALIDA` y `TIPO_NO_APLICABLE` 422, `INCIDENCIA_DUPLICADA` y `LIMITE_INCIDENCIAS` 409, todos con `{ code, message }`. Orden: usuario, vehículo, petición, descripción, tipo, duplicada, límite, en una sola transacción.

## Informe de seguridad
- Validación de entrada: OK (manual en el dominio, no `zod`; cumple la spec y está probada).
- SQL: OK, sentencias preparadas.
- Autorización: OK (`X-Usuario-Id` válido; cualquier rol puede reportar, CA9).
- Web: OK, sin `dangerouslySetInnerHTML`.
- Secretos, `eval`, comandos y ficheros: OK. Mensajes de error fijos, sin trazas. Dependencias sin cambios.

**Spec desviada:** ninguna.

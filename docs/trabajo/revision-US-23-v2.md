# Revisión US-23 · v2

**VEREDICTO: APROBADO** (recomendación del `revisor-independiente`; la Puerta 3 la decide una persona)

- Historia: US-23 · change `us-23-desbloquear-vehiculo` · rama `us-23-desbloquear-vehiculo` · vuelta 2
- Revisión anterior: `docs/trabajo/revision-US-23-v1.md` (RECHAZADO por H1 MAYOR).
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md:183`; rama correcta; árbol limpio salvo `docs/trabajo/historias-CR2.md` (ajeno, ignorado). Commits de esta vuelta: `65660bb..HEAD`.

## Tests y build (Node 22.23.5)
- `npm run build`: OK.
- `npm test`: 15 ficheros, 140 pasan / 0 fallan (136 en la vuelta 1; las 4 nuevas son las de `desbloqueo.atomico.test.ts`). Sin `.skip`, `.only` ni `.todo`.

## Cobertura de criterios
Sin cambios respecto a la vuelta 1: CA1 a CA6, datos del préstamo, códigos distintos, 404 de vehículo inexistente y 422 de usuario no identificado tienen su test en `prestamos.api.test.ts` y `prestamos.domain.test.ts`, todos en verde. La vuelta 2 añade 4 tests de atomicidad en `apps/api/test/desbloqueo.atomico.test.ts`: camino feliz; vehículo ya `EN_USO` (`VEHICULO_NO_DISPONIBLE` sin escribir); usuario con préstamo en curso (`PRESTAMO_ACTIVO` sin escribir); vehículo inexistente (`undefined` sin escribir).

## Hallazgos
- **H1 (MAYOR en la vuelta 1): resuelto.** `desbloquearVehiculo` (`apps/api/src/repositorio.ts:141-170`) abre una `db.transaction`; dentro relee el vehículo (`vehiculoPorId`), evalúa R2→R4→R5 (`validarDesbloqueo` y `usuarioTieneReservaOPrestamo`) y solo entonces llama a `crearPrestamo`, que se anida como savepoint. Si se rechaza, no se escribe nada. `apps/api/src/app.ts:154-169` delega en esa función. Cumple la Puerta 2 (punto 5) y el design («Atomicidad»).
- **M1 (MENOR): aceptable.** El `''` pasado a `nuevoPrestamo` (`repositorio.ts:160-165`) se descarta con destructuring y `crearPrestamo` genera el código definitivo con `crypto.randomInt`. Ahora vive en el repositorio, menos visible; se puede limpiar después.
- **M2 (MENOR, de la vuelta 1):** `validarDesbloqueo` sigue siendo un alias de `validarReserva`, coherente con el design.
- **Menor nuevo:** el 404 `VEHICULO_NO_ENCONTRADO` de `app.ts:161` es una rama defensiva casi inalcanzable (`usuarioYVehiculo` ya devuelve 404 antes); redundante pero inocuo, con el mismo código y mensaje que `app.ts:132`.

## Regresiones comprobadas
- Tests originales de US-1 a US-22 intactos: 0 líneas borradas o modificadas en `apps/*/test` respecto a `us-22-reservar-vehiculo...HEAD`; solo añadidos.
- Orden usuario 422 → vehículo 404 → 409 con R2→R4→R5: sin cambios; `usuarioYVehiculo` no se tocó y los tests de US-22 y US-23 siguen en verde con los mismos códigos y mensajes.
- Vehículo `EN_USO` sin estación (`estacion_id` nulo), cubierto por el test del repositorio.
- Código `BC-XXXX` con `crypto.randomInt`, reintento y comprobación de unicidad dentro de la transacción.
- Sin IA ni autenticación real.

## Integridad
No se tocan `openspec/changes`, specs, `package*.json`, `.claude/settings.json` ni `.github/workflows` en esta vuelta. Commits con prefijo `[US-23]`.

## Informe de seguridad
- Entrada (`zod` del `:id`, sin cuerpo), SQL parametrizado, autorización (usuario identificado; la spec no pide más), web, secretos, `eval` y ficheros, mensajes de error sin trazas: OK.
- Dependencias: `package-lock.json` no cambia; `npm audit` no necesario.
- Concurrencia: validación y alta ahora son atómicas, con `better-sqlite3` síncrono.

**Spec desviada:** ninguna.

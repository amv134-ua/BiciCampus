# Tasks

## 1. Dominio

- [ ] 1.1 En `apps/api/src/domain/devoluciones.ts`, añadir `DEVOLUCION_LIBRE_BLOQUEADA` a `CodigoRechazoDevolucion`, el campo opcional `devolucionesLibresRecientes` (por defecto 0) en `EntradaDevolucion` y la comprobación `>= 3` en destino zona justo después de `ZONA_PROHIBIDA`; verificar con tests de dominio en `apps/api/test/limite-devoluciones-libres.domain.test.ts` (2 permite, 3 bloquea, el orden respecto a `ZONA_PROHIBIDA`, y que con destino estación no se aplica).
- [ ] 1.2 Añadir una función pura que dé el instante límite `ahora − 168 h` y compruebe que un fin cuenta solo si es estrictamente posterior; verificar con tests de dominio (exactamente 168 h no cuenta, un minuto dentro sí).

## 2. Persistencia y ruta

- [ ] 2.1 En `devolverPrestamo` (`apps/api/src/repositorio.ts`), con destino zona, contar los préstamos `FINALIZADO` del usuario con `zona_destino_id` no nulo y `fin` posterior al límite, y pasarlo a `validarDevolucion` dentro de la misma transacción; verificar con los tests de 3.1.
- [ ] 2.2 En `apps/api/src/app.ts`, responder `DEVOLUCION_LIBRE_BLOQUEADA` con HTTP 409 y `{ code, message }` (mensaje fijo); verificar con los tests de 3.1.

## 3. Tests de API

- [ ] 3.1 Crear `apps/api/test/limite-devoluciones-libres.api.test.ts` con `[US-11] CA1` a `CA7` con las fechas exactas de la spec (devoluciones previas insertadas como préstamos `FINALIZADO` de u2 con `zona_destino_id`; en CA7 el intento rechazado en Z-02 se hace por la API); en los rechazos, préstamo en curso y patinete `EN_USO`; verificar con `npx vitest run test/limite-devoluciones-libres.api.test.ts`.
- [ ] 3.2 Verificación integral: existen `[US-11] CA1` a `CA7`, los tests anteriores siguen en verde y `npm test` y `npm run build` (en `apps/api`) están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-11-limitar-devoluciones-libres --yes`).
- Esta rama parte de la de US-9 (que contiene US-7 y US-8); la PR se fusiona después de #67, #69 y la de US-9.

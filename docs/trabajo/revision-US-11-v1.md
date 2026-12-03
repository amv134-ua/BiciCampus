# Revisión US-11 · v1

**VEREDICTO: APROBADO**
Historia: US-11 (issue #12) · change `us-11-limitar-devoluciones-libres` · rama `us-11-limitar-devoluciones-libres` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador). Diff contra `us-9-recoger-fuera-de-estacion`, de la que parte la rama.

## Tests y build (`apps/api`, ejecutados por el revisor)
- `npm test`: 52 ficheros, 569 tests pasan / 0 fallan.
- `npx tsc --noEmit`: sin errores. `npm run build` completo no ejecutado por el revisor (el implementador sí lo ejecutó en verde).
- La Puerta 2 consta en `.claude/memory/decisiones.md` con el change exacto.

## Cobertura de criterios (`limite-devoluciones-libres.api.test.ts` y `.domain.test.ts`)
| Escenario | Test | Estado |
|---|---|---|
| CA1 · cuarta devolución libre (30-nov 10:00, 28-nov 18:00, 26-nov 09:00) | 409 `DEVOLUCION_LIBRE_BLOQUEADA`, préstamo en curso y vehículo `EN_USO` | OK |
| CA2 · tercera devolución libre | 200 y `FUERA_DE_ESTACION` en Z-03 | OK |
| CA3 · zona prohibida con el cupo agotado | 422 `ZONA_PROHIBIDA`, sin cambios; el dominio comprueba el orden | OK |
| CA4 · previa del 23-nov 09:00 no cuenta | 200 | OK |
| CA5 · previa del 24-nov 09:50 (límite exacto) no cuenta | 200; dominio | OK |
| CA6 · previa del 24-nov 09:51 sí cuenta | 409; dominio | OK |
| CA7 · el rechazo `ZONA_PROHIBIDA` por API no cuenta | luego 200 en Z-03 | OK |

Valores iguales a la spec; fechas en UTC con desfase CET de +1 h. Sin `.skip`, `.only` ni `.todo`. El diff solo añade los dos ficheros de test y no toca ninguno existente.

## Cumplimiento de la spec
- `DEVOLUCION_LIBRE_BLOQUEADA` responde 409 con `{ code, message }` y mensaje fijo; la comprobación va justo después de `ZONA_PROHIBIDA` y solo con destino zona.
- Ventana: `fin > ahora − 168 h` estricto, con `ahora` inyectado y sin `new Date()` sin argumento; instantes UTC.
- Conteo en `devolverPrestamo`, dentro de la transacción: préstamos `FINALIZADO` del propio usuario con `zona_destino_id` no nulo. Las devoluciones en estación y los rechazos no cuentan.
- Un rechazo no escribe nada. Sin funcionalidad añadida.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- M1 · MENOR · `repositorio.ts` (conteo): el filtro de la ventana se hace en JS sobre todas las devoluciones libres finalizadas del usuario. Es correcto y con el volumen de la demo no importa; se podría filtrar por fecha en SQL.

## Informe de seguridad
Validación de entrada zod estricta existente, sin entrada nueva; SQL parametrizado; `NO_ES_TITULAR` se evalúa antes y el conteo usa el usuario de la petición; web sin cambios; sin secretos, `eval` ni cambios de dependencias; mensajes de error fijos: OK.

## Spec desviada
Ninguna.

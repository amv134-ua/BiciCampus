# Revisión US-9 · v1

**VEREDICTO: APROBADO**
Historia: US-9 · change `us-9-recoger-fuera-de-estacion` · rama `us-9-recoger-fuera-de-estacion` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador).

## Tests y build (`apps/api`, ejecutados por el revisor)
- `npm run build` (`tsc --noEmit`): sin errores.
- `npm test`: 50 ficheros, 554 tests pasan / 0 fallan.
- Build de la web: no ejecutado (el `node_modules` local no tiene las dependencias nuevas de la web; ajeno al cambio).
- La Puerta 2 consta en `.claude/memory/decisiones.md`.

## Cobertura de criterios (`apps/api/test/recogida.api.test.ts` y `recogida.domain.test.ts`)
| Criterio | Test | Estado |
|---|---|---|
| CA1 recogida hacia ST-02 | `[US-9] CA1` (200, `DISPONIBLE` en ST-02, zona nula, batería 17, `reservable` false con marca «batería baja») y dominio | OK |
| CA2 otro rol | `[US-9] CA2` (422 `ROL_NO_AUTORIZADO`, vehículo intacto, también sin cabecera) | OK |
| CA3 estación llena | `[US-9] CA3` (409 `ESTACION_LLENA`, vehículo intacto) | OK |
| CA4 estación no operativa | `[US-9] CA4` (409 `ESTACION_NO_OPERATIVA`, vehículo intacto) | OK |
| CA5 vehículo no fuera de estación | `[US-9] CA5` (409 `VEHICULO_NO_DISPONIBLE`, B-001 intacto) y tests de 404 y 422 | OK |
| Orden: rol antes que vehículo; vehículo antes que estación | tests de orden | OK |

Sin `.skip`, `.only` ni `.todo`. Los tests existentes no se modifican: el diff solo añade dos ficheros de test.

## Comprobaciones pedidas
- Orden en `app.ts`: rol (antes de leer el cuerpo), cuerpo con zod (422), vehículo (404) y regla pura (vehículo, estación no operativa, estación llena). Un JSON mal formado da 422 `PETICION_INVALIDA`.
- Códigos y HTTP: `ROL_NO_AUTORIZADO` 422; rechazos de estado 409; vehículo inexistente 404; petición inválida 422.
- Un rechazo no escribe nada: el UPDATE solo se ejecuta con validación `ok` y fija `DISPONIBLE`, estación y `zona_id = NULL`; la batería no se toca.
- Atomicidad: lectura, conteo de presentes, validación y UPDATE en una sola `db.transaction`.
- Autorización: solo `OPERARIO`; sin cabecera o con usuario desconocido, 422.
- Rol dentro de la transacción: correcto; es defensa en profundidad que no cambia el comportamiento. Queda como nota, no bloquea.
- Integridad: sin cambios en specs, proposal, design, workflows, hooks, semilla ni dependencias; `tasks.md` solo casillas; la regla pura no usa `Date`.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- M1 · MENOR · `app.ts`: `z.object({ estacionId: z.string() }).strict()` rechaza con 422 cualquier clave extra, algo que la spec no menciona. Coherente con el estilo defensivo del resto de la API; se puede ignorar o documentar.

## Informe de seguridad
Validación zod estricta y del parámetro de ruta, SQL parametrizado, autorización solo `OPERARIO` (antes de leer el cuerpo y de nuevo en la transacción), web sin cambios, secretos/eval, mensajes de error fijos y dependencias sin cambios: OK.

## Spec desviada
Ninguna.

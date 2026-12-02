# Revisión US-3 · v2 (change de CR1)

**VEREDICTO: APROBADO** (recomendación del `revisor-independiente`; la Puerta 3 la decide una persona)

- Historia: US-3 · change `us-3-cr1-fuera-de-estacion` · rama `us-3-cr1-fuera-de-estacion` · vuelta 1 de este change
- La v1 (`docs/trabajo/revision-US-3-v1.md`) corresponde al change original `us-3-buscar-vehiculos`; esta v2 es la del change de CR1.
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md:78` para este change; rama correcta y árbol limpio.

## Tests y build
- `npm run build`: OK.
- `npm test`: 42 pasan / 0 fallan en 5 ficheros. No hay tests de web.

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| CA1 a CA6 (originales) | `apps/api/test/vehiculos.api.test.ts` | Intactos: el diff solo añade líneas |
| CA7 filtro `FUERA_DE_ESTACION` | `vehiculos.api.test.ts:64`: P-017 preparado con UPDATE; solo P-017, estado, `zonaId` Z-01, `estacionId` null, `zonaNombre` "Explanada del Ágora" | OK |
| CA8 `soloDisponibles` | `vehiculos.api.test.ts:77`: 78 vehículos, sin B-060 ni P-017 | OK |
| CA9 `estado=AVERIADO` | `vehiculos.api.test.ts:84`: solo B-060 | OK |
| CA10 vehículo en estación sin zona | `vehiculos.api.test.ts:88`: B-001 con `zonaId` y `zonaNombre` null | OK |

Los tests de dominio añadidos (`vehiculos.domain.test.ts`) cubren el filtro `estado` combinado con Y y la zona nula si no está `FUERA_DE_ESTACION`. Sin `.skip`, `.only` ni `.todo`.

## Hallazgos (ninguno BLOQUEANTE ni MAYOR)
- **M1 · MENOR** · `apps/api/src/app.ts:46`: `estado` se interpreta con una lista manual y no con `zod`. El design lo acepta: el 422 `FILTRO_INVALIDO` queda para US-5. Pasar a `zod` en US-5.

## Estándares e integridad
- `buscarVehiculos` es una función pura en `domain/`, sin `new Date()`.
- `soloDisponibles` no cambia de código, como dice el design.
- El diff no toca specs vigentes, `proposal.md`, `design.md`, `.claude/**`, workflows, épicas ni la semilla.
- `tasks.md` es nuevo en este change con todas las casillas marcadas con trabajo real.
- Sin cambios en `package.json` ni `package-lock.json`. Commit con prefijo `[US-3]`.

## Informe de seguridad
- Validación de entrada: OK. `estado` solo se acepta si está en la lista cerrada; el resto se ignora (M1).
- SQL: OK. Consulta estática con `LEFT JOIN zona`, sin entrada de usuario concatenada.
- Autorización por rol: no aplica (catálogo de solo lectura; la spec no pide rol).
- Web / DOM: OK, sin cambios en web.
- Secretos, `eval`, ficheros: OK.
- Mensajes de error: OK, no se añaden errores.
- Dependencias: OK, sin cambios en `package-lock.json`; no hace falta `npm audit`.

**Spec desviada:** ninguna.

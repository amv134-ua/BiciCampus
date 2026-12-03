# Proposal

## Why

Con US-12 y US-14 el proceso de rebalanceo solo avisa de dónde faltan vehículos (`REPONER`) y lo hace una vez por estación. CR2 pide además avisar de dónde sobran (`RETIRAR`, W3), de los vehículos tirados (`RECOGER`, W4) y de los patinetes sin batería (`RECARGAR`, W4). Este change agrupa US-13 (issue #79) y US-15 (issue #81), historia principal US-13, porque las tres reglas se añaden al mismo bucle del proceso y comparten la prioridad (W6) y la idempotencia (W5). Debe fusionarse después de las PR #88 (US-12) y #89 (US-14).

## What Changes

- **RETIRAR (W3, US-13):** por cada estación activa, si `10 × docksLibres < capacidad` (entero) se crea una tarea `RETIRAR` `PENDIENTE` con `cantidad = ⌈capacidad ÷ 4⌉ − docksLibres` y prioridad `ALTA` si `docksLibres` es 0 y `MEDIA` en el resto. `docksLibres = capacidad −` vehículos presentes en la estación (cualquier estado con `estacion_id` de la estación).
- **RECOGER (W4, US-15):** una tarea `RECOGER` `PENDIENTE` por cada vehículo `FUERA_DE_ESTACION`, con `vehiculoId`, `estacionId` nulo y prioridad `BAJA`.
- **RECARGAR (W4, US-15):** una tarea `RECARGAR` `PENDIENTE` por cada patinete `DISPONIBLE` en estación con batería < 20, con `vehiculoId`, el `estacionId` del patinete (decisión 9 de la Puerta 1 de CR2) y prioridad `BAJA`.
- **Idempotencia por vehículo (W5):** `hayTareaAbierta` ya admite el vehículo; `RECOGER` y `RECARGAR` no se duplican mientras haya otra abierta del mismo tipo para el mismo vehículo.
- **Recuento del proceso:** al añadir `RECARGAR`, con la semilla el proceso crea también las de P-018, P-019 y P-020. Se actualizan los escenarios vigentes que afirmaban un recuento (`[US-12] CA6`, `[US-14] CA2` y `CA9`) y sus tests; `[US-14] CA9` pasa de 1 a 3 tareas creadas, como pide la historia (decisión 3 de la Puerta 2 de US-14).
- Sin pantalla: la cola de tareas es US-16.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `tareas`: ADDED «Crear tarea RETIRAR…», «Crear tarea RECOGER…» y «Crear tarea RECARGAR…»; MODIFIED «Ejecutar el proceso de rebalanceo» (qué tareas evalúa y el recuento de `[US-12] CA6` y `[US-14] CA9`) e «Idempotencia del proceso de rebalanceo» (el recuento de `[US-14] CA2` y la idempotencia por vehículo de `[US-15] CA5`).

## Impact

- `apps/api/src/domain/rebalanceo.ts` (`evaluarRetirada` y reglas puras de `RECOGER` y `RECARGAR`), `repositorio.ts` (`ejecutarRebalanceo`: las tres reglas nuevas) y los tests `rebalanceo.api.test.ts` y `rebalanceo.horario.api.test.ts` (recuentos).
- Sin cambios de esquema, de semilla, de `app.ts`, de `apps/web` ni dependencias nuevas.
- Fuera de alcance: cancelación W10 (US-21), consulta, toma y completado de tareas (US-16 a US-20) y KPI del panel (US-49).

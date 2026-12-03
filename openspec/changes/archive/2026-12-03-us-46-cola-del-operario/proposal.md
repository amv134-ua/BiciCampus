# Proposal

## Why

Las incidencias ya se reportan (change A) y el GESTOR ya ve el panel (change C), pero nadie puede atenderlas: el operario no ve qué arreglar primero, no puede marcar una incidencia como en reparación o resuelta y un vehículo `AVERIADO` no vuelve nunca a `DISPONIBLE`. Este es el último bloque de E4 (US-46 a US-48, issues #59, #60 y #61): la cola del operario, el ciclo de vida de la incidencia y sus efectos en el vehículo.

## What Changes

- `GET /api/incidencias?estado=…` (solo `OPERARIO`; otro rol o sin usuario, `ROL_NO_AUTORIZADO` 422): lista las incidencias ordenadas por gravedad (`GRAVE` primero), luego la más antigua primero y, en empate, por id. Sin `estado` devuelve todas; un `estado` que no sea `ABIERTA`, `EN_REPARACION` o `RESUELTA`, `FILTRO_INVALIDO` 422 (US-46).
- `PATCH /api/incidencias/:id` con `{ estado }` (solo `OPERARIO`): avanza el ciclo `ABIERTA` → `EN_REPARACION` → `RESUELTA`. Saltos, vuelta atrás, reabrir y repetir el estado dan `TRANSICION_INVALIDA` 409; una incidencia inexistente, `INCIDENCIA_NO_ENCONTRADA` 404 (US-47). Al resolver se guarda `resueltaEn`.
- Al resolver (US-48, R11), en la misma transacción: si el vehículo está `AVERIADO` y no quedan incidencias `GRAVE` sin resolver, vuelve a `DISPONIBLE` en su estación (si no tiene estación, a `FUERA_DE_ESTACION` en su zona, opción más simple del caso heredado del change A); si la incidencia es de tipo `BATERIA`, la batería del patinete pasa a 100. Un vehículo `EN_USO` no cambia y al devolverlo queda `DISPONIBLE` (regla ya existente de devolución).
- Interfaz: vista «Cola del operario» con una fila por incidencia (gravedad, vehículo, tipo, descripción, estado y botón «Tomar» o «Resolver»), accesible desde la cabecera solo para el OPERARIO y excluyente con las demás vistas.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `incidencias`: requisitos ADDED con la consulta de la cola (rol, orden, filtro), el cambio de estado (ciclo de vida, rol, errores) y los efectos de resolver sobre el vehículo y la batería.
- `interfaz-web`: requisitos ADDED con la vista «Cola del operario», los botones «Tomar» y «Resolver» y los mensajes de los códigos nuevos.

## Impact

- `apps/api/src/domain/incidencias.ts` (transición válida, ordenación de la cola, efecto de resolver: funciones puras), `repositorio.ts` (consulta de la cola y cambio de estado atómico con sus efectos), `app.ts` (dos rutas).
- `apps/web`: componente `ColaOperario`, `api.ts`, `errores.ts`, botón en `Cabecera` y vista en `App`.
- Sin cambios de esquema (la tabla `incidencia` ya tiene `resuelta_en`), de semilla ni dependencias nuevas. Fuera de alcance: asignar incidencias a operarios concretos, tareas de rebalanceo de CR2, historial de cambios de estado.

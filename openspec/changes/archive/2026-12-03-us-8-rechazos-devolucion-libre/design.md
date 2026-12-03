# Design

## Context

US-7 dejó `devolverPrestamo` con destino estación o zona; con zona solo comprueba titular, préstamo en curso y que el vehículo sea patinete. `validarDevolucion` tiene `destino` y `tipoVehiculo` opcionales y el repositorio consulta la tabla `estacion` también con el id de una zona. Motivación y alcance: ver `proposal.md`; requisitos en `specs/devoluciones/spec.md`. Decisiones aplicadas: Puerta 1 · CR1 (2, 3, 6), Puerta 2 y 3 · US-7.

## Goals / Non-Goals

**Goals:**
- Rechazar zona inexistente y prohibida con el orden aprobado y sin cambiar estado, y limpiar los menores M1 y M2 de US-7.

**Non-Goals:**
- Límite de devoluciones libres (US-11), recoger (US-9), reservar fuera de estación (US-10), UI.

## Decisions

- **Regla pura**: `validarDevolucion` recibe `zona: Zona | undefined` (solo con destino zona) y devuelve, tras `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_NO_ENCONTRADA` si no existe y `ZONA_PROHIBIDA` si su tipo es `PROHIBIDA`. Con estación, el orden no cambia.
- **M1**: `destino` y `tipoVehiculo` pasan a obligatorios en `EntradaDevolucion`; se actualizan los helpers de los tests existentes que llaman a la regla, solo añadiendo esos campos (sin quitar ni relajar ninguna aserción).
- **M2**: `devolverPrestamo` consulta la tabla `estacion` solo con destino estación y la tabla `zona` solo con destino zona.
- **HTTP**: `ZONA_NO_ENCONTRADA` 404 y `ZONA_PROHIBIDA` 422, con `{ code, message }` y mensaje fijo. El mapeo en `app.ts` pasa a una tabla por código.
- **Sin escritura en rechazos**: la validación ocurre antes de cualquier `UPDATE`, dentro de la transacción existente.
- **CA8 y CA9**: los cubren los escenarios del requisito de petición de US-7; los tests `[US-8] CA8` y `CA9` los ejercitan por la API.
- **Tests**: `[US-8] CA1`, `CA4`, `CA6`, `CA7`, `CA8` y `CA9`, más un test de dominio por par de orden (tipo antes que zona inexistente, zona inexistente antes que prohibida).

## Risks / Trade-offs

- [Tocar los helpers de tests existentes para M1] → Solo se añaden campos obligatorios; el revisor comprobará que no se debilita ninguna aserción.
- [US-11 añadirá `DEVOLUCION_LIBRE_BLOQUEADA` tras `ZONA_PROHIBIDA`] → El orden queda preparado; US-11 modificará este requisito.

# Design

## Context

US-7 permite devolver un patinete en una zona libre y US-8 fija el orden de validación (`validarDevolucion` en `apps/api/src/domain/devoluciones.ts`; `devolverPrestamo` en `repositorio.ts` valida y finaliza en una transacción). El préstamo finalizado en zona guarda `zona_destino_id`. Motivación: `proposal.md`; requisitos: `specs/devoluciones`. Decisiones: Puerta 1 · CR1 (2, 3, 5, 6).

## Goals / Non-Goals

**Goals:**
- Rechazar con `DEVOLUCION_LIBRE_BLOQUEADA` la cuarta devolución libre en 168 h, sin cambiar préstamo ni vehículo.

**Non-Goals:**
- UI, esquema nuevo, otros límites.

## Decisions

- **Conteo en la transacción**: `devolverPrestamo` cuenta los préstamos `FINALIZADO` del usuario con `zona_destino_id` no nulo y `fin` estrictamente posterior a `ahora − 168 h` (comparación en instantes UTC), solo cuando el destino es una zona, y lo pasa a la regla. Las devoluciones rechazadas no escriben nada, así que no cuentan (CA7).
- **Regla pura**: `validarDevolucion` recibe `devolucionesLibresRecientes` (opcional, 0 por defecto) y, en destino zona, tras `ZONA_PROHIBIDA`, devuelve `DEVOLUCION_LIBRE_BLOQUEADA` si es `>= 3`. Orden: petición → `NO_ES_TITULAR` → `PRESTAMO_NO_EN_CURSO` → `DEVOLUCION_LIBRE_NO_PERMITIDA` → `ZONA_NO_ENCONTRADA` → `ZONA_PROHIBIDA` → `DEVOLUCION_LIBRE_BLOQUEADA`. Sin reloj dentro de la regla; la ventana se calcula fuera, con el reloj inyectable.
- **HTTP**: 409 (conflicto de estado, decisión 2); la ruta añade el código al mapa de errores con un mensaje fijo.
- **Tests**: `[US-11] CA1` a `CA7` en `apps/api/test/limite-devoluciones-libres.api.test.ts` (las devoluciones previas se insertan como préstamos `FINALIZADO` con `zona_destino_id` en la BD de prueba) y tests de dominio de la regla.

## Risks / Trade-offs

- [Cuenta por `fin` de préstamos, no por una tabla de eventos] → Basta para el alcance y no cambia el esquema.
- [US-7 y US-8 aún sin fusionar] → La rama parte de la de US-9, que las contiene; la PR va encadenada.

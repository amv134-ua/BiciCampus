# Design

## Context

US-27 dejó `POST /api/prestamos/:id/devolver` con identificación, 404, `PETICION_INVALIDA` y el camino feliz; `devolverPrestamo` es una transacción que finaliza el préstamo y libera el vehículo, pero no valida nada. Motivación y alcance: ver `proposal.md`; requisitos en `specs/devoluciones/spec.md`. Decisiones aplicadas: Puerta 1 · E2 (4, 5, 6, 7), Puerta 1 · CR1 (3) y Puerta 3 · US-27 (M1 a M3).

## Goals / Non-Goals

**Goals:**
- Rechazar con el código exacto titular ajeno, préstamo no en curso, estación inexistente o inactiva y estación llena, sin cambiar estado.

**Non-Goals:**
- Batería (US-29), excedidos (US-30), devolución libre (US-7, US-8, US-11) y UI.

## Decisions

- **Regla pura**: `validarDevolucion` en `apps/api/src/domain/devoluciones.ts` recibe `{ prestamo, usuarioId, estacion, presentes }` y devuelve el primer fallo en el orden `NO_ES_TITULAR` → `PRESTAMO_NO_EN_CURSO` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA`. Una estación inexistente se trata como no operativa (decisión 5).
- **Dock libre**: `docksLibres(capacidad, vehiculosPresentes(...).length)` ya existente; ST con 0 o menos docks libres es `ESTACION_LLENA`. `FUERA_DE_ESTACION` no ocupa dock (E1 R2).
- **Transacción única** (M3): `devolverPrestamo` relee préstamo y estación, valida y finaliza dentro de la misma `db.transaction`; si hay rechazo no escribe nada. La ruta conserva los chequeos previos de US-27 (usuario, 404, petición) y mapea los códigos: 422 para `NO_ES_TITULAR`, 409 para el resto.
- **Estación inexistente** (M1): se resuelve con la consulta de estación sin filtrar por `activa`, de modo que un `estacionId` desconocido nunca llega a la clave foránea (no hay 500).
- **Tests**: `[US-28] CA1` a `CA6` con datos preparados en el «Dado» (ST-07 llena, préstamo finalizado) y un test de dominio por par de orden adicional (titular antes que préstamo no en curso, préstamo no en curso antes que estación).

## Risks / Trade-offs

- [Orden de `PRESTAMO_NO_EN_CURSO` no fijado por la épica] → Se coloca justo después del titular para no revelar el estado de préstamos ajenos; se registra en la Puerta 2.
- [US-7 añadirá `zonaId` al cuerpo] → Modificará el requisito de petición; no afecta a estas reglas.

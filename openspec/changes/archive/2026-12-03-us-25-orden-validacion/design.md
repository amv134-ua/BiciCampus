# Design

## Context

US-22, US-23 y US-24 dejaron en `apps/api/src/domain/reservas.ts` una lista ordenada de reglas R1 → R2 → R3 → R4 → R5 compartida por `validarReserva` y `validarDesbloqueo`, y una ruta de desbloquear que valida dentro de la transacción. La tabla de E2 fija «se devuelve la primera según el orden». Este change no añade comportamiento: lo convierte en requisito con escenarios. Motivación y alcance: ver `proposal.md`; requisitos: ver `specs/prestamos/spec.md` y `specs/reservas/spec.md`. Decisiones aplicadas: Puerta 1 · E2 (4, 7 y 9) y las Puertas 2 de US-22 a US-24.

## Goals / Non-Goals

**Goals:**
- Verificar con escenarios de API el orden entre los pares R1/R2, R1/R3, R2/R3, R2/R4 y R4/R5.
- Cubrir los pares sin dato semilla realista (R3 antes que R4, R5 antes que R6) con tests de dominio.

**Non-Goals:**
- Nuevas reglas, caducidad (US-26) y devolver (US-27 a US-30).

## Decisions

- **Solo tests**: se crean `apps/api/test/orden.api.test.ts` (escenarios `[US-25] CA1` a `CA5` al desbloquear, más el escenario de reservar sin id de criterio) y `apps/api/test/orden.domain.test.ts` (pares sin escenario). No se modifica ningún test existente.
- **Pares sin escenario (decisión 9)**: R3 antes que R4 se prueba con un usuario bloqueado que además tiene un préstamo en curso; el par R5 antes que R6 no se puede probar todavía porque R6 (reserva caducada, US-26) aún no existe en la lista; queda anotado para US-26, que añadirá su posición en la lista y su test de orden.
- **Datos**: los «Dado» preparan préstamos `excedido` de u3 y el préstamo en curso de u1 con inserciones directas en la BD de prueba, como en US-23 y US-24.
- **Producción**: no se espera cambio. Si un test descubre un orden distinto, se corrige `reservas.ts` y se deja constancia en el commit.

## Risks / Trade-offs

- [R6 aún no existe en la lista de reglas] → El orden R5 antes que R6 se verificará en US-26, que añade esa regla; se deja anotado en las tareas de aquella historia.
- [Escenarios sin cambio de código pueden parecer redundantes] → Fijan el contrato de orden de la tabla de E2 y evitan regresiones cuando US-26 añada R6.

# Design

## Context

US-22 y US-23 implementan R2, R4 y R5 para reservar y desbloquear con una lista de reglas ordenada en `src/domain/reservas.ts` (`validarReserva` y `validarDesbloqueo`). `desbloquearVehiculo` valida y crea el préstamo en una sola transacción; `reservar` valida en la ruta. Falta R1 (horario) y R3 (usuario bloqueado). Motivación y alcance: ver `proposal.md`; requisitos: ver `specs/reservas/spec.md` y `specs/prestamos/spec.md`. Decisiones aplicadas: Puerta 1 · E2 (2, 4 y 7), Puerta 2 · US-22 y Puerta 2 · US-23.

## Goals / Non-Goals

**Goals:**
- Añadir R1 y R3 al punto único de reglas, con el orden R1 → R2 → R3 → R4 → R5 que fija la tabla de E2.
- Calcular el bloqueo a partir de los préstamos `excedido`, sin guardarlo como estado.

**Non-Goals:**
- «Mi cuenta», el aviso del primer exceso y los casos límite propios de E3 R5 y R9 (historias de E3).
- Verificar el orden global con escenarios Gherkin (US-25) y la caducidad (US-26).

## Decisions

- **D1 · Horario**: `src/domain/horario.ts` con `dentroDeHorario(ahora: Date): boolean`, puro. Se obtiene la hora local de `Europe/Madrid` con `Intl.DateTimeFormat` (así respeta el cambio de hora de verano e invierno) y se acepta si está en `[07:00, 22:00)`. Los tests fijan instantes UTC (22:05 de Madrid el 1-dic-2026 es 21:05Z).
- **D2 · Bloqueo**: `src/domain/bloqueo.ts` con `usuarioBloqueado(excesos: Date[], ahora: Date): boolean`, puro. El instante de exceso de un préstamo es su `fin` o, si sigue en curso, `inicio` más 4 horas. Se ordenan los instantes; por cada par consecutivo con diferencia de a lo sumo 30 días, hay bloqueo en `[segundo, segundo + 7 días)`. Estar bloqueado es estarlo en cualquiera de esos intervalos. Frontera: un exceso a exactamente 30 días del anterior cuenta; con `ahora` exactamente a segundo + 7 días ya no hay bloqueo. Esto fija lo que E3 R5 deja abierto («en 30 días», «7 días»); si las historias de E3 matizan los límites, se ajustará aquí con un change posterior.
- **D3 · Lista de reglas**: `validarReserva` y `validarDesbloqueo` comparten una lista R1, R2, R3, R4, R5 con el contexto ampliado a `{ vehiculo, usuarioOcupado, usuarioBloqueado, ahora }`. El parámetro `ahora` que hoy recibe sin usar pasa a usarse en R1 (hallazgo M3 de US-22).
- **D4 · Datos**: `repositorio.ts` gana `instantesDeExceso(db, usuarioId)` (los `fin` o `inicio` + 4 h de los préstamos `excedido` del usuario). `desbloquearVehiculo` lo consulta dentro de su transacción; la ruta de reservar lo consulta antes de validar. Sin cambios de esquema.
- **D5 · Códigos HTTP**: `FUERA_DE_SERVICIO` y `USUARIO_BLOQUEADO` → 409 (decisión 4 de la Puerta 1 · E2), con `{ code, message }` y mensajes fijos.
- **Reservar sigue validando fuera de la transacción** (M2 de US-22 sigue abierto como mejora): este change no lo cambia para no ampliar el alcance.
- **Reloj**: la hora viene de `createApp(db, { ahora })`; no hay `new Date()` en el dominio.

## Risks / Trade-offs

- [El instante de exceso de un préstamo `excedido` en curso se estima como `inicio + 4 h`] → Es coherente con R12 (exceso a las 4 h) y el proceso de mantenimiento de US-30 lo marcará; si se decide otra cosa, solo cambia `instantesDeExceso`.
- [Los límites de 30 y 7 días no tienen escenario de frontera en US-24] → Se cubren con tests de dominio de `bloqueo.ts` y dos escenarios de la spec; los criterios de E3 los refinarán.
- [Las pruebas no siembran préstamos] → Los «Dado» insertan préstamos `excedido` de u3 directamente en la BD de prueba, como en US-22 y US-23.

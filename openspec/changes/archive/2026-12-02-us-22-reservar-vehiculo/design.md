# Design

## Context

La API tiene estaciones, vehículos, zonas y usuarios (US-1 a US-6) con la capa repositorio → dominio → ruta, pero ni reservas, ni préstamos, ni reloj inyectable. `createApp(db)` no recibe la hora. US-6 fijó la identificación del usuario demo con `X-Usuario-Id`. Motivación y alcance: ver `proposal.md`; requisitos: ver `specs/reservas/spec.md`. Decisiones aplicadas: Puerta 1 · E2 (4, 6, 7, 8, 11, 14) y Puerta 2 · US-6.

## Goals / Non-Goals

**Goals:**
- Reservar con las reglas R2, R4 y R5, con la hora recibida como parámetro (`now: Date`).
- Dejar el esquema (`reserva`, `prestamo`) y el reloj listos para US-23 a US-30.

**Non-Goals:**
- Desbloquear (US-23), R1 y R3 (US-24), orden global de validación (US-25), caducidad (US-26), devolver (US-27 a US-30).
- UI.

## Decisions

- **D1 · Reloj inyectable**: `createApp(db, opciones?)` con `opciones.ahora: () => Date`, por defecto `() => new Date()`. Los tests existentes (`createApp(db)`) no cambian. Las reglas son funciones puras que reciben `ahora: Date`. Las fechas se guardan y se devuelven como instante ISO 8601 en UTC; la conversión a `Europe/Madrid` será necesaria en R1 (US-24) y en la UI.
- **D2 · Esquema**: `reserva(id, vehiculo_id, usuario_id, creada_en, expira_en, estado ACTIVA|CONSUMIDA|CADUCADA)` y `prestamo` con los campos del diccionario de E2 (`id`, `codigo` único, `vehiculo_id`, `usuario_id`, `estacion_origen_id`, `estacion_destino_id`, `inicio`, `fin`, `minutos`, `estado EN_CURSO|FINALIZADO`, `excedido`). No se siembran filas. El préstamo se crea al desbloquear (US-23); aquí solo se consulta para R4. CR1 añadirá después `zona_destino_id` (US-7).
- **D3 · Id de reserva**: `RES-` más un contador de cuatro cifras (`RES-0001`) calculado en la misma transacción que el alta, como el id de zona (Puerta 2 · US-6, decisión 3).
- **D4 · Dominio puro**: `src/domain/reservas.ts` con `validarReserva(contexto, ahora)` que devuelve `{ ok: true }` o el código del primer fallo, en una lista ordenada de reglas (`R2`, `R4`, `R5`) para que US-24 inserte R1 y R3 delante y US-25 verifique el orden. Y `nuevaReserva(vehiculoId, usuarioId, ahora)` con `expiraEn = creadaEn + 10 min`.
- **D5 · R4 y vigencia**: cuenta como "en curso" una reserva `ACTIVA` con `ahora < expiraEn` (decisión 11) o un préstamo `EN_CURSO` del usuario. Una reserva `ACTIVA` ya pasada de `expiraEn` pero sin procesar por el mantenimiento no bloquea al usuario (su caducidad la gestiona US-26).
- **D6 · Atomicidad**: el alta de la reserva y el cambio del vehículo a `RESERVADO` ocurren en una transacción de `better-sqlite3`. Un rechazo no escribe nada (decisión 7).
- **D7 · Identificación**: se reutiliza la lectura de `X-Usuario-Id` de US-6, extraída a una función `usuarioActual(req)` reutilizable. Sin cabecera o usuario desconocido: `ROL_NO_AUTORIZADO` 422. No se restringe por rol (la épica no lo exige para reservar; si se quisiera limitarlo al rol `USUARIO`, sería una decisión nueva de la Puerta 2).
- **D8 · Códigos HTTP**: 201; `VEHICULO_NO_DISPONIBLE`, `PRESTAMO_ACTIVO` y `BATERIA_INSUFICIENTE` → 409 (decisión 4); `VEHICULO_NO_ENCONTRADO` → 404 (decisión 6); `ROL_NO_AUTORIZADO` → 422. Orden en la ruta: usuario identificado → vehículo existe → R2 → R4 → R5.
- **Respuesta**: `{ id, vehiculoId, usuarioId, creadaEn, expiraEn, estado }`. El vehículo conserva `estacion_id` (decisión 14: no cambia los docks).
- **Ruta con prefijo `/api`**: las historias escriben `/vehiculos/:id/reservar` sin el prefijo. No lleva cuerpo.

## Risks / Trade-offs

- [`ROL_NO_AUTORIZADO` para usuario no identificado y sin restricción por rol no vienen de la épica E2] → Se marcan como decisiones de diseño a aprobar en la Puerta 2 y siguen el patrón de US-6.
- [El esquema de `prestamo` se define antes de usarse] → Se crea completo con el diccionario de E2 para evitar migraciones; el CR1 añadirá una columna.
- [Una reserva caducada sin procesar sigue marcando el vehículo como `RESERVADO`] → Es el comportamiento previsto hasta que US-26 ejecute el mantenimiento.
- [Fechas en UTC] → Evita ambigüedades en el cambio de hora; la presentación en Madrid corresponde a la UI y a US-24.

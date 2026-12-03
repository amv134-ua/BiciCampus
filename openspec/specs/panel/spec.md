# panel Specification

## Purpose

TBD - created by archiving change us-49-panel-de-flota. Update Purpose after archive.

## Requirements

### Requirement: Acceso al panel solo para el GESTOR
`GET /api/panel` SHALL responder 200 solo a un usuario `GESTOR`. Cualquier otro rol, la ausencia de la cabecera `X-Usuario-Id` o un usuario desconocido MUST responder `ROL_NO_AUTORIZADO` con HTTP 422 y MUST NOT devolver ningún dato del panel.

#### Scenario: [US-49] CA3 · Un usuario no gestor no ve el panel
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 (USUARIO) consulta `GET /api/panel`
- **THEN** recibe el error `ROL_NO_AUTORIZADO`

#### Scenario: [US-49] CA4 · El operario tampoco
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u4 (OPERARIO) consulta `GET /api/panel`
- **THEN** recibe el error `ROL_NO_AUTORIZADO`

#### Scenario: [US-49] CA9 · Sin usuario identificado
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** se consulta `GET /api/panel` sin cabecera `X-Usuario-Id`
- **THEN** recibe el error `ROL_NO_AUTORIZADO` con HTTP 422

### Requirement: Forma de la respuesta del panel
La respuesta 200 SHALL ser un objeto JSON con estos campos: `disponibilidadPct` (número con un decimal), `vehiculosDisponibles`, `vehiculosOperativos` (totales menos `AVERIADO`), `viajesHoy`, `ingresosHoyCent` (entero), `incidenciasAbiertas` (`{ total, graves, leves }`), `topEstaciones` (lista de `{ estacionId, nombre, salidas }`, vacía si no hay salidas), `tareasAbiertas` (entero) y `tiempoMedioResolucionMin` (entero, minutos). Los importes son enteros en céntimos; la interfaz los formatea. Los campos anteriores a CR2 conservan nombre y significado.

#### Scenario: [US-49] CA1 · Panel semilla
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u5 (GESTOR) consulta `GET /api/panel`
- **THEN** la respuesta es 200 con `disponibilidadPct` 100, `vehiculosDisponibles` 79, `vehiculosOperativos` 79, `viajesHoy` 0 e `ingresosHoyCent` 0
- **AND** `incidenciasAbiertas` es `{ total: 1, graves: 1, leves: 0 }`, `topEstaciones` está vacía, `tareasAbiertas` es 0 y `tiempoMedioResolucionMin` es 0

#### Scenario: [US-49] CA9 · Panel semilla sin tareas
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1, sin ninguna tarea
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `tareasAbiertas` es 0 y `tiempoMedioResolucionMin` es 0, y siguen la disponibilidad 100,0 % (79 de 79), 0 viajes, 0 € de ingresos y 1 incidencia abierta (1 grave)

### Requirement: Disponibilidad de la flota
`disponibilidadPct` SHALL ser `vehiculosDisponibles ÷ vehiculosOperativos × 100`, redondeado a 1 decimal (la mitad hacia arriba), donde `vehiculosDisponibles` cuenta los vehículos `DISPONIBLE` y `vehiculosOperativos` es el total de vehículos menos los `AVERIADO`. Un vehículo `RESERVADO`, `EN_USO` o `FUERA_DE_ESTACION` cuenta en el denominador pero no como disponible. Con `vehiculosOperativos` 0, `disponibilidadPct` SHALL ser 0.

#### Scenario: [US-49] CA2 · Panel con viaje
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 desbloquea B-001
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `disponibilidadPct` es 98,7 (78 de 79) y `viajesHoy` es 1

#### Scenario: [US-49] CA5 · Los vehículos averiados no cuentan en el denominador
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `PINCHAZO` en B-003
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `disponibilidadPct` es 100,0 (78 de 78)

#### Scenario: [US-49] CA6 · Un vehículo reservado no cuenta como disponible
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reservó P-002
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `disponibilidadPct` es 98,7 (78 de 79)

#### Scenario: [US-49] CA8 · Flota sin vehículos no averiados
- **GIVEN** el reloj de la regla anterior y que los 80 vehículos están `AVERIADO`
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `disponibilidadPct` es 0 y `vehiculosOperativos` es 0

### Requirement: Viajes de hoy
`viajesHoy` SHALL contar los préstamos (`EN_CURSO` y `FINALIZADO`) cuyo `inicio` cae en el día natural de `ahora` en `Europe/Madrid`. Un préstamo iniciado otro día MUST NOT contar, aunque termine hoy.

#### Scenario: [US-50] CA4 · Un viaje en curso cuenta como viaje
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 desbloqueó B-001 a las 09:10 y sigue en curso
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `viajesHoy` es 1

#### Scenario: [US-50] CA5 · Un viaje iniciado ayer no cuenta como viaje de hoy
- **GIVEN** que u1 desbloqueó B-001 el lunes 30-nov-2026 a las 21:55 y lo devolvió en ST-01 el martes 1-dic-2026 a las 00:05, y el reloj está en esa fecha
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `viajesHoy` es 0

#### Scenario: [US-50] CA6 · Un viaje de ayer no suma nada hoy
- **GIVEN** que u1 desbloqueó B-001 el lunes 30-nov-2026 a las 10:00 y lo devolvió en ST-01 a las 10:46
- **WHEN** u5 consulta `GET /api/panel` el martes 1-dic-2026
- **THEN** `viajesHoy` es 0 e `ingresosHoyCent` es 0

### Requirement: Ingresos de hoy
`ingresosHoyCent` SHALL ser la suma de `importeCent` + `recargoCent` de los préstamos `FINALIZADO` cuyo `fin` cae en el día natural de `ahora` en `Europe/Madrid`, aunque hayan empezado otro día. Un préstamo `EN_CURSO` MUST NOT sumar.

#### Scenario: [US-50] CA1 · Un viaje gratis no ingresa nada
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 y ningún usuario tiene bono salvo u2 (`PLUS`), que u1 desbloqueó B-001 a las 09:10 y lo devolvió en ST-01 a las 09:40, y que son las 09:45
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `viajesHoy` es 1 e `ingresosHoyCent` es 0

#### Scenario: [US-50] CA2 · Ingresos de un viaje con importe
- **GIVEN** que u1 desbloqueó B-001 a las 09:10 y lo devolvió en ST-01 a las 09:56, y son las 10:00
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `viajesHoy` es 1 e `ingresosHoyCent` es 100

#### Scenario: [US-50] CA3 · Los ingresos suman el recargo
- **GIVEN** que u1 desbloqueó B-001 a las 09:10 y lo devolvió en ST-05 a las 13:30, y son las 13:35
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `viajesHoy` es 1 e `ingresosHoyCent` es 1100 (600 de importe y 500 de recargo)

#### Scenario: [US-50] CA4b · Un viaje en curso no es un ingreso
- **GIVEN** que u1 desbloqueó B-001 a las 09:10 y sigue en curso
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `ingresosHoyCent` es 0

#### Scenario: [US-50] CA5b · Un viaje que termina hoy ingresa hoy
- **GIVEN** que u1 desbloqueó B-001 el lunes 30-nov-2026 a las 21:55 y lo devolvió en ST-01 el martes 1-dic-2026 a las 00:05
- **WHEN** u5 consulta `GET /api/panel` el 1-dic-2026
- **THEN** `ingresosHoyCent` es 350 (130 minutos de bici)

#### Scenario: [US-50] CA7 · Varios viajes de usuarios distintos
- **GIVEN** que u1 desbloqueó B-001 a las 09:10 y lo devolvió en ST-01 a las 09:56, que u2 (con `PLUS`) desbloqueó B-002 a las 09:10 y lo devolvió en ST-01 a las 10:40, y son las 10:45
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `viajesHoy` es 2 e `ingresosHoyCent` es 200

### Requirement: Incidencias abiertas
`incidenciasAbiertas` SHALL contar las incidencias `ABIERTA` y `EN_REPARACION` (`total`) con su desglose `graves` y `leves` por gravedad. Una incidencia `RESUELTA` MUST NOT contar.

#### Scenario: [US-51] CA1 · Semilla
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `incidenciasAbiertas` es `{ total: 1, graves: 1, leves: 0 }`

#### Scenario: [US-51] CA2 · Una leve se suma al desglose
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `LUCES` en B-004
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `incidenciasAbiertas` es `{ total: 2, graves: 1, leves: 1 }`

#### Scenario: [US-51] CA3 · Una grave se suma al desglose
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `PINCHAZO` en B-003
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `incidenciasAbiertas` es `{ total: 2, graves: 2, leves: 0 }`

#### Scenario: [US-51] CA4 · En reparación sigue abierta
- **GIVEN** el reloj y el estado semilla de la regla anterior y que la incidencia de B-060 está `EN_REPARACION` (se prepara en el «Dado»: el cambio de estado lo implementa el change B)
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `incidenciasAbiertas` es `{ total: 1, graves: 1, leves: 0 }`

#### Scenario: [US-51] CA5 · Una resuelta no cuenta
- **GIVEN** el reloj y el estado semilla de la regla anterior y que la incidencia de B-060 está `RESUELTA` (preparada en el «Dado»)
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `incidenciasAbiertas` es `{ total: 0, graves: 0, leves: 0 }`

### Requirement: Top 3 de estaciones por salidas
`topEstaciones` SHALL listar como máximo 3 estaciones, ordenadas por número de salidas descendente y, a igual número, por id de estación ascendente. Una salida es un préstamo (en curso o finalizado) cuyo `inicio` es estrictamente posterior a `ahora` − 7 días; se cuenta por `estacionOrigenId`. Cada elemento lleva `estacionId`, `nombre` y `salidas`. Una estación sin salidas MUST NOT aparecer.

#### Scenario: [US-52] CA1 · Orden y límite de 3
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que en los últimos 7 días hubo salidas desde ST-01 (4), ST-06 (3), ST-03 (2) y ST-02 (1)
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `topEstaciones` es ST-01 con 4 salidas, ST-06 con 3 y ST-03 con 2, y ST-02 no aparece

#### Scenario: [US-52] CA2 · Las salidas antiguas no cuentan
- **GIVEN** el reloj y el estado semilla de la regla anterior y que hubo 5 salidas desde ST-04 el 20-nov-2026 y 1 desde ST-01 el 30-nov-2026
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `topEstaciones` es solo ST-01 con 1 salida

#### Scenario: [US-52] CA3 · Menos de 3 estaciones
- **GIVEN** el reloj y el estado semilla de la regla anterior y que solo hubo salidas desde ST-01 (2) y ST-06 (1) en los últimos 7 días
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `topEstaciones` tiene 2 estaciones: ST-01 y ST-06

#### Scenario: [US-52] CA4 · Cuenta la estación de origen
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 salió de ST-01 y devolvió en ST-05 hace 2 días
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `topEstaciones` es solo ST-01 con 1 salida

#### Scenario: [US-52] CA5 · Un préstamo en curso cuenta como salida
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 desbloquea B-001 en ST-01 a las 09:10
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `topEstaciones` es solo ST-01 con 1 salida

#### Scenario: [US-52] CA6 · Empate en el tercer puesto
- **GIVEN** el reloj y el estado semilla de la regla anterior y que hubo salidas desde ST-01 (4), ST-06 (3), ST-03 (2) y ST-02 (2)
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `topEstaciones` es ST-01, ST-06 y ST-02 (a igual número de salidas, id ascendente)

#### Scenario: [US-52] CA8 · Una salida justo a 7 días no cuenta
- **GIVEN** el reloj y el estado semilla de la regla anterior y que hubo 1 salida desde ST-04 el 24-nov-2026 a las 09:10 y 1 desde ST-01 el 24-nov-2026 a las 09:11
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `topEstaciones` es solo ST-01 con 1 salida (ventana estrictamente posterior a 24-nov-2026 09:10)

### Requirement: Tareas abiertas
`tareasAbiertas` SHALL ser el número de tareas con estado `PENDIENTE` o `ASIGNADA`, de cualquier fecha. Las `HECHA` y `CANCELADA` MUST NOT contarse.

#### Scenario: [US-49] CA10 · Tareas abiertas cuenta PENDIENTE y ASIGNADA
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1, con 2 tareas `PENDIENTE`, 1 `ASIGNADA`, 1 `HECHA` y 1 `CANCELADA`
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `tareasAbiertas` es 3

### Requirement: Tiempo medio de resolución
`tiempoMedioResolucionMin` SHALL ser la media de `hechaEn − creadaEn` de las tareas `HECHA` cuyo `hechaEn` es estrictamente posterior a ahora − 168 h (la ventana móvil de 7 días de CR1), en minutos enteros con la mitad hacia arriba, calculada con aritmética entera sobre la media de las duraciones. Sin tareas `HECHA` en la ventana vale 0.

#### Scenario: [US-49] CA11 · Tiempo medio de resolución
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y dos tareas `HECHA`: una creada a las 08:00 y hecha a las 08:30, y otra creada a las 08:00 y hecha a las 09:00
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `tiempoMedioResolucionMin` es 45

#### Scenario: [US-49] CA12 · El tiempo medio se redondea con la mitad hacia arriba
- **GIVEN** el reloj anterior y dos tareas `HECHA`: una creada a las 08:00 y hecha a las 08:30, y otra creada a las 08:00 y hecha a las 08:45
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `tiempoMedioResolucionMin` es 38 (37,5 sube)

#### Scenario: [US-49] CA13 · Solo cuentan las tareas HECHA de los últimos 7 días
- **GIVEN** el reloj anterior y dos tareas `HECHA`: una creada el 24-nov a las 08:10 y hecha el 24-nov a las 09:10, y otra creada el 24-nov a las 08:41 y hecha el 24-nov a las 09:11 (horas de Madrid; ahora − 168 h = 24-nov 09:10)
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `tiempoMedioResolucionMin` es 30 (la primera, con `hechaEn` exactamente en el límite, queda fuera)

#### Scenario: [US-49] CA15 · Las tareas que no están HECHA no cuentan
- **GIVEN** el reloj anterior, una tarea `HECHA` de 30 minutos y una tarea `PENDIENTE`, una `ASIGNADA` y una `CANCELADA` creadas a las 08:00
- **WHEN** u5 consulta `GET /api/panel`
- **THEN** `tiempoMedioResolucionMin` es 30

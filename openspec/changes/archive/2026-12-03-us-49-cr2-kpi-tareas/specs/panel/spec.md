# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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

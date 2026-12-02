# Spec Delta

## Purpose

Permite consultar las zonas de devolución y que el GESTOR cree nuevas zonas libres o prohibidas.

## ADDED Requirements

### Requirement: Consulta de zonas
`GET /api/zonas` SHALL responder 200 con todas las zonas, cada una con `id`, `nombre` y `tipo` (`LIBRE` o `PROHIBIDA`), ordenadas por `id` ascendente. La consulta no requiere un rol concreto.

#### Scenario: CA1 · Zonas semilla (C1)
- **GIVEN** el estado semilla de E1 y las zonas semilla de CR1
- **WHEN** se consulta `GET /api/zonas`
- **THEN** la respuesta es 200 y existen Z-01 "Explanada del Ágora" (`LIBRE`), Z-02 "Paseo peatonal del Rectorado" (`PROHIBIDA`) y Z-03 "Aparcamiento ETSID" (`LIBRE`)

### Requirement: Alta de zonas por el GESTOR
`POST /api/zonas` con `{ nombre, tipo }` SHALL crear la zona y responder 201 con `{ id, nombre, tipo }` cuando el usuario que la pide es `GESTOR`. El `id` SHALL generarlo el mecanismo de ids del proyecto y no se fija a un valor concreto. Un usuario que no es `GESTOR` MUST recibir `ROL_NO_AUTORIZADO` con HTTP 422 y la zona MUST NOT crearse. El rol se comprueba antes de validar el cuerpo.

#### Scenario: CA2 · El GESTOR crea una zona (C1)
- **GIVEN** el estado semilla de E1 y las zonas semilla de CR1
- **WHEN** u5 (`GESTOR`) crea una zona con nombre "Zona de prueba" y tipo `LIBRE` con `POST /api/zonas`
- **THEN** la respuesta es 201 y la zona tiene un `id` generado, el nombre indicado y tipo `LIBRE`

#### Scenario: CA3 · Otro rol no puede crear zonas (C1)
- **GIVEN** el estado semilla de E1 y las zonas semilla de CR1
- **WHEN** u1 (`USUARIO`) intenta crear una zona
- **THEN** recibe el error `ROL_NO_AUTORIZADO` con HTTP 422
- **AND** u4 (`OPERARIO`) recibe el mismo error

### Requirement: Validación de la petición de alta
`POST /api/zonas` SHALL validar el cuerpo con `zod`: `nombre` es una cadena no vacía (tras recortar espacios) y `tipo` es `LIBRE` o `PROHIBIDA`. Un cuerpo inválido MUST responder 422 con `{ code: "PETICION_INVALIDA", message }` y no crear la zona.

#### Scenario: Cuerpo inválido
- **GIVEN** el estado semilla de E1 y las zonas semilla de CR1
- **WHEN** u5 (`GESTOR`) crea una zona con nombre vacío o con tipo `OTRA`
- **THEN** la respuesta es 422 con `code` `PETICION_INVALIDA` y no se crea ninguna zona

### Requirement: La zona creada aparece en la consulta
Una zona creada con éxito SHALL figurar en las siguientes consultas de `GET /api/zonas`, junto a las zonas semilla.

#### Scenario: CA4 · La zona creada aparece al consultar las zonas (C1)
- **GIVEN** que u5 (`GESTOR`) ha creado una zona de nombre "Zona de prueba" y tipo `LIBRE`
- **WHEN** se consulta `GET /api/zonas`
- **THEN** la respuesta incluye las tres zonas semilla y "Zona de prueba" con tipo `LIBRE` (4 zonas en total)

### Requirement: Identificación del usuario demo
Las peticiones que dependen del rol SHALL indicar el usuario con la cabecera `X-Usuario-Id` (u1 a u5). Una petición sin cabecera o con un usuario desconocido MUST tratarse como un usuario sin rol autorizado: `ROL_NO_AUTORIZADO`, HTTP 422.

#### Scenario: Usuario no identificado
- **GIVEN** el estado semilla de E1 y las zonas semilla de CR1
- **WHEN** se crea una zona sin cabecera `X-Usuario-Id` o con `X-Usuario-Id: u9`
- **THEN** la respuesta es 422 con `code` `ROL_NO_AUTORIZADO` y no se crea ninguna zona

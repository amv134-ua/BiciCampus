# Proposal

## Why

El GESTOR necesita crear y consultar zonas libres o prohibidas para delimitar dónde se pueden devolver los patinetes (CR1 C1; historia US-6, issue #6, épica E2). Hoy la tabla `zona` y las tres zonas semilla existen (las creó US-1), pero no hay ningún endpoint para listarlas ni para crear otras. US-7, US-8 y US-10 se apoyan en esta capacidad.

Hay además un hueco previo: el repo no tiene forma de saber qué usuario o rol hace una petición (no hay tabla `usuario` ni selector). US-6 es la primera historia con un permiso por rol (`ROL_NO_AUTORIZADO`), así que este change define la opción mínima, que E2 a E4 reutilizarán. Es una decisión a aprobar en la Puerta 2 (ver `design.md`).

## What Changes

- Nuevo `GET /api/zonas` → 200 con todas las zonas `{ id, nombre, tipo }`, ordenadas por id (CA1, CA4).
- Nuevo `POST /api/zonas` con `{ nombre, tipo }` → 201 con la zona creada; solo el `GESTOR` puede crear (CA2). El id lo genera el mecanismo de ids del proyecto; no se fija `Z-04` (Puerta 1 · CR1, decisión 1).
- Otro rol (u1 `USUARIO`, u4 `OPERARIO`) recibe `ROL_NO_AUTORIZADO`, HTTP 422 (CA3; Puerta 1 · CR1, decisión 2).
- Petición inválida (`nombre` vacío o `tipo` distinto de `LIBRE`/`PROHIBIDA`): 422 con `{ code, message }` (validación `zod`).
- Identificación del usuario demo: cabecera `X-Usuario-Id` y tabla `usuario` con u1 a u5, con un helper reutilizable (propuesta a aprobar).
- Fuera de alcance: devolver en zona (US-7), rechazos y límite de devoluciones libres (US-8, US-11), recoger (US-9), reservar (US-10), UI y borrar o editar zonas.

## Capabilities

### New Capabilities
- `zonas`: consulta y alta de zonas de devolución (`LIBRE` o `PROHIBIDA`) con permiso de rol.

### Modified Capabilities

(Ninguna. `estaciones` y `vehiculos` no cambian: ya muestran `zonaId` y `zonaNombre`.)

## Impact

- Código nuevo en `apps/api`: `src/domain/zonas.ts`, `src/domain/usuarios.ts` (permiso por rol), ampliación de `src/repositorio.ts`, `src/db/schema.ts` y `src/db/seed.ts` (tabla `usuario`), rutas en `src/app.ts` y tests `test/zonas.*.test.ts`.
- Contrato: endpoints `GET` y `POST /api/zonas`, cabecera `X-Usuario-Id`, códigos `ROL_NO_AUTORIZADO` (422) y `PETICION_INVALIDA` (422, propuesto).
- Las zonas semilla no cambian.
- Decisiones aplicadas: Puerta 1 · CR1 (1 y 2).

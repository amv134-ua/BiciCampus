# Proposal

## Why

La devolución libre de US-7 debe rechazar con un error claro lo que no se puede hacer sin perder el préstamo (CR1 C2 y C3; historia US-8, issue #8). Hoy una zona inexistente o prohibida se acepta, y el revisor de US-7 anotó dos menores (M1 y M2) que esta historia atiende.

## What Changes

- Zona inexistente: `ZONA_NO_ENCONTRADA` con HTTP 404 (decisión 3 de CR1) (CA7).
- Zona `PROHIBIDA`: `ZONA_PROHIBIDA` con HTTP 422 (decisión 2 de CR1) (CA1).
- Orden de validación de la devolución libre: petición válida → `NO_ES_TITULAR` → `PRESTAMO_NO_EN_CURSO` → `DEVOLUCION_LIBRE_NO_PERMITIDA` → `ZONA_NO_ENCONTRADA` → `ZONA_PROHIBIDA`; una bici en zona prohibida recibe `DEVOLUCION_LIBRE_NO_PERMITIDA` (CA4) y otro titular recibe `NO_ES_TITULAR` antes que nada (CA6). El tramo `DEVOLUCION_LIBRE_BLOQUEADA` es de US-11.
- CA8 y CA9 (estación y zona a la vez; ni una ni otra) ya están cubiertos por los escenarios del requisito de petición que dejó US-7; aquí solo se añaden sus tests con el id de esta historia.
- Un rechazo no fija ningún destino: el préstamo sigue en curso con `estacionDestinoId` y `zonaDestinoId` nulos y el vehículo no cambia (decisión 6 de CR1).
- Menores de US-7: `destino` y `tipoVehiculo` pasan a ser obligatorios en la regla pura (M1) y con zona ya no se consulta la tabla `estacion` (M2).
- Fuera de alcance: el límite de 3 devoluciones libres (US-11), recoger (US-9), reservar fuera de estación (US-10) y UI.

## Capabilities

### New Capabilities

(Ninguna.)

### Modified Capabilities
- `devoluciones`: zona inexistente y prohibida, y el orden de validación de la devolución libre.

## Impact

- Código: `apps/api/src/domain/devoluciones.ts` (estado de la zona en la entrada, códigos y orden; campos obligatorios), `repositorio.ts` (leer la zona sin tocar `estacion`) y `app.ts` (mapeo: `ZONA_NO_ENCONTRADA` 404, `ZONA_PROHIBIDA` 422). Los tests existentes que llaman a `validarDevolucion` pasan los campos obligatorios. Sin cambios de esquema.
- Contrato: `ZONA_PROHIBIDA` y `ZONA_NO_ENCONTRADA` son de CR1 (la segunda, decisión 3).
- Decisiones aplicadas: Puerta 1 · CR1 (2, 3, 6), Puerta 2 · US-7 y Puerta 3 · US-7 (M1 y M2).

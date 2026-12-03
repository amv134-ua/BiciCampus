# Proposal

## Why

Las épicas E1 y E2 están completas en la API (US-1 a US-5 y US-22 a US-30), pero `apps/web` es solo un `<h1>` de relleno: ningún usuario puede consultar estaciones, reservar, desbloquear ni devolver. La decisión «Interfaz (2026-12-03)» de `decisiones.md` exige que cada historia que muestre o pida datos incluya su pantalla, siguiendo el «Wireframe orientativo» de su épica. Este change cubre esa deuda para E1 y E2, sobre la API que ya existe en `main` (incluido `GET /api/prestamos/en-curso`, PR #39).

Sin historia nueva: la PR usa `Refs #1 #2 #3 #4 #5 #20 #21 #22 #23 #24 #25 #26 #27 #28` porque esos issues ya están cerrados.

## What Changes

- Cabecera común con selector de usuario demo u1–u5 que envía `X-Usuario-Id` en todas las peticiones.
- E1: lista de estaciones con bicis, patinetes, docks libres y semáforo (US-1); ficha de estación con sus vehículos y la marca «batería baja» (US-2, US-4); búsqueda de vehículos con filtros y los mensajes de `FILTRO_INVALIDO` (US-3, US-5).
- E2: en cada vehículo, botones Reservar (10 min) y Desbloquear; préstamo en curso con su código y selector de estación para Devolver (US-22 a US-30); todos los errores mostrados con su `code` y un mensaje en castellano.
- Vitest y Testing Library en `apps/web`, con script `test` y tests de componente `[US-n] UI …`.
- Solo `apps/web`: no cambia ni un fichero de `apps/api`.

## Capabilities

### New Capabilities

- `interfaz-web`: pantallas de `apps/web` para estaciones, vehículos, reservas, desbloqueo y devolución, con la cabecera de usuario demo y la presentación de los errores de la API.

### Modified Capabilities

Ninguna. Las specs de la API no cambian; la interfaz las consume.

## Impact

- Código: `apps/web/` (componentes, cliente de la API, catálogo de errores, configuración de Vitest y `package.json`).
- Dependencias de desarrollo nuevas en `apps/web`: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`.
- Sin cambios en la API, la base de datos ni el CI (`npm run build` y `npm test` ya recorren los workspaces).
- Fuera de alcance: devolución libre y zonas (CR1), mantenimiento, incidencias, bonos, panel de gestión, mapa.

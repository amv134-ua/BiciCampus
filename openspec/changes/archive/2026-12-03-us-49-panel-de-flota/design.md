# Design

## Context

El change A de E4 está archivado: existen la tabla `incidencia` (estados `ABIERTA`, `EN_REPARACION`, `RESUELTA`; gravedad `GRAVE`/`LEVE`), `AVERIADO` en `vehiculo.estado` y la semilla `INC-0001` sobre B-060. Ya hay `diaMadrid(instante)` en `domain/tarifas.ts` (día natural en `Europe/Madrid`), `usuarioActual(req)` en `app.ts`, el reloj inyectable (`ahora`) y la convención `ROL_NO_AUTORIZADO` 422 (la usa `/api/mantenimiento/ejecutar`). En la web existen `Cabecera` (con `USUARIOS_DEMO` y roles), la vista alternativa «Mi cuenta» sin router, `AvisoError`, `formatearEuros` y `plural`. Decisiones de la Puerta 1 de E4 (14 a 16) ya incorporadas.

## Goals / Non-Goals

**Goals:** `GET /api/panel` con los cinco indicadores como funciones puras con reloj inyectable, y la vista «Panel de flota» solo para el GESTOR.

**Non-Goals:** cola del operario (change B); KPI de CR2 (W11); refresco automático o tiempo real (E0 lo excluye); gráficas.

## Decisions

1. **Ruta y acceso:** `GET /api/panel` (la épica escribe `/panel`; el prefijo `/api` es el del proyecto). Solo `GESTOR`: sin cabecera, usuario desconocido u otro rol → `ROL_NO_AUTORIZADO` 422, antes de calcular nada.
2. **Forma de la respuesta (la épica no la fija; para aprobar en la Puerta 2):** `{ disponibilidadPct, vehiculosDisponibles, vehiculosOperativos, viajesHoy, ingresosHoyCent, incidenciasAbiertas: { total, graves, leves }, topEstaciones: [{ estacionId, nombre, salidas }] }`. Los importes en céntimos (E0); la API devuelve el número y la pantalla lo formatea (decisión 15). CR2 W11 añadirá campos al mismo objeto sin romper estos.
3. **Dominio puro en `domain/panel.ts`:** `calcularDisponibilidad(vehiculos)` → `{ disponibles, operativos, pct }`, con `pct = Math.round(disponibles * 1000 / operativos) / 10` (aritmética entera: la mitad sube y se evitan errores de coma flotante) y 0 si `operativos` es 0; `contarViajesHoy(prestamos, hoy)` con `diaMadrid(inicio) === hoy`; `ingresosHoyCent(prestamos, hoy)` sumando `importeCent + recargoCent` de `FINALIZADO` con `diaMadrid(fin) === hoy` (nulos como 0); `desgloseIncidencias(incidencias)` con `ABIERTA`/`EN_REPARACION`; `topSalidas(prestamos, ahora)` con `inicio > ahora − 7×24 h` (estricto), conteo por `estacionOrigenId`, orden por salidas descendente y luego id ascendente, `slice(0, 3)`. `ahora` se recibe como parámetro.
4. **Repositorio:** `datosDelPanel(db, ahora)` lee solo las columnas necesarias (`vehiculo.estado`, `prestamo` con `estado`, `inicio`, `fin`, `estacion_origen_id`, `importe_cent`, `recargo_cent`, `incidencia` con `estado` y `gravedad`, y los nombres de `estacion`) y delega los cálculos en el dominio. Se filtra en JS como `importePagadoEnElDia`: con el volumen del hackathon no merece SQL propio. Todo en una transacción de lectura para que los números sean coherentes entre sí.
5. **Qué cuenta como vehículo:** todas las filas de `vehiculo` (incluidos los de estaciones inactivas, que no existen en la semilla). El nombre de una estación del top sale de la tabla `estacion` aunque esté inactiva.
6. **Interfaz (decisión 16: «ruta distinta»):** no hay router ni se añade uno (sin dependencias nuevas); «Panel de flota» es una vista alternativa más, como «Mi cuenta», con botón en la cabecera visible solo si el rol del usuario elegido (de `USUARIOS_DEMO`) es `GESTOR`. «Mi cuenta» y «Panel de flota» son vistas excluyentes; al cambiar a un usuario que no es GESTOR, la vista del panel se cierra. El componente `PanelFlota` pide `api.panel()` al montarse (con `key` por usuario), muestra los indicadores en una fila y usa `AvisoError`. Título «Panel de flota · hoy dd/mm» con la fecha del reloj de la interfaz en `Europe/Madrid`.
7. **Textos que la épica no fija (para aprobar en la Puerta 2):** «grave»/«graves» según el número (la épica solo da «1 grave»); «Top salidas (7 d): sin salidas» con el top vacío; la línea del top se escribe con « · » como en el wireframe; mientras carga se muestra «Cargando el panel…». Sin botón «Actualizar» ni refresco automático (se reabre la vista para actualizar).
8. **Escenarios añadidos a los de las historias** (no cambian ningún Gherkin aprobado): `[US-49] CA9` (sin cabecera → `ROL_NO_AUTORIZADO`) y los `UI` que cubren la visibilidad del botón, el título, el error, el plural, el denominador cero y el top vacío; `[US-50] CA4b` y `CA5b` separan la parte de ingresos de los escenarios CA4 y CA5, que mezclaban viajes e ingresos. Las historias quedan intactas en `docs/trabajo/historias-E4.md`.
9. **Datos de los tests:** los viajes, los vehículos averiados y los estados `EN_REPARACION` y `RESUELTA` se preparan en el «Dado» con SQL directo o con las operaciones reales (decisiones 8 de E1 y 12 de E2); el cambio de estado de las incidencias (`PATCH`) llega con el change B.

## Risks / Trade-offs

- [Los KPI de CR2 W11 cambiarán el objeto de respuesta] → solo se añaden campos; los de este change no se renombran después.
- [Filtrar en JS todos los préstamos] → volumen mínimo del hackathon; si crece, se pasa a SQL sin cambiar la API.
- [«Hoy» y el cambio de día] → todo con `diaMadrid` (un viaje que cruza la medianoche cuenta como viaje del día de su inicio y como ingreso del día de su fin, CA5 de US-50).
- [Ventana de 7 días justo en el límite] → comparación estricta con milisegundos; escenario CA8 de US-52 fija el borde.
- [Visibilidad por rol solo en la interfaz] → la barrera real es la API (422); la web solo oculta el botón.

# Design

## Context

Ver `proposal.md` (Why). `datosDelPanel` (`repositorio.ts`) lee vehículos, préstamos e incidencias en una transacción y compone el cuerpo con funciones puras de `domain/panel.ts` (`calcularDisponibilidad`, `contarViajesHoy`, `ingresosHoyCent`, `desgloseIncidencias`, `topSalidas`); la ventana de 7 días de `topSalidas` es `inicio > ahora − 168 h`. La tabla `tarea` ya existe (`estado`, `creada_en`, `hecha_en`). `PanelFlota.tsx` pinta los indicadores en una lista. Decisión 15 de la Puerta 1 de CR2: 0 sin tareas `HECHA`, minutos enteros con la mitad hacia arriba, ventana estrictamente posterior, de `creadaEn` a `hechaEn`, solo `GESTOR`.

## Goals / Non-Goals

**Goals:**
- Dos campos nuevos en el panel con el mismo estilo de funciones puras y reloj inyectado.
- No romper la forma ni el valor de los campos existentes.

**Non-Goals:**
- Filtros, histórico o desgloses por tipo u operario.

## Decisions

1. **Nombres de campo:** `tareasAbiertas` y `tiempoMedioResolucionMin`, en camelCase como el resto del cuerpo y con la unidad en el nombre, igual que `ingresosHoyCent`. La épica no fija nombres de campo (solo los de la interfaz); es una decisión de diseño, a confirmar en la Puerta 2.
2. **Dos funciones puras en `domain/panel.ts`:** `contarTareasAbiertas(tareas)` y `tiempoMedioResolucionMin(tareas, ahora)`. La ventana reutiliza la misma constante de 168 h que `topSalidas`.
3. **Redondeo con enteros.** Se suman las duraciones en milisegundos de las tareas de la ventana y el resultado es `⌊(2·suma + n·60000) / (2·n·60000)⌋`, que es la media en minutos con la mitad hacia arriba (30 y 45 min → 37,5 → 38). Se promedia antes de redondear, no cada duración. Alternativa descartada: redondear cada tarea a minutos y luego promediar (cambia el resultado con duraciones con segundos).
4. **Lectura en la misma transacción.** `datosDelPanel` añade una consulta de `estado, creada_en AS creadaEn, hecha_en AS hechaEn` de `tarea`; una sola lectura coherente con el resto del panel. Alternativa descartada: dos consultas con `COUNT` y `AVG` en SQL (la ventana y el redondeo viven en el dominio, probados con datos preparados).
5. **Interfaz:** dos `<li>` más en la lista de indicadores existente («Tareas abiertas N» y «Tiempo medio de resolución M min»), sin dependencias nuevas. Se amplía el tipo `Panel` de `api.ts`.
6. **Test existente:** `[US-49] CA1` de `panel.api.test.ts` afirma el cuerpo completo; al ser un cambio de requisitos, su lista `CAMPOS` y su `toEqual` incluyen los dos campos nuevos con valor 0 (sin tocar el valor de los demás). Es el único test existente cuya aserción cambia; los tests de la web del panel usan `PANEL_BASE`, que se amplía con los dos campos.

## Risks / Trade-offs

- [Nombres de campo no fijados por la épica] → se confirman en la Puerta 2; renombrarlos solo toca el dominio, el repositorio, el tipo `Panel` y los tests.
- [Tareas `HECHA` con `hechaEn` nulo o anterior a `creadaEn` por datos corruptos] → se ignoran las que no tengan `hechaEn`; no se valida más (los datos los escribe la propia API).
- [W11 sale sin US-18 en `main`] → no hay dependencia de código; los tests insertan las filas `HECHA` en su «Dado».

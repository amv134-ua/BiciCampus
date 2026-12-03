## ADDED Requirements

### Requirement: Vista «Panel de flota» solo para el GESTOR
La cabecera SHALL mostrar un botón «Panel de flota» únicamente cuando el usuario elegido es `GESTOR` (u5), que abre una vista propia (como «Mi cuenta», sin router ni dependencias nuevas) y puede volver a estaciones. La vista SHALL pedir `GET /api/panel` al abrirse y al cambiar de usuario, y mostrar el título «Panel de flota · hoy dd/mm» (día de `Europe/Madrid`). Si el usuario elegido deja de ser GESTOR, la vista del panel se cierra. Los errores de la API se muestran con `AvisoError` (código y mensaje en castellano, a la vista con scroll y foco).

#### Scenario: [US-49] UI El botón solo aparece para el gestor
- **GIVEN** la interfaz con u1 elegido
- **WHEN** se elige u5 en el selector y después u4
- **THEN** «Panel de flota» aparece con u5 y no aparece con u1 ni con u4

#### Scenario: [US-49] UI Título del panel
- **GIVEN** que u5 está elegido, el reloj de la interfaz marca el 1-dic-2026 y la API responde con datos del panel
- **WHEN** u5 pulsa «Panel de flota»
- **THEN** se muestra «Panel de flota · hoy 01/12» y se llamó a `GET /api/panel` con `X-Usuario-Id: u5`

#### Scenario: [US-49] UI Error al cargar el panel
- **GIVEN** que la API responde `ROL_NO_AUTORIZADO` al panel
- **WHEN** se abre el panel
- **THEN** se muestra `ROL_NO_AUTORIZADO` con un mensaje en castellano

### Requirement: Indicadores del panel con su formato
La vista SHALL mostrar los indicadores en una fila con estos textos: «Disponibilidad 98,7 %» (coma decimal, un decimal), «Viajes hoy 1», «Ingresos 0,00 €» (euros con coma decimal desde `ingresosHoyCent`), «Incidencias 2 (1 grave)» (`total` y `graves`, con «grave» en singular con 1 y «graves» en los demás casos) y la línea «Top salidas (7 d): ST-01 Ágora · ST-06 Área Deportiva · ST-03 ETSINF» (id y nombre de cada estación, en el orden recibido, separadas por « · »). Sin estaciones en el top, la línea dice «Top salidas (7 d): sin salidas». Los indicadores MUST tener nombre accesible y contraste AA.

#### Scenario: [US-49] UI Indicadores de disponibilidad, viajes, ingresos e incidencias
- **GIVEN** que la API responde `disponibilidadPct` 98,7, `viajesHoy` 1, `ingresosHoyCent` 0 e `incidenciasAbiertas` `{ total: 1, graves: 1, leves: 0 }`
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Disponibilidad 98,7 %», «Viajes hoy 1», «Ingresos 0,00 €» e «Incidencias 1 (1 grave)»

#### Scenario: [US-49] UI Disponibilidad con denominador cero
- **GIVEN** que la API responde `disponibilidadPct` 0
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Disponibilidad 0,0 %»

#### Scenario: [US-50] UI Ingresos en euros con coma
- **GIVEN** que la API responde `ingresosHoyCent` 1100 y `viajesHoy` 1
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Ingresos 11,00 €» y «Viajes hoy 1»

#### Scenario: [US-51] UI Desglose de incidencias
- **GIVEN** que la API responde `incidenciasAbiertas` `{ total: 2, graves: 1, leves: 1 }`
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Incidencias 2 (1 grave)»

#### Scenario: [US-51] UI Incidencias graves en plural
- **GIVEN** que la API responde `incidenciasAbiertas` `{ total: 3, graves: 2, leves: 1 }`
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Incidencias 3 (2 graves)»

#### Scenario: [US-52] UI Top de estaciones
- **GIVEN** que la API responde un top con ST-01 Ágora (3), ST-06 Área Deportiva (2) y ST-03 ETSINF (1)
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Top salidas (7 d): ST-01 Ágora · ST-06 Área Deportiva · ST-03 ETSINF»

#### Scenario: [US-52] UI Top vacío
- **GIVEN** que la API responde un top vacío
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Top salidas (7 d): sin salidas»

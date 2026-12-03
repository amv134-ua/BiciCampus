# Spec Delta

## ADDED Requirements

### Requirement: Indicadores de tareas en el panel de flota
La fila de indicadores de «Panel de flota» SHALL mostrar, junto a los existentes, «Tareas abiertas N» (con `tareasAbiertas`) y «Tiempo medio de resolución M min» (con `tiempoMedioResolucionMin`, entero). Los indicadores existentes MUST seguir visibles con su formato. Los nuevos MUST tener nombre accesible y contraste AA, como los demás.

#### Scenario: [US-49] UI Pantalla del panel con los indicadores de tareas
- **GIVEN** que la API responde `tareasAbiertas` 3 y `tiempoMedioResolucionMin` 45
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Tareas abiertas 3» y «Tiempo medio de resolución 45 min», y siguen visibles «Disponibilidad», «Viajes hoy», «Ingresos» e «Incidencias»

#### Scenario: [US-49] UI Sin tareas
- **GIVEN** que la API responde `tareasAbiertas` 0 y `tiempoMedioResolucionMin` 0
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Tareas abiertas 0» y «Tiempo medio de resolución 0 min»

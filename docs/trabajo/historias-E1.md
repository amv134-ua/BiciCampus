# Historias de la épica E1 · Estaciones y flota

Decisiones de la Puerta 1 aplicadas: `.claude/memory/decisiones.md`, sección "Puerta 1 · E1".

### [US-1] Listar las estaciones con su disponibilidad
Parte de la épica E1 (`docs/epicas/E1.md`)
**Reglas que cubre:** R1, R2, R3, R4, R7

Como USUARIO quiero ver las estaciones activas con sus bicis y patinetes disponibles, sus docks libres y su semáforo para saber dónde recoger o devolver un vehículo.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Listar las estaciones con su disponibilidad   # US-1 · Épica E1

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA1 · Lista de estaciones (R1, R2, R3, R4)   # Origen: ejemplo "Lista"
    Cuando se consulta GET /estaciones
    Entonces la respuesta es 200 y se devuelven 8 estaciones y ninguna es ST-09
    Y ST-01 tiene 10 bicis disponibles, 4 patinetes disponibles, 2 docks libres y semáforo NORMAL
    # ST-01 docksLibres = 16 − 14 vehículos presentes = 2

  Escenario: CA2 · Orden por nombre (R7)
    Cuando se consulta GET /estaciones
    Entonces las estaciones aparecen en este orden: Acceso Camino de Vera, Ágora, Área Deportiva, Biblioteca General, CPI, ETSA, ETSID, ETSINF
    # Colación española: la tilde no altera la letra base (Acceso < Ágora < Área; ETSA < ETSID < ETSINF)

  Escenario: CA3 · Un vehículo en uso no ocupa dock (R2, R3)
    Dado que P-001 está EN_USO y su estacionId es null
    Cuando se consulta GET /estaciones
    Entonces ST-01 tiene 3 patinetes disponibles y 3 docks libres
    # patinetes ST-01 = 4 − 1 = 3; presentes = 14 − 1 = 13; docksLibres = 16 − 13 = 3

  Escenario: CA4 · Un vehículo reservado ocupa dock pero no cuenta como disponible (R2, R3)
    Dado que B-001 está RESERVADO
    Cuando se consulta GET /estaciones
    Entonces ST-01 tiene 9 bicis disponibles y 2 docks libres
    # bicis ST-01 = 10 − 1 = 9; presentes siguen siendo 14; docksLibres = 16 − 14 = 2

  Escenario: CA5 · Estación sin vehículos disponibles (R4)
    Dado que B-051 a B-055 y P-018 están AVERIADO
    Cuando se consulta GET /estaciones
    Entonces ST-07 tiene semáforo VACIA
    # disponibles = 0; presentes = 6; docksLibres = 12 − 6 = 6 (no está llena)

  Escenario: CA6 · Estación sin docks libres (R4)
    Dado que la capacidad de ST-07 es 6
    Cuando se consulta GET /estaciones
    Entonces ST-07 tiene 0 docks libres y semáforo LLENA
    # docksLibres = 6 − 6 presentes = 0; hay 6 DISPONIBLE, no VACIA

  Escenario: CA7 · Vacía y llena a la vez (R4)
    Dado que la capacidad de ST-07 es 6
    Y que B-051 a B-055 y P-018 están AVERIADO
    Cuando se consulta GET /estaciones
    Entonces ST-07 tiene semáforo LLENA
    # disponibles = 0 (VACIA) y docksLibres = 6 − 6 = 0 (LLENA); si se cumplen las dos, LLENA
```

### [US-2] Consultar la ficha de una estación
Parte de la épica E1 (`docs/epicas/E1.md`)
**Reglas que cubre:** R1, R2, R3, R6, R7

Como USUARIO quiero ver la ficha de una estación con sus vehículos para elegir cuál coger.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Consultar la ficha de una estación   # US-2 · Épica E1

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA1 · Estación con una bici averiada (R2, R3)   # Origen: ejemplo "Avería"
    Cuando se consulta GET /estaciones/ST-08
    Entonces la respuesta es 200 y ST-08 tiene 4 bicis disponibles y 2 patinetes disponibles
    Y tiene 9 docks libres
    # 16 − 7 presentes (5 bicis incl. B-060 AVERIADO + 2 patinetes) = 9

  Escenario: CA2 · Estación inactiva (R1)   # Origen: ejemplo "Inactiva"
    Cuando se consulta GET /estaciones/ST-09
    Entonces la respuesta es 404 con code ESTACION_NO_ENCONTRADA

  Escenario: CA3 · Vehículos de la ficha ordenados por id (R7)
    Cuando se consulta GET /estaciones/ST-08
    Entonces los vehículos aparecen en este orden: B-056, B-057, B-058, B-059, B-060, P-019, P-020
    # ids de ST-08 según datos semilla: B-056 a B-060 y P-019 a P-020

  Escenario: CA4 · Patinete con batería baja en la ficha (R6)
    Cuando se consulta GET /estaciones/ST-07
    Entonces P-018 aparece con reservable = false y la marca "batería baja"
    # P-018 = 19 < 20; está en ST-07
```

### [US-3] Buscar vehículos con filtros combinables
Parte de la épica E1 (`docs/epicas/E1.md`)
**Reglas que cubre:** R5, R7

Como USUARIO quiero buscar vehículos por tipo, estación, disponibilidad o batería mínima para encontrar el que me conviene.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Buscar vehículos con filtros combinables   # US-3 · Épica E1

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA1 · Patinetes con batería mínima (R5)   # Origen: ejemplo "Filtro"
    Cuando se consulta GET /vehiculos?tipo=PATINETE&bateriaMin=20
    Entonces la respuesta es 200 y se devuelven P-001 a P-017 (17 patinetes)
    Y P-018, P-019 y P-020 no aparecen

  Escenario: CA2 · Bicis con filtro de batería (R5)   # Origen: ejemplo "Bicis y batería"
    Cuando se consulta GET /vehiculos?tipo=BICI&bateriaMin=50
    Entonces la lista devuelta está vacía

  Escenario: CA3 · Solo disponibles (R5)
    Cuando se consulta GET /vehiculos?soloDisponibles=true
    Entonces se devuelven 79 vehículos y B-060 no aparece
    # 80 vehículos − 1 AVERIADO (B-060) = 79

  Escenario: CA4 · Estación y solo disponibles combinados con Y (R5)
    Cuando se consulta GET /vehiculos?estacionId=ST-08&soloDisponibles=true
    Entonces se devuelven B-056, B-057, B-058, B-059, P-019 y P-020
    # ST-08: 5 bicis + 2 patinetes = 7; menos B-060 AVERIADO = 6

  Escenario: CA5 · Batería mínima sin tipo solo devuelve patinetes (R5)
    Cuando se consulta GET /vehiculos?bateriaMin=50
    Entonces se devuelven P-001 a P-013 (13 patinetes) y ninguna bici
    # P-n = 100 − 4×(n − 1) >= 50 → n <= 13,5; P-013 = 52, P-014 = 48; P-017 = 20 queda fuera

  Escenario: CA6 · Vehículos ordenados por id (R7)
    Cuando se consulta GET /vehiculos?estacionId=ST-07
    Entonces los vehículos aparecen en este orden: B-051, B-052, B-053, B-054, B-055, P-018
    # ids de ST-07 según datos semilla: B-051 a B-055 y P-018
```

### [US-4] Identificar patinetes con batería baja
Parte de la épica E1 (`docs/epicas/E1.md`)
**Reglas que cubre:** R6

Como USUARIO quiero ver qué patinetes tienen batería baja y no son reservables para no elegir uno que no puedo usar.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Identificar patinetes con batería baja   # US-4 · Épica E1

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA1 · Patinete con 19 % de batería (R6)   # Origen: ejemplo "Batería baja"
    Cuando se consulta GET /vehiculos?tipo=PATINETE&estacionId=ST-07
    Entonces P-018 aparece con reservable = false y la marca "batería baja"

  Escenario: CA2 · Patinete con 20 % de batería (R6)
    Cuando se consulta GET /vehiculos?tipo=PATINETE&estacionId=ST-06
    Entonces P-017 aparece con reservable = true y sin la marca "batería baja"
    # P-017 = 20, no es < 20; P-017 está en ST-06 (P-015 a P-017)

  Escenario: CA3 · Patinete con batería suficiente (R6)
    Cuando se consulta GET /vehiculos?tipo=PATINETE&estacionId=ST-01
    Entonces P-001 aparece con reservable = true y sin la marca "batería baja"
    # P-001 = 100 − 4×0 = 100 >= 20
```

### [US-5] Tratar los casos límite de la búsqueda de vehículos
Parte de la épica E1 (`docs/epicas/E1.md`)
**Reglas que cubre:** R1, R5

Como USUARIO quiero que la búsqueda se comporte de forma clara con estaciones inactivas, vehículos en uso y filtros erróneos para no recibir resultados confusos.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Tratar los casos límite de la búsqueda de vehículos   # US-5 · Épica E1

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA1 · Estación inactiva (R1)
    Cuando se consulta GET /vehiculos?estacionId=ST-09
    Entonces la respuesta es 200 y la lista devuelta está vacía

  Escenario: CA2 · Vehículo en uso no aparece al filtrar por estación (R5)
    Dado que P-001 está EN_USO y su estacionId es null
    Cuando se consulta GET /vehiculos?estacionId=ST-01
    Entonces P-001 no aparece en la lista

  Escenario: CA3 · Vehículo en uso aparece en la lista general (R5)
    Dado que P-001 está EN_USO y su estacionId es null
    Cuando se consulta GET /vehiculos
    Entonces P-001 aparece en la lista con estacionId null
    # Sin filtros se devuelven los 80 vehículos, incluido el EN_USO

  Escenario: CA4 · Batería mínima por encima de 100 (R5)
    Cuando se consulta GET /vehiculos?bateriaMin=101
    Entonces la respuesta es 422 con code FILTRO_INVALIDO

  Escenario: CA5 · Batería mínima no numérica (R5)
    Cuando se consulta GET /vehiculos?bateriaMin=abc
    Entonces la respuesta es 422 con code FILTRO_INVALIDO

  Escenario: CA6 · Tipo inválido (R5)
    Cuando se consulta GET /vehiculos?tipo=MOTO
    Entonces la respuesta es 422 con code FILTRO_INVALIDO
```

### Cobertura de reglas
| Regla | Descripción breve | Historias |
|---|---|---|
| R1 | Solo estaciones activas; vehículos de inactivas no se muestran | US-1, US-2, US-5 |
| R2 | docksLibres = capacidad − vehículos presentes (DISPONIBLE, RESERVADO, AVERIADO) | US-1, US-2 |
| R3 | bicis/patinetes disponibles solo cuentan DISPONIBLE | US-1, US-2 |
| R4 | Semáforo VACIA / LLENA / NORMAL (LLENA prevalece) | US-1 |
| R5 | Filtros combinables con Y (tipo, estacionId, soloDisponibles, bateriaMin) | US-3, US-5 |
| R6 | Batería < 20 %: reservable = false y marca "batería baja" | US-2, US-4 |
| R7 | Estaciones por nombre, vehículos por id | US-1, US-2, US-3 |

Filas de "Ejemplos para los tests de aceptación": Lista (US-1 CA1), Avería (US-2 CA1), Filtro (US-3 CA1), Batería baja (US-4 CA1), Bicis y batería (US-3 CA2), Inactiva (US-2 CA2): 6/6.

### Preguntas abiertas
Ninguna. Las 7 preguntas anteriores quedaron resueltas por las decisiones 1 a 7 de la Puerta 1 (la 8 permite los "Dado" que modifican estados de la semilla).

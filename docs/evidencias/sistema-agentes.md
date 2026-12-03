Equipo BiciCampus · Agentic Engineering Hackathon

# Sistema de agentes BiciCampus

No programamos la app de las bicis a mano. Construimos **la fábrica que la programa**: un equipo de agentes de Claude Code, coordinado por el comando `/ciclo`, que convierte cada épica en historias, specs, código y tests. Nosotros aprobamos en tres puertas.

## El flujo de un vistazo

- Agente (subagente)
- Skill (receta compartida)
- Memoria (markdown en git)
- Herramienta externa
- Puerta humana
- Artefacto (fichero)
- Comando
- Paso del flujo
- Usa, lee o escribe

Cada pieza lee el fichero que dejó la anterior y crea el siguiente. `/ciclo` los llama en orden, les pasa rutas de fichero y se para en las tres puertas hasta que alguien del equipo escribe "aprobado".

## El recorrido, paso a paso

Con el ejemplo de la épica E1 (Estaciones y flota). Las respuestas de los agentes son ilustrativas; las reglas y los datos son los reales de la épica.

1. 0

   ### Lanzar el ciclo

   Nosotros

   En Claude Code, dentro del repo, escribimos `/ciclo E1`. El agente principal (la propia conversación de Claude) empieza a seguir la lista de pasos del comando.
2. 1

   ### Traer la épica

   /ciclo

   Lee

   La wiki del evento

   Deja

   `docs/epicas/E1.md`, copia íntegra, sin resumir

   Si el fichero ya existe (las épicas base ya están en el repo), no la vuelve a descargar.
3. 2

   ### Escribir las historias

   analista-requisitos · Sonnet

   Lee

   La épica, `CLAUDE.md` y las skills `gherkin` y `formato-historia`

   Deja

   `docs/trabajo/historias-E1.md` con criterios Gherkin, cobertura de reglas y preguntas abiertas

   ```
   [US-1] Listar estaciones            → R1, R2, R3, R4, R7
   [US-2] Ver la ficha de una estación → R1, R2, R3
   [US-3] Buscar vehículos con filtros → R5, R6, R7
   Cobertura R1–R7 ✓
   Pregunta abierta: el 404 de ST-09 no tiene código de error. ¿Cuál usamos?
   ```
4. 3

   ### Puerta 1 · aprobar historias

   Nosotros

   Comprobamos que están todas las reglas, que no hay nada inventado y resolvemos las preguntas abiertas.

   "El 404 usa ESTACION_NO_ENCONTRADA. Aprobado."
5. 4

   ### Planificar y crear los issues

   planificador · Haiku

   Lee

   Las historias aprobadas y los issues que ya existen

   Deja

   Un issue por historia, con prioridad, estimación, dependencias y a quién se asigna

   ```
   #1 [US-1] Listar estaciones      prioridad:alta  estimacion:M
   #2 [US-2] Ver ficha de estación  prioridad:media estimacion:S  (depende de #1)
   #3 [US-3] Buscar vehículos       prioridad:alta  estimacion:M
   ```
6. 5

   ### Escribir la spec de una historia

   /openspec-propose · la usa /ciclo

   Lee

   La historia US-1 y la épica (para copiar números y códigos de error tal cual)

   Deja

   `openspec/changes/us-1-listar-estaciones/`

   ```
   proposal.md  qué y por qué
   spec.md      GET /estaciones devuelve 8 estaciones (sin ST-09);
                ST-01: 10 bicis, 4 patinetes, 2 docks libres, NORMAL
   design.md    endpoint en Express, datos semilla en SQLite
   tasks.md     1.1 proyecto y semilla · 1.2 endpoint · 1.3 docksLibres
                1.4 semáforo · 1.5 tests
   ```
7. 6

   ### Puerta 2 · aprobar la spec

   Nosotros

   ¿Están todas las reglas de la historia? ¿Los códigos de error son los de la épica? ¿`tasks.md` incluye tests? Arreglar un error aquí es gratis; en el código, no.
8. 7

   ### Programar

   implementador · Sonnet

   Lee

   La carpeta del change (sobre todo `tasks.md` y la spec), con la skill `/openspec-apply-change`

   Deja

   Código y tests en la rama `us-1-listar-estaciones`; marca cada tarea como hecha

   5 de 5 tareas ✓ · npm test: 6 tests en verde
9. 8

   ### Revisar

   revisor-independiente · Sonnet

   Lee

   La spec, la épica, el código y los tests. No puede editar nada.

   Deja

   Un veredicto con formato fijo: APROBADO o RECHAZADO, tabla criterio → test, hallazgos y seguridad

   ```
   VEREDICTO: RECHAZADO
   La regla R4 dice que si una estación está VACIA y LLENA a la vez, gana LLENA.
   No hay test para ese caso y el código devuelve VACIA.
   ```
10. **↻ Si dice RECHAZADO** `/ciclo` vuelve al paso 7 pasándole al implementador la ruta del informe. Como máximo 2 vueltas; después se para y nos pregunta. En el ejemplo, una vuelta basta: el implementador añade el test, corrige el semáforo y el revisor responde APROBADO.
11. 9

    ### Puerta 3 · aceptar el veredicto

    Nosotros

    Leemos el veredicto y la PR antes de cerrar la historia.
12. 10

    ### Entregar

    entregador · Haiku

    Usa

    `/openspec-archive-change`

    Deja

    La spec archivada en `openspec/specs/`, una línea en el CHANGELOG, las evidencias y la PR "US-1 Listar estaciones · Closes #1"

    Cuando el CI está en verde, fusionamos la PR y el issue #1 se cierra solo.
13. 11

    ### Siguiente historia

    /ciclo

    Vuelve al paso 5 con US-2 y después con US-3. Las historias ya no van en bloque: cada una pasa por su spec, su código, su revisión y su PR.
14. 12

    ### Cerrar y aprender

    /ciclo

    Resume en cinco líneas (historias cerradas, vueltas de corrección y qué queda pendiente) y apunta en `.claude/memory/` lo decidido y lo aprendido.

    ```
    decisiones.md  El 404 de estación usa ESTACION_NO_ENCONTRADA.
    lecciones.md   El implementador pasó por alto que LLENA gana a VACIA (R4);
                   el revisor lo detectó.
    ```

## Comprobación del diseño

Las preguntas que hay que poder responder antes de dar el sistema por bueno, y dónde está la respuesta.

| Pregunta | Respuesta | Detalle |
| --- | --- | --- |
| ¿Una responsabilidad por agente? | ✓ Sí | Cada agente tiene una misión de una frase y una lista de lo que no hace. Ver el recorrido. |
| ¿Se pasan rutas, no contenido? | ✓ Sí | `/ciclo` pasa rutas de fichero y cada agente devuelve un resumen corto, no el fichero entero. |
| ¿Dónde consulta cada uno la información? | ✓ Mapa | Cada pieza lee solo lo que necesita. Ver "Qué lee cada pieza". |
| ¿Cuánto cuesta una historia completa? | ≈ 1,3–2,5 $ | Estimación por pieza y cómo medirla. Ver "Cuánto cuesta una historia". |
| ¿Alguno podría ser una skill? | ✓ Analizado | Pieza por pieza, con el motivo. Ver "¿Agente o skill?". |
| ¿Nadie se aprueba a sí mismo? | ✓ Sí | Quien produce nunca aprueba. Ver "Quién produce y quién aprueba". |
| ¿Cada persona es dueña de algo? | ✓ Sí | Un agente o skill por persona y `/ciclo` compartido. Ver "Reparto del equipo". |
| ¿Qué pasa con un cambio de requisitos? | ✓ Mismo flujo | `/ciclo CR1` y ningún agente se rediseña. Ver "Cambios de requisitos". |
| ¿Qué no automatizamos? | ✓ Definido | Aprobar en las puertas, resolver las dudas de las épicas y fusionar las PR los hace siempre una persona. |

## Qué lee cada pieza (y qué no)

Cada lectura son tokens que se pagan en cada turno. Por eso cada pieza lee lo mínimo y devuelve solo un resumen.

| Pieza | Lee siempre | Lee solo si hace falta | No lee nunca | Devuelve a /ciclo |
| --- | --- | --- | --- | --- |
| /ciclo | `CLAUDE.md` (lo carga Claude solo) y `decisiones.md` | — | Épicas, código: los leen los agentes | — |
| analista | La épica, las skills `formato-historia` y `gherkin`, `decisiones.md` | `openspec/specs/` si tiene algo; para la numeración, solo los títulos `[US-n]` con Grep | `.claude/hints/`, código | Resumen de 4 líneas |
| planificador | El fichero de historias aprobado | Los títulos de los issues existentes (`gh issue list`) | Épica, código | Lista de issues creados |
| /openspec-propose | La historia indicada y la épica (para copiar números y códigos) | Solo la spec de la capacidad afectada en `openspec/specs/` | Las demás historias | Ruta del change |
| implementador | `tasks.md`, la spec y `design.md` del change | Los ficheros de código que nombran `tasks.md` o `design.md` | Épica, historias, otras specs | Resumen y nombre de la rama |
| revisor | La spec del change, la épica (contrato de errores) y el diff de la rama | La skill `gherkin`; ejecuta solo los tests afectados | El repo entero | Ruta del veredicto y su primera línea |
| entregador | El veredicto y la carpeta del change | — | Código | Enlace de la PR |

- **Las pistas (`.claude/hints/`) no las lee ningún agente al trabajar.** Su resumen está en `CLAUDE.md`, que Claude ya carga solo.
- **Las épicas se descargan una sola vez** y se guardan íntegras en `docs/epicas/`. No se vuelven a descargar, salvo los CR, que son direcciones nuevas.
- **`lecciones.md` no lo lee ningún agente.** Es para nosotros y para el jurado. Si una lección debe cambiar el comportamiento, se convierte en una línea de `decisiones.md`, de una skill o del agente.
- **`decisiones.md` se mantiene corto:** una línea por decisión, porque lo leen todos.
- **En las puertas, abrid los ficheros en el editor o en GitHub** en lugar de pedir a Claude que los imprima: cada línea que imprime son tokens de salida.
- **`/clear` al terminar cada épica**, para que la conversación principal no arrastre contexto viejo.

## ¿Agente o skill?

Una skill se ejecuta dentro de quien la usa, con su modelo y en su contexto. Un agente trabaja aparte, con su propio modelo y sus propias herramientas.

| Pieza | Decisión | Por qué |
| --- | --- | --- |
| Descargar la épica | Paso de `/ciclo` | Es una sola llamada a WebFetch. Ni agente ni skill. |
| analista | Agente · Sonnet | Lee la épica entera y razona. Aislarlo evita llenar la conversación principal. |
| planificador | Agente · Haiku | Como skill correría en la conversación principal con Sonnet y costaría más. Como agente con Haiku es barato y aislado. |
| Escribir la spec | Skill `/openspec-propose` | Ya existe y la Puerta 2 va justo después, en la conversación principal. Un agente "especificador" sería opcional. |
| implementador | Agente · Sonnet | Maneja mucho código. Tiene que trabajar aislado. |
| revisor | Agente · Sonnet | La independencia exige un contexto separado: no puede ver cómo razonó el implementador. |
| entregador | Agente · Haiku | Podría ser una skill, pero como agente con Haiku es más barato y mantiene limpia la conversación principal. |
| Formatos y convenciones | Skills | `gherkin`, `formato-historia`, `formato-veredicto`, `trazabilidad`…: son recetas que usan varios agentes. |

## Quién produce y quién aprueba

| Artefacto | Lo produce | Lo aprueba |
| --- | --- | --- |
| Historias | analista | Equipo, en la Puerta 1 |
| Issues | planificador | Tarea mecánica: se revisan en GitHub |
| Spec (change) | `/openspec-propose` | Equipo, en la Puerta 2 |
| Código y tests | implementador | revisor (veredicto) y equipo, en la Puerta 3 |
| Veredicto | revisor | Equipo, en la Puerta 3 |
| PR | entregador la abre | Equipo la fusiona, con el CI en verde |

## Cuánto cuesta una historia

Estimación para una historia sin vueltas de corrección, con los precios de la wiki (Sonnet 2 $ / 10 $ y Haiku 0,10 $ / 0,50 $ por millón de tokens de entrada / salida). Es orientativa: el dato real se mide.

| Pieza | Modelo | Coste estimado |
| --- | --- | --- |
| analista | Sonnet | 0,15–0,30 $ por épica (≈ 0,05 $ por historia) |
| planificador | Haiku | \< 0,02 $ por épica |
| /openspec-propose | Sonnet | 0,15–0,30 $ |
| implementador | Sonnet | 0,60–1,50 $ (la primera historia, que crea el proyecto, 2–3 $) |
| revisor | Sonnet | 0,20–0,40 $ |
| entregador | Haiku | \< 0,05 $ |
| /ciclo y puertas | Sonnet | 0,10–0,20 $ |
| Total por historia | — | ≈ 1,3–2,5 $ · cada vuelta de corrección suma 0,6–1 $ |

Con E1 a E4 (unas 15–20 historias) salen unos 25–50 $, más los cambios de requisitos. El presupuesto del equipo es de unos 250 $, así que hay margen. Medimos el dato real con `node .claude/hooks/budget.js report` después de cada historia y lo apuntamos en `docs/evidencias/coste.md`. La puesta en marcha (CLAUDE.md y dos skills) costó 0,26 $.

## Las tres memorias

Las tres son ficheros markdown versionados en git. Cada una guarda un tipo de cosa distinto.

| Memoria | Qué guarda | Quién la escribe | Quién la lee |
| --- | --- | --- | --- |
| `CLAUDE.md` | El contexto: qué es BiciCampus, roles, glosario de E0, stack, URL de la wiki y reglas del juego | Nosotros con Claude, una vez al principio | Claude lo carga en cada sesión; los agentes deben leerlo |
| `.claude/memory/` | `decisiones.md`: lo que hemos decidido. `lecciones.md`: lo que falló y cómo lo arreglamos | `/ciclo` al cerrar cada historia, y nosotros a mano | Los agentes, porque `CLAUDE.md` les dice que la lean |
| `openspec/specs/` | Las reglas oficiales de lo que hace la app. Es la fuente de verdad. | Solo el entregador, al archivar. Nunca se edita a mano. | `/openspec-propose`, el implementador y el revisor |

## Si algo falla

- **Un test falla mientras se programa:** lo arregla el implementador, con un tope de intentos. Si no puede, devuelve "BLOQUEADO: motivo" y para.
- **El revisor rechaza:** vuelta al implementador con la ruta del informe, como máximo 2 veces. Después `/ciclo` se para y decidimos nosotros.
- **El problema está en la spec** (ambigua o distinta de la épica): primero se corrige la spec y después el código.
- **Nunca se borra ni se debilita un test para que pase.** Los tests salen de los criterios de la épica.
- **Si el CI no está en verde,** la PR no se fusiona. `main` siempre en verde.

## Cambios de requisitos (hoy)

17:45 · CR118:15 · CR2

Entran por el mismo camino, `/ciclo CR1`, y no se rediseña ningún agente. Eso es justo lo que mide el criterio D.

1. **/ciclo** descarga `epicas/CR1.md` (es una dirección nueva, sin caché) y lo guarda íntegro en `docs/epicas/CR1.md`.
2. **analista** recibe la ruta del CR y la de las historias existentes. Escribe `docs/trabajo/historias-CR1.md` con la sección "Impacto": qué historias se modifican (antes → después), cuáles son nuevas y cuáles se retiran, sin renumerar.
3. **Puerta 1:** aprobamos el impacto.
4. **planificador** actualiza los issues afectados y crea los nuevos.
5. **/openspec-propose** abre un change nuevo por historia afectada que *modifica* las specs existentes, sin sustituirlas. **Puerta 2.**
6. **implementador y revisor** actualizan el código y los tests. **Puerta 3.**
7. **entregador** archiva el change (la spec oficial queda actualizada) y apunta en `docs/evidencias/cambios-requisitos.md` qué entró, qué se rehízo y cuánto costó.

## Reparto del equipo

Cada persona diseña al menos un agente o una skill propia, con commits suyos. `/ciclo` es de todos: lo empieza una persona y cada uno añade el paso de su agente.

| Persona | Agente | Skills | Además |
| --- | --- | --- | --- |
| 1 | analista-requisitos | `formato-historia` | La base: `CLAUDE.md`, memoria y skills de OpenSpec en el repo |
| 2 | planificador | `gherkin`, `trazabilidad` | Hacer `gherkin` lo primero: la usan el analista y el revisor |
| 3 | implementador | `tests-con-reloj` | — |
| 4 | revisor-independiente | `formato-veredicto`, `checklist-seguridad` | — |
| 5 | entregador | — | Empieza `/ciclo` y prepara las evidencias (diagrama en PNG y `sistema-agentes.md`) |

Cada uno trabaja en su rama y con su propio Claude y su crédito, toca solo sus ficheros y abre una PR a `main`.

## Glosario rápido

Épica

Bloque grande de requisitos que publica la organización en la wiki (E1–E5, CR1, CR2). No se edita.

Historia de usuario

Un trozo de la épica: "Como… quiero… para…", con criterios Dado / Cuando / Entonces. La escribe el analista.

Issue

Ficha de tarea en GitHub, una por historia. Se cierra sola al fusionar la PR con `Closes #n`.

Spec

Las reglas exactas de lo que hace la app, escritas antes del código. Manda sobre el código.

Change

Carpeta de OpenSpec con la propuesta de una historia: proposal, spec, design y tasks.

Agente principal

La conversación de Claude Code que ejecuta `/ciclo`. Es el único que lanza subagentes y espera nuestra aprobación.

Subagente

Especialista con su propio contexto, herramientas y modelo, en `.claude/agents/`. Recibe una ruta y devuelve un resultado.

Skill

Receta compartida en `.claude/skills/` que puede usar cualquiera, como `gherkin` o `/openspec-propose`.

Comando

Lista de pasos que se lanza con `/nombre`, como `/ciclo`.

Puerta humana

Punto donde una persona del equipo aprueba antes de seguir. Un agente nunca se aprueba a sí mismo.

Artefacto

Fichero que produce un paso y lee el siguiente. Su formato es un contrato entre agentes.

## Reglas de oro

- Una sola misión por agente. Si hay que decir "y" dos veces, son dos agentes.
- Los agentes se pasan rutas de fichero, nunca el contenido pegado.
- Quien produce no aprueba: el revisor no tiene herramientas para editar.
- Cada bucle de corrección tiene un tope de 2 vueltas.
- Sonnet por defecto, Haiku para lo mecánico, Opus solo si está justificado.
- La app no lleva IA. Solo cuenta lo que esté en `main` el jueves a las 17:30.

Explicación del diagrama `sistema-agentes.drawio` del equipo. Las reglas y los datos de E1 son los de la wiki del evento; las respuestas de los agentes del ejemplo son ilustrativas.

## Cómo evolucionó el sistema

Cambios hechos al sistema desde el 2-dic-2026 a las 18:13, ordenados por fecha. Cada punto indica de dónde sale (commit o sección de `.claude/memory/decisiones.md`).

**2-dic, tarde**

- **Los cuatro agentes que faltaban y `/ciclo`.** Tras el `planificador` (18:10) se añadieron el comando `/ciclo` y las decisiones de diseño (18:25), el `implementador` (18:32), el `revisor-independiente` (18:37) y el `entregador` (18:40); la rama de Alfredo se unió a `main` a las 18:46.
- **El veredicto del revisor lo guarda `/ciclo`.** El revisor no tiene `Write`; `/ciclo` guarda `docs/trabajo/revision-US-<n>-v<k>.md`, versionado y sin sobrescribir (sección «Diseño de /ciclo»). El `Bash` del revisor queda limitado por instrucción; un hook que lo restrinja es mejora futura.
- **Una sola fuente de diseño.** Se usa solo la v2 del diagrama (`sistema-agentes-v2.drawio`); la v1 queda descartada.
- **Los cambios de requisitos entran por el mismo camino.** Commit `f2a8ada` (19:46): agentes y `/ciclo` admiten `Modifica` / `Nueva` / `Retira`, ramas `us-<n>-cr<k>-<slug>`, `tipo_pr: cr` y la regla de no modificar una spec que aún no existe.
- **Registro de las puertas en `decisiones.md`.** Commit `bcff8b7` (19:57): al aprobar una persona la Puerta 1, 2 o 3, `/ciclo` escribe la sección `## Puerta <N> · <US-n> · <change> (<fecha>)`, la commitea y la sube a `main`, y trae `main` a la rama. La sección nombra el change: una historia con dos changes tiene dos aprobaciones distintas. Cada agente exige la sección de la puerta que le toca (`planificador`: Puerta 1; `implementador` y `revisor-independiente`: Puerta 2; `entregador`: Puerta 3) y se bloquea si no consta; nunca la escriben ellos.
- **`vuelta_revision` y tope de 2 vueltas.** `/ciclo` pasa siempre al implementador y al revisor la ruta del change, `US-<n>`, la rama y `vuelta_revision` (1 o 2; en la 2.ª, además la revisión anterior); sin alguno de los cuatro no los lanza. Tras la 2.ª vuelta se para y decide una persona. Se vio en la práctica: US-23 (v1 RECHAZADO, v2 APROBADO), US-36 y US-40 (v2 tras una enmienda).
- **Modo `/ciclo <ID> <US-n>`.** Ejecuta una sola historia sin repetir los pasos 1 a 3, y se para si sus dependencias no están archivadas.
- **Árbol limpio antes de revisar.** Si el árbol de la rama no está limpio (`git status --short`), `/ciclo` no lanza al revisor: la primera revisión se bloqueó justo por eso.

**3-dic**

- **Agrupar historias en un change.** Hasta E2 cada historia tenía su change. En E3 (`us-31-tarifas` con US-31 a US-35, `us-36-bonos-y-cuenta` con US-36 a US-39) y E4 (tres changes: `us-40-reportar-incidencias` con US-40 a US-45, `us-49-panel-de-flota` con US-49 a US-52 y `us-46-cola-del-operario` con US-46 a US-48) las historias que comparten dominio se agrupan; la Puerta 1 aprueba la agrupación. La PR usa un `closes #n` por issue. El orden de los changes de E4 lo fijó CR2: el panel antes que la cola, porque CR2 W11 modifica el panel.
- **La decisión «Interfaz».** Sección «Interfaz (2026-12-03)» de `decisiones.md`: cada historia que muestre o pida datos incluye su pantalla en `apps/web` según el wireframe de su épica; cabecera con selector de usuario demo (`X-Usuario-Id`); los errores se muestran con su `code` y un texto en castellano; todo aviso queda visible donde actúa el usuario (regla 4, añadida tras la prueba manual de `ui-e1-e2`). Desde E4, además, cada vista por rol sigue el patrón de la anterior («Panel de flota», «Cola del operario»).
- **Enmiendas de la Puerta 2.** Cuando la prueba manual o la revisión descubren un fallo de requisito (`ui-e1-e2`, US-36, US-40), la persona enmienda la Puerta 2, se actualizan spec, design y tasks (skill `openspec-update-change`, solo artefactos, sin tocar código) y se lanza la vuelta 2. Queda registrada como «Puerta 2 · … · enmienda tras …».
- **Pruebas manuales de una persona, antes del entregador.** Las tareas de prueba manual de `tasks.md` solo las marca una persona tras probar con `npm run dev`; el `entregador` exige `completedTasks == totalTasks` y se bloquea si queda una casilla sin marcar (así pasó en US-36 y US-40). El resultado se registra en una sección «Puerta 3 · … · aclaración».
- **Casos que la épica no fija, marcados para la Puerta 2.** El `design.md` marca cada dato o caso sin escenario (forma de las respuestas, textos, casos como resolver una avería de un vehículo en uso) con la opción más simple, y la persona decide en la Puerta 2 en vez de que se invente en el código (decisión 13 de E4).
- **Comprobaciones de arranque.** Tras detectar que ningún agente comprobaba el arranque de E0, se arregló `npm run dev` (PR #41) y la API siembra con base vacía (PR #73). Queda como lección que el checklist del revisor incluya los requisitos no funcionales de E0.
- **Coste por persona.** `docs/evidencias/coste.md` guarda el dato medido con `node .claude/hooks/budget.js report` de cada miembro; las secciones sin medir se marcan como pendientes, no se estiman.

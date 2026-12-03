# Lecciones

Lecciones aprendidas durante el hackathon: qué funcionó, qué falló y qué cambiaríamos. Alimenta `docs/evidencias/lecciones.md`.

- El revisor se bloqueó (bien) por árbol sucio y por faltar `vuelta_revision`: /ciclo debe commitear las decisiones de cada puerta y pasar siempre `vuelta_revision`.
- El implementador instaló las dependencias del stack sin pedir autorización, aunque su regla lo exige.
- Un merge de `main` en la rama de historia no lleva prefijo `[US-n]` (US-1, commit de merge `9d89d3e`): la trazabilidad debe buscar el commit de implementación, no el de merge.
- US-23: el implementador cumplió el criterio de aceptación pero no la decisión de diseño de atomicidad (validación y alta en una transacción) hasta que el revisor la señaló (H1, MAYOR en v1, resuelto en v2). Las decisiones de diseño deben pasar al checklist del implementador, no solo los criterios Gherkin.
- US-25: el orden de validación de reservar y desbloquear (R1 a R5) ya estaba implementado desde US-22 a US-24; la historia añadió solo requisitos y tests de orden, sin cambios de producción. R5 antes que R6 queda para US-26.
- US-30: el valor provisional `prestamosExcedidos = 0` del mantenimiento (US-26) se sustituyó por el cálculo real sin romper los tests de US-26; el dato diferido quedó registrado en `decisiones.md` al cerrar US-26. Las dependencias diferidas entre historias deben anotarse así en la Puerta 3 de la anterior.
- Al preparar la interfaz (2026-12-03) se creyó que la decisión 4 de la Puerta 2 de US-23 (desbloquear la propia reserva, R2) había quedado sin aplicar en US-26; era falso: está en la spec `prestamos` («Desbloquear la propia reserva») y en los tests `[US-26] CA2` y `[US-23] CA5`. Antes de abrir un change correctivo, comprobar spec y tests (y ejecutarlos), no solo las decisiones.
- /ciclo bloqueó un intento de leer `.claude/hints/` (regla 6: no leerlos) mientras se preparaba `ui-e1-e2`; se repitió la consulta sin esa ruta y no afectó al resultado: el guardarraíl funcionó (2026-12-03).
- `ui-e1-e2` (2026-12-03): el aviso de error se pintaba arriba de la página y, al fallar una acción en la parte baja, quedaba fuera de pantalla; lo vio el usuario en su verificación manual en el navegador. El revisor independiente no ve la pantalla y la spec no lo pedía, así que ni tests ni revisión lo detectaron. Los requisitos de interfaz deben pedir que todo aviso quede visible donde actúa el usuario (regla 4 de «Interfaz» en `decisiones.md`), y la verificación manual en navegador antes de la Puerta 3 aporta lo que los tests de componente no pueden.
- Fecha equivocada (2026-12-03): se apuntó el pendiente de la prueba con la API real para el «4-dic» cuando el día era el 3-dic, antes del code freeze de las 17:30; el usuario lo corrigió. Comprobar la fecha actual antes de escribir fechas límite en spec, decisiones o PR.
- `npm run dev` de la raíz ejecuta los workspaces uno tras otro y la API no termina: la web no arranca; hay que lanzar `npm run dev -w apps/web` aparte (mejora futura del script raíz). Además, parar una tarea en segundo plano no mata los procesos `node` hijos: se comprobó y se cerraron los puertos 3001 y 5173 a mano.
- Ningún agente comprobó los requisitos no funcionales de E0 (arranque local con `npm install && npm run dev`): el script `dev` de la raíz no levantaba la web y lo detectó el humano al hacer la verificación manual (2026-12-03). El checklist del revisor debe incluir los requisitos no funcionales de E0 y probar el arranque real.
- US-8 (menor m1 del revisor, no bloqueante): `repositorio.ts` asumía `tipoVehiculo = 'BICI'` si el vehículo no existía. Es inalcanzable por la clave foránea y falla cerrado, pero un valor por defecto silencioso en una lectura de negocio puede esconder estados imposibles: preferir un error explícito.

## Cierre de E4 (2026-12-03)
- Una prueba manual con la API real encontró lo que los tests no vieron: con un préstamo en curso el vehículo (`EN_USO`) no sale en ninguna ficha y no había forma de reportar una avería en marcha (US-40, caso 6). Al diseñar una pantalla, comprobar desde dónde llega el usuario al dato en cada estado del vehículo.
- `Closes #a #b #c` en una PR solo cierra el primer issue: poner un `closes` por issue.
- El entregador se para si queda una casilla manual sin marcar (US-36, US-40): decidir antes quién hace las pruebas manuales y marcarlas con su resultado antes de lanzarlo.
- En JSX, un salto de línea entre `{expresión}` y texto se come el espacio («patinetesdisponibles»): poner un test del texto de la pantalla.
- `CREATE TABLE IF NOT EXISTS` no actualiza el `CHECK` de una base ya creada: cambiar un enum exige una migración en `crearEsquema` con test sobre una base del esquema antiguo.
- Los casos que la épica deja sin escenario (decisión 13) se resolvieron bien en la Puerta 2 con la opción más simple marcada en el `design.md`, en lugar de inventarlos en el código.
- Un `npm run dev` olvidado deja los puertos 3001 y 5173 ocupados: pararlo antes de entregar o de pedir otra prueba.
- Un comando de shell largo con comillas y varios ficheros falló entero sin escribir nada: los ficheros largos se escriben con `Write`, uno por llamada.

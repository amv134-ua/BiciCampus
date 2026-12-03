# Coste

Datos medidos con `node .claude/hooks/budget.js report` en la máquina de cada persona. No se estima ninguna cifra: lo que no se ha medido se marca como pendiente. Presupuesto: ~50 $ por persona.

## Andrés

Medido el 2026-12-03 a las 12:37 (cierre de E4, tras fusionar las PR #66, #68 y #71).

**Total: 27.77 $ de 50 $ (56 %) · 23 sesiones.**

| Última actualización | Modelo | Sesión | Coste |
|---|---|---|---|
| 2026-12-01 16:31 | Sonnet 5.5 | 69c363fe | 0.00 $ |
| 2026-12-01 16:39 | Sonnet 5.5 | e89b329e | 0.00 $ |
| 2026-12-02 15:30 | Sonnet 5.5 | 334b3444 | 0.15 $ |
| 2026-12-02 15:32 | Sonnet 5.5 | 05ca682d | 0.00 $ |
| 2026-12-02 15:45 | Sonnet 5.5 | 62ab41de | 0.17 $ |
| 2026-12-02 15:45 | Sonnet 5.5 | 3f3789e2 | 0.00 $ |
| 2026-12-02 15:45 | Sonnet 5.5 | f548344e | 0.18 $ |
| 2026-12-02 15:48 | Sonnet 5.5 | a5470906 | 0.00 $ |
| 2026-12-02 15:55 | Sonnet 5.5 | 35c9501b | 0.13 $ |
| 2026-12-02 15:56 | Sonnet 5.5 | 60e6a33d | 0.00 $ |
| 2026-12-02 16:03 | Sonnet 5.5 | 4b322dcf | 0.15 $ |
| 2026-12-02 16:04 | Sonnet 5.5 | db6c927f | 0.00 $ |
| 2026-12-02 16:37 | Sonnet 5.5 | 4100744a | 0.41 $ |
| 2026-12-02 16:39 | Sonnet 5.5 | 22c495d2 | 0.00 $ |
| 2026-12-02 16:56 | Sonnet 5.5 | e215de40 | 0.00 $ |
| 2026-12-02 17:25 | Sonnet 5.5 | bc052dda | 0.60 $ |
| 2026-12-02 17:55 | Sonnet 5.5 | 8f58f365 | 1.00 $ |
| 2026-12-02 22:27 | Sonnet 5.5 | 335cf2d9 | 1.77 $ |
| 2026-12-03 01:00 | Sonnet 5.5 | 7c0677a6 | 0.00 $ |
| 2026-12-03 01:00 | Sonnet 5.5 | fc4f42cb | 0.00 $ |
| 2026-12-03 02:03 | Sonnet 5.5 | f79d8d2d | 5.31 $ |
| 2026-12-03 03:23 | Sonnet 5.5 | 966f5a8b | 8.27 $ |
| 2026-12-03 11:37 | Sonnet 5.5 | fc179d98 | 9.64 $ |

## Ivan

Medido el 2026-12-03 a las 12:55 (tras entregar US-9, US-10 y US-11 de CR1; PR #70, #72 y #75 abiertas).

**Total: 34.94 $ de 50 $ (70 %) · 3 sesiones.**

| Última actualización | Modelo | Sesión | Coste |
|---|---|---|---|
| 2026-12-01 16:30 | Sonnet 5.5 | 5701f634 | 0.00 $ |
| 2026-12-02 17:06 | Sonnet 5.5 | bf016904 | 1.95 $ |
| 2026-12-03 11:55 | Sonnet 5.5 | 873e9a3d | 33.00 $ |

La sesión 873e9a3d incluye el trabajo de E2 (US-22 a US-30) y de CR1 (US-6 a US-11); no se ha comprobado qué parte exacta de su coste corresponde a cada una. El informe da el coste por sesión, no por épica ni por historia, así que no se reparte por historia.

Medido de nuevo el 2026-12-03 a las 13:53 (tras entregar US-12, US-13, US-14 y US-15 de CR2; PR #88, #89 y #90 abiertas).

**Total: 43.84 $ de 50 $ (88 %) · 4 sesiones.**

| Última actualización | Modelo | Sesión | Coste |
|---|---|---|---|
| 2026-12-01 16:30 | Sonnet 5.5 | 5701f634 | 0.00 $ |
| 2026-12-02 17:06 | Sonnet 5.5 | bf016904 | 1.95 $ |
| 2026-12-03 12:11 | Sonnet 5.5 | 873e9a3d | 34.03 $ |
| 2026-12-03 12:53 | Sonnet 5.5 | 48a1b61a | 7.86 $ |

El informe da el coste por sesión, no por épica, por cambio de requisitos ni por historia, así que no se reparte entre CR2 y el resto; no se estima. El subagente `entregador` informó de que su modelo era Haiku 5.5 en las entregas de CR2; el informe de coste solo lista sesiones de Sonnet 5.5.

## Alfredo

Pendiente de medir. Debe ejecutar `node .claude/hooks/budget.js report` en su máquina y volcar aquí el resultado.

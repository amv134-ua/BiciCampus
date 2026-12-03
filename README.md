# BiciCampus · repo del equipo

## Cómo arrancar BiciCampus

Requisito: **Node.js 22**. Desde la raíz del repo:

```bash
npm install
npm run dev
```

`npm run dev` levanta la API y la web a la vez; `Ctrl+C` las para. No hace falta Docker ni servicios externos.

| Qué | Dónde |
|---|---|
| Web | http://localhost:5173 |
| API (prefijo `/api`) | http://localhost:3001/api |

- **Datos:** la base es SQLite (`apps/api/data/bicicampus.db`, no se versiona). Si está vacía, la API aplica la semilla al arrancar; si ya tiene datos, no los toca.
- **Reiniciar los datos:** `npm run seed` borra y vuelve a crear la semilla (estaciones, vehículos, zonas, bonos, usuarios e incidencia de ejemplo). Hazlo con la API parada.
- **Tests y build:** `npm test` y `npm run build`.

### Usuarios demo

No hay login: se elige el usuario en el selector de la cabecera de la web (o con la cabecera `X-Usuario-Id` en la API).

| Usuario | Nombre | Rol | Qué ve |
|---|---|---|---|
| u1 | Laia Ferrer | USUARIO | estaciones, reservas, préstamos, «Mi cuenta» (sin bono) |
| u2 | Marc Soler | USUARIO | igual, con `BONO_PLUS` |
| u3 | Nerea Climent | USUARIO | igual, con `BONO_BASICO` caducado y dos excesos de uso |
| u4 | Pau Gisbert | OPERARIO | además, «Cola del operario» |
| u5 | Joan Martí | GESTOR | además, «Panel de flota» |

---

**NTT DATA x UPV Agentic Engineering Hackathon** · 1–3 diciembre 2026

Este es el repo de vuestro equipo, generado desde el template del hackathon. Aquí vive todo lo que construyáis: el código de BiciCampus, los agentes, las skills, los comandos, las specs y las evidencias.

## Antes del día 1 (obligatorio)

1. Instalad **Node.js 22 LTS**, **Git**, **GitHub CLI** (`gh`) y **Claude Code**. Seguid la guía de prerrequisitos que os enviamos por correo.
2. Instalad OpenSpec en vuestra terminal: `npm install -g @fission-ai/openspec@latest`.
3. `gh auth login` y `git clone <este repo>`.
4. Desde la raíz del repo: `claude`. Iniciad sesión con la **cuenta o clave del hackathon** y ejecutad **`/setup`** hasta ver **LISTO**.
5. **Una sola persona** del equipo ejecuta `openspec init` (eligiendo Claude Code), hace commit y push. El resto hace `git pull`.

## Qué incluye y qué no

| Incluido | Lo creáis vosotros |
|---|---|
| `.claude/settings.json`: seguridad, modelos y statusline de coste | Agentes, skills y comandos (salvo `/setup`) |
| `.claude/hooks/budget.js`: control de presupuesto | `CLAUDE.md` (con `/init` cuando haya código) |
| `.claude/commands/setup.md`: comprobación del entorno | `apps/api`, `apps/web` (ver `stack-y-estandares.md`) |
| `.claude/hints/`: reglas del hackathon | Specs OpenSpec, historias de usuario |
| `.github/`: CI y plantilla de historia de usuario | `docs/evidencias/*` |

## Reglas básicas

- **El producto no lleva IA.** La IA es vuestra herramienta de construcción.
- Solo cuenta lo que esté en `main` el **día 3 a las 17:30**.
- No debilitéis `.claude/settings.json` ni los hooks. Vuestros ajustes van en `.claude/settings.local.json`.
- Nunca commiteéis claves ni `.env`.
- Modelos permitidos: Haiku, Sonnet y Opus (ver `modelos-y-presupuesto.md`).

Empezad por `.claude/hints/00-empieza-aqui.md`.

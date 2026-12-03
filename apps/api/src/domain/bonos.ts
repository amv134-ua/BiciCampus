import type { Bono, TipoBono } from './tarifas.js';

const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 24 * 60 * 60 * 1000;
/** Un bono dura 30 días: `hasta` = `desde` + 29 días. */
export const DIAS_EXTRA_BONO = 29;

/** `BONO_BASICO`/`BASICO` -> `BASICO`, `BONO_PLUS`/`PLUS` -> `PLUS`; cualquier otro valor es inválido (null). */
export function normalizarTipo(tipo: unknown): TipoBono | null {
  if (tipo === 'BONO_BASICO' || tipo === 'BASICO') return 'BASICO';
  if (tipo === 'BONO_PLUS' || tipo === 'PLUS') return 'PLUS';
  return null;
}

/** `true` si `s` es una fecha real con formato `YYYY-MM-DD`. */
export function esFechaReal(s: unknown): s is string {
  if (typeof s !== 'string' || !FORMATO_FECHA.test(s)) return false;
  const f = new Date(`${s}T00:00:00.000Z`);
  return !Number.isNaN(f.getTime()) && f.toISOString().slice(0, 10) === s;
}

/** Último día del bono: `desde` + 29 días, con aritmética UTC sobre fecha pura (sin horas ni cambios horarios). */
export function hastaDeBono(desde: string): string {
  return new Date(new Date(`${desde}T00:00:00.000Z`).getTime() + DIAS_EXTRA_BONO * DIA_MS).toISOString().slice(0, 10);
}

export type RechazoContratacion = 'FECHA_NO_PERMITIDA' | 'BONO_YA_ACTIVO';

export interface EntradaContratacion {
  /** Primer día del bono nuevo (YYYY-MM-DD). */
  desde: string;
  /** Día de hoy en Europe/Madrid (YYYY-MM-DD). */
  hoy: string;
  /** Bonos que ya tiene el usuario. */
  bonos: Bono[];
}

/**
 * R6: `desde` no puede ser anterior a hoy (FECHA_NO_PERMITIDA).
 * R7: no se contrata si hay un bono vigente hoy o cuyo rango solapa con el nuevo (BONO_YA_ACTIVO).
 * Se comprueba en ese orden. Comparación de cadenas ISO.
 */
export function validarContratacion(e: EntradaContratacion): { ok: true } | { ok: false; code: RechazoContratacion } {
  if (e.desde < e.hoy) return { ok: false, code: 'FECHA_NO_PERMITIDA' };
  const hasta = hastaDeBono(e.desde);
  const conflicto = e.bonos.some(
    (b) => (b.desde <= e.hoy && e.hoy <= b.hasta) || (b.desde <= hasta && e.desde <= b.hasta),
  );
  return conflicto ? { ok: false, code: 'BONO_YA_ACTIVO' } : { ok: true };
}

import { describe, expect, it } from 'vitest';
import { contarTareasAbiertas, tiempoMedioResolucionMin, type TareaPanel } from '../src/domain/panel.js';

// Martes 1-dic-2026 09:10 Madrid (CET, UTC+1) = 08:10Z.
const AHORA = new Date('2026-12-01T08:10:00.000Z');
const madrid = (dia: string, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(`${dia}T00:00:00.000Z`);
  d.setUTCHours(h - 1, m);
  return d.toISOString();
};
const hecha = (creadaEn: string, hechaEn: string): TareaPanel => ({ estado: 'HECHA', creadaEn, hechaEn });
const de = (estado: string): TareaPanel => ({ estado, creadaEn: madrid('2026-12-01', '08:00'), hechaEn: null });

describe('Panel · tareas abiertas y tiempo medio (dominio)', () => {
  it('[US-49] CA10 cuenta PENDIENTE y ASIGNADA', () => {
    const tareas = [de('PENDIENTE'), de('PENDIENTE'), de('ASIGNADA'), hecha(madrid('2026-12-01', '08:00'), madrid('2026-12-01', '08:30')), de('CANCELADA')];
    expect(contarTareasAbiertas(tareas)).toBe(3);
    expect(contarTareasAbiertas([])).toBe(0);
  });

  it('[US-49] CA11 media de 30 y 60 minutos es 45', () => {
    const t = [
      hecha(madrid('2026-12-01', '08:00'), madrid('2026-12-01', '08:30')),
      hecha(madrid('2026-12-01', '08:00'), madrid('2026-12-01', '09:00')),
    ];
    expect(tiempoMedioResolucionMin(t, AHORA)).toBe(45);
  });

  it('[US-49] CA11 sin tareas HECHA vale 0', () => {
    expect(tiempoMedioResolucionMin([], AHORA)).toBe(0);
  });

  it('[US-49] CA12 37,5 sube a 38', () => {
    const t = [
      hecha(madrid('2026-12-01', '08:00'), madrid('2026-12-01', '08:30')),
      hecha(madrid('2026-12-01', '08:00'), madrid('2026-12-01', '08:45')),
    ];
    expect(tiempoMedioResolucionMin(t, AHORA)).toBe(38);
  });

  it('[US-49] CA12 se promedia antes de redondear (duraciones con segundos)', () => {
    // 30 min 20 s y 30 min 20 s -> 30,33 min -> 30; redondear cada una daría 30 también;
    // 29 min 40 s y 30 min 40 s -> 30,17 -> 30 (cada una: 30 y 31 -> 31).
    const base = '2026-12-01T07:00:00.000Z';
    const t = [
      hecha(base, new Date(Date.parse(base) + (29 * 60 + 40) * 1000).toISOString()),
      hecha(base, new Date(Date.parse(base) + (30 * 60 + 40) * 1000).toISOString()),
    ];
    expect(tiempoMedioResolucionMin(t, AHORA)).toBe(30);
  });

  it('[US-49] CA13 el límite exacto de 168 h queda fuera y 1 minuto después entra', () => {
    const t = [
      hecha(madrid('2026-11-24', '08:10'), madrid('2026-11-24', '09:10')),
      hecha(madrid('2026-11-24', '08:41'), madrid('2026-11-24', '09:11')),
    ];
    expect(tiempoMedioResolucionMin(t, AHORA)).toBe(30);
  });

  it('[US-49] CA15 las tareas que no están HECHA no cuentan', () => {
    const t = [
      hecha(madrid('2026-12-01', '08:00'), madrid('2026-12-01', '08:30')),
      de('PENDIENTE'),
      de('ASIGNADA'),
      de('CANCELADA'),
    ];
    expect(tiempoMedioResolucionMin(t, AHORA)).toBe(30);
  });
});

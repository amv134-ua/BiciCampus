import { describe, expect, it } from 'vitest';
import { estadoTareaValido, ordenarTareas, tareaVigente, validarToma } from '../src/domain/rebalanceo.js';

const t = (id: string, prioridad: string, creadaEn: string) => ({ id, prioridad, creadaEn });

describe('cola de tareas (dominio)', () => {
  it('[US-16] CA1 ordena por prioridad ALTA, MEDIA, BAJA', () => {
    const r = ordenarTareas([
      t('TA-0001', 'BAJA', '2026-12-01T07:00:00.000Z'),
      t('TA-0002', 'MEDIA', '2026-12-01T07:30:00.000Z'),
      t('TA-0003', 'ALTA', '2026-12-01T07:45:00.000Z'),
    ]);
    expect(r.map((x) => x.id)).toEqual(['TA-0003', 'TA-0002', 'TA-0001']);
  });

  it('[US-16] CA2 con la misma prioridad va primero la más antigua (por instante, no por texto)', () => {
    const r = ordenarTareas([
      t('TA-0001', 'MEDIA', '2026-12-01T07:30:00.000Z'),
      t('TA-0002', 'MEDIA', '2026-12-01T08:10:00+01:00'),
    ]);
    expect(r.map((x) => x.id)).toEqual(['TA-0002', 'TA-0001']);
  });

  it('[US-16] CA8 con la misma prioridad y hora desempata el id menor', () => {
    const r = ordenarTareas([
      t('TA-0010', 'MEDIA', '2026-12-01T07:30:00.000Z'),
      t('TA-0002', 'MEDIA', '2026-12-01T07:30:00.000Z'),
    ]);
    expect(r.map((x) => x.id)).toEqual(['TA-0002', 'TA-0010']);
    expect(estadoTareaValido('PAUSADA')).toBe(false);
    expect(estadoTareaValido('HECHA')).toBe(true);
  });

  it('[US-17] CA1 con 3 ASIGNADA el operario no puede tomar otra (CUPO_OPERARIO)', () => {
    expect(validarToma({ estado: 'PENDIENTE' }, 3)).toEqual({ ok: false, code: 'CUPO_OPERARIO' });
  });

  it('[US-17] CA5 con 2 ASIGNADA sí puede tomar (el cupo solo cuenta ASIGNADA)', () => {
    expect(validarToma({ estado: 'PENDIENTE' }, 2)).toEqual({ ok: true });
  });

  it('[US-17] CA6 una tarea no PENDIENTE devuelve TAREA_NO_PENDIENTE antes que el cupo; inexistente, TAREA_NO_ENCONTRADA', () => {
    expect(validarToma({ estado: 'ASIGNADA' }, 3)).toEqual({ ok: false, code: 'TAREA_NO_PENDIENTE' });
    expect(validarToma(undefined, 3)).toEqual({ ok: false, code: 'TAREA_NO_ENCONTRADA' });
  });

  it('[US-21] CA1 REPONER deja de ser vigente con 4 reservables en capacidad 12 (y con exactamente 3 sí lo es)', () => {
    const est = (reservables: number) => ({ estacion: { capacidad: 12, reservables, docksLibres: 4 } });
    expect(tareaVigente({ tipo: 'REPONER' }, est(4))).toBe(false);
    expect(tareaVigente({ tipo: 'REPONER' }, est(3))).toBe(false);
    expect(tareaVigente({ tipo: 'REPONER' }, est(2))).toBe(true);
  });

  it('[US-21] CA5 la condición se evalúa solo por datos: 2 reservables en 12 sigue vigente', () => {
    expect(tareaVigente({ tipo: 'REPONER' }, { estacion: { capacidad: 12, reservables: 2, docksLibres: 4 } })).toBe(true);
  });

  it('[US-21] CA3 RECOGER deja de ser vigente cuando el vehículo ya no está FUERA_DE_ESTACION', () => {
    const v = (estado: string, estacionId: string | null) => ({ vehiculo: { tipo: 'PATINETE', estado, estacionId, bateria: 17 } });
    expect(tareaVigente({ tipo: 'RECOGER' }, v('FUERA_DE_ESTACION', null))).toBe(true);
    expect(tareaVigente({ tipo: 'RECOGER' }, v('DISPONIBLE', 'ST-02'))).toBe(false);
  });

  it('[US-21] CA4 RETIRAR deja de ser vigente con 3 docks libres en capacidad 14', () => {
    expect(tareaVigente({ tipo: 'RETIRAR' }, { estacion: { capacidad: 14, reservables: 5, docksLibres: 3 } })).toBe(false);
    expect(tareaVigente({ tipo: 'RETIRAR' }, { estacion: { capacidad: 14, reservables: 5, docksLibres: 1 } })).toBe(true);
  });

  it('[US-21] CA7 RECARGAR deja de ser vigente con batería 100 %', () => {
    const p = (bateria: number) => ({ vehiculo: { tipo: 'PATINETE', estado: 'DISPONIBLE', estacionId: 'ST-07', bateria } });
    expect(tareaVigente({ tipo: 'RECARGAR' }, p(19))).toBe(true);
    expect(tareaVigente({ tipo: 'RECARGAR' }, p(100))).toBe(false);
  });
});

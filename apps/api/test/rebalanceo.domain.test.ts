import { describe, expect, it } from 'vitest';
import { evaluarReposicion, reservablesDe, siguienteIdTarea } from '../src/domain/rebalanceo.js';
import type { VehiculoConBateria } from '../src/domain/estaciones.js';

const v = (id: string, estado: VehiculoConBateria['estado'], tipo: 'BICI' | 'PATINETE' = 'BICI', bateria: number | null = null, estacionId = 'ST-07'): VehiculoConBateria => ({
  id,
  tipo,
  estado,
  bateria,
  estacionId,
});

describe('rebalanceo (dominio)', () => {
  it('[US-12] CA1 capacidad 12 con 2 reservables: cantidad 4 y prioridad MEDIA', () => {
    expect(evaluarReposicion({ capacidad: 12, reservables: 2 })).toEqual({ cantidad: 4, prioridad: 'MEDIA' });
  });

  it('[US-12] CA2 capacidad 12 con 0 reservables (P-018 con 19 % no cuenta): cantidad 6 y prioridad ALTA', () => {
    const vehiculos = [v('B-051', 'EN_USO'), v('P-018', 'DISPONIBLE', 'PATINETE', 19)];
    expect(reservablesDe('ST-07', vehiculos)).toBe(0);
    expect(evaluarReposicion({ capacidad: 12, reservables: 0 })).toEqual({ cantidad: 6, prioridad: 'ALTA' });
  });

  it('[US-12] CA3 capacidad 14 con 3 reservables: 12 < 14, cantidad 4 y prioridad MEDIA', () => {
    expect(evaluarReposicion({ capacidad: 14, reservables: 3 })).toEqual({ cantidad: 4, prioridad: 'MEDIA' });
  });

  it('[US-12] CA4 con exactamente el 25 % (capacidad 16, 4 reservables) no se crea tarea', () => {
    expect(evaluarReposicion({ capacidad: 16, reservables: 4 })).toBeNull();
    expect(evaluarReposicion({ capacidad: 16, reservables: 5 })).toBeNull();
    expect(evaluarReposicion({ capacidad: 16, reservables: 3 })).not.toBeNull();
  });

  it('[US-12] reservablesDe solo cuenta DISPONIBLE presentes y patinetes con batería >= 20', () => {
    const vehiculos = [
      v('B-001', 'DISPONIBLE'),
      v('B-002', 'RESERVADO'),
      v('B-003', 'AVERIADO'),
      v('P-001', 'DISPONIBLE', 'PATINETE', 20),
      v('P-002', 'DISPONIBLE', 'PATINETE', 19),
      v('B-004', 'DISPONIBLE', 'BICI', null, 'ST-01'),
    ];
    expect(reservablesDe('ST-07', vehiculos)).toBe(2);
  });

  it('[US-12] siguienteIdTarea empieza en TA-0001 y toma el máximo + 1', () => {
    expect(siguienteIdTarea([])).toBe('TA-0001');
    expect(siguienteIdTarea(['TA-0001', 'TA-0009'])).toBe('TA-0010');
  });
});

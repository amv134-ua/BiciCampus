import { describe, expect, it } from 'vitest';
import {
  calcularDisponibilidad,
  docksLibres,
  semaforo,
  type EstadoVehiculo,
  type VehiculoEnEstacion,
} from '../src/domain/estaciones.js';

const est = { id: 'ST-X', nombre: 'X', capacidad: 4, activa: true };
const v = (id: string, estado: EstadoVehiculo, tipo: 'BICI' | 'PATINETE' = 'BICI', estacionId: string | null = 'ST-X'): VehiculoEnEstacion => ({
  id,
  tipo,
  estado,
  estacionId,
});

describe('dominio estaciones', () => {
  it('[US-1] R2 docks libres: capacidad menos presentes (DISPONIBLE, RESERVADO, AVERIADO)', () => {
    expect(docksLibres(10, 4)).toBe(6);
    const r = calcularDisponibilidad(est, [v('a', 'DISPONIBLE'), v('b', 'RESERVADO'), v('c', 'AVERIADO')]);
    expect(r.docksLibres).toBe(1);
  });

  it('[US-1] R2 EN_USO y FUERA_DE_ESTACION no ocupan dock', () => {
    const r = calcularDisponibilidad(est, [v('a', 'EN_USO', 'BICI', null), v('b', 'FUERA_DE_ESTACION', 'PATINETE', null)]);
    expect(r.docksLibres).toBe(4);
  });

  it('[US-1] R3 solo DISPONIBLE cuenta como disponible, por tipo', () => {
    const r = calcularDisponibilidad(est, [
      v('a', 'DISPONIBLE'),
      v('b', 'RESERVADO'),
      v('c', 'AVERIADO'),
      v('d', 'DISPONIBLE', 'PATINETE'),
    ]);
    expect(r.bicisDisponibles).toBe(1);
    expect(r.patinetesDisponibles).toBe(1);
  });

  it('[US-1] R4 semáforo NORMAL, VACIA y LLENA', () => {
    expect(semaforo(3, 2)).toBe('NORMAL');
    expect(semaforo(0, 2)).toBe('VACIA');
    expect(semaforo(3, 0)).toBe('LLENA');
  });

  it('[US-1] R4 LLENA gana a VACIA', () => {
    expect(semaforo(0, 0)).toBe('LLENA');
  });
});

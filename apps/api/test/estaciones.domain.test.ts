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

import { fichaEstacion, representarVehiculo } from '../src/domain/estaciones.js';

describe('dominio ficha de estación', () => {
  const p = (id: string, bateria: number, estado: EstadoVehiculo = 'DISPONIBLE') => ({
    id,
    tipo: 'PATINETE' as const,
    estado,
    estacionId: 'ST-X',
    bateria,
  });

  it('[US-2] representarVehiculo: batería 19 no reservable con marca, 20 reservable sin marca', () => {
    expect(representarVehiculo(p('P-018', 19))).toMatchObject({ reservable: false, marca: 'batería baja' });
    expect(representarVehiculo(p('P-017', 20))).toMatchObject({ reservable: true, marca: null });
  });

  it('[US-2] representarVehiculo: bici con bateria null y reservable; AVERIADO no reservable', () => {
    const b = representarVehiculo({ id: 'B-001', tipo: 'BICI', estado: 'DISPONIBLE', estacionId: 'ST-X', bateria: null });
    expect(b).toMatchObject({ bateria: null, reservable: true, marca: null });
    expect(representarVehiculo(p('P-001', 90, 'AVERIADO')).reservable).toBe(false);
  });

  it('[US-2] fichaEstacion ordena por id y excluye EN_USO y FUERA_DE_ESTACION', () => {
    const f = fichaEstacion(est, [
      p('P-002', 50),
      { ...p('B-002', 0), tipo: 'BICI', bateria: null as unknown as number },
      p('P-003', 50, 'EN_USO'),
      { ...p('P-004', 50, 'FUERA_DE_ESTACION'), estacionId: null as unknown as string },
      p('B-001', 0, 'RESERVADO'),
    ] as never);
    expect(f.vehiculos.map((x) => x.id)).toEqual(['B-001', 'B-002', 'P-002']);
  });
});

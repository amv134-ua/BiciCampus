import { describe, expect, it } from 'vitest';
import type { VehiculoConBateria } from '../src/domain/estaciones.js';
import { buscarVehiculos } from '../src/domain/vehiculos.js';

const flota: VehiculoConBateria[] = [
  { id: 'P-002', tipo: 'PATINETE', estacionId: 'ST-01', estado: 'DISPONIBLE', bateria: 80 },
  { id: 'B-001', tipo: 'BICI', estacionId: 'ST-01', estado: 'DISPONIBLE', bateria: null },
  { id: 'P-001', tipo: 'PATINETE', estacionId: 'ST-02', estado: 'DISPONIBLE', bateria: 10 },
  { id: 'B-002', tipo: 'BICI', estacionId: null, estado: 'EN_USO', bateria: null },
  { id: 'P-003', tipo: 'PATINETE', estacionId: 'ST-01', estado: 'AVERIADO', bateria: 50 },
];
const ids = (r: { id: string }[]) => r.map((v) => v.id);

describe('buscarVehiculos', () => {
  it('sin filtros devuelve todos ordenados por id con estacionId', () => {
    const r = buscarVehiculos(flota, {});
    expect(ids(r)).toEqual(['B-001', 'B-002', 'P-001', 'P-002', 'P-003']);
    expect(r[1]!.estacionId).toBeNull();
  });
  it('filtra por tipo', () => {
    expect(ids(buscarVehiculos(flota, { tipo: 'BICI' }))).toEqual(['B-001', 'B-002']);
  });
  it('filtra por estación y un EN_USO no sale', () => {
    expect(ids(buscarVehiculos(flota, { estacionId: 'ST-01' }))).toEqual(['B-001', 'P-002', 'P-003']);
  });
  it('soloDisponibles deja solo DISPONIBLE', () => {
    expect(ids(buscarVehiculos(flota, { soloDisponibles: true }))).toEqual(['B-001', 'P-001', 'P-002']);
  });
  it('bateriaMin descarta bicis y patinetes por debajo', () => {
    expect(ids(buscarVehiculos(flota, { bateriaMin: 50 }))).toEqual(['P-002', 'P-003']);
  });
  it('combina filtros con Y', () => {
    expect(ids(buscarVehiculos(flota, { estacionId: 'ST-01', soloDisponibles: true, bateriaMin: 20 }))).toEqual(['P-002']);
  });
  it('filtra por estado y lo combina con Y', () => {
    expect(ids(buscarVehiculos(flota, { estado: 'AVERIADO' }))).toEqual(['P-003']);
    expect(ids(buscarVehiculos(flota, { estado: 'DISPONIBLE', tipo: 'BICI' }))).toEqual(['B-001']);
  });
  it('zona solo con FUERA_DE_ESTACION; null en el resto', () => {
    const f: VehiculoConBateria[] = [
      { id: 'P-009', tipo: 'PATINETE', estacionId: null, estado: 'FUERA_DE_ESTACION', bateria: 40, zonaId: 'Z-01', zonaNombre: 'Explanada del Ágora' },
      { id: 'B-001', tipo: 'BICI', estacionId: 'ST-01', estado: 'DISPONIBLE', bateria: null, zonaId: 'Z-01', zonaNombre: 'X' },
    ];
    const r = buscarVehiculos(f, {});
    expect(r[0]).toMatchObject({ id: 'B-001', zonaId: null, zonaNombre: null });
    expect(r[1]).toMatchObject({ id: 'P-009', zonaId: 'Z-01', zonaNombre: 'Explanada del Ágora' });
  });
});

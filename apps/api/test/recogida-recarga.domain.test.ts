import { describe, expect, it } from 'vitest';
import { patinetesARecargar, vehiculosARecoger } from '../src/domain/rebalanceo.js';

type V = { id: string; tipo: string; estado: string; estacionId: string | null; bateria: number | null };
const p = (id: string, estado: string, bateria: number | null, estacionId: string | null = 'ST-06'): V => ({
  id,
  tipo: 'PATINETE',
  estado,
  estacionId,
  bateria,
});

describe('recogida y recarga (dominio)', () => {
  it('[US-15] CA1 P-018 con 19 % se recarga y P-017 con 20 % no', () => {
    const r = patinetesARecargar([p('P-017', 'DISPONIBLE', 20), p('P-018', 'DISPONIBLE', 19)]);
    expect(r.map((v) => v.id)).toEqual(['P-018']);
  });

  it('[US-15] CA2 un vehículo FUERA_DE_ESTACION se recoge y uno en estación no', () => {
    const fuera = p('P-017', 'FUERA_DE_ESTACION', 17, null);
    expect(vehiculosARecoger([fuera, p('P-018', 'DISPONIBLE', 19)])).toEqual([fuera]);
    expect(patinetesARecargar([fuera])).toEqual([]);
  });

  it('[US-15] CA3 P-017 DISPONIBLE en estación con 17 % se recarga y no se recoge', () => {
    const v = p('P-017', 'DISPONIBLE', 17, 'ST-02');
    expect(patinetesARecargar([v])).toEqual([v]);
    expect(vehiculosARecoger([v])).toEqual([]);
  });

  it('[US-15] CA4 un patinete que no está DISPONIBLE en estación no genera recarga', () => {
    const r = patinetesARecargar([
      p('P-019', 'EN_USO', 10, null),
      p('P-020', 'FUERA_DE_ESTACION', 5, null),
      p('P-001', 'AVERIADO', 5),
      p('P-002', 'RESERVADO', 5),
    ]);
    expect(r).toEqual([]);
  });

  it('[US-15] CA1 la batería nula no es baja y una bici nunca se recarga', () => {
    expect(patinetesARecargar([p('P-001', 'DISPONIBLE', null)])).toEqual([]);
    expect(patinetesARecargar([{ ...p('B-001', 'DISPONIBLE', 5), tipo: 'BICI' }])).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { validarDevolucion } from '../src/domain/devoluciones.js';
import type { Zona } from '../src/domain/zonas.js';

const zona = (tipo: Zona['tipo']): Zona => ({ id: 'Z-01', nombre: 'X', tipo });
const base = {
  prestamo: { usuarioId: 'u1', estado: 'EN_CURSO' as const },
  usuarioId: 'u1',
  destino: 'ZONA' as const,
  tipoVehiculo: 'PATINETE' as const,
  estacion: undefined,
  presentes: 0,
};

describe('validarDevolucion: zona inexistente y prohibida', () => {
  it('[US-8] CA7 una zona inexistente es ZONA_NO_ENCONTRADA', () => {
    expect(validarDevolucion({ ...base, zona: undefined })).toEqual({ ok: false, code: 'ZONA_NO_ENCONTRADA' });
  });
  it('[US-8] CA1 una zona prohibida es ZONA_PROHIBIDA', () => {
    expect(validarDevolucion({ ...base, zona: zona('PROHIBIDA') })).toEqual({ ok: false, code: 'ZONA_PROHIBIDA' });
  });
  it('[US-8] una zona libre se acepta', () => {
    expect(validarDevolucion({ ...base, zona: zona('LIBRE') })).toEqual({ ok: true });
  });
  it('[US-8] CA4 el tipo se valida antes que la zona inexistente y que la prohibida', () => {
    expect(validarDevolucion({ ...base, tipoVehiculo: 'BICI', zona: undefined })).toEqual({
      ok: false,
      code: 'DEVOLUCION_LIBRE_NO_PERMITIDA',
    });
    expect(validarDevolucion({ ...base, tipoVehiculo: 'BICI', zona: zona('PROHIBIDA') })).toEqual({
      ok: false,
      code: 'DEVOLUCION_LIBRE_NO_PERMITIDA',
    });
  });
  it('[US-8] CA6 el titular se valida antes que la zona', () => {
    expect(validarDevolucion({ ...base, usuarioId: 'u2', zona: zona('PROHIBIDA') })).toEqual({
      ok: false,
      code: 'NO_ES_TITULAR',
    });
  });
  it('[US-8] el préstamo en curso se valida antes que la zona', () => {
    expect(
      validarDevolucion({ ...base, prestamo: { usuarioId: 'u1', estado: 'FINALIZADO' }, zona: undefined }),
    ).toEqual({ ok: false, code: 'PRESTAMO_NO_EN_CURSO' });
  });
  it('[US-8] la zona inexistente se valida antes que la prohibida (zona ausente no puede ser prohibida)', () => {
    expect(validarDevolucion({ ...base, zona: undefined }).ok).toBe(false);
    expect(validarDevolucion({ ...base, zona: undefined })).not.toEqual({ ok: false, code: 'ZONA_PROHIBIDA' });
  });
});

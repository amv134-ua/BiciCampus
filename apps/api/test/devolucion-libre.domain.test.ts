import { describe, expect, it } from 'vitest';
import { validarDevolucion } from '../src/domain/devoluciones.js';
import { finalizarPrestamoEnZona, nuevoPrestamo, type Prestamo } from '../src/domain/prestamos.js';
import type { Estacion } from '../src/domain/estaciones.js';

const st = (o: Partial<Estacion> = {}): Estacion => ({ id: 'ST-05', nombre: 'X', capacidad: 10, activa: true, ...o });
const base = {
  prestamo: { usuarioId: 'u1', estado: 'EN_CURSO' as const },
  usuarioId: 'u1',
  destino: 'ESTACION' as 'ESTACION' | 'ZONA',
  tipoVehiculo: 'BICI' as 'BICI' | 'PATINETE',
  estacion: undefined as Estacion | undefined,
  presentes: 0,
};

describe('validarDevolucion en zona', () => {
  it('[US-7] CA1 acepta un patinete en zona', () => {
    expect(validarDevolucion({ ...base, destino: 'ZONA', tipoVehiculo: 'PATINETE', zona: { id: 'Z-01', nombre: 'X', tipo: 'LIBRE' } })).toEqual({ ok: true });
  });
  it('[US-7] CA2 rechaza una bici en zona con DEVOLUCION_LIBRE_NO_PERMITIDA', () => {
    expect(validarDevolucion({ ...base, destino: 'ZONA', tipoVehiculo: 'BICI' })).toEqual({
      ok: false,
      code: 'DEVOLUCION_LIBRE_NO_PERMITIDA',
    });
  });
  it('[US-7] una bici en estación no se ve afectada por la regla de zona', () => {
    expect(validarDevolucion({ ...base, destino: 'ESTACION', tipoVehiculo: 'BICI', estacion: st() })).toEqual({ ok: true });
  });
  it('[US-7] el titular se valida antes que el tipo', () => {
    expect(validarDevolucion({ ...base, usuarioId: 'u2', destino: 'ZONA', tipoVehiculo: 'BICI' })).toEqual({
      ok: false,
      code: 'NO_ES_TITULAR',
    });
  });
  it('[US-7] el préstamo en curso se valida antes que el tipo', () => {
    expect(
      validarDevolucion({
        ...base,
        prestamo: { usuarioId: 'u1', estado: 'FINALIZADO' },
        destino: 'ZONA',
        tipoVehiculo: 'BICI',
      }),
    ).toEqual({ ok: false, code: 'PRESTAMO_NO_EN_CURSO' });
  });
});

describe('finalizarPrestamoEnZona', () => {
  it('[US-7] CA1 deja zonaDestinoId, estación nula y los mismos minutos y excedido', () => {
    const p: Prestamo = {
      ...nuevoPrestamo({ id: 'P-017', estacionId: 'ST-01' }, 'u1', new Date('2026-12-01T08:40:00Z'), 'BC-1'),
      id: 'PR-1',
    };
    const f = finalizarPrestamoEnZona(p, 'Z-01', new Date('2026-12-01T08:50:00Z'));
    expect(f).toMatchObject({ estado: 'FINALIZADO', zonaDestinoId: 'Z-01', estacionDestinoId: null, minutos: 10, excedido: false });
    expect(finalizarPrestamoEnZona(p, 'Z-01', new Date('2026-12-01T12:40:00Z'))).toMatchObject({ minutos: 240, excedido: false });
    expect(finalizarPrestamoEnZona(p, 'Z-01', new Date('2026-12-01T12:41:00Z')).excedido).toBe(true);
  });
});

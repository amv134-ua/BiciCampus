import { describe, expect, it } from 'vitest';
import { validarDevolucion } from '../src/domain/devoluciones.js';
import type { Estacion } from '../src/domain/estaciones.js';

const st = (o: Partial<Estacion> = {}): Estacion => ({ id: 'ST-05', nombre: 'X', capacidad: 10, activa: true, ...o });
const base = {
  prestamo: { usuarioId: 'u1', estado: 'EN_CURSO' as const },
  usuarioId: 'u1',
  destino: 'ESTACION' as 'ESTACION' | 'ZONA',
  tipoVehiculo: 'BICI' as 'BICI' | 'PATINETE',
  estacion: st() as Estacion | undefined,
  presentes: 3,
};
const finalizado = { usuarioId: 'u1', estado: 'FINALIZADO' as const };

describe('validarDevolucion', () => {
  it('[US-28] acepta una devolución válida', () => {
    expect(validarDevolucion(base)).toEqual({ ok: true });
  });
  it('[US-28] NO_ES_TITULAR si el usuario no es el titular', () => {
    expect(validarDevolucion({ ...base, usuarioId: 'u2' })).toEqual({ ok: false, code: 'NO_ES_TITULAR' });
  });
  it('[US-28] PRESTAMO_NO_EN_CURSO si está finalizado', () => {
    expect(validarDevolucion({ ...base, prestamo: finalizado })).toEqual({ ok: false, code: 'PRESTAMO_NO_EN_CURSO' });
  });
  it('[US-28] ESTACION_NO_OPERATIVA si está inactiva', () => {
    expect(validarDevolucion({ ...base, estacion: st({ activa: false }) })).toEqual({
      ok: false,
      code: 'ESTACION_NO_OPERATIVA',
    });
  });
  it('[US-28] estación inexistente cuenta como no operativa', () => {
    expect(validarDevolucion({ ...base, estacion: undefined })).toEqual({ ok: false, code: 'ESTACION_NO_OPERATIVA' });
  });
  it('[US-28] ESTACION_LLENA con 0 docks libres', () => {
    expect(validarDevolucion({ ...base, presentes: 10 })).toEqual({ ok: false, code: 'ESTACION_LLENA' });
  });
  it('[US-28] con un dock libre acepta', () => {
    expect(validarDevolucion({ ...base, presentes: 9 })).toEqual({ ok: true });
  });
  it('[US-28] orden: titular antes que préstamo no en curso', () => {
    expect(validarDevolucion({ ...base, usuarioId: 'u2', prestamo: finalizado })).toEqual({
      ok: false,
      code: 'NO_ES_TITULAR',
    });
  });
  it('[US-28] orden: préstamo no en curso antes que estación', () => {
    expect(validarDevolucion({ ...base, prestamo: finalizado, estacion: undefined })).toEqual({
      ok: false,
      code: 'PRESTAMO_NO_EN_CURSO',
    });
  });
  it('[US-28] orden: no operativa antes que llena', () => {
    expect(validarDevolucion({ ...base, estacion: st({ activa: false }), presentes: 10 })).toEqual({
      ok: false,
      code: 'ESTACION_NO_OPERATIVA',
    });
  });
});

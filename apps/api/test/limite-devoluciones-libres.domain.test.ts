import { describe, expect, it } from 'vitest';
import {
  cuentaEnVentanaDevolucionesLibres,
  limiteVentanaDevolucionesLibres,
  validarDevolucion,
} from '../src/domain/devoluciones.js';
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

describe('validarDevolucion: límite de devoluciones libres', () => {
  it('[US-11] con 2 devoluciones recientes se permite', () => {
    expect(validarDevolucion({ ...base, zona: zona('LIBRE'), devolucionesLibresRecientes: 2 })).toEqual({ ok: true });
  });
  it('[US-11] con 3 devoluciones recientes se bloquea', () => {
    expect(validarDevolucion({ ...base, zona: zona('LIBRE'), devolucionesLibresRecientes: 3 })).toEqual({
      ok: false,
      code: 'DEVOLUCION_LIBRE_BLOQUEADA',
    });
  });
  it('[US-11] sin el campo se asume 0', () => {
    expect(validarDevolucion({ ...base, zona: zona('LIBRE') })).toEqual({ ok: true });
  });
  it('[US-11] CA3 ZONA_PROHIBIDA va antes que DEVOLUCION_LIBRE_BLOQUEADA', () => {
    expect(validarDevolucion({ ...base, zona: zona('PROHIBIDA'), devolucionesLibresRecientes: 3 })).toEqual({
      ok: false,
      code: 'ZONA_PROHIBIDA',
    });
  });
  it('[US-11] con destino estación el límite no se aplica', () => {
    const estacion = { id: 'ST-01', nombre: 'X', capacidad: 10, activa: true };
    expect(validarDevolucion({ ...base, destino: 'ESTACION', estacion, devolucionesLibresRecientes: 5 })).toEqual({
      ok: true,
    });
  });
});

describe('ventana de 168 horas', () => {
  const ahora = new Date('2026-12-01T08:50:00.000Z');
  it('[US-11] el límite es ahora − 168 h', () => {
    expect(limiteVentanaDevolucionesLibres(ahora).toISOString()).toBe('2026-11-24T08:50:00.000Z');
  });
  it('[US-11] CA5 exactamente 168 h no cuenta', () => {
    expect(cuentaEnVentanaDevolucionesLibres(new Date('2026-11-24T08:50:00.000Z'), ahora)).toBe(false);
  });
  it('[US-11] CA6 un minuto dentro sí cuenta', () => {
    expect(cuentaEnVentanaDevolucionesLibres(new Date('2026-11-24T08:51:00.000Z'), ahora)).toBe(true);
  });
});

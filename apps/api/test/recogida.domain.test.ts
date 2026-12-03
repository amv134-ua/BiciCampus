import { describe, expect, it } from 'vitest';
import { validarRecogida } from '../src/domain/recogida.js';

const est = { id: 'ST-02', nombre: 'X', capacidad: 12, activa: true };
const fuera = { estado: 'FUERA_DE_ESTACION' as const };

describe('validarRecogida', () => {
  it('[US-9] CA1 acepta operario, vehículo fuera de estación y dock libre', () => {
    expect(validarRecogida({ rol: 'OPERARIO', vehiculo: fuera, estacion: est, presentes: 11 })).toEqual({ ok: true });
  });
  it('[US-9] CA2 rechaza otro rol o ausencia de usuario', () => {
    for (const rol of ['USUARIO', 'GESTOR', undefined] as const)
      expect(validarRecogida({ rol, vehiculo: fuera, estacion: est, presentes: 0 })).toEqual({
        ok: false,
        code: 'ROL_NO_AUTORIZADO',
      });
  });
  it('[US-9] CA3 rechaza estación sin docks libres', () => {
    expect(validarRecogida({ rol: 'OPERARIO', vehiculo: fuera, estacion: est, presentes: 12 })).toEqual({
      ok: false,
      code: 'ESTACION_LLENA',
    });
  });
  it('[US-9] CA4 estación inexistente o inactiva es no operativa', () => {
    expect(validarRecogida({ rol: 'OPERARIO', vehiculo: fuera, estacion: undefined, presentes: 0 })).toEqual({
      ok: false,
      code: 'ESTACION_NO_OPERATIVA',
    });
    expect(
      validarRecogida({ rol: 'OPERARIO', vehiculo: fuera, estacion: { ...est, activa: false }, presentes: 0 }),
    ).toEqual({ ok: false, code: 'ESTACION_NO_OPERATIVA' });
  });
  it('[US-9] CA5 rechaza un vehículo que no está fuera de estación', () => {
    expect(
      validarRecogida({ rol: 'OPERARIO', vehiculo: { estado: 'DISPONIBLE' }, estacion: est, presentes: 0 }),
    ).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
  });
  it('[US-9] orden entre pares de fallos', () => {
    const peor = { vehiculo: { estado: 'DISPONIBLE' as const }, estacion: undefined, presentes: 0 };
    expect(validarRecogida({ rol: 'USUARIO', ...peor })).toMatchObject({ code: 'ROL_NO_AUTORIZADO' });
    expect(validarRecogida({ rol: 'OPERARIO', ...peor })).toMatchObject({ code: 'VEHICULO_NO_DISPONIBLE' });
    expect(
      validarRecogida({ rol: 'OPERARIO', vehiculo: fuera, estacion: { ...est, activa: false }, presentes: 12 }),
    ).toMatchObject({ code: 'ESTACION_NO_OPERATIVA' });
  });
});

import { describe, expect, it } from 'vitest';
import { validarDesbloqueo, validarReserva, type ContextoReserva } from '../src/domain/reservas.js';

const DENTRO = new Date('2026-12-01T08:10:00.000Z'); // 09:10 Madrid
const FUERA = new Date('2026-12-01T21:05:00.000Z'); // 22:05 Madrid

const base = (): ContextoReserva => ({
  vehiculo: { tipo: 'BICI', estado: 'DISPONIBLE', bateria: null },
  usuarioOcupado: false,
  usuarioBloqueado: false,
});

describe.each([
  ['validarReserva', validarReserva],
  ['validarDesbloqueo', validarDesbloqueo],
])('%s: orden R1 → R2 → R3 → R4 → R5', (_n, validar) => {
  it('[US-24] FUERA_DE_SERVICIO fuera de horario', () => {
    expect(validar(base(), FUERA)).toEqual({ ok: false, code: 'FUERA_DE_SERVICIO' });
  });

  it('[US-24] FUERA_DE_SERVICIO gana a VEHICULO_NO_DISPONIBLE', () => {
    const c = { ...base(), vehiculo: { tipo: 'BICI' as const, estado: 'AVERIADO' as const, bateria: null } };
    expect(validar(c, FUERA)).toEqual({ ok: false, code: 'FUERA_DE_SERVICIO' });
  });

  it('[US-24] USUARIO_BLOQUEADO gana a PRESTAMO_ACTIVO', () => {
    expect(validar({ ...base(), usuarioBloqueado: true, usuarioOcupado: true }, DENTRO)).toEqual({
      ok: false,
      code: 'USUARIO_BLOQUEADO',
    });
  });

  it('[US-24] USUARIO_BLOQUEADO pierde frente a VEHICULO_NO_DISPONIBLE', () => {
    const c = {
      ...base(),
      usuarioBloqueado: true,
      vehiculo: { tipo: 'BICI' as const, estado: 'AVERIADO' as const, bateria: null },
    };
    expect(validar(c, DENTRO)).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
  });

  it('[US-24] USUARIO_BLOQUEADO gana a BATERIA_INSUFICIENTE', () => {
    const c = { ...base(), usuarioBloqueado: true, vehiculo: { tipo: 'PATINETE' as const, estado: 'DISPONIBLE' as const, bateria: 5 } };
    expect(validar(c, DENTRO)).toEqual({ ok: false, code: 'USUARIO_BLOQUEADO' });
  });

  it('[US-24] sin restricciones, dentro de horario, es válido', () => {
    expect(validar(base(), DENTRO)).toEqual({ ok: true });
  });
});

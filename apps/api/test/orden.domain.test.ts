import { describe, expect, it } from 'vitest';
import { validarDesbloqueo, validarReserva } from '../src/domain/reservas.js';

const DENTRO = new Date('2026-12-01T08:10:00.000Z'); // 09:10 Madrid

describe.each([
  ['validarReserva', validarReserva],
  ['validarDesbloqueo', validarDesbloqueo],
])('%s: pares sin escenario', (_n, validar) => {
  it('[US-25] USUARIO_BLOQUEADO (R3) gana a PRESTAMO_ACTIVO (R4)', () => {
    const c = {
      vehiculo: { tipo: 'BICI' as const, estado: 'DISPONIBLE' as const, bateria: null },
      usuarioOcupado: true,
      usuarioBloqueado: true,
    };
    expect(validar(c, DENTRO)).toEqual({ ok: false, code: 'USUARIO_BLOQUEADO' });
  });
});

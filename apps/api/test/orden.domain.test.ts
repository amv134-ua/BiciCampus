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

describe('validarDesbloqueo: R6 RESERVA_CADUCADA', () => {
  const base = {
    vehiculo: { tipo: 'PATINETE' as const, estado: 'DISPONIBLE' as const, bateria: 80 },
    usuarioOcupado: false,
  };
  const caducada = { estado: 'CADUCADA' as const, creadaEn: '2026-12-01T08:10:00.000Z', expiraEn: '2026-12-01T08:20:00.000Z' };
  const AHORA = new Date('2026-12-01T08:21:00.000Z'); // 09:21 Madrid

  it('[US-26] BATERIA_INSUFICIENTE (R5) gana a RESERVA_CADUCADA (R6)', () => {
    const c = { ...base, vehiculo: { ...base.vehiculo, bateria: 10 }, reservaPropia: caducada };
    expect(validarDesbloqueo(c, AHORA)).toEqual({ ok: false, code: 'BATERIA_INSUFICIENTE' });
  });

  it('[US-26] USUARIO_BLOQUEADO (R3) gana a RESERVA_CADUCADA (R6)', () => {
    const c = { ...base, reservaPropia: caducada, usuarioBloqueado: true };
    expect(validarDesbloqueo(c, AHORA)).toEqual({ ok: false, code: 'USUARIO_BLOQUEADO' });
  });

  it('[US-26] RESERVA_CADUCADA con la reserva ACTIVA expirada y el vehículo RESERVADO', () => {
    const c = {
      ...base,
      vehiculo: { ...base.vehiculo, estado: 'RESERVADO' as const },
      reservaPropia: { ...caducada, estado: 'ACTIVA' as const },
    };
    expect(validarDesbloqueo(c, AHORA)).toEqual({ ok: false, code: 'RESERVA_CADUCADA' });
  });

  it('[US-26] reservar sigue exigiendo DISPONIBLE y desbloquear admite la reserva propia vigente', () => {
    const vigente = { estado: 'ACTIVA' as const, creadaEn: '2026-12-01T08:10:00.000Z', expiraEn: '2026-12-01T08:20:00.000Z' };
    const c = { ...base, vehiculo: { ...base.vehiculo, estado: 'RESERVADO' as const }, reservaPropia: vigente };
    const antes = new Date('2026-12-01T08:15:00.000Z');
    expect(validarReserva(c, antes)).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
    expect(validarDesbloqueo(c, antes)).toEqual({ ok: true });
  });

  it('[US-26] R6 no aplica si hubo un préstamo posterior del vehículo', () => {
    expect(validarDesbloqueo({ ...base, reservaPropia: caducada, prestamoPosterior: true }, AHORA)).toEqual({ ok: true });
  });
});

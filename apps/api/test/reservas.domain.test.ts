import { describe, expect, it } from 'vitest';
import {
  nuevaReserva,
  reservaVigente,
  siguienteIdReserva,
  validarReserva,
  type ContextoReserva,
} from '../src/domain/reservas.js';

const AHORA = new Date('2026-12-01T08:10:00.000Z'); // 09:10 Europe/Madrid

const ok = (): ContextoReserva => ({
  vehiculo: { tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 80 },
  usuarioOcupado: false,
});

describe('validarReserva', () => {
  it('acepta un vehículo disponible con usuario libre', () => {
    expect(validarReserva(ok(), AHORA)).toEqual({ ok: true });
  });

  it.each(['RESERVADO', 'EN_USO', 'AVERIADO', 'FUERA_DE_ESTACION'] as const)('R2: %s no se reserva', (estado) => {
    const c = ok();
    c.vehiculo.estado = estado;
    expect(validarReserva(c, AHORA)).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
  });

  it('R4: usuario con reserva o préstamo en curso', () => {
    expect(validarReserva({ ...ok(), usuarioOcupado: true }, AHORA)).toEqual({ ok: false, code: 'PRESTAMO_ACTIVO' });
  });

  it('R5: 20 % pasa y 19 % falla', () => {
    const c = ok();
    c.vehiculo.bateria = 20;
    expect(validarReserva(c, AHORA)).toEqual({ ok: true });
    c.vehiculo.bateria = 19;
    expect(validarReserva(c, AHORA)).toEqual({ ok: false, code: 'BATERIA_INSUFICIENTE' });
  });

  it('una bici sin batería no falla R5', () => {
    const c: ContextoReserva = { vehiculo: { tipo: 'BICI', estado: 'DISPONIBLE', bateria: null }, usuarioOcupado: false };
    expect(validarReserva(c, AHORA)).toEqual({ ok: true });
  });

  it('orden R2 antes que R4 antes que R5', () => {
    const todo: ContextoReserva = { vehiculo: { tipo: 'PATINETE', estado: 'AVERIADO', bateria: 5 }, usuarioOcupado: true };
    expect(validarReserva(todo, AHORA)).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
    todo.vehiculo.estado = 'DISPONIBLE';
    expect(validarReserva(todo, AHORA)).toEqual({ ok: false, code: 'PRESTAMO_ACTIVO' });
    todo.usuarioOcupado = false;
    expect(validarReserva(todo, AHORA)).toEqual({ ok: false, code: 'BATERIA_INSUFICIENTE' });
  });
});

describe('nuevaReserva y vigencia', () => {
  it('expiraEn es creadaEn más 10 minutos y queda ACTIVA', () => {
    expect(nuevaReserva('P-002', 'u1', AHORA)).toEqual({
      vehiculoId: 'P-002',
      usuarioId: 'u1',
      creadaEn: '2026-12-01T08:10:00.000Z',
      expiraEn: '2026-12-01T08:20:00.000Z',
      estado: 'ACTIVA',
    });
  });

  it('con ahora = expiraEn la reserva ya no es vigente', () => {
    const r = nuevaReserva('P-002', 'u1', AHORA);
    expect(reservaVigente(r, new Date('2026-12-01T08:19:59.999Z'))).toBe(true);
    expect(reservaVigente(r, new Date(r.expiraEn))).toBe(false);
    expect(reservaVigente({ ...r, estado: 'CADUCADA' }, AHORA)).toBe(false);
  });

  it('siguienteIdReserva genera RES-NNNN', () => {
    expect(siguienteIdReserva([])).toBe('RES-0001');
    expect(siguienteIdReserva(['RES-0001', 'RES-0007'])).toBe('RES-0008');
  });
});

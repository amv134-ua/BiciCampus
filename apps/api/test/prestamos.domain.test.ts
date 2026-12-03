import { describe, expect, it } from 'vitest';
import { nuevoPrestamo, siguienteIdPrestamo } from '../src/domain/prestamos.js';
import { validarDesbloqueo, type ContextoReserva } from '../src/domain/reservas.js';

const AHORA = new Date('2026-12-01T08:10:00.000Z'); // 09:10 Europe/Madrid

const ok = (): ContextoReserva => ({
  vehiculo: { tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 80 },
  usuarioOcupado: false,
});

describe('validarDesbloqueo', () => {
  it('acepta un vehículo disponible con usuario libre', () => {
    expect(validarDesbloqueo(ok(), AHORA)).toEqual({ ok: true });
  });

  it.each(['RESERVADO', 'EN_USO', 'AVERIADO', 'FUERA_DE_ESTACION'] as const)('R2: %s es VEHICULO_NO_DISPONIBLE', (estado) => {
    const c = ok();
    c.vehiculo.estado = estado;
    expect(validarDesbloqueo(c, AHORA)).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
  });

  it('R4: usuario ocupado es PRESTAMO_ACTIVO', () => {
    const c = ok();
    c.usuarioOcupado = true;
    expect(validarDesbloqueo(c, AHORA)).toEqual({ ok: false, code: 'PRESTAMO_ACTIVO' });
  });

  it('R5: batería 19 % falla y 20 % pasa', () => {
    const c = ok();
    c.vehiculo.bateria = 19;
    expect(validarDesbloqueo(c, AHORA)).toEqual({ ok: false, code: 'BATERIA_INSUFICIENTE' });
    c.vehiculo.bateria = 20;
    expect(validarDesbloqueo(c, AHORA)).toEqual({ ok: true });
  });

  it('R5: una bici sin batería no falla', () => {
    expect(validarDesbloqueo({ vehiculo: { tipo: 'BICI', estado: 'DISPONIBLE', bateria: null }, usuarioOcupado: false }, AHORA)).toEqual({
      ok: true,
    });
  });

  it('orden R2 → R4 → R5', () => {
    const todo: ContextoReserva = { vehiculo: { tipo: 'PATINETE', estado: 'AVERIADO', bateria: 5 }, usuarioOcupado: true };
    expect(validarDesbloqueo(todo, AHORA)).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
    todo.vehiculo.estado = 'DISPONIBLE';
    expect(validarDesbloqueo(todo, AHORA)).toEqual({ ok: false, code: 'PRESTAMO_ACTIVO' });
    todo.usuarioOcupado = false;
    expect(validarDesbloqueo(todo, AHORA)).toEqual({ ok: false, code: 'BATERIA_INSUFICIENTE' });
  });
});

describe('nuevoPrestamo', () => {
  it('crea un préstamo EN_CURSO desde la estación del vehículo', () => {
    expect(nuevoPrestamo({ id: 'B-001', estacionId: 'ST-01' }, 'u1', AHORA, 'BC-7K3Q')).toEqual({
      codigo: 'BC-7K3Q',
      vehiculoId: 'B-001',
      usuarioId: 'u1',
      estacionOrigenId: 'ST-01',
      estacionDestinoId: null,
      zonaDestinoId: null,
      inicio: '2026-12-01T08:10:00.000Z',
      fin: null,
      minutos: null,
      estado: 'EN_CURSO',
      excedido: false,
      importeCent: null,
      recargoCent: null,
      totalCent: null,
      bonoAplicado: null,
    });
  });
});

describe('siguienteIdPrestamo', () => {
  it('empieza en PR-0001 y continúa tras el máximo', () => {
    expect(siguienteIdPrestamo([])).toBe('PR-0001');
    expect(siguienteIdPrestamo(['PR-0001', 'PR-0007', 'PR-1'])).toBe('PR-0008');
  });
});

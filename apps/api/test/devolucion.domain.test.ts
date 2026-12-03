import { describe, expect, it } from 'vitest';
import { finalizarPrestamo, nuevoPrestamo } from '../src/domain/prestamos.js';

const inicio = new Date('2026-12-01T08:10:00.000Z');
const base = { id: 'PR-0001', ...nuevoPrestamo({ id: 'B-001', estacionId: 'ST-01' }, 'u1', inicio, 'BC-AAAA') };

describe('finalizarPrestamo', () => {
  it('[US-27] CA1 40 minutos exactos', () => {
    const r = finalizarPrestamo(base, 'ST-05', new Date('2026-12-01T08:50:00.000Z'));
    expect(r).toMatchObject({
      estado: 'FINALIZADO',
      minutos: 40,
      estacionDestinoId: 'ST-05',
      zonaDestinoId: null,
      fin: '2026-12-01T08:50:00.000Z',
    });
  });
  it('[US-27] CA2 30 minutos y 1 segundo cuentan 31', () => {
    expect(finalizarPrestamo(base, 'ST-05', new Date('2026-12-01T08:40:01.000Z')).minutos).toBe(31);
  });
  it('[US-27] CA3 35 minutos', () => {
    expect(finalizarPrestamo(base, 'ST-01', new Date('2026-12-01T08:45:00.000Z')).minutos).toBe(35);
  });
});

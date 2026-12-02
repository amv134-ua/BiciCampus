import { describe, expect, it } from 'vitest';
import { reservasACaducar } from '../src/domain/mantenimiento.js';

const reserva = (estado: string) => ({ id: 'RES-0001', estado, expiraEn: '2026-12-01T08:20:00.000Z' }); // expira 09:20 Madrid
const madrid = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(2026, 11, 1, h - 1, m));
};

describe('reservasACaducar', () => {
  it('[US-26] 09:19 no caduca, 09:20 y 09:21 sí', () => {
    expect(reservasACaducar([reserva('ACTIVA')], madrid('09:19'))).toHaveLength(0);
    expect(reservasACaducar([reserva('ACTIVA')], madrid('09:20'))).toHaveLength(1);
    expect(reservasACaducar([reserva('ACTIVA')], madrid('09:21'))).toHaveLength(1);
  });

  it('[US-26] ignora reservas que no están ACTIVA', () => {
    expect(reservasACaducar([reserva('CONSUMIDA'), reserva('CADUCADA')], madrid('09:21'))).toHaveLength(0);
  });
});

import { describe, expect, it } from 'vitest';
import { dentroDeHorario } from '../src/domain/horario.js';

// Invierno: 1-dic-2026, Europe/Madrid = UTC+1.
describe('dentroDeHorario (R1) en invierno', () => {
  it('[US-24] 06:59 está fuera', () => expect(dentroDeHorario(new Date('2026-12-01T05:59:00.000Z'))).toBe(false));
  it('[US-24] 07:00 está dentro', () => expect(dentroDeHorario(new Date('2026-12-01T06:00:00.000Z'))).toBe(true));
  it('[US-24] 21:59 está dentro', () => expect(dentroDeHorario(new Date('2026-12-01T20:59:00.000Z'))).toBe(true));
  it('[US-24] 22:00 está fuera', () => expect(dentroDeHorario(new Date('2026-12-01T21:00:00.000Z'))).toBe(false));
  it('[US-24] 22:05 está fuera', () => expect(dentroDeHorario(new Date('2026-12-01T21:05:00.000Z'))).toBe(false));
});

// Verano: 1-jul-2026, Europe/Madrid = UTC+2 (mismo horario local, otro instante UTC).
describe('dentroDeHorario (R1) en horario de verano', () => {
  it('[US-24] 06:59 está fuera', () => expect(dentroDeHorario(new Date('2026-07-01T04:59:00.000Z'))).toBe(false));
  it('[US-24] 07:00 está dentro', () => expect(dentroDeHorario(new Date('2026-07-01T05:00:00.000Z'))).toBe(true));
  it('[US-24] 21:59 está dentro', () => expect(dentroDeHorario(new Date('2026-07-01T19:59:00.000Z'))).toBe(true));
  it('[US-24] 22:00 está fuera', () => expect(dentroDeHorario(new Date('2026-07-01T20:00:00.000Z'))).toBe(false));
});

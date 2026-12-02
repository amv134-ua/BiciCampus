import { describe, expect, it } from 'vitest';
import { usuarioBloqueado } from '../src/domain/bloqueo.js';

const d = (s: string) => new Date(s);
const E1 = d('2026-11-02T10:00:00.000Z');
const E2 = d('2026-11-20T10:00:00.000Z');
const AHORA = d('2026-11-25T08:10:00.000Z');

describe('usuarioBloqueado (R3)', () => {
  it('[US-24] dos excesos del 2-nov y el 20-nov bloquean el 25-nov', () => {
    expect(usuarioBloqueado([E1, E2], AHORA)).toBe(true);
  });

  it('[US-24] un solo exceso no bloquea', () => {
    expect(usuarioBloqueado([E2], AHORA)).toBe(false);
    expect(usuarioBloqueado([], AHORA)).toBe(false);
  });

  it('[US-24] dos excesos a más de 30 días no bloquean', () => {
    const a = d('2026-11-01T10:00:00.000Z');
    const b = d('2026-12-01T10:00:00.001Z');
    expect(usuarioBloqueado([a, b], d('2026-12-02T10:00:00.000Z'))).toBe(false);
  });

  it('[US-24] dos excesos a exactamente 30 días sí bloquean', () => {
    const a = d('2026-11-01T10:00:00.000Z');
    const b = d('2026-12-01T10:00:00.000Z');
    expect(usuarioBloqueado([a, b], d('2026-12-02T10:00:00.000Z'))).toBe(true);
  });

  it('[US-24] ahora justo en segundo + 7 días ya no bloquea', () => {
    const fin = new Date(E2.getTime() + 7 * 24 * 3_600_000);
    expect(usuarioBloqueado([E1, E2], new Date(fin.getTime() - 1))).toBe(true);
    expect(usuarioBloqueado([E1, E2], fin)).toBe(false);
  });

  it('[US-24] ahora anterior al segundo exceso no bloquea', () => {
    expect(usuarioBloqueado([E1, E2], d('2026-11-20T09:59:59.999Z'))).toBe(false);
    expect(usuarioBloqueado([E1, E2], E2)).toBe(true);
  });

  it('[US-24] el orden de la lista de entrada no importa', () => {
    expect(usuarioBloqueado([E2, E1], AHORA)).toBe(true);
  });
});

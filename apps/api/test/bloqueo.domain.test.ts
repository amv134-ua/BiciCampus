import { describe, expect, it } from 'vitest';
import { contarExcesos30Dias, finBloqueo, usuarioBloqueado } from '../src/domain/bloqueo.js';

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

describe('finBloqueo y contarExcesos30Dias (US-36)', () => {
  it('[US-36] CA1 el 25-nov u3 está bloqueada hasta el 27-nov a las 10:00 de Madrid', () => {
    expect(finBloqueo([E1, E2], AHORA)?.toISOString()).toBe('2026-11-27T10:00:00.000Z');
  });

  it('[US-36] CA2 un minuto antes del fin sigue bloqueada', () => {
    const ahora = d('2026-11-27T09:59:00.000Z');
    expect(finBloqueo([E1, E2], ahora)).not.toBeNull();
    expect(usuarioBloqueado([E1, E2], ahora)).toBe(true);
  });

  it('[US-36] CA3 a los 7 días exactos ya no hay bloqueo', () => {
    const ahora = d('2026-11-27T10:00:00.000Z');
    expect(finBloqueo([E1, E2], ahora)).toBeNull();
    expect(usuarioBloqueado([E1, E2], ahora)).toBe(false);
  });

  it('[US-36] CA4 un solo exceso no bloquea', () => {
    expect(finBloqueo([E2], AHORA)).toBeNull();
    expect(finBloqueo([], AHORA)).toBeNull();
  });

  it('[US-36] CA5 dos excesos a 30 días exactos bloquean', () => {
    const a = d('2026-10-01T10:00:00.000Z');
    const b = d('2026-10-31T10:00:00.000Z');
    expect(finBloqueo([a, b], d('2026-11-01T08:10:00.000Z'))?.toISOString()).toBe('2026-11-07T10:00:00.000Z');
  });

  it('[US-36] CA6 dos excesos a más de 30 días no bloquean', () => {
    const a = d('2026-10-01T10:00:00.000Z');
    const b = d('2026-11-01T10:00:00.000Z');
    expect(finBloqueo([a, b], d('2026-11-02T08:10:00.000Z'))).toBeNull();
  });

  it('[US-36] finBloqueo coincide con usuarioBloqueado y no depende del orden', () => {
    for (const ahora of [d('2026-11-20T09:59:59.999Z'), E2, AHORA, d('2026-11-27T09:59:59.999Z'), d('2026-11-27T10:00:00.000Z')]) {
      expect(finBloqueo([E2, E1], ahora) !== null).toBe(usuarioBloqueado([E1, E2], ahora));
    }
  });

  it('[US-36] recuento de 30 días: incluye los 30 días exactos y el propio instante, excluye el futuro y lo anterior', () => {
    const ahora = d('2026-11-25T08:10:00.000Z');
    expect(contarExcesos30Dias([E1, E2], ahora)).toBe(2);
    expect(contarExcesos30Dias([d('2026-10-26T08:10:00.000Z')], ahora)).toBe(1);
    expect(contarExcesos30Dias([d('2026-10-26T08:09:59.999Z')], ahora)).toBe(0);
    expect(contarExcesos30Dias([ahora], ahora)).toBe(1);
    expect(contarExcesos30Dias([d('2026-11-25T08:10:00.001Z')], ahora)).toBe(0);
    expect(contarExcesos30Dias([], ahora)).toBe(0);
  });
});

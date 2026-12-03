import { describe, expect, it } from 'vitest';
import { esFechaReal, hastaDeBono, normalizarTipo, validarContratacion } from '../src/domain/bonos.js';
import type { Bono } from '../src/domain/tarifas.js';

const PLUS_U2: Bono = { tipo: 'PLUS', desde: '2026-11-15', hasta: '2026-12-14' };
const BASICO_U3: Bono = { tipo: 'BASICO', desde: '2026-11-01', hasta: '2026-11-30' };
const HOY = '2026-12-01';

describe('normalizarTipo', () => {
  it('[US-37] CA3 CA8 acepta BONO_BASICO, BONO_PLUS, BASICO y PLUS', () => {
    expect(normalizarTipo('BONO_PLUS')).toBe('PLUS');
    expect(normalizarTipo('PLUS')).toBe('PLUS');
    expect(normalizarTipo('BONO_BASICO')).toBe('BASICO');
    expect(normalizarTipo('BASICO')).toBe('BASICO');
  });

  it('[US-37] CA9 rechaza cualquier otro valor', () => {
    expect(normalizarTipo('TRIMESTRAL')).toBeNull();
    expect(normalizarTipo('plus')).toBeNull();
    expect(normalizarTipo(undefined)).toBeNull();
    expect(normalizarTipo(3)).toBeNull();
  });
});

describe('esFechaReal', () => {
  it('[US-37] CA10 solo acepta YYYY-MM-DD de una fecha real', () => {
    expect(esFechaReal('2026-12-01')).toBe(true);
    expect(esFechaReal('2026-02-30')).toBe(false);
    expect(esFechaReal('2026-13-01')).toBe(false);
    expect(esFechaReal('1-12-2026')).toBe(false);
    expect(esFechaReal('2026-12-01T00:00:00Z')).toBe(false);
    expect(esFechaReal(undefined)).toBe(false);
  });
});

describe('hastaDeBono', () => {
  it('[US-37] CA3 hasta es desde + 29 días (30 días en total)', () => {
    expect(hastaDeBono('2026-12-01')).toBe('2026-12-30');
    expect(hastaDeBono('2026-11-15')).toBe('2026-12-14');
  });

  it('[US-37] cruza fin de mes, de año, febrero y los cambios horarios sin error', () => {
    expect(hastaDeBono('2026-12-15')).toBe('2027-01-13');
    expect(hastaDeBono('2027-02-01')).toBe('2027-03-02');
    expect(hastaDeBono('2026-10-01')).toBe('2026-10-30');
    expect(hastaDeBono('2027-03-10')).toBe('2027-04-08');
  });
});

describe('validarContratacion', () => {
  it('[US-37] CA2 un bono desde antes de hoy es FECHA_NO_PERMITIDA', () => {
    expect(validarContratacion({ desde: '2026-11-30', hoy: HOY, bonos: [] })).toEqual({ ok: false, code: 'FECHA_NO_PERMITIDA' });
  });

  it('[US-37] CA3 desde hoy sin bonos es válido', () => {
    expect(validarContratacion({ desde: HOY, hoy: HOY, bonos: [] })).toEqual({ ok: true });
  });

  it('[US-37] CA7 con el bono caducado se puede contratar uno nuevo', () => {
    expect(validarContratacion({ desde: HOY, hoy: HOY, bonos: [BASICO_U3] })).toEqual({ ok: true });
  });

  it('[US-37] CA1 un bono solapado es BONO_YA_ACTIVO', () => {
    expect(validarContratacion({ desde: '2026-12-10', hoy: HOY, bonos: [PLUS_U2] })).toEqual({ ok: false, code: 'BONO_YA_ACTIVO' });
  });

  it('[US-37] CA4 un bono ya vigente hoy es BONO_YA_ACTIVO', () => {
    expect(validarContratacion({ desde: HOY, hoy: HOY, bonos: [PLUS_U2] })).toEqual({ ok: false, code: 'BONO_YA_ACTIVO' });
  });

  it('[US-37] CA5 empezar cuando acabe el vigente sigue siendo BONO_YA_ACTIVO', () => {
    expect(validarContratacion({ desde: '2026-12-15', hoy: HOY, bonos: [PLUS_U2] })).toEqual({ ok: false, code: 'BONO_YA_ACTIVO' });
  });

  it('[US-37] R7 un bono futuro sin solape no impide contratar otro', () => {
    const futuro: Bono = { tipo: 'PLUS', desde: '2027-02-01', hasta: '2027-03-02' };
    expect(validarContratacion({ desde: HOY, hoy: HOY, bonos: [futuro] })).toEqual({ ok: true });
    // Desde el 2-ene el nuevo acaba el 31-ene, justo antes del futuro (1-feb); desde el 3-ene acaba el 1-feb y solapa.
    expect(validarContratacion({ desde: '2027-01-03', hoy: HOY, bonos: [futuro] })).toEqual({ ok: false, code: 'BONO_YA_ACTIVO' });
    expect(validarContratacion({ desde: '2027-01-02', hoy: HOY, bonos: [futuro] })).toEqual({ ok: true });
  });

  it('[US-37] la fecha va antes que el bono activo (FECHA_NO_PERMITIDA primero)', () => {
    expect(validarContratacion({ desde: '2026-11-30', hoy: HOY, bonos: [PLUS_U2] })).toEqual({ ok: false, code: 'FECHA_NO_PERMITIDA' });
  });
});

import { describe, expect, it } from 'vitest';
import { prestamosAExceder } from '../src/domain/mantenimiento.js';
import { esExcedido } from '../src/domain/prestamos.js';

const inicio = '2026-12-01T08:10:00.000Z'; // 09:10 Madrid
const desde = (min: number) => new Date(new Date(inicio).getTime() + min * 60_000);
const p = (estado = 'EN_CURSO', excedido = false) => ({ id: 'PR-1', estado, excedido, inicio });

describe('esExcedido', () => {
  it('[US-30] 240 minutos no es excedido y 241 sí', () => {
    expect(esExcedido(240)).toBe(false);
    expect(esExcedido(241)).toBe(true);
  });
});

describe('prestamosAExceder', () => {
  it('[US-30] 230 y 240 minutos no se marcan; 241 y 260 sí', () => {
    expect(prestamosAExceder([p()], desde(230))).toHaveLength(0);
    expect(prestamosAExceder([p()], desde(240))).toHaveLength(0);
    expect(prestamosAExceder([p()], desde(241))).toHaveLength(1);
    expect(prestamosAExceder([p()], desde(260))).toHaveLength(1);
  });

  it('[US-30] redondea hacia arriba: 240 min y 1 s se marca', () => {
    expect(prestamosAExceder([p()], new Date(desde(240).getTime() + 1000))).toHaveLength(1);
  });

  it('[US-30] ignora los finalizados y los ya marcados', () => {
    expect(prestamosAExceder([p('FINALIZADO')], desde(260))).toHaveLength(0);
    expect(prestamosAExceder([p('EN_CURSO', true)], desde(260))).toHaveLength(0);
  });
});

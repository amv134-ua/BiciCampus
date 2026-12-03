import { describe, expect, it } from 'vitest';
import { aplicarTope, bonoVigente, calcularTarifa, importeBase, recargoPorExceso, type Bono } from '../src/domain/tarifas.js';
import { minutosDeUso } from '../src/domain/prestamos.js';

// Martes 1-dic-2026 (CET, UTC+1): 09:10 Madrid = 08:10Z.
const INICIO = new Date('2026-12-01T08:10:00.000Z');
const calc = (tipo: 'BICI' | 'PATINETE', minutos: number, extra: Partial<Parameters<typeof calcularTarifa>[0]> = {}) =>
  calcularTarifa({ tipo, minutos, excedido: minutos > 240, inicio: INICIO, bonos: [], yaPagadoHoyCent: 0, ...extra });
const PLUS: Bono = { tipo: 'PLUS', desde: '2026-11-15', hasta: '2026-12-14' };
const BASICO_U3: Bono = { tipo: 'BASICO', desde: '2026-11-01', hasta: '2026-11-30' };
const BASICO_DIC: Bono = { tipo: 'BASICO', desde: '2026-12-01', hasta: '2026-12-30' };

describe('tarifa estándar', () => {
  it('[US-31] CA1 bici gratis hasta 30 minutos', () => {
    expect(calc('BICI', 30)).toEqual({ importeCent: 0, recargoCent: 0, totalCent: 0, bonoAplicado: null });
  });
  it('[US-31] CA2 primer bloque', () => {
    expect(calc('BICI', 31)).toMatchObject({ importeCent: 50, recargoCent: 0, totalCent: 50 });
  });
  it('[US-31] CA3 bloques', () => {
    expect(importeBase('BICI', 46, null)).toBe(100);
  });
  it('[US-31] CA4 los segundos cuentan como un minuto más', () => {
    const minutos = minutosDeUso('2026-12-01T08:10:00.000Z', new Date('2026-12-01T08:40:01.000Z'));
    expect(minutos).toBe(31);
    expect(importeBase('BICI', minutos, null)).toBe(50);
  });
  it('[US-31] CA5 patinete', () => {
    expect(importeBase('PATINETE', 10, null)).toBe(200);
  });
  it('[US-31] CA6 un bloque completo de 15 minutos extra', () => {
    expect(importeBase('BICI', 45, null)).toBe(50);
  });
});

describe('ventajas del bono', () => {
  it('[US-32] CA1 bono Plus en bici', () => {
    expect(calc('BICI', 90, { bonos: [PLUS] })).toMatchObject({ importeCent: 100, bonoAplicado: 'PLUS' });
  });
  it('[US-32] CA2 bono Plus en patinete', () => {
    expect(calc('PATINETE', 10, { bonos: [PLUS] })).toMatchObject({ importeCent: 100, bonoAplicado: 'PLUS' });
  });
  it('[US-32] CA4 bono básico en bici', () => {
    expect(calc('BICI', 70, { bonos: [BASICO_DIC] })).toMatchObject({ importeCent: 50, bonoAplicado: 'BASICO' });
  });
  it('[US-32] CA5 el bono básico no cambia el patinete', () => {
    expect(calc('PATINETE', 10, { bonos: [BASICO_DIC] }).importeCent).toBe(200);
  });
  it('[US-32] CA6 el 50 % redondea .5 hacia arriba', () => {
    expect(importeBase('PATINETE', 11, 'PLUS')).toBe(108);
  });
});

describe('bono vigente al inicio', () => {
  it('[US-33] CA1 el bono del inicio cubre un viaje que acaba tras su caducidad', () => {
    const inicio = new Date('2026-11-30T20:30:00.000Z'); // 21:30 Madrid del 30-nov
    expect(bonoVigente([BASICO_U3], inicio)?.tipo).toBe('BASICO');
    expect(calc('BICI', 180, { inicio, bonos: [BASICO_U3] })).toMatchObject({ importeCent: 400, bonoAplicado: 'BASICO' });
  });
  it('[US-33] CA2 un bono que empieza después del inicio no se aplica', () => {
    const futuro: Bono = { tipo: 'PLUS', desde: '2026-12-02', hasta: '2027-01-01' };
    const inicio = new Date('2026-12-01T20:30:00.000Z'); // 21:30 Madrid del 1-dic
    expect(bonoVigente([futuro], inicio)).toBeNull();
    expect(calc('BICI', 180, { inicio, bonos: [futuro] })).toMatchObject({ importeCent: 500, bonoAplicado: null });
  });
  it('[US-33] CA3 el día desde está incluido', () => {
    const inicio = new Date('2026-11-15T08:10:00.000Z');
    expect(calc('BICI', 90, { inicio, bonos: [PLUS] })).toMatchObject({ importeCent: 100, bonoAplicado: 'PLUS' });
  });
  it('[US-33] CA4 el día hasta está incluido', () => {
    const inicio = new Date('2026-12-14T08:10:00.000Z');
    expect(calc('BICI', 90, { inicio, bonos: [PLUS] })).toMatchObject({ importeCent: 100, bonoAplicado: 'PLUS' });
  });
  it('[US-33] CA5 el día siguiente a hasta ya no hay bono', () => {
    const inicio = new Date('2026-12-15T08:10:00.000Z');
    expect(calc('BICI', 90, { inicio, bonos: [PLUS] })).toMatchObject({ importeCent: 200, bonoAplicado: null });
  });
});

describe('tope diario', () => {
  it('[US-34] CA1 tope', () => {
    expect(calc('PATINETE', 10, { yaPagadoHoyCent: 500 }).importeCent).toBe(100);
  });
  it('[US-34] CA2 tope ya alcanzado', () => {
    expect(calc('BICI', 40, { yaPagadoHoyCent: 600 })).toMatchObject({ importeCent: 0, totalCent: 0 });
  });
  it('[US-34] CA3 el viaje llega justo al tope', () => {
    expect(aplicarTope(200, 400)).toBe(200);
  });
  it('[US-34] CA5 el tope se aplica después del bono', () => {
    expect(calc('PATINETE', 10, { bonos: [PLUS], yaPagadoHoyCent: 550 })).toMatchObject({
      importeCent: 50,
      bonoAplicado: 'PLUS',
    });
  });
});

describe('recargo por exceso', () => {
  it('[US-35] CA1 recargo', () => {
    expect(calc('BICI', 260)).toEqual({ importeCent: 600, recargoCent: 500, totalCent: 1100, bonoAplicado: null });
  });
  it('[US-35] CA2 sin exceso no hay recargo', () => {
    expect(recargoPorExceso(false)).toBe(0);
    expect(calc('BICI', 240)).toMatchObject({ importeCent: 600, recargoCent: 0, totalCent: 600 });
  });
  it('[US-35] CA3 el recargo no cuenta para el tope', () => {
    // Solo los 100 de tarifa cuentan como ya pagados; el recargo de 500 no entra en la suma.
    expect(calc('PATINETE', 10, { yaPagadoHoyCent: 100 })).toMatchObject({ importeCent: 200, recargoCent: 0 });
  });
  it('[US-35] CA4 el descuento del bono no rebaja el recargo', () => {
    expect(calc('PATINETE', 260, { bonos: [PLUS] })).toEqual({
      importeCent: 600,
      recargoCent: 500,
      totalCent: 1100,
      bonoAplicado: 'PLUS',
    });
  });
  it('los recargos adicionales se suman al de exceso', () => {
    expect(calc('BICI', 260, { otrosRecargosCent: 100 }).recargoCent).toBe(600);
  });
});

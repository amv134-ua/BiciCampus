import { describe, expect, it } from 'vitest';
import { bateriaTrasViaje } from '../src/domain/devoluciones.js';

describe('bateriaTrasViaje', () => {
  it('[US-29] patinete: 2 minutos no descuentan', () => {
    expect(bateriaTrasViaje('PATINETE', 20, 2)).toBe(20);
  });
  it('[US-29] patinete: 3 minutos descuentan 1', () => {
    expect(bateriaTrasViaje('PATINETE', 20, 3)).toBe(19);
  });
  it('[US-29] patinete: 10 minutos descuentan 3', () => {
    expect(bateriaTrasViaje('PATINETE', 20, 10)).toBe(17);
  });
  it('[US-29] patinete: llega justo a 0 y no baja de 0', () => {
    expect(bateriaTrasViaje('PATINETE', 20, 60)).toBe(0);
    expect(bateriaTrasViaje('PATINETE', 20, 63)).toBe(0);
  });
  it('[US-29] bici con batería nula no cambia', () => {
    expect(bateriaTrasViaje('BICI', null, 50)).toBeNull();
  });
});

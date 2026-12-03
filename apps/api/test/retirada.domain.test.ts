import { describe, expect, it } from 'vitest';
import { evaluarRetirada } from '../src/domain/rebalanceo.js';

describe('retirada (dominio)', () => {
  it('[US-13] CA1 capacidad 14 con 1 dock libre: cantidad 3 y prioridad MEDIA', () => {
    expect(evaluarRetirada({ capacidad: 14, docksLibres: 1 })).toEqual({ cantidad: 3, prioridad: 'MEDIA' });
  });

  it('[US-13] CA2 capacidad 12 sin docks libres: cantidad 3 y prioridad ALTA', () => {
    expect(evaluarRetirada({ capacidad: 12, docksLibres: 0 })).toEqual({ cantidad: 3, prioridad: 'ALTA' });
  });

  it('[US-13] CA3 capacidad 14 con 2 docks libres no genera retirada (10 × 2 = 20 ≥ 14)', () => {
    expect(evaluarRetirada({ capacidad: 14, docksLibres: 2 })).toBeNull();
  });

  it('[US-13] CA3 límite: 10 × docksLibres = capacidad no genera retirada y justo por debajo sí', () => {
    expect(evaluarRetirada({ capacidad: 10, docksLibres: 1 })).toBeNull();
    expect(evaluarRetirada({ capacidad: 11, docksLibres: 1 })).toEqual({ cantidad: 2, prioridad: 'MEDIA' });
    expect(evaluarRetirada({ capacidad: 20, docksLibres: 2 })).toBeNull();
  });
});

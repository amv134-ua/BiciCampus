import { describe, expect, it } from 'vitest';
import { formatearEuros } from './euros';

describe('formatearEuros', () => {
  it('[US-31] UI céntimos a euros con coma decimal', () => {
    expect(formatearEuros(100)).toBe('1,00 €');
    expect(formatearEuros(50)).toBe('0,50 €');
    expect(formatearEuros(1100)).toBe('11,00 €');
    expect(formatearEuros(0)).toBe('0,00 €');
  });
});

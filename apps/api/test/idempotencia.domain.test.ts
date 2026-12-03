import { describe, expect, it } from 'vitest';
import { hayTareaAbierta, type TareaAbierta } from '../src/domain/rebalanceo.js';

const t = (estado: string, extra: Partial<TareaAbierta> = {}): TareaAbierta => ({
  tipo: 'REPONER',
  estacionId: 'ST-07',
  vehiculoId: null,
  estado,
  ...extra,
});
const buscada = { tipo: 'REPONER', estacionId: 'ST-07' };

describe('hayTareaAbierta (US-14)', () => {
  it('[US-14] CA1 una tarea PENDIENTE del mismo tipo y estación bloquea', () => {
    expect(hayTareaAbierta([t('PENDIENTE')], buscada)).toBe(true);
  });
  it('[US-14] CA2 una tarea ASIGNADA del mismo tipo y estación bloquea', () => {
    expect(hayTareaAbierta([t('ASIGNADA')], buscada)).toBe(true);
  });
  it('[US-14] CA10 una tarea HECHA o CANCELADA no bloquea', () => {
    expect(hayTareaAbierta([t('HECHA'), t('CANCELADA')], buscada)).toBe(false);
  });
  it('[US-14] una tarea de otro tipo u otra estación no bloquea', () => {
    expect(hayTareaAbierta([t('PENDIENTE', { tipo: 'RETIRAR' })], buscada)).toBe(false);
    expect(hayTareaAbierta([t('PENDIENTE', { estacionId: 'ST-01' })], buscada)).toBe(false);
  });
  it('[US-14] por vehículo: mismo vehículo bloquea y sin estación ni vehículo no coincide con nada', () => {
    const r = t('PENDIENTE', { tipo: 'RECOGER', estacionId: null, vehiculoId: 'B-001' });
    expect(hayTareaAbierta([r], { tipo: 'RECOGER', vehiculoId: 'B-001' })).toBe(true);
    expect(hayTareaAbierta([r], { tipo: 'RECOGER', vehiculoId: 'B-002' })).toBe(false);
    expect(hayTareaAbierta([r], { tipo: 'RECOGER' })).toBe(false);
  });
});

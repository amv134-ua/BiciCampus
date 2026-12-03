import { describe, expect, it } from 'vitest';
import { validarCompletarTarea, validarMovimiento, validarRecarga, type EntradaMovimiento } from '../src/domain/rebalanceo.js';

const veh = (id: string, estacionId: string | null = 'ST-01', estado = 'DISPONIBLE') => ({ id, estado, estacionId });

const reponer = (o: Partial<EntradaMovimiento> = {}): EntradaMovimiento => ({
  tipo: 'REPONER',
  estacionTareaId: 'ST-07',
  otraEstacionId: 'ST-01',
  vehiculoIds: ['B-001', 'B-002', 'B-003', 'B-004'],
  vehiculos: [veh('B-001'), veh('B-002'), veh('B-003'), veh('B-004'), veh('B-005')],
  destino: { capacidad: 12, activa: true },
  presentesDestino: 2,
  ...o,
});

const retirar = (o: Partial<EntradaMovimiento> = {}): EntradaMovimiento => ({
  tipo: 'RETIRAR',
  estacionTareaId: 'ST-02',
  otraEstacionId: 'ST-05',
  vehiculoIds: ['B-001', 'B-002', 'B-011'],
  vehiculos: [veh('B-001', 'ST-02'), veh('B-002', 'ST-02'), veh('B-011', 'ST-02')],
  destino: { capacidad: 12, activa: true },
  presentesDestino: 8,
  ...o,
});

describe('completar tareas (dominio)', () => {
  it('[US-18] CA10 una tarea no ASIGNADA: TAREA_NO_ASIGNADA', () => {
    expect(validarCompletarTarea({ estado: 'PENDIENTE', asignadaA: null }, 'u4')).toEqual({ ok: false, code: 'TAREA_NO_ASIGNADA' });
  });

  it('[US-18] CA11 el titular debe ser el operario', () => {
    expect(validarCompletarTarea({ estado: 'ASIGNADA', asignadaA: 'u9' }, 'u4')).toEqual({ ok: false, code: 'NO_ES_TITULAR' });
    expect(validarCompletarTarea({ estado: 'ASIGNADA', asignadaA: 'u4' }, 'u4')).toEqual({ ok: true });
  });

  it('[US-18] CA10 TAREA_NO_ASIGNADA va antes que NO_ES_TITULAR y una tarea inexistente da TAREA_NO_ENCONTRADA', () => {
    expect(validarCompletarTarea({ estado: 'HECHA', asignadaA: 'u9' }, 'u4')).toEqual({ ok: false, code: 'TAREA_NO_ASIGNADA' });
    expect(validarCompletarTarea(undefined, 'u4')).toEqual({ ok: false, code: 'TAREA_NO_ENCONTRADA' });
  });

  it('[US-18] CA1 reponer con vehículos válidos es correcto', () => {
    expect(validarMovimiento(reponer())).toEqual({ ok: true });
  });

  it('[US-18] CA2 el destino no tiene docks para todos: ESTACION_LLENA', () => {
    const r = validarMovimiento(reponer({ vehiculoIds: ['B-001', 'B-002'], presentesDestino: 11 }));
    expect(r).toEqual({ ok: false, code: 'ESTACION_LLENA' });
  });

  it('[US-18] CA2 borde: docks exactos es correcto', () => {
    expect(validarMovimiento(reponer({ vehiculoIds: ['B-001', 'B-002'], presentesDestino: 10 }))).toEqual({ ok: true });
  });

  it('[US-18] CA4 sin ningún vehículo: VEHICULOS_INSUFICIENTES', () => {
    expect(validarMovimiento(reponer({ vehiculoIds: [] }))).toEqual({ ok: false, code: 'VEHICULOS_INSUFICIENTES' });
  });

  it('[US-18] CA5 un vehículo que no está en el origen: VEHICULO_NO_DISPONIBLE', () => {
    const r = validarMovimiento(reponer({ vehiculoIds: ['B-020'], vehiculos: [veh('B-020', 'ST-03')] }));
    expect(r).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
  });

  it('[US-18] CA6 un vehículo no DISPONIBLE o inexistente: VEHICULO_NO_DISPONIBLE', () => {
    expect(
      validarMovimiento(reponer({ otraEstacionId: 'ST-08', vehiculoIds: ['B-060'], vehiculos: [veh('B-060', 'ST-08', 'AVERIADO')] })),
    ).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
    expect(validarMovimiento(reponer({ vehiculoIds: ['B-999'], vehiculos: [] }))).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
  });

  it('[US-18] CA7 reponer con más vehículos que la cantidad es válido (la cantidad no se mira)', () => {
    expect(validarMovimiento(reponer({ vehiculoIds: ['B-001', 'B-002', 'B-003', 'B-004', 'B-005'] }))).toEqual({ ok: true });
  });

  it('[US-18] CA8 ids repetidos: PETICION_INVALIDA', () => {
    expect(validarMovimiento(reponer({ vehiculoIds: ['B-001', 'B-001'] }))).toEqual({ ok: false, code: 'PETICION_INVALIDA' });
  });

  it('[US-18] CA9 el origen es la estación de la tarea: PETICION_INVALIDA', () => {
    const r = validarMovimiento(reponer({ otraEstacionId: 'ST-07', vehiculoIds: ['B-051'], vehiculos: [veh('B-051', 'ST-07')] }));
    expect(r).toEqual({ ok: false, code: 'PETICION_INVALIDA' });
  });

  it('[US-19] CA1 retirar a un destino con sitio es correcto', () => {
    expect(validarMovimiento(retirar())).toEqual({ ok: true });
  });

  it('[US-19] CA2 el destino no tiene docks para todos: ESTACION_LLENA', () => {
    expect(validarMovimiento(retirar({ presentesDestino: 11 }))).toEqual({ ok: false, code: 'ESTACION_LLENA' });
    expect(validarMovimiento(retirar({ presentesDestino: 9 }))).toEqual({ ok: true });
  });

  it('[US-19] CA6 el destino es la estación de la tarea: PETICION_INVALIDA', () => {
    expect(validarMovimiento(retirar({ otraEstacionId: 'ST-02', vehiculoIds: ['B-001'] }))).toEqual({
      ok: false,
      code: 'PETICION_INVALIDA',
    });
  });

  it('[US-19] CA7 un destino inactivo o inexistente: ESTACION_NO_OPERATIVA', () => {
    expect(validarMovimiento(retirar({ destino: { capacidad: 12, activa: false } }))).toEqual({ ok: false, code: 'ESTACION_NO_OPERATIVA' });
    expect(validarMovimiento(retirar({ destino: undefined }))).toEqual({ ok: false, code: 'ESTACION_NO_OPERATIVA' });
  });

  it('[US-19] CA4 en RETIRAR los vehículos deben estar en la estación de la tarea', () => {
    expect(validarMovimiento(retirar({ vehiculoIds: ['B-019'], vehiculos: [veh('B-019', 'ST-03')] }))).toEqual({
      ok: false,
      code: 'VEHICULO_NO_DISPONIBLE',
    });
  });

  it('[US-20] CA4 y CA5 recargar solo un patinete DISPONIBLE en estación', () => {
    expect(validarRecarga({ tipo: 'PATINETE', estado: 'DISPONIBLE', estacionId: 'ST-02' })).toEqual({ ok: true });
    expect(validarRecarga({ tipo: 'PATINETE', estado: 'EN_USO', estacionId: null })).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
    expect(validarRecarga(undefined)).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
  });
});

import { describe, expect, it } from 'vitest';
import {
  estadoAlDevolver,
  gravedadDeTipo,
  siguienteIdIncidencia,
  sinCobroPorAveria,
  validarDescripcion,
  validarReporte,
  type EntradaReporte,
} from '../src/domain/incidencias.js';
import { calcularTarifa } from '../src/domain/tarifas.js';

const base = (cuerpo: unknown, extra: Partial<EntradaReporte> = {}): EntradaReporte => ({
  cuerpo,
  vehiculoTipo: 'BICI',
  duplicada: false,
  reportadasHoy: 0,
  ...extra,
});
const cuerpo = (tipo: unknown, descripcion: unknown) => ({ tipo, descripcion });
const rechazo = (e: EntradaReporte) => {
  const r = validarReporte(e);
  return r.ok ? 'OK' : r.code;
};

describe('validarReporte', () => {
  it('[US-40] CA1 BATERIA en bici es TIPO_NO_APLICABLE', () => {
    expect(rechazo(base(cuerpo('BATERIA', 'Indicador sin carga')))).toBe('TIPO_NO_APLICABLE');
  });

  it('[US-40] CA2 BATERIA en patinete se admite', () => {
    expect(rechazo(base(cuerpo('BATERIA', 'La batería se agota rápido'), { vehiculoTipo: 'PATINETE' }))).toBe('OK');
  });

  it('[US-40] CA3 la gravedad se deriva del tipo', () => {
    expect(gravedadDeTipo('FRENOS')).toBe('GRAVE');
    expect(gravedadDeTipo('PINCHAZO')).toBe('GRAVE');
    expect(gravedadDeTipo('LUCES')).toBe('LEVE');
    expect(gravedadDeTipo('CADENA')).toBe('LEVE');
    expect(gravedadDeTipo('OTRO')).toBe('LEVE');
    expect(gravedadDeTipo('BATERIA')).toBe('LEVE');
    const r = validarReporte(base(cuerpo('FRENOS', '  Descripción válida  ')));
    expect(r).toEqual({ ok: true, tipo: 'FRENOS', gravedad: 'GRAVE', descripcion: 'Descripción válida' });
  });

  it('[US-40] CA8 tipo inválido, ausente o cuerpo no objeto es PETICION_INVALIDA', () => {
    expect(rechazo(base(cuerpo('ROTO', 'Luz trasera no enciende')))).toBe('PETICION_INVALIDA');
    expect(rechazo(base({ descripcion: 'Luz trasera no enciende' }))).toBe('PETICION_INVALIDA');
    expect(rechazo(base(undefined))).toBe('PETICION_INVALIDA');
    expect(rechazo(base([]))).toBe('PETICION_INVALIDA');
    expect(rechazo(base('texto'))).toBe('PETICION_INVALIDA');
  });

  it('[US-40] CA10 descripción inválida antes que tipo no aplicable', () => {
    expect(rechazo(base(cuerpo('BATERIA', 'mal')))).toBe('DESCRIPCION_INVALIDA');
  });

  it('[US-41] CA1 descripción corta', () => {
    expect(rechazo(base(cuerpo('OTRO', 'mal')))).toBe('DESCRIPCION_INVALIDA');
  });
  it('[US-41] CA2 cuatro caracteres no bastan', () => {
    expect(validarDescripcion('Rota')).toBeUndefined();
  });
  it('[US-41] CA3 cinco caracteres es el mínimo', () => {
    expect(validarDescripcion('Ruido')).toBe('Ruido');
  });
  it('[US-41] CA4 doscientos caracteres es el máximo', () => {
    expect(validarDescripcion('a'.repeat(200))).toBeDefined();
  });
  it('[US-41] CA5 doscientos un caracteres no se admite', () => {
    expect(validarDescripcion('a'.repeat(201))).toBeUndefined();
  });
  it('[US-41] CA6 sin descripción o no textual', () => {
    expect(rechazo(base({ tipo: 'OTRO' }))).toBe('DESCRIPCION_INVALIDA');
    expect(rechazo(base(cuerpo('OTRO', 12345)))).toBe('DESCRIPCION_INVALIDA');
  });
  it('[US-41] CA7 solo espacios', () => {
    expect(validarDescripcion('     ')).toBeUndefined();
  });
  it('[US-41] un emoji cuenta como un carácter', () => {
    expect(validarDescripcion('😀'.repeat(5))).toBeDefined();
    expect(validarDescripcion('😀'.repeat(4))).toBeUndefined();
  });

  const ok = cuerpo('LUCES', 'Luz trasera no enciende');
  it('[US-44] CA1 duplicada', () => {
    expect(rechazo(base(ok, { duplicada: true }))).toBe('INCIDENCIA_DUPLICADA');
  });
  it('[US-44] CA2 a CA4, CA6 sin duplicada (otro vehículo, tipo, usuario o resuelta) se admite', () => {
    expect(rechazo(base(ok, { duplicada: false }))).toBe('OK');
  });
  it('[US-44] CA5 una incidencia en reparación sigue siendo duplicada', () => {
    expect(rechazo(base(ok, { duplicada: true, reportadasHoy: 1 }))).toBe('INCIDENCIA_DUPLICADA');
  });

  it('[US-45] CA1 la quinta incidencia del día se admite', () => {
    expect(rechazo(base(ok, { reportadasHoy: 4 }))).toBe('OK');
  });
  it('[US-45] CA2 la sexta se rechaza', () => {
    expect(rechazo(base(ok, { reportadasHoy: 5 }))).toBe('LIMITE_INCIDENCIAS');
  });
  it('[US-45] CA3 al día siguiente (0 reportadas hoy) se admite', () => {
    expect(rechazo(base(ok, { reportadasHoy: 0 }))).toBe('OK');
  });
  it('[US-45] CA4 y CA6 con menos de 5 se admite', () => {
    expect(rechazo(base(ok, { reportadasHoy: 4 }))).toBe('OK');
  });
  it('[US-45] CA5 cuentan también las resueltas (entran en reportadasHoy)', () => {
    expect(rechazo(base(ok, { reportadasHoy: 5 }))).toBe('LIMITE_INCIDENCIAS');
  });
  it('[US-45] CA7 duplicada y límite a la vez: primero la duplicada', () => {
    expect(rechazo(base(ok, { duplicada: true, reportadasHoy: 5 }))).toBe('INCIDENCIA_DUPLICADA');
  });
});

describe('siguienteIdIncidencia', () => {
  it('[US-40] genera INC-NNNN siguiente al máximo', () => {
    expect(siguienteIdIncidencia([])).toBe('INC-0001');
    expect(siguienteIdIncidencia(['INC-0001', 'INC-0009'])).toBe('INC-0010');
  });
});

describe('devolución con avería grave', () => {
  const prestamo = { usuarioId: 'u1', vehiculoId: 'B-006', inicio: '2026-12-01T08:10:00.000Z' };
  const grave = { usuarioId: 'u1', vehiculoId: 'B-006', gravedad: 'GRAVE' as const, creadaEn: '2026-12-01T08:15:00.000Z' };

  it('[US-43] CA1 estado AVERIADO si hay una grave sin resolver', () => {
    expect(estadoAlDevolver([{ gravedad: 'GRAVE', estado: 'ABIERTA' }])).toBe('AVERIADO');
    expect(estadoAlDevolver([{ gravedad: 'GRAVE', estado: 'EN_REPARACION' }])).toBe('AVERIADO');
  });
  it('[US-43] CA4 una leve no averia', () => {
    expect(estadoAlDevolver([{ gravedad: 'LEVE', estado: 'ABIERTA' }])).toBe('DISPONIBLE');
  });
  it('[US-43] CA9 una grave resuelta no averia', () => {
    expect(estadoAlDevolver([{ gravedad: 'GRAVE', estado: 'RESUELTA' }])).toBe('DISPONIBLE');
    expect(estadoAlDevolver([])).toBe('DISPONIBLE');
  });
  it('[US-43] CA1 sin cobro si el titular reportó una grave en marcha', () => {
    expect(sinCobroPorAveria(prestamo, [grave])).toBe(true);
    expect(sinCobroPorAveria(prestamo, [{ ...grave, creadaEn: prestamo.inicio }])).toBe(true);
  });
  it('[US-43] CA4 una leve no exime', () => {
    expect(sinCobroPorAveria(prestamo, [{ ...grave, gravedad: 'LEVE' }])).toBe(false);
  });
  it('[US-43] CA5 una grave de otro usuario no exime', () => {
    expect(sinCobroPorAveria(prestamo, [{ ...grave, usuarioId: 'u2' }])).toBe(false);
  });
  it('[US-43] CA8 una grave sobre otro vehículo no exime', () => {
    expect(sinCobroPorAveria(prestamo, [{ ...grave, vehiculoId: 'B-007' }])).toBe(false);
  });
  it('[US-43] una grave anterior al inicio no exime', () => {
    expect(sinCobroPorAveria(prestamo, [{ ...grave, creadaEn: '2026-12-01T08:09:59.000Z' }])).toBe(false);
  });
  it('[US-43] CA3 sinCobro fuerza 0 y deja excedido como estaba', () => {
    const e = { tipo: 'BICI' as const, minutos: 260, excedido: true, inicio: new Date('2026-12-01T08:10:00Z'), bonos: [], yaPagadoHoyCent: 0 };
    expect(calcularTarifa(e).totalCent).toBeGreaterThan(0);
    expect(calcularTarifa({ ...e, sinCobro: true })).toEqual({ importeCent: 0, recargoCent: 0, totalCent: 0, bonoAplicado: null });
  });
});

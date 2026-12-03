import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';
import { listarTareas } from '../src/repositorio.js';

let db: Database.Database;
// Martes 1-dic-2026 09:00 Madrid (CET) = 08:00Z.
const AHORA = new Date('2026-12-01T08:00:00.000Z');

let n = 0;
const insertar = (o: { tipo?: string; estacion?: string; estado?: string; asignada?: string | null; vehiculo?: string | null } = {}) => {
  n++;
  const id = `TA-${String(n).padStart(4, '0')}`;
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, ?, ?, ?, 4, 'ALTA', ?, ?, ?, NULL)`,
  ).run(id, o.tipo ?? 'REPONER', o.estacion ?? 'ST-07', o.vehiculo ?? null, o.estado ?? 'ASIGNADA', o.asignada === undefined ? 'u4' : o.asignada, AHORA.toISOString());
  return id;
};
const completar = (id: string, cuerpo?: unknown, usuario?: string) => {
  const r = request(createApp(db, { ahora: () => AHORA })).post(`/api/tareas/${id}/completar`);
  if (usuario) r.set('X-Usuario-Id', usuario);
  return cuerpo === undefined ? r : r.send(cuerpo as object);
};
const tareaDe = (id: string) => listarTareas(db).find((t) => t.id === id)!;
const veh = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacionId FROM vehiculo WHERE id = ?').get(id) as { estado: string; estacionId: string | null };
const mover = (ids: string[], estacion: string) => {
  for (const i of ids) db.prepare('UPDATE vehiculo SET estacion_id = ? WHERE id = ?').run(estacion, i);
};
const presentes = (est: string) =>
  (db.prepare("SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = ? AND estado IN ('DISPONIBLE','RESERVADO','AVERIADO')").get(est) as { n: number }).n;
const bicis = ['B-001', 'B-002', 'B-003', 'B-004'];

beforeEach(() => {
  n = 0;
  db = new Database(':memory:');
  sembrar(db);
});

/** Estado de [US-18] CA1: B-053, B-054, B-055 y P-018 EN_USO (ST-07 con 2 vehículos). */
const dadoCA1 = () => {
  for (const i of ['B-053', 'B-054', 'B-055', 'P-018']) {
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = ?").run(i);
  }
};

describe('POST /api/tareas/:id/completar · REPONER', () => {
  it('[US-18] CA1 reponer ST-07 con 4 bicis de ST-01', async () => {
    dadoCA1();
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: bicis }, 'u4');
    expect(res.status).toBe(200);
    expect(tareaDe(id).estado).toBe('HECHA');
    for (const b of bicis) expect(veh(b)).toEqual({ estado: 'DISPONIBLE', estacionId: 'ST-07' });
    expect(presentes('ST-07')).toBe(6);
    const bicisSt01 = db.prepare("SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = 'ST-01' AND tipo = 'BICI'").get() as { n: number };
    expect(bicisSt01.n).toBe(6);
  });

  it('[US-18] CA2 la estación de destino no tiene docks para todos', async () => {
    mover(['B-001', 'B-002', 'B-003', 'B-004', 'B-005'], 'ST-07');
    expect(presentes('ST-07')).toBe(11);
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: ['B-006', 'B-007'] }, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_LLENA');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
    expect(veh('B-006').estacionId).toBe('ST-01');
    expect(veh('B-007').estacionId).toBe('ST-01');
  });

  it('[US-18] CA2 borde: con docks exactos se completa', async () => {
    mover(['B-001', 'B-002', 'B-003', 'B-004', 'B-005'], 'ST-07');
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: ['B-006'] }, 'u4');
    expect(res.status).toBe(200);
    expect(presentes('ST-07')).toBe(12);
  });

  it('[US-18] CA3 reponer con 2 vehículos aunque la cantidad sea 4', async () => {
    dadoCA1();
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: ['B-001', 'B-002'] }, 'u4');
    expect(res.status).toBe(200);
    expect(tareaDe(id).estado).toBe('HECHA');
    expect(presentes('ST-07')).toBe(4);
  });

  it('[US-18] CA4 sin ningún vehículo', async () => {
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: [] }, 'u4');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('VEHICULOS_INSUFICIENTES');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
  });

  it('[US-18] CA5 un vehículo que no está en la estación de origen', async () => {
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: ['B-020'] }, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(veh('B-020').estacionId).toBe('ST-03');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
  });

  it('[US-18] CA6 un vehículo que no está DISPONIBLE', async () => {
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-08', vehiculoIds: ['B-060'] }, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(veh('B-060')).toEqual({ estado: 'AVERIADO', estacionId: 'ST-08' });
  });

  it('[US-18] CA7 reponer con más vehículos que la cantidad', async () => {
    dadoCA1();
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: [...bicis, 'B-005'] }, 'u4');
    expect(res.status).toBe(200);
    expect(tareaDe(id).estado).toBe('HECHA');
    expect(presentes('ST-07')).toBe(7);
  });

  it('[US-18] CA8 ids de vehículo repetidos', async () => {
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: ['B-001', 'B-001'] }, 'u4');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
    expect(veh('B-001').estacionId).toBe('ST-01');
  });

  it('[US-18] CA9 el origen es la misma estación de la tarea', async () => {
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-07', vehiculoIds: ['B-051'] }, 'u4');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
    expect(veh('B-051').estacionId).toBe('ST-07');
  });

  it('[US-18] CA10 completar una tarea que no está ASIGNADA', async () => {
    const id = insertar({ estado: 'PENDIENTE', asignada: null });
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: ['B-001'] }, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('TAREA_NO_ASIGNADA');
    expect(tareaDe(id).estado).toBe('PENDIENTE');
    expect(veh('B-001').estacionId).toBe('ST-01');
  });

  it('[US-18] CA11 otro operario no puede completar una tarea ajena', async () => {
    db.prepare("INSERT INTO usuario (id, nombre, rol) VALUES ('u9', 'Segundo Operario', 'OPERARIO')").run();
    const id = insertar({ asignada: 'u9' });
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: ['B-001'] }, 'u4');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('NO_ES_TITULAR');
    expect(tareaDe(id)).toMatchObject({ estado: 'ASIGNADA', asignadaA: 'u9' });
    expect(veh('B-001').estacionId).toBe('ST-01');
  });

  it('[US-18] CA12 un USUARIO no puede completar tareas', async () => {
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: ['B-001'] }, 'u1');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(tareaDe(id)).toMatchObject({ estado: 'ASIGNADA', asignadaA: 'u4' });
  });

  it('[US-18] CA13 una tarea que no existe', async () => {
    const res = await completar('TA-9999', { origenId: 'ST-01', vehiculoIds: ['B-001'] }, 'u4');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('TAREA_NO_ENCONTRADA');
  });

  it('[US-18] CA14 cuerpo sin vehiculoIds', async () => {
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01' }, 'u4');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
  });

  it('[US-18] CA15 la tarea hecha guarda cuándo se hizo', async () => {
    dadoCA1();
    const id = insertar();
    const res = await completar(id, { origenId: 'ST-01', vehiculoIds: bicis }, 'u4');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, estado: 'HECHA', hechaEn: AHORA.toISOString() });
    expect(tareaDe(id).hechaEn).toBe(AHORA.toISOString());
  });
});

/** Estado de [US-19] CA1: ST-02 con 13 vehículos presentes (suma B-001 y B-002). */
const dadoRetirar = () => {
  mover(['B-001', 'B-002'], 'ST-02');
  return insertar({ tipo: 'RETIRAR', estacion: 'ST-02' });
};

describe('POST /api/tareas/:id/completar · RETIRAR', () => {
  it('[US-19] CA1 retirar 3 vehículos de ST-02 hacia ST-05', async () => {
    const id = dadoRetirar();
    expect(presentes('ST-02')).toBe(13);
    const ant05 = presentes('ST-05');
    const res = await completar(id, { destinoId: 'ST-05', vehiculoIds: ['B-001', 'B-002', 'B-011'] }, 'u4');
    expect(res.status).toBe(200);
    expect(tareaDe(id).estado).toBe('HECHA');
    for (const b of ['B-001', 'B-002', 'B-011']) expect(veh(b)).toEqual({ estado: 'DISPONIBLE', estacionId: 'ST-05' });
    expect(presentes('ST-02')).toBe(10);
    expect(presentes('ST-05')).toBe(ant05 + 3);
    expect(presentes('ST-05')).toBe(11);
  });

  it('[US-19] CA2 la estación de destino no tiene docks para todos', async () => {
    const id = dadoRetirar();
    mover(['B-003', 'B-004'], 'ST-04');
    expect(presentes('ST-04')).toBe(11);
    const res = await completar(id, { destinoId: 'ST-04', vehiculoIds: ['B-001', 'B-002', 'B-011'] }, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_LLENA');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
    for (const b of ['B-001', 'B-002', 'B-011']) expect(veh(b).estacionId).toBe('ST-02');
  });

  it('[US-19] CA3 sin ningún vehículo', async () => {
    const id = dadoRetirar();
    const res = await completar(id, { destinoId: 'ST-05', vehiculoIds: [] }, 'u4');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('VEHICULOS_INSUFICIENTES');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
  });

  it('[US-19] CA4 un vehículo que no está en la estación de la tarea', async () => {
    const id = dadoRetirar();
    const res = await completar(id, { destinoId: 'ST-05', vehiculoIds: ['B-019'] }, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(veh('B-019').estacionId).toBe('ST-03');
  });

  it('[US-19] CA5 ids de vehículo repetidos', async () => {
    const id = dadoRetirar();
    const res = await completar(id, { destinoId: 'ST-05', vehiculoIds: ['B-001', 'B-001'] }, 'u4');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
    expect(veh('B-001').estacionId).toBe('ST-02');
  });

  it('[US-19] CA6 el destino es la misma estación de la tarea', async () => {
    const id = dadoRetirar();
    const res = await completar(id, { destinoId: 'ST-02', vehiculoIds: ['B-001'] }, 'u4');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
    expect(veh('B-001').estacionId).toBe('ST-02');
  });

  it('[US-19] CA7 un destino no operativo', async () => {
    const id = dadoRetirar();
    const res = await completar(id, { destinoId: 'ST-09', vehiculoIds: ['B-001'] }, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_NO_OPERATIVA');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
    expect(veh('B-001').estacionId).toBe('ST-02');
  });
});

import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';
import { listarTareas } from '../src/repositorio.js';

let db: Database.Database;
// Martes 1-dic-2026 10:10 Madrid (CET) = 09:10Z.
const AHORA = new Date('2026-12-01T09:10:00.000Z');
let app: ReturnType<typeof createApp>;

const insertar = (tipo: 'RECOGER' | 'RECARGAR', vehiculo: string, estacion: string | null = null) => {
  const id = tipo === 'RECOGER' ? 'TA-0001' : 'TA-0002';
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, ?, ?, ?, NULL, 'BAJA', 'ASIGNADA', 'u4', ?, NULL)`,
  ).run(id, tipo, estacion, vehiculo, AHORA.toISOString());
  return id;
};
const completar = (id: string, cuerpo?: unknown, usuario = 'u4') => {
  const r = request(app).post(`/api/tareas/${id}/completar`).set('X-Usuario-Id', usuario);
  return cuerpo === undefined ? r : r.send(cuerpo as object);
};
const tareaDe = (id: string) => listarTareas(db).find((t) => t.id === id)!;
const fila = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacionId, zona_id AS zonaId, bateria FROM vehiculo WHERE id = ?').get(id);
const fuera = { estado: 'FUERA_DE_ESTACION', estacionId: null, zonaId: 'Z-01', bateria: 17 };

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  app = createApp(db, { ahora: () => AHORA });
});

const p017Fuera = () =>
  db
    .prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01', bateria = 17 WHERE id = 'P-017'")
    .run();
const p017EnSt02 = () =>
  db.prepare("UPDATE vehiculo SET estado = 'DISPONIBLE', estacion_id = 'ST-02', zona_id = NULL, bateria = 17 WHERE id = 'P-017'").run();

describe('POST /api/tareas/:id/completar · RECOGER y RECARGAR', () => {
  it('[US-20] CA1 hilo de P-017, paso 2: recoger hacia ST-02', async () => {
    p017Fuera();
    const id = insertar('RECOGER', 'P-017');
    const res = await completar(id, { estacionId: 'ST-02' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ estado: 'HECHA', hechaEn: AHORA.toISOString() });
    expect(tareaDe(id).estado).toBe('HECHA');
    expect(fila('P-017')).toEqual({ estado: 'DISPONIBLE', estacionId: 'ST-02', zonaId: null, bateria: 17 });
    const ficha = await request(app).get('/api/estaciones/ST-02');
    const p = ficha.body.vehiculos.find((v: { id: string }) => v.id === 'P-017');
    expect(p).toMatchObject({ estado: 'DISPONIBLE', bateria: 17, reservable: false, marca: 'batería baja' });
  });

  it('[US-20] CA2 recoger hacia una estación llena', async () => {
    p017Fuera();
    for (const b of ['B-001', 'B-002', 'B-003', 'B-004', 'B-005', 'B-006']) {
      db.prepare("UPDATE vehiculo SET estacion_id = 'ST-07' WHERE id = ?").run(b);
    }
    const id = insertar('RECOGER', 'P-017');
    const res = await completar(id, { estacionId: 'ST-07' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_LLENA');
    expect(fila('P-017')).toEqual(fuera);
    expect(tareaDe(id).estado).toBe('ASIGNADA');
  });

  it('[US-20] CA3 recoger hacia una estación no operativa', async () => {
    p017Fuera();
    const id = insertar('RECOGER', 'P-017');
    const res = await completar(id, { estacionId: 'ST-09' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_NO_OPERATIVA');
    expect(fila('P-017')).toEqual(fuera);
    expect(tareaDe(id).estado).toBe('ASIGNADA');
  });

  it('[US-20] CA4 hilo de P-017, paso 4: recargar al 100 %', async () => {
    p017EnSt02();
    const id = insertar('RECARGAR', 'P-017', 'ST-02');
    const res = await completar(id);
    expect(res.status).toBe(200);
    expect(tareaDe(id).estado).toBe('HECHA');
    expect(fila('P-017')).toMatchObject({ estado: 'DISPONIBLE', estacionId: 'ST-02', bateria: 100 });
    const ficha = await request(app).get('/api/estaciones/ST-02');
    const p = ficha.body.vehiculos.find((v: { id: string }) => v.id === 'P-017');
    expect(p).toMatchObject({ bateria: 100, reservable: true, marca: null });
  });

  it('[US-20] CA5 recargar un patinete que ya no está DISPONIBLE en estación', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL, bateria = 10 WHERE id = 'P-019'").run();
    const id = insertar('RECARGAR', 'P-019');
    const res = await completar(id);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
    expect(fila('P-019')).toMatchObject({ bateria: 10 });
  });

  it('[US-20] CA6 recoger un vehículo que ya no está FUERA_DE_ESTACION', async () => {
    p017EnSt02();
    const id = insertar('RECOGER', 'P-017');
    const res = await completar(id, { estacionId: 'ST-02' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
  });

  it('[US-20] CA7 recoger sin indicar la estación', async () => {
    p017Fuera();
    const id = insertar('RECOGER', 'P-017');
    const res = await completar(id, {});
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(tareaDe(id).estado).toBe('ASIGNADA');
    expect(fila('P-017')).toEqual(fuera);
    const sinCuerpo = await completar(id);
    expect(sinCuerpo.body.code).toBe('PETICION_INVALIDA');
  });
});

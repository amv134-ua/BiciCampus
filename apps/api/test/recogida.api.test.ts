import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 09:50 Madrid (CET) = 08:50Z.
const AHORA = new Date('2026-12-01T08:50:00.000Z');

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  app = createApp(db, { ahora: () => AHORA });
  db.prepare(
    "UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01', bateria = 17 WHERE id = 'P-017'",
  ).run();
});

const fila = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacionId, zona_id AS zonaId, bateria FROM vehiculo WHERE id = ?').get(id);
const recoger = (id: string, cuerpo: unknown, usuario?: string) => {
  const r = request(app).post(`/api/vehiculos/${id}/recoger`);
  if (usuario) r.set('X-Usuario-Id', usuario);
  return r.send(cuerpo as object);
};
const fuera = { estado: 'FUERA_DE_ESTACION', estacionId: null, zonaId: 'Z-01', bateria: 17 };

describe('POST /api/vehiculos/:id/recoger', () => {
  it('[US-9] CA1 u4 recoge P-017 hacia ST-02', async () => {
    const res = await recoger('P-017', { estacionId: 'ST-02' }, 'u4');
    expect(res.status).toBe(200);
    expect(fila('P-017')).toEqual({ estado: 'DISPONIBLE', estacionId: 'ST-02', zonaId: null, bateria: 17 });
    const cat = await request(app).get('/api/estaciones/ST-02');
    const p = cat.body.vehiculos.find((v: { id: string }) => v.id === 'P-017');
    expect(p).toMatchObject({ estado: 'DISPONIBLE', reservable: false, marca: 'batería baja' });
  });

  it('[US-9] CA2 u1 no puede recoger (ROL_NO_AUTORIZADO)', async () => {
    const res = await recoger('P-017', { estacionId: 'ST-02' }, 'u1');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(fila('P-017')).toEqual(fuera);
    expect((await recoger('P-017', { estacionId: 'ST-02' })).body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-9] CA3 estación llena (ESTACION_LLENA)', async () => {
    const otros = db
      .prepare("SELECT id FROM vehiculo WHERE estado = 'DISPONIBLE' AND estacion_id != 'ST-07' LIMIT 6")
      .all() as { id: string }[];
    for (const o of otros) db.prepare("UPDATE vehiculo SET estacion_id = 'ST-07' WHERE id = ?").run(o.id);
    const res = await recoger('P-017', { estacionId: 'ST-07' }, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_LLENA');
    expect(fila('P-017')).toEqual(fuera);
  });

  it('[US-9] CA4 estación no operativa (ESTACION_NO_OPERATIVA)', async () => {
    const res = await recoger('P-017', { estacionId: 'ST-09' }, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_NO_OPERATIVA');
    expect(fila('P-017')).toEqual(fuera);
  });

  it('[US-9] CA5 vehículo no fuera de estación (VEHICULO_NO_DISPONIBLE)', async () => {
    const antes = fila('B-001');
    const res = await recoger('B-001', { estacionId: 'ST-02' }, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(fila('B-001')).toEqual(antes);
    expect(antes).toMatchObject({ estado: 'DISPONIBLE', estacionId: 'ST-01' });
  });

  it('[US-9] CA5 vehículo inexistente y petición inválida', async () => {
    const no = await recoger('B-999', { estacionId: 'ST-02' }, 'u4');
    expect(no.status).toBe(404);
    expect(no.body.code).toBe('VEHICULO_NO_ENCONTRADO');
    const mal = await recoger('P-017', {}, 'u4');
    expect(mal.status).toBe(422);
    expect(mal.body.code).toBe('PETICION_INVALIDA');
    expect(fila('P-017')).toEqual(fuera);
  });

  it('[US-9] orden: el rol se valida antes que el vehículo', async () => {
    const res = await recoger('B-001', { estacionId: 'ST-09' }, 'u1');
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-9] orden: el estado del vehículo se valida antes que la estación', async () => {
    const res = await recoger('B-001', { estacionId: 'ST-09' }, 'u4');
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });
});

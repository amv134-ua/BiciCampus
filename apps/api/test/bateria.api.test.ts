import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 (CET, UTC+1): 09:10 Madrid = 08:10Z.
const hora = (t: string) => new Date(`2026-12-01T${t}Z`);

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  app = createApp(db, { ahora: () => ahora });
});

const bateria = (id: string) =>
  (db.prepare('SELECT bateria FROM vehiculo WHERE id = ?').get(id) as { bateria: number | null }).bateria;

async function viaje(vehiculo: string, desde: string, hasta: string, estacionId: string) {
  ahora = hora(desde);
  const d = await request(app).post(`/api/vehiculos/${vehiculo}/desbloquear`).set('X-Usuario-Id', 'u1');
  expect(d.status).toBe(201);
  ahora = hora(hasta);
  const r = await request(app)
    .post(`/api/prestamos/${d.body.id}/devolver`)
    .set('X-Usuario-Id', 'u1')
    .send({ estacionId });
  expect(r.status).toBe(200);
}

describe('batería al devolver', () => {
  it('[US-29] CA1 patinete usado 10 minutos baja a 17 %', async () => {
    await viaje('P-017', '08:40:00.000', '08:50:00.000', 'ST-06');
    expect(bateria('P-017')).toBe(17);
  });

  it('[US-29] CA2 la batería no baja de 0', async () => {
    await viaje('P-017', '08:10:00.000', '09:13:00.000', 'ST-06');
    expect(bateria('P-017')).toBe(0);
  });

  it('[US-29] CA3 se descuenta la parte entera de minutos / 3', async () => {
    await viaje('P-001', '08:10:00.000', '08:21:00.000', 'ST-01');
    expect(bateria('P-001')).toBe(97);
  });

  it('[US-29] CA4 una bici no cambia', async () => {
    await viaje('B-001', '08:10:00.000', '08:50:00.000', 'ST-01');
    expect(bateria('B-001')).toBeNull();
  });
});

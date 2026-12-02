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
  ahora = hora('08:10:00.000');
  app = createApp(db, { ahora: () => ahora });
});

const vehiculo = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacionId FROM vehiculo WHERE id = ?').get(id) as {
    estado: string;
    estacionId: string | null;
  };
const desbloquear = async (id: string) =>
  (await request(app).post(`/api/vehiculos/${id}/desbloquear`).set('X-Usuario-Id', 'u1')).body.id as string;
const devolver = (pid: string, cuerpo: object, usuario?: string) => {
  const r = request(app).post(`/api/prestamos/${pid}/devolver`);
  if (usuario) r.set('X-Usuario-Id', usuario);
  return r.send(cuerpo);
};

describe('POST /api/prestamos/:id/devolver', () => {
  it('[US-27] CA1 devuelve B-001 en ST-05', async () => {
    const pid = await desbloquear('B-001');
    ahora = hora('08:50:00.000');
    const res = await devolver(pid, { estacionId: 'ST-05' }, 'u1');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      estado: 'FINALIZADO',
      minutos: 40,
      estacionOrigenId: 'ST-01',
      estacionDestinoId: 'ST-05',
      zonaDestinoId: null,
      fin: '2026-12-01T08:50:00.000Z',
    });
    expect(vehiculo('B-001')).toEqual({ estado: 'DISPONIBLE', estacionId: 'ST-05' });
  });

  it('[US-27] CA2 redondea los minutos hacia arriba', async () => {
    const pid = await desbloquear('B-001');
    ahora = hora('08:40:01.000');
    const res = await devolver(pid, { estacionId: 'ST-05' }, 'u1');
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('FINALIZADO');
    expect(res.body.minutos).toBe(31);
  });

  it('[US-27] CA3 se puede devolver pasadas las 22:00', async () => {
    ahora = hora('20:30:00.000');
    const pid = await desbloquear('B-001');
    ahora = hora('21:05:00.000');
    const res = await devolver(pid, { estacionId: 'ST-01' }, 'u1');
    expect(res.status).toBe(200);
    expect(vehiculo('B-001')).toEqual({ estado: 'DISPONIBLE', estacionId: 'ST-01' });
    expect(res.body).toMatchObject({ estado: 'FINALIZADO', minutos: 35 });
  });

  it('[US-27] préstamo inexistente responde 404 PRESTAMO_NO_ENCONTRADO', async () => {
    const res = await devolver('PR-9999', { estacionId: 'ST-05' }, 'u1');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('PRESTAMO_NO_ENCONTRADO');
  });

  it('[US-27] sin usuario identificado responde 422 ROL_NO_AUTORIZADO', async () => {
    const pid = await desbloquear('B-001');
    const res = await devolver(pid, { estacionId: 'ST-05' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    const p = db.prepare('SELECT estado FROM prestamo WHERE id = ?').get(pid) as { estado: string };
    expect(p.estado).toBe('EN_CURSO');
  });

  it('[US-27] cuerpo sin estación responde 422 PETICION_INVALIDA', async () => {
    const pid = await desbloquear('B-001');
    const res = await devolver(pid, {}, 'u1');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(vehiculo('B-001').estado).toBe('EN_USO');
  });
});

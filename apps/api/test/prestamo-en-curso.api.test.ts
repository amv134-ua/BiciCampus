import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

// Martes 1-dic-2026, 09:10 Europe/Madrid (CET, UTC+1).
const AHORA = new Date('2026-12-01T08:10:00.000Z');

let db: Database.Database;
let app: ReturnType<typeof createApp>;
let reloj: Date;

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  reloj = AHORA;
  app = createApp(db, { ahora: () => reloj });
});

const desbloquear = (id: string, usuario: string) =>
  request(app).post(`/api/vehiculos/${id}/desbloquear`).set('X-Usuario-Id', usuario);
const enCurso = (usuario?: string) => {
  const r = request(app).get('/api/prestamos/en-curso');
  return usuario ? r.set('X-Usuario-Id', usuario) : r;
};

describe('GET /api/prestamos/en-curso', () => {
  it('[US-23] CA7 devuelve el préstamo en curso del usuario', async () => {
    const d = await desbloquear('B-001', 'u1');
    const res = await enCurso('u1');
    expect(res.status).toBe(200);
    expect(res.body.prestamo).toEqual(d.body);
    expect(res.body.prestamo.codigo).toMatch(/^BC-[A-Z0-9]{4}$/);
    expect(res.body.prestamo).toMatchObject({
      estado: 'EN_CURSO',
      estacionOrigenId: 'ST-01',
      inicio: '2026-12-01T08:10:00.000Z',
      fin: null,
      excedido: false,
    });
  });

  it('[US-23] CA8 sin préstamo devuelve prestamo null', async () => {
    const res = await enCurso('u1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ prestamo: null });
  });

  it('[US-23] CA9 un préstamo finalizado ya no está en curso', async () => {
    const d = await desbloquear('B-001', 'u1');
    reloj = new Date('2026-12-01T08:50:00.000Z');
    const dev = await request(app)
      .post(`/api/prestamos/${d.body.id}/devolver`)
      .set('X-Usuario-Id', 'u1')
      .send({ estacionId: 'ST-05' });
    expect(dev.status).toBe(200);
    const res = await enCurso('u1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ prestamo: null });
  });

  it('[US-23] CA10 cada usuario ve solo su préstamo', async () => {
    await desbloquear('B-001', 'u1');
    const res = await enCurso('u2');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ prestamo: null });
  });

  it('[US-23] CA11 una reserva no es un préstamo en curso', async () => {
    const r = await request(app).post('/api/vehiculos/P-002/reservar').set('X-Usuario-Id', 'u1');
    expect(r.status).toBe(201);
    const res = await enCurso('u1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ prestamo: null });
  });

  it('[US-23] CA12 usuario no identificado devuelve 422 ROL_NO_AUTORIZADO', async () => {
    for (const res of [await enCurso(), await enCurso('u9')]) {
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
      expect(typeof res.body.message).toBe('string');
    }
  });
});

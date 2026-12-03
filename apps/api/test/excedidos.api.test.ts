import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 (CET, UTC+1): 09:10 Madrid = 08:10Z.
const hora = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(2026, 11, 1, h - 1, m));
};

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  ahora = hora('09:10');
  app = createApp(db, { ahora: () => ahora });
});

const desbloquear = async () =>
  (await request(app).post('/api/vehiculos/B-001/desbloquear').set('X-Usuario-Id', 'u1')).body.id as string;
const devolver = (pid: string) =>
  request(app).post(`/api/prestamos/${pid}/devolver`).set('X-Usuario-Id', 'u1').send({ estacionId: 'ST-05' });
const mantenimiento = () => request(app).post('/api/mantenimiento/ejecutar').set('X-Usuario-Id', 'u5');
const prestamo = (id: string) =>
  db.prepare('SELECT estado, excedido FROM prestamo WHERE id = ?').get(id) as { estado: string; excedido: number };

describe('Préstamos excedidos', () => {
  it('[US-30] CA1 devolver a las 13:30 deja FINALIZADO y excedido', async () => {
    const pid = await desbloquear();
    ahora = hora('13:30');
    const res = await devolver(pid);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ estado: 'FINALIZADO', excedido: true });
    expect(prestamo(pid)).toEqual({ estado: 'FINALIZADO', excedido: 1 });
  });

  it('[US-30] CA2 el mantenimiento marca el préstamo aunque siga en curso', async () => {
    const pid = await desbloquear();
    ahora = hora('13:30');
    const res = await mantenimiento();
    expect(res.status).toBe(200);
    expect(res.body.prestamosExcedidos).toBe(1);
    expect(prestamo(pid)).toEqual({ estado: 'EN_CURSO', excedido: 1 });
  });

  it('[US-30] CA3 devolver a las 13:10 (4 h exactas) no es excedido', async () => {
    const pid = await desbloquear();
    ahora = hora('13:10');
    const res = await devolver(pid);
    expect(res.body).toMatchObject({ estado: 'FINALIZADO', excedido: false });
    expect(prestamo(pid).excedido).toBe(0);
  });

  it('[US-30] CA4 devolver a las 13:11 es excedido', async () => {
    const pid = await desbloquear();
    ahora = hora('13:11');
    const res = await devolver(pid);
    expect(res.body).toMatchObject({ estado: 'FINALIZADO', excedido: true });
    expect(prestamo(pid).excedido).toBe(1);
  });

  it('[US-30] CA5 el mantenimiento a las 13:00 no marca el préstamo', async () => {
    const pid = await desbloquear();
    ahora = hora('13:00');
    const res = await mantenimiento();
    expect(res.body.prestamosExcedidos).toBe(0);
    expect(prestamo(pid)).toEqual({ estado: 'EN_CURSO', excedido: 0 });
  });

  it('[US-30] un segundo mantenimiento no cuenta dos veces el mismo préstamo', async () => {
    await desbloquear();
    ahora = hora('13:30');
    expect((await mantenimiento()).body.prestamosExcedidos).toBe(1);
    expect((await mantenimiento()).body.prestamosExcedidos).toBe(0);
  });
});

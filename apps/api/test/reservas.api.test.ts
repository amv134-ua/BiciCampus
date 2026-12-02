import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

// Martes 1-dic-2026, 09:10 Europe/Madrid (CET, UTC+1).
const AHORA = new Date('2026-12-01T08:10:00.000Z');

let db: Database.Database;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  app = createApp(db, { ahora: () => AHORA });
});

const estado = (id: string) => (db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(id) as { estado: string }).estado;
const nReservas = () => (db.prepare('SELECT COUNT(*) AS n FROM reserva').get() as { n: number }).n;
const reservar = (id: string, usuario?: string) => {
  const r = request(app).post(`/api/vehiculos/${id}/reservar`);
  return usuario ? r.set('X-Usuario-Id', usuario) : r;
};
const insertarReserva = (id: string, vehiculo: string, usuario: string, expira = '2026-12-01T08:20:00.000Z') => {
  db.prepare(
    `INSERT INTO reserva (id, vehiculo_id, usuario_id, creada_en, expira_en, estado)
     VALUES (?, ?, ?, '2026-12-01T08:10:00.000Z', ?, 'ACTIVA')`,
  ).run(id, vehiculo, usuario, expira);
  db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE id = ?").run(vehiculo);
};

describe('POST /api/vehiculos/:id/reservar', () => {
  it('[US-22] CA1 reserva un patinete durante 10 minutos', async () => {
    const res = await reservar('P-002', 'u1');
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: 'RES-0001',
      vehiculoId: 'P-002',
      usuarioId: 'u1',
      creadaEn: '2026-12-01T08:10:00.000Z',
      expiraEn: '2026-12-01T08:20:00.000Z',
      estado: 'ACTIVA',
    });
    expect(estado('P-002')).toBe('RESERVADO');
    const v = db.prepare("SELECT estacion_id AS e FROM vehiculo WHERE id = 'P-002'").get() as { e: string };
    expect(v.e).toBe('ST-01');
    expect(nReservas()).toBe(1);
  });

  it('[US-22] CA2 rechaza reservar con un préstamo en curso', async () => {
    db.prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, inicio, estado)
       VALUES ('PR-1', 'BC-7K3Q', 'B-001', 'u1', 'ST-01', '2026-12-01T08:00:00.000Z', 'EN_CURSO')`,
    ).run();
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO' WHERE id = 'B-001'").run();
    const res = await reservar('B-002', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_ACTIVO');
    expect(estado('B-002')).toBe('DISPONIBLE');
    expect(nReservas()).toBe(0);
  });

  it('[US-22] CA3 rechaza un vehículo reservado por otro usuario', async () => {
    insertarReserva('RES-0001', 'P-003', 'u1');
    const res = await reservar('P-003', 'u2');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estado('P-003')).toBe('RESERVADO');
    expect(db.prepare("SELECT usuario_id AS u FROM reserva WHERE vehiculo_id = 'P-003'").all()).toEqual([{ u: 'u1' }]);
  });

  it('[US-22] CA4 rechaza un vehículo averiado', async () => {
    const res = await reservar('B-060', 'u2');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estado('B-060')).toBe('AVERIADO');
  });

  it('[US-22] CA5 rechaza un patinete con batería insuficiente', async () => {
    const res = await reservar('P-018', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BATERIA_INSUFICIENTE');
    expect(estado('P-018')).toBe('DISPONIBLE');
    expect(nReservas()).toBe(0);
  });

  it('[US-22] CA6 rechaza reservar con una reserva activa', async () => {
    insertarReserva('RES-0001', 'P-002', 'u1');
    const res = await reservar('B-002', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_ACTIVO');
    expect(estado('B-002')).toBe('DISPONIBLE');
    expect(estado('P-002')).toBe('RESERVADO');
    expect(nReservas()).toBe(1);
  });

  it('una reserva ya expirada sin procesar no bloquea al usuario', async () => {
    insertarReserva('RES-0001', 'P-002', 'u1', '2026-12-01T08:10:00.000Z');
    const res = await reservar('B-002', 'u1');
    expect(res.status).toBe(201);
  });

  it('vehículo inexistente: 404 VEHICULO_NO_ENCONTRADO sin crear reserva', async () => {
    const res = await reservar('X-999', 'u1');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VEHICULO_NO_ENCONTRADO');
    expect(nReservas()).toBe(0);
  });

  it.each([undefined, 'u9'])('usuario no identificado (%s): 422 ROL_NO_AUTORIZADO sin cambios', async (u) => {
    const res = await reservar('B-003', u);
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(estado('B-003')).toBe('DISPONIBLE');
    expect(nReservas()).toBe(0);
  });
});

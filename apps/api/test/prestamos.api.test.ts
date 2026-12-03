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
// Cuenta los préstamos creados por el test, sin los excesos sembrados de u3 (PR-S…).
const nPrestamos = () => (db.prepare("SELECT COUNT(*) AS n FROM prestamo WHERE id NOT LIKE 'PR-S%'").get() as { n: number }).n;
const desbloquear = (id: string, usuario?: string) => {
  const r = request(app).post(`/api/vehiculos/${id}/desbloquear`);
  return usuario ? r.set('X-Usuario-Id', usuario) : r;
};
const instantanea = () => db.prepare('SELECT id, estado, estacion_id FROM vehiculo ORDER BY id').all();

describe('POST /api/vehiculos/:id/desbloquear', () => {
  it('[US-23] CA1 desbloquea B-001 y crea el préstamo en curso', async () => {
    const res = await desbloquear('B-001', 'u1');
    expect(res.status).toBe(201);
    expect(res.body.codigo).toMatch(/^BC-[A-Z0-9]{4}$/);
    expect(res.body).toEqual({
      id: 'PR-0001',
      codigo: res.body.codigo,
      vehiculoId: 'B-001',
      usuarioId: 'u1',
      estacionOrigenId: 'ST-01',
      estacionDestinoId: null,
      zonaDestinoId: null,
      inicio: '2026-12-01T08:10:00.000Z',
      fin: null,
      minutos: null,
      estado: 'EN_CURSO',
      excedido: false,
      importeCent: null,
      recargoCent: null,
      totalCent: null,
      bonoAplicado: null,
    });
    expect(estado('B-001')).toBe('EN_USO');
    const v = db.prepare("SELECT estacion_id AS e FROM vehiculo WHERE id = 'B-001'").get() as { e: string | null };
    expect(v.e).toBeNull();
    const p = db.prepare("SELECT estado, estacion_origen_id AS o, inicio FROM prestamo WHERE id = 'PR-0001'").get();
    expect(p).toEqual({ estado: 'EN_CURSO', o: 'ST-01', inicio: '2026-12-01T08:10:00.000Z' });
  });

  it('[US-23] CA1 dos préstamos tienen códigos distintos', async () => {
    const r1 = await desbloquear('B-001', 'u1');
    db.prepare("UPDATE prestamo SET estado = 'FINALIZADO' WHERE id = ?").run(r1.body.id);
    const r2 = await desbloquear('B-002', 'u2');
    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    expect(r1.body.codigo).toMatch(/^BC-[A-Z0-9]{4}$/);
    expect(r2.body.codigo).toMatch(/^BC-[A-Z0-9]{4}$/);
    expect(r1.body.codigo).not.toBe(r2.body.codigo);
  });

  it('[US-23] CA2 rechaza un patinete con batería insuficiente', async () => {
    const res = await desbloquear('P-018', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BATERIA_INSUFICIENTE');
    expect(estado('P-018')).toBe('DISPONIBLE');
    expect(nPrestamos()).toBe(0);
  });

  it('[US-23] CA3 desbloquea un patinete con batería justo en el límite', async () => {
    const res = await desbloquear('P-017', 'u1');
    expect(res.status).toBe(201);
    expect(estado('P-017')).toBe('EN_USO');
  });

  it('[US-23] CA4 rechaza un vehículo averiado', async () => {
    const res = await desbloquear('B-060', 'u2');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estado('B-060')).toBe('AVERIADO');
    expect(nPrestamos()).toBe(0);
  });

  it('[US-23] CA5 rechaza un vehículo reservado por otro usuario', async () => {
    db.prepare(
      `INSERT INTO reserva (id, vehiculo_id, usuario_id, creada_en, expira_en, estado)
       VALUES ('RES-0001', 'P-003', 'u1', '2026-12-01T08:10:00.000Z', '2026-12-01T08:20:00.000Z', 'ACTIVA')`,
    ).run();
    db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE id = 'P-003'").run();
    const res = await desbloquear('P-003', 'u2');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estado('P-003')).toBe('RESERVADO');
    expect(db.prepare("SELECT usuario_id AS u FROM reserva WHERE vehiculo_id = 'P-003'").all()).toEqual([{ u: 'u1' }]);
    expect(nPrestamos()).toBe(0);
  });

  it('[US-23] CA6 rechaza desbloquear con un préstamo en curso', async () => {
    db.prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, inicio, estado)
       VALUES ('PR-0001', 'BC-7K3Q', 'B-001', 'u1', 'ST-01', '2026-12-01T08:00:00.000Z', 'EN_CURSO')`,
    ).run();
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'B-001'").run();
    const res = await desbloquear('B-002', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_ACTIVO');
    expect(estado('B-002')).toBe('DISPONIBLE');
    expect(nPrestamos()).toBe(1);
  });

  it('un vehículo inexistente responde 404 VEHICULO_NO_ENCONTRADO sin crear préstamo', async () => {
    const antes = instantanea();
    const res = await desbloquear('X-999', 'u1');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VEHICULO_NO_ENCONTRADO');
    expect(typeof res.body.message).toBe('string');
    expect(nPrestamos()).toBe(0);
    expect(instantanea()).toEqual(antes);
  });

  it('un id con formato inválido responde 404 VEHICULO_NO_ENCONTRADO', async () => {
    const res = await desbloquear("B-001'%20OR%201=1", 'u1');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VEHICULO_NO_ENCONTRADO');
    expect(nPrestamos()).toBe(0);
  });

  it.each([[undefined], ['u9']])('sin usuario válido (%s) responde 422 ROL_NO_AUTORIZADO', async (usuario) => {
    const antes = instantanea();
    const res = await desbloquear('B-003', usuario);
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(typeof res.body.message).toBe('string');
    expect(estado('B-003')).toBe('DISPONIBLE');
    expect(nPrestamos()).toBe(0);
    expect(instantanea()).toEqual(antes);
  });
});

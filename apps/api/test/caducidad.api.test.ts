import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let reloj: Date;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 (CET, UTC+1) a la hora local indicada.
const dic1 = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(2026, 11, 1, h - 1, m));
};

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  reloj = dic1('09:10');
  app = createApp(db, { ahora: () => reloj });
});

const estadoVehiculo = (id: string) => (db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(id) as { estado: string }).estado;
const estadoReserva = (usuario: string) =>
  (db.prepare('SELECT estado FROM reserva WHERE usuario_id = ?').get(usuario) as { estado: string }).estado;
const prestamos = (usuario: string) =>
  db.prepare('SELECT estado, estacion_origen_id AS origen FROM prestamo WHERE usuario_id = ?').all(usuario) as {
    estado: string;
    origen: string;
  }[];
const reservar = (id: string, u: string) => request(app).post(`/api/vehiculos/${id}/reservar`).set('X-Usuario-Id', u);
const desbloquear = (id: string, u: string) => request(app).post(`/api/vehiculos/${id}/desbloquear`).set('X-Usuario-Id', u);
const mantenimiento = (u?: string) => {
  const r = request(app).post('/api/mantenimiento/ejecutar');
  return u ? r.set('X-Usuario-Id', u) : r;
};

describe('Caducidad de reservas', () => {
  it('[US-26] CA1 reserva que caduca con el mantenimiento (R6)', async () => {
    expect((await reservar('P-002', 'u1')).status).toBe(201);
    reloj = dic1('09:21');
    const res = await mantenimiento('u5');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ reservasCaducadas: 1, prestamosExcedidos: 0 });
    expect(estadoVehiculo('P-002')).toBe('DISPONIBLE');
    expect(estadoReserva('u1')).toBe('CADUCADA');
    const d = await desbloquear('P-002', 'u1');
    expect(d.status).toBe(409);
    expect(d.body.code).toBe('RESERVA_CADUCADA');
    expect(estadoVehiculo('P-002')).toBe('DISPONIBLE');
    expect(prestamos('u1')).toHaveLength(0);
  });

  it('[US-26] CA2 desbloquear la propia reserva dentro de plazo (R2, R6)', async () => {
    expect((await reservar('P-002', 'u1')).status).toBe(201);
    reloj = dic1('09:15');
    const res = await desbloquear('P-002', 'u1');
    expect(res.status).toBe(201);
    expect(estadoVehiculo('P-002')).toBe('EN_USO');
    expect(estadoReserva('u1')).toBe('CONSUMIDA');
    expect(prestamos('u1')).toEqual([{ estado: 'EN_CURSO', origen: 'ST-01' }]);
  });

  it('[US-26] CA3 desbloquear una reserva expirada antes del mantenimiento (R6)', async () => {
    expect((await reservar('P-002', 'u1')).status).toBe(201);
    reloj = dic1('09:21');
    const res = await desbloquear('P-002', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('RESERVA_CADUCADA');
    expect(prestamos('u1')).toHaveLength(0);
    expect(estadoVehiculo('P-002')).toBe('RESERVADO');
  });

  it('[US-26] CA4 reservar tras caducar una reserva (R4, R6)', async () => {
    expect((await reservar('P-002', 'u1')).status).toBe(201);
    reloj = dic1('09:22');
    expect((await mantenimiento('u5')).status).toBe(200);
    const res = await reservar('B-001', 'u1');
    expect(res.status).toBe(201);
    expect(estadoVehiculo('B-001')).toBe('RESERVADO');
  });

  it('[US-26] una reserva vigente no caduca', async () => {
    expect((await reservar('P-002', 'u1')).status).toBe(201);
    reloj = dic1('09:15');
    const res = await mantenimiento('u5');
    expect(res.status).toBe(200);
    expect(res.body.reservasCaducadas).toBe(0);
    expect(estadoVehiculo('P-002')).toBe('RESERVADO');
    expect(estadoReserva('u1')).toBe('ACTIVA');
  });

  it('[US-26] solo el gestor ejecuta el mantenimiento', async () => {
    expect((await reservar('P-002', 'u1')).status).toBe(201);
    reloj = dic1('09:21');
    for (const u of ['u1', undefined]) {
      const res = await mantenimiento(u);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    }
    expect(estadoReserva('u1')).toBe('ACTIVA');
    expect(estadoVehiculo('P-002')).toBe('RESERVADO');
  });
});

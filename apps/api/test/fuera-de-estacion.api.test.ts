import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let app: ReturnType<typeof createApp>;
// Martes 1-dic-2026 09:55 Europe/Madrid (CET, UTC+1)
const ahora = new Date(Date.UTC(2026, 11, 1, 8, 55));

const accion = (usuario: string, vehiculo: string, a: 'reservar' | 'desbloquear') =>
  request(app).post(`/api/vehiculos/${vehiculo}/${a}`).set('X-Usuario-Id', usuario);
const vehiculo = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacionId, zona_id AS zonaId FROM vehiculo WHERE id = ?').get(id);
const cuenta = (tabla: 'reserva' | 'prestamo') =>
  (db.prepare(`SELECT COUNT(*) AS n FROM ${tabla}`).get() as { n: number }).n;

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  db.prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'P-017'").run();
  app = createApp(db, { ahora: () => ahora });
});

describe('Vehículo fuera de estación', () => {
  it('[US-10] CA1 u2 no puede reservar P-017 fuera de estación', async () => {
    const antes = vehiculo('P-017');
    const reservas = cuenta('reserva');
    const res = await accion('u2', 'P-017', 'reservar');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(vehiculo('P-017')).toEqual(antes);
    expect(vehiculo('P-017')).toMatchObject({ estado: 'FUERA_DE_ESTACION', zonaId: 'Z-01' });
    expect(cuenta('reserva')).toBe(reservas);
  });

  it('[US-10] CA2 u2 no puede desbloquear P-017 fuera de estación', async () => {
    const antes = vehiculo('P-017');
    const prestamos = cuenta('prestamo');
    const res = await accion('u2', 'P-017', 'desbloquear');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(vehiculo('P-017')).toEqual(antes);
    expect(vehiculo('P-017')).toMatchObject({ estado: 'FUERA_DE_ESTACION', zonaId: 'Z-01' });
    expect(cuenta('prestamo')).toBe(prestamos);
    expect(db.prepare("SELECT COUNT(*) AS n FROM prestamo WHERE usuario_id = 'u2'").get()).toEqual({ n: 0 });
  });
});

import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 (CET, UTC+1): 09:10 Madrid = 08:10Z.
const AHORA = new Date('2026-12-01T08:10:00.000Z');
const madrid = (hhmm: string, dia = '2026-12-01') => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(`${dia}T00:00:00.000Z`);
  d.setUTCHours(h - 1, m);
  return d.toISOString();
};

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  app = createApp(db, { ahora: () => AHORA });
});

const panel = () => request(app).get('/api/panel').set('X-Usuario-Id', 'u5');

let n = 0;
/** Tarea preparada en el «Dado» con SQL directo. */
const tarea = (estado: string, creada: string, hecha: string | null = null) => {
  n++;
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, 'REPONER', 'ST-01', NULL, 1, 'MEDIA', ?, ?, ?, ?)`,
  ).run(`T-T${n}`, estado, estado === 'ASIGNADA' || estado === 'HECHA' ? 'u4' : null, creada, hecha);
};

describe('GET /api/panel · tareas', () => {
  it('[US-49] CA9 panel semilla sin tareas', async () => {
    const res = await panel();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      tareasAbiertas: 0,
      tiempoMedioResolucionMin: 0,
      disponibilidadPct: 100,
      vehiculosDisponibles: 79,
      vehiculosOperativos: 79,
      viajesHoy: 0,
      ingresosHoyCent: 0,
      incidenciasAbiertas: { total: 1, graves: 1, leves: 0 },
    });
  });

  it('[US-49] CA10 tareas abiertas cuenta PENDIENTE y ASIGNADA', async () => {
    tarea('PENDIENTE', madrid('08:00'));
    tarea('PENDIENTE', madrid('08:00'));
    tarea('ASIGNADA', madrid('08:00'));
    tarea('HECHA', madrid('08:00'), madrid('08:30'));
    tarea('CANCELADA', madrid('08:00'));
    expect((await panel()).body.tareasAbiertas).toBe(3);
  });

  it('[US-49] CA11 tiempo medio de resolución', async () => {
    tarea('HECHA', madrid('08:00'), madrid('08:30'));
    tarea('HECHA', madrid('08:00'), madrid('09:00'));
    expect((await panel()).body.tiempoMedioResolucionMin).toBe(45);
  });

  it('[US-49] CA12 el tiempo medio se redondea con la mitad hacia arriba', async () => {
    tarea('HECHA', madrid('08:00'), madrid('08:30'));
    tarea('HECHA', madrid('08:00'), madrid('08:45'));
    expect((await panel()).body.tiempoMedioResolucionMin).toBe(38);
  });

  it('[US-49] CA13 solo cuentan las tareas HECHA de los últimos 7 días', async () => {
    tarea('HECHA', madrid('08:10', '2026-11-24'), madrid('09:10', '2026-11-24'));
    tarea('HECHA', madrid('08:41', '2026-11-24'), madrid('09:11', '2026-11-24'));
    expect((await panel()).body.tiempoMedioResolucionMin).toBe(30);
  });

  it('[US-49] CA15 las tareas que no están HECHA no cuentan', async () => {
    tarea('HECHA', madrid('08:00'), madrid('08:30'));
    tarea('PENDIENTE', madrid('08:00'));
    tarea('ASIGNADA', madrid('08:00'));
    tarea('CANCELADA', madrid('08:00'));
    expect((await panel()).body.tiempoMedioResolucionMin).toBe(30);
  });
});

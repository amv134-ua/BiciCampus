import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';
import { listarTareas } from '../src/repositorio.js';

let db: Database.Database;
let ahora: Date;

// Martes 1-dic-2026 (CET, UTC+1): hora local = hora UTC + 1.
const a = (h: number, m: number) => new Date(Date.UTC(2026, 11, 1, h - 1, m));

const enUso = (...ids: string[]) => {
  for (const id of ids) db.prepare("UPDATE vehiculo SET estado = 'EN_USO' WHERE id = ?").run(id);
};
const mover = (estacion: string, ...ids: string[]) => {
  for (const id of ids) db.prepare('UPDATE vehiculo SET estacion_id = ? WHERE id = ?').run(estacion, id);
};
const ejecutar = (usuario = 'u4') =>
  request(createApp(db, { ahora: () => ahora })).post('/api/rebalanceo/ejecutar').set('X-Usuario-Id', usuario);
const tareas = (tipo: string) => listarTareas(db).filter((t) => t.tipo === tipo);

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  ahora = a(9, 0);
});

describe('Tareas RETIRAR, RECOGER y RECARGAR (API)', () => {
  it('[US-13] CA1 ST-02 con 1 dock libre: RETIRAR PENDIENTE con cantidad 3 y prioridad MEDIA', async () => {
    mover('ST-02', 'B-001', 'B-002');
    const res = await ejecutar();
    expect(res.status).toBe(200);
    const r = tareas('RETIRAR');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({
      estacionId: 'ST-02',
      vehiculoId: null,
      cantidad: 3,
      prioridad: 'MEDIA',
      estado: 'PENDIENTE',
      asignadaA: null,
      hechaEn: null,
      creadaEn: ahora.toISOString(),
    });
  });

  it('[US-13] CA2 ST-07 sin docks libres: RETIRAR con cantidad 3 y prioridad ALTA', async () => {
    mover('ST-07', 'B-001', 'B-002', 'B-003', 'B-004', 'B-005', 'B-006');
    await ejecutar();
    const r = tareas('RETIRAR');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ estacionId: 'ST-07', cantidad: 3, prioridad: 'ALTA', estado: 'PENDIENTE' });
  });

  it('[US-13] CA3 con 2 docks libres no se crea RETIRAR', async () => {
    mover('ST-02', 'B-001');
    await ejecutar();
    expect(tareas('RETIRAR')).toEqual([]);
  });

  it('[US-15] CA1 semilla sin cambios: RECARGAR de P-018, P-019 y P-020 y no de P-017', async () => {
    const res = await ejecutar();
    expect(res.body.tareasCreadas).toBe(3);
    const r = tareas('RECARGAR');
    expect(r.map((t) => t.vehiculoId)).toEqual(['P-018', 'P-019', 'P-020']);
    expect(r[0]).toMatchObject({
      estacionId: 'ST-07',
      cantidad: null,
      prioridad: 'BAJA',
      estado: 'PENDIENTE',
      creadaEn: ahora.toISOString(),
    });
    expect(tareas('RECOGER')).toEqual([]);
  });

  it('[US-15] CA2 P-017 FUERA_DE_ESTACION en Z-01 con 17 %: RECOGER BAJA sin estación y sin RECARGAR', async () => {
    ahora = a(10, 0);
    db.prepare(
      "UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01', bateria = 17 WHERE id = 'P-017'",
    ).run();
    await ejecutar();
    const r = tareas('RECOGER');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ vehiculoId: 'P-017', estacionId: null, cantidad: null, prioridad: 'BAJA', estado: 'PENDIENTE' });
    expect(tareas('RECARGAR').filter((t) => t.vehiculoId === 'P-017')).toEqual([]);
  });

  it('[US-15] CA3 P-017 DISPONIBLE en ST-02 con 17 %: RECARGAR BAJA en ST-02 y sin RECOGER', async () => {
    ahora = a(10, 20);
    db.prepare("UPDATE vehiculo SET estacion_id = 'ST-02', bateria = 17 WHERE id = 'P-017'").run();
    await ejecutar();
    const r = tareas('RECARGAR').filter((t) => t.vehiculoId === 'P-017');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ estacionId: 'ST-02', prioridad: 'BAJA', estado: 'PENDIENTE' });
    expect(tareas('RECOGER')).toEqual([]);
  });

  it('[US-15] CA4 P-019 EN_USO no genera RECARGAR; P-018 y P-020 sí', async () => {
    enUso('P-019');
    await ejecutar();
    const ids = tareas('RECARGAR').map((t) => t.vehiculoId);
    expect(ids).toContain('P-018');
    expect(ids).toContain('P-020');
    expect(ids).not.toContain('P-019');
  });

  it('[US-15] CA5 dos ejecuciones no duplican la recarga ni la recogida', async () => {
    db.prepare(
      "UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'B-001'",
    ).run();
    await ejecutar();
    const segunda = await ejecutar();
    expect(segunda.body).toEqual({ tareasCreadas: 0, tareasCanceladas: 0 });
    expect(tareas('RECARGAR').filter((t) => t.vehiculoId === 'P-018')).toHaveLength(1);
    expect(tareas('RECOGER')).toHaveLength(1);
  });

  it('[US-15] CA5 un rechazo de rol o una ejecución fuera de horario no crea ninguna tarea', async () => {
    const rechazo = await ejecutar('u1');
    expect(rechazo.status).toBe(422);
    expect(rechazo.body.code).toBe('ROL_NO_AUTORIZADO');
    ahora = a(23, 0);
    const fuera = await ejecutar();
    expect(fuera.body).toEqual({ tareasCreadas: 0, tareasCanceladas: 0 });
    expect(listarTareas(db)).toEqual([]);
  });
});

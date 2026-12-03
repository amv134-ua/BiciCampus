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
const ejecutar = (usuario?: string) => {
  const app = createApp(db, { ahora: () => ahora });
  const r = request(app).post('/api/rebalanceo/ejecutar');
  return usuario ? r.set('X-Usuario-Id', usuario) : r;
};
const insertarTarea = (id: string, estado: string, asignadaA: string | null) =>
  db
    .prepare(
      'INSERT INTO tarea (id, tipo, estacion_id, cantidad, prioridad, estado, asignada_a, creada_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(id, 'REPONER', 'ST-07', 4, 'MEDIA', estado, asignadaA, '2026-12-01T07:00:00.000Z');

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  ahora = a(9, 0);
  enUso('B-053', 'B-054', 'B-055', 'P-018');
});

describe('Rebalanceo: horario e idempotencia (API)', () => {
  it('[US-14] CA1 dos ejecuciones seguidas no duplican tareas', async () => {
    await ejecutar('u4');
    const segunda = await ejecutar('u4');
    expect(segunda.body).toEqual({ tareasCreadas: 0, tareasCanceladas: 0 });
    const tareas = listarTareas(db).filter((t) => t.tipo === 'REPONER' && t.estacionId === 'ST-07');
    expect(tareas).toHaveLength(1);
    expect(tareas[0].estado).toBe('PENDIENTE');
  });

  it('[US-14] CA2 una tarea ASIGNADA también impide crear otra', async () => {
    insertarTarea('TA-0001', 'ASIGNADA', 'u4');
    const res = await ejecutar('u4');
    expect(res.status).toBe(200);
    expect(res.body.tareasCreadas).toBe(2);
    expect(listarTareas(db).filter((t) => t.tipo === 'REPONER' && t.estacionId === 'ST-07')).toHaveLength(1);
  });

  it('[US-14] CA3 ejecución a las 23:00: 200 con 0 y 0, sin tareas', async () => {
    ahora = a(23, 0);
    const res = await ejecutar('u4');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tareasCreadas: 0, tareasCanceladas: 0 });
    expect(listarTareas(db)).toEqual([]);
  });

  it('[US-14] CA4 ejecución a las 06:59: 200 con 0 y 0, sin tareas', async () => {
    ahora = a(6, 59);
    const res = await ejecutar('u4');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tareasCreadas: 0, tareasCanceladas: 0 });
    expect(listarTareas(db)).toEqual([]);
  });

  it('[US-14] CA5 una estación inactiva (ST-09) no genera tareas', async () => {
    await ejecutar('u4');
    expect(listarTareas(db).filter((t) => t.estacionId === 'ST-09')).toEqual([]);
  });

  it('[US-14] CA6 a las 07:00 en punto el proceso se ejecuta', async () => {
    ahora = a(7, 0);
    await ejecutar('u4');
    expect(listarTareas(db).filter((t) => t.tipo === 'REPONER')).toMatchObject([{ tipo: 'REPONER', estacionId: 'ST-07', estado: 'PENDIENTE' }]);
  });

  it('[US-14] CA7 a las 22:00 en punto el proceso no se ejecuta', async () => {
    ahora = a(22, 0);
    const res = await ejecutar('u4');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tareasCreadas: 0, tareasCanceladas: 0 });
    expect(listarTareas(db)).toEqual([]);
  });

  it('[US-14] CA8 un USUARIO recibe ROL_NO_AUTORIZADO también fuera de horario y no se crea tarea', async () => {
    ahora = a(23, 0);
    const res = await ejecutar('u1');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(listarTareas(db)).toEqual([]);
  });

  it('[US-14] CA9 un GESTOR puede ejecutar el proceso: 200 con tareasCreadas 3 (REPONER y 2 RECARGAR) y 0 canceladas', async () => {
    const res = await ejecutar('u5');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tareasCreadas: 3, tareasCanceladas: 0 });
  });

  it('[US-14] CA10 una tarea HECHA no impide crear otra REPONER PENDIENTE', async () => {
    insertarTarea('TA-0001', 'HECHA', 'u4');
    const res = await ejecutar('u4');
    expect(res.body.tareasCreadas).toBe(3);
    const st07 = listarTareas(db).filter((t) => t.tipo === 'REPONER' && t.estacionId === 'ST-07');
    expect(st07.map((t) => t.estado).sort()).toEqual(['HECHA', 'PENDIENTE']);
  });
});

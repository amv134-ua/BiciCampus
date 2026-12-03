import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';
import { listarTareas } from '../src/repositorio.js';

let db: Database.Database;
const a = (h: number, m: number) => new Date(Date.UTC(2026, 11, 1, h - 1, m));
const ahora = a(9, 0);
const app = () => createApp(db, { ahora: () => ahora });

let n = 0;
const insertar = (o: {
  tipo?: string;
  estacion?: string | null;
  vehiculo?: string | null;
  prioridad?: string;
  estado?: string;
  asignada?: string | null;
  creada?: Date;
  id?: string;
} = {}) => {
  n++;
  const id = o.id ?? `TA-${String(n).padStart(4, '0')}`;
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, ?, ?, ?, 4, ?, ?, ?, ?, NULL)`,
  ).run(
    id,
    o.tipo ?? 'REPONER',
    o.estacion === undefined ? 'ST-07' : o.estacion,
    o.vehiculo ?? null,
    o.prioridad ?? 'ALTA',
    o.estado ?? 'PENDIENTE',
    o.asignada ?? null,
    (o.creada ?? ahora).toISOString(),
  );
  return id;
};
const cola = (usuario?: string, query = '') => {
  const r = request(app()).get(`/api/tareas${query}`);
  return usuario ? r.set('X-Usuario-Id', usuario) : r;
};
const tomar = (id: string, usuario?: string) => {
  const r = request(app()).post(`/api/tareas/${id}/tomar`);
  return usuario ? r.set('X-Usuario-Id', usuario) : r;
};
const tareaDe = (id: string) => listarTareas(db).find((t) => t.id === id);
const ids = (cuerpo: { id: string }[]) => cuerpo.map((t) => t.id);

beforeEach(() => {
  n = 0;
  db = new Database(':memory:');
  sembrar(db);
});

describe('GET /api/tareas', () => {
  it('[US-16] CA1 ordena por prioridad', async () => {
    const recargar = insertar({ tipo: 'RECARGAR', estacion: 'ST-07', vehiculo: 'P-018', prioridad: 'BAJA', creada: a(8, 0) });
    const retirar = insertar({ tipo: 'RETIRAR', estacion: 'ST-02', prioridad: 'MEDIA', creada: a(8, 30) });
    const reponer = insertar({ tipo: 'REPONER', estacion: 'ST-07', prioridad: 'ALTA', creada: a(8, 45) });
    const res = await cola('u4');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(ids(res.body)).toEqual([reponer, retirar, recargar]);
  });

  it('[US-16] CA2 misma prioridad: la más antigua primero', async () => {
    const retirar = insertar({ tipo: 'RETIRAR', estacion: 'ST-02', prioridad: 'MEDIA', creada: a(8, 30) });
    const reponer = insertar({ tipo: 'REPONER', estacion: 'ST-05', prioridad: 'MEDIA', creada: a(8, 10) });
    const res = await cola('u4');
    expect(ids(res.body)).toEqual([reponer, retirar]);
  });

  it('[US-16] CA3 sin filtro solo salen las abiertas', async () => {
    const p = insertar({ estado: 'PENDIENTE' });
    const s = insertar({ estado: 'ASIGNADA', asignada: 'u4' });
    insertar({ estado: 'HECHA' });
    insertar({ estado: 'CANCELADA' });
    const res = await cola('u4');
    expect(ids(res.body).sort()).toEqual([p, s].sort());
  });

  it('[US-16] CA4 filtrar por HECHA', async () => {
    insertar({ estado: 'PENDIENTE' });
    const h = insertar({ estado: 'HECHA' });
    const res = await cola('u4', '?estado=HECHA');
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual([h]);
  });

  it('[US-16] CA5 un estado que no existe: FILTRO_INVALIDO', async () => {
    const res = await cola('u4', '?estado=PAUSADA');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FILTRO_INVALIDO');
  });

  it('[US-16] CA6 un USUARIO no ve la cola (ROL_NO_AUTORIZADO)', async () => {
    const res = await cola('u1');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect((await cola()).body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-16] CA7 un GESTOR tampoco', async () => {
    const res = await cola('u5');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-16] CA8 misma prioridad y hora: desempata el id', async () => {
    insertar({ id: 'TA-0010', prioridad: 'MEDIA', creada: a(8, 30) });
    insertar({ id: 'TA-0002', prioridad: 'MEDIA', creada: a(8, 30) });
    const res = await cola('u4');
    expect(ids(res.body)).toEqual(['TA-0002', 'TA-0010']);
  });

  it('[US-16] CA10 el rol se comprueba antes que el filtro', async () => {
    const res = await cola('u1', '?estado=PAUSADA');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-16] CA11 estado vacío: FILTRO_INVALIDO', async () => {
    const res = await cola('u4', '?estado=');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FILTRO_INVALIDO');
  });
});

describe('POST /api/tareas/:id/tomar', () => {
  it('[US-17] CA1 cuarta tarea asignada: CUPO_OPERARIO y la tarea sigue PENDIENTE', async () => {
    for (let i = 0; i < 3; i++) insertar({ tipo: 'RETIRAR', estacion: 'ST-02', estado: 'ASIGNADA', asignada: 'u4' });
    const id = insertar();
    const res = await tomar(id, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('CUPO_OPERARIO');
    expect(tareaDe(id)).toMatchObject({ estado: 'PENDIENTE', asignadaA: null });
  });

  it('[US-17] CA2 un USUARIO no puede tomar tareas', async () => {
    const id = insertar();
    const res = await tomar(id, 'u1');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(tareaDe(id)).toMatchObject({ estado: 'PENDIENTE', asignadaA: null });
  });

  it('[US-17] CA3 un GESTOR tampoco', async () => {
    const id = insertar();
    const res = await tomar(id, 'u5');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(tareaDe(id)).toMatchObject({ estado: 'PENDIENTE', asignadaA: null });
  });

  it('[US-17] CA4 tomar una tarea pendiente', async () => {
    const id = insertar();
    const res = await tomar(id, 'u4');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, estado: 'ASIGNADA', asignadaA: 'u4' });
    expect(tareaDe(id)).toMatchObject({ estado: 'ASIGNADA', asignadaA: 'u4' });
  });

  it('[US-17] CA5 el cupo solo cuenta las ASIGNADA', async () => {
    for (let i = 0; i < 2; i++) insertar({ estado: 'ASIGNADA', asignada: 'u4' });
    for (let i = 0; i < 3; i++) insertar({ estado: 'HECHA', asignada: 'u4' });
    const id = insertar();
    const res = await tomar(id, 'u4');
    expect(res.status).toBe(200);
    expect(tareaDe(id)).toMatchObject({ estado: 'ASIGNADA', asignadaA: 'u4' });
  });

  it('[US-17] CA6 una tarea no PENDIENTE: TAREA_NO_PENDIENTE y queda intacta', async () => {
    const id = insertar({ estado: 'ASIGNADA', asignada: 'u4' });
    const res = await tomar(id, 'u4');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('TAREA_NO_PENDIENTE');
    expect(tareaDe(id)).toMatchObject({ estado: 'ASIGNADA', asignadaA: 'u4' });
  });

  it('[US-17] CA7 una tarea que no existe: TAREA_NO_ENCONTRADA', async () => {
    const res = await tomar('TA-9999', 'u4');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('TAREA_NO_ENCONTRADA');
  });
});

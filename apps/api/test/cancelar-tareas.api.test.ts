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
const app = () => createApp(db, { ahora: () => ahora });

let n = 0;
const insertar = (o: {
  tipo: string;
  estacion?: string | null;
  vehiculo?: string | null;
  cantidad?: number | null;
  prioridad?: string;
  estado?: string;
  asignada?: string | null;
}) => {
  n++;
  const id = `TA-${String(n).padStart(4, '0')}`;
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
  ).run(
    id,
    o.tipo,
    o.estacion ?? null,
    o.vehiculo ?? null,
    o.cantidad === undefined ? 4 : o.cantidad,
    o.prioridad ?? 'ALTA',
    o.estado ?? 'PENDIENTE',
    o.asignada ?? null,
    a(8, 0).toISOString(),
  );
  return id;
};
const enUso = (...ids: string[]) => {
  for (const id of ids) db.prepare("UPDATE vehiculo SET estado = 'EN_USO' WHERE id = ?").run(id);
};
const devolver = (...ids: string[]) => {
  for (const id of ids) db.prepare("UPDATE vehiculo SET estado = 'DISPONIBLE', estacion_id = 'ST-07' WHERE id = ?").run(id);
};
const ejecutar = (usuario = 'u4') => request(app()).post('/api/rebalanceo/ejecutar').set('X-Usuario-Id', usuario);
const tarea = (id: string) => listarTareas(db).find((t) => t.id === id);

beforeEach(() => {
  n = 0;
  db = new Database(':memory:');
  sembrar(db);
  ahora = a(9, 0);
});

describe('Cancelar tareas pendientes obsoletas (API)', () => {
  it('[US-21] CA1 los reservables superan el 25 %: la REPONER pasa a CANCELADA', async () => {
    enUso('B-053', 'B-054', 'B-055', 'P-018');
    const id = insertar({ tipo: 'REPONER', estacion: 'ST-07' });
    devolver('B-053', 'B-054');
    const res = await ejecutar();
    expect(res.status).toBe(200);
    expect(res.body.tareasCanceladas).toBe(1);
    expect(tarea(id)?.estado).toBe('CANCELADA');
  });

  it('[US-21] CA2 las tareas ASIGNADA no se tocan', async () => {
    enUso('B-053', 'B-054', 'B-055', 'P-018');
    const id = insertar({ tipo: 'REPONER', estacion: 'ST-07', estado: 'ASIGNADA', asignada: 'u4' });
    devolver('B-053', 'B-054');
    const res = await ejecutar();
    expect(res.body.tareasCanceladas).toBe(0);
    expect(tarea(id)).toMatchObject({ estado: 'ASIGNADA', asignadaA: 'u4' });
  });

  it('[US-21] CA3 RECOGER cuyo vehículo ya fue recogido pasa a CANCELADA', async () => {
    db.prepare(
      "UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01', bateria = 17 WHERE id = 'P-017'",
    ).run();
    const id = insertar({ tipo: 'RECOGER', vehiculo: 'P-017', cantidad: null, prioridad: 'BAJA' });
    const rec = await request(app()).post('/api/vehiculos/P-017/recoger').set('X-Usuario-Id', 'u4').send({ estacionId: 'ST-02' });
    expect(rec.status).toBe(200);
    const res = await ejecutar();
    expect(res.status).toBe(200);
    expect(tarea(id)?.estado).toBe('CANCELADA');
  });

  it('[US-21] CA4 RETIRAR cuando vuelven a quedar docks libres pasa a CANCELADA', async () => {
    const id = insertar({ tipo: 'RETIRAR', estacion: 'ST-02', cantidad: 2, prioridad: 'MEDIA' });
    const res = await ejecutar();
    expect(res.body.tareasCanceladas).toBe(1);
    expect(tarea(id)?.estado).toBe('CANCELADA');
  });

  it('[US-21] CA5 si la condición sigue cumpliéndose, la PENDIENTE no se actualiza', async () => {
    enUso('B-053', 'B-054', 'B-055', 'P-018');
    const id = insertar({ tipo: 'REPONER', estacion: 'ST-07', cantidad: 6, prioridad: 'ALTA' });
    const res = await ejecutar();
    expect(res.body.tareasCanceladas).toBe(0);
    expect(tarea(id)).toMatchObject({ estado: 'PENDIENTE', cantidad: 6, prioridad: 'ALTA' });
  });

  it('[US-21] CA6 fuera de horario no se cancela nada', async () => {
    enUso('B-053', 'B-054', 'B-055', 'P-018');
    const id = insertar({ tipo: 'REPONER', estacion: 'ST-07' });
    devolver('B-053', 'B-054');
    ahora = a(23, 0);
    const res = await ejecutar();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tareasCreadas: 0, tareasCanceladas: 0 });
    expect(tarea(id)?.estado).toBe('PENDIENTE');
  });

  it('[US-21] CA7 RECARGAR cuyo patinete ya no tiene batería baja pasa a CANCELADA', async () => {
    const id = insertar({ tipo: 'RECARGAR', estacion: 'ST-07', vehiculo: 'P-018', cantidad: null, prioridad: 'BAJA' });
    db.prepare('UPDATE vehiculo SET bateria = 100 WHERE id = ?').run('P-018');
    const res = await ejecutar();
    expect(res.body.tareasCanceladas).toBe(1);
    expect(tarea(id)?.estado).toBe('CANCELADA');
  });

  it('[US-21] CA8 la respuesta cuenta las tareas canceladas', async () => {
    const id = insertar({ tipo: 'REPONER', estacion: 'ST-07' });
    const res = await ejecutar();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tareasCreadas: 3, tareasCanceladas: 1 });
    expect(tarea(id)?.estado).toBe('CANCELADA');
  });

  it('[US-21] CA9 una estación inactiva no se evalúa, tampoco para cancelar', async () => {
    const id = insertar({ tipo: 'REPONER', estacion: 'ST-09' });
    const res = await ejecutar();
    expect(res.body.tareasCanceladas).toBe(0);
    expect(tarea(id)?.estado).toBe('PENDIENTE');
  });
});

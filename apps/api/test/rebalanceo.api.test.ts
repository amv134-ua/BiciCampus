import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { crearEsquema } from '../src/db/schema.js';
import { sembrar } from '../src/db/seed.js';
import { listarTareas } from '../src/repositorio.js';

let db: Database.Database;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 09:00 Madrid (CET) = 08:00Z.
const AHORA = new Date(Date.UTC(2026, 11, 1, 8, 0));

const enUso = (...ids: string[]) => {
  for (const id of ids) db.prepare("UPDATE vehiculo SET estado = 'EN_USO' WHERE id = ?").run(id);
};
const ejecutar = (usuario?: string) => {
  const r = request(app).post('/api/rebalanceo/ejecutar');
  return usuario ? r.set('X-Usuario-Id', usuario) : r;
};

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  app = createApp(db, { ahora: () => AHORA });
  enUso('B-053', 'B-054', 'B-055', 'P-018');
});

describe('Proceso de rebalanceo (API)', () => {
  it('[US-12] CA1 ST-07 con 2 reservables: tarea REPONER PENDIENTE con cantidad 4 y prioridad MEDIA', async () => {
    const res = await ejecutar('u4');
    expect(res.status).toBe(200);
    expect(listarTareas(db).filter((t) => t.tipo === 'REPONER')).toEqual([
      {
        id: 'TA-0001',
        tipo: 'REPONER',
        estacionId: 'ST-07',
        vehiculoId: null,
        cantidad: 4,
        prioridad: 'MEDIA',
        estado: 'PENDIENTE',
        asignadaA: null,
        creadaEn: AHORA.toISOString(),
        hechaEn: null,
      },
    ]);
  });

  it('[US-12] CA2 ST-07 sin reservables (P-018 con 19 %): cantidad 6 y prioridad ALTA', async () => {
    enUso('B-051', 'B-052');
    await ejecutar('u4');
    const tareas = listarTareas(db).filter((t) => t.tipo === 'REPONER');
    expect(tareas).toHaveLength(1);
    expect(tareas[0]).toMatchObject({ estacionId: 'ST-07', estado: 'PENDIENTE', cantidad: 6, prioridad: 'ALTA' });
  });

  it('[US-12] CA3 ST-02 con 3 reservables y capacidad 14: cantidad 4 y prioridad MEDIA', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO' WHERE estacion_id = 'ST-02' AND id NOT IN ('B-011','B-012','B-013')").run();
    await ejecutar('u4');
    const st02 = listarTareas(db).filter((t) => t.estacionId === 'ST-02');
    expect(st02).toHaveLength(1);
    expect(st02[0]).toMatchObject({ tipo: 'REPONER', estado: 'PENDIENTE', cantidad: 4, prioridad: 'MEDIA' });
  });

  it('[US-12] CA4 con la semilla sin cambios no se crea ninguna tarea REPONER (sí 3 RECARGAR)', async () => {
    sembrar(db);
    const res = await ejecutar('u4');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tareasCreadas: 3, tareasCanceladas: 0 });
    expect(listarTareas(db).filter((t) => t.tipo === 'REPONER')).toEqual([]);
    expect(listarTareas(db).filter((t) => t.tipo === 'RECARGAR')).toHaveLength(3);
  });

  it('[US-12] CA5 un USUARIO, sin cabecera o desconocido recibe ROL_NO_AUTORIZADO y no se crea ninguna tarea', async () => {
    for (const u of ['u1', undefined, 'u99']) {
      const res = await ejecutar(u);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    }
    expect(listarTareas(db)).toEqual([]);
  });

  it('[US-12] CA6 la respuesta cuenta las tareas creadas (también para el GESTOR)', async () => {
    const res = await ejecutar('u4');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tareasCreadas: 3, tareasCanceladas: 0 });
    expect(listarTareas(db).filter((t) => t.tipo === 'REPONER')[0]).toMatchObject({ estacionId: 'ST-07', tipo: 'REPONER' });
    const gestor = await ejecutar('u5');
    expect(gestor.status).toBe(200);
  });

  it('[US-12] el CHECK de tarea.estado acepta ASIGNADA (asignada a u4) y rechaza EN_CURSO', () => {
    const ins = (id: string, estado: string) =>
      db
        .prepare(
          'INSERT INTO tarea (id, tipo, estacion_id, cantidad, prioridad, estado, asignada_a, creada_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(id, 'REPONER', 'ST-07', 4, 'MEDIA', estado, 'u4', AHORA.toISOString());
    expect(() => ins('TA-9001', 'ASIGNADA')).not.toThrow();
    expect(db.prepare('SELECT estado, asignada_a FROM tarea WHERE id = ?').get('TA-9001')).toEqual({
      estado: 'ASIGNADA',
      asignada_a: 'u4',
    });
    expect(() => ins('TA-9002', 'EN_CURSO')).toThrow(/CHECK/);
  });

  it('[US-12] una base con la tabla tarea antigua (EN_CURSO) admite ASIGNADA tras crearEsquema', () => {
    const vieja = new Database(':memory:');
    vieja.exec(`CREATE TABLE tarea (
      id TEXT PRIMARY KEY,
      tipo TEXT NOT NULL CHECK (tipo IN ('REPONER','RETIRAR','RECOGER','RECARGAR')),
      estacion_id TEXT,
      vehiculo_id TEXT,
      cantidad INTEGER,
      prioridad TEXT NOT NULL CHECK (prioridad IN ('ALTA','MEDIA','BAJA')),
      estado TEXT NOT NULL CHECK (estado IN ('PENDIENTE','EN_CURSO','HECHA','CANCELADA')),
      asignada_a TEXT,
      creada_en TEXT NOT NULL,
      hecha_en TEXT
    )`);
    crearEsquema(vieja);
    vieja.prepare('INSERT INTO usuario (id, nombre, rol) VALUES (?, ?, ?)').run('u4', 'Pau Gisbert', 'OPERARIO');
    expect(() =>
      vieja
        .prepare(
          "INSERT INTO tarea (id, tipo, prioridad, estado, asignada_a, creada_en) VALUES ('TA-1', 'REPONER', 'ALTA', 'ASIGNADA', 'u4', 'x')",
        )
        .run(),
    ).not.toThrow();
    crearEsquema(vieja);
    expect(vieja.prepare('SELECT COUNT(*) n FROM tarea').get()).toEqual({ n: 1 });
  });
});

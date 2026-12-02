import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

interface Fila {
  id: string;
  nombre: string;
  capacidad: number;
  bicisDisponibles: number;
  patinetesDisponibles: number;
  docksLibres: number;
  semaforo: string;
}

let db: Database.Database;

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
});

async function listar(): Promise<Fila[]> {
  const res = await request(createApp(db)).get('/api/estaciones');
  expect(res.status).toBe(200);
  return res.body as Fila[];
}

const porId = (l: Fila[], id: string) => l.find((e) => e.id === id)!;

function averiarST07() {
  db.prepare("UPDATE vehiculo SET estado = 'AVERIADO' WHERE id IN ('B-051','B-052','B-053','B-054','B-055','P-018')").run();
}

describe('GET /api/estaciones', () => {
  it('[US-1] CA1 lista 8 estaciones sin ST-09 y ST-01 con 10 bicis, 4 patinetes, 2 docks libres, NORMAL', async () => {
    const l = await listar();
    expect(l).toHaveLength(8);
    expect(l.some((e) => e.id === 'ST-09')).toBe(false);
    const st01 = porId(l, 'ST-01');
    expect(st01.bicisDisponibles).toBe(10);
    expect(st01.patinetesDisponibles).toBe(4);
    expect(st01.docksLibres).toBe(2);
    expect(st01.semaforo).toBe('NORMAL');
  });

  it('[US-1] CA2 ordena por nombre con colación española', async () => {
    const l = await listar();
    expect(l.map((e) => e.nombre)).toEqual([
      'Acceso Camino de Vera',
      'Ágora',
      'Área Deportiva',
      'Biblioteca General',
      'CPI',
      'ETSA',
      'ETSID',
      'ETSINF',
    ]);
  });

  it('[US-1] CA3 un vehículo en uso no ocupa dock', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'P-001'").run();
    const st01 = porId(await listar(), 'ST-01');
    expect(st01.patinetesDisponibles).toBe(3);
    expect(st01.docksLibres).toBe(3);
  });

  it('[US-1] CA4 un vehículo reservado ocupa dock pero no es disponible', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE id = 'B-001'").run();
    const st01 = porId(await listar(), 'ST-01');
    expect(st01.bicisDisponibles).toBe(9);
    expect(st01.docksLibres).toBe(2);
  });

  it('[US-1] CA5 estación sin vehículos disponibles tiene semáforo VACIA', async () => {
    averiarST07();
    expect(porId(await listar(), 'ST-07').semaforo).toBe('VACIA');
  });

  it('[US-1] CA6 estación sin docks libres tiene semáforo LLENA', async () => {
    db.prepare("UPDATE estacion SET capacidad = 6 WHERE id = 'ST-07'").run();
    const st07 = porId(await listar(), 'ST-07');
    expect(st07.docksLibres).toBe(0);
    expect(st07.semaforo).toBe('LLENA');
  });

  it('[US-1] CA7 vacía y llena a la vez es LLENA', async () => {
    db.prepare("UPDATE estacion SET capacidad = 6 WHERE id = 'ST-07'").run();
    averiarST07();
    expect(porId(await listar(), 'ST-07').semaforo).toBe('LLENA');
  });

  it('[US-1] CA8 un patinete fuera de estación no ocupa dock ni es disponible', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'P-017'").run();
    const st06 = porId(await listar(), 'ST-06');
    expect(st06.patinetesDisponibles).toBe(2);
    expect(st06.docksLibres).toBe(4);
  });

  it('[US-1] CA9 una bici averiada no cuenta como disponible', async () => {
    const st08 = porId(await listar(), 'ST-08');
    expect(st08.bicisDisponibles).toBe(4);
    expect(st08.patinetesDisponibles).toBe(2);
  });
});

describe('GET /api/estaciones/:id', () => {
  const ficha = async (id: string) => request(createApp(db)).get(`/api/estaciones/${id}`);

  it('[US-2] CA1 ST-08 tiene 4 bicis, 2 patinetes y 9 docks libres', async () => {
    const res = await ficha('ST-08');
    expect(res.status).toBe(200);
    expect(res.body.bicisDisponibles).toBe(4);
    expect(res.body.patinetesDisponibles).toBe(2);
    expect(res.body.docksLibres).toBe(9);
  });

  it('[US-2] CA2 estación inactiva responde 404 ESTACION_NO_ENCONTRADA', async () => {
    for (const id of ['ST-09', 'ST-99']) {
      const res = await ficha(id);
      expect(res.status).toBe(404);
      expect(res.body.code).toBe('ESTACION_NO_ENCONTRADA');
      expect(typeof res.body.message).toBe('string');
    }
  });

  it('[US-2] CA3 vehículos de ST-08 ordenados por id', async () => {
    const res = await ficha('ST-08');
    expect(res.body.vehiculos.map((v: { id: string }) => v.id)).toEqual([
      'B-056', 'B-057', 'B-058', 'B-059', 'B-060', 'P-019', 'P-020',
    ]);
  });

  it('[US-2] CA4 P-018 en ST-07 no es reservable y lleva marca batería baja', async () => {
    const res = await ficha('ST-07');
    const p018 = res.body.vehiculos.find((v: { id: string }) => v.id === 'P-018');
    expect(p018.reservable).toBe(false);
    expect(p018.marca).toBe('batería baja');
  });
});

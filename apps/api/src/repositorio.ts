import type Database from 'better-sqlite3';
import type { Estacion, VehiculoConBateria, VehiculoEnEstacion } from './domain/estaciones.js';

export function estacionesActivas(db: Database.Database): Estacion[] {
  const filas = db.prepare('SELECT id, nombre, capacidad, activa FROM estacion WHERE activa = 1').all() as {
    id: string;
    nombre: string;
    capacidad: number;
    activa: number;
  }[];
  return filas.map((f) => ({ ...f, activa: f.activa === 1 }));
}

export function vehiculosConEstacion(db: Database.Database): VehiculoEnEstacion[] {
  return db
    .prepare('SELECT id, tipo, estacion_id AS estacionId, estado FROM vehiculo WHERE estacion_id IS NOT NULL')
    .all() as VehiculoEnEstacion[];
}

export function estacionActivaPorId(db: Database.Database, id: string): Estacion | undefined {
  const f = db.prepare('SELECT id, nombre, capacidad, activa FROM estacion WHERE id = ? AND activa = 1').get(id) as
    | { id: string; nombre: string; capacidad: number; activa: number }
    | undefined;
  return f ? { ...f, activa: true } : undefined;
}

export function todosLosVehiculos(db: Database.Database): VehiculoConBateria[] {
  return db
    .prepare(
      `SELECT v.id, v.tipo, v.estacion_id AS estacionId, v.estado, v.bateria,
              v.zona_id AS zonaId, z.nombre AS zonaNombre
       FROM vehiculo v LEFT JOIN estacion e ON e.id = v.estacion_id
       LEFT JOIN zona z ON z.id = v.zona_id
       WHERE v.estacion_id IS NULL OR e.activa = 1`,
    )
    .all() as VehiculoConBateria[];
}

export function vehiculosDeEstacion(db: Database.Database, estacionId: string): VehiculoConBateria[] {
  return db
    .prepare('SELECT id, tipo, estacion_id AS estacionId, estado, bateria FROM vehiculo WHERE estacion_id = ?')
    .all(estacionId) as VehiculoConBateria[];
}

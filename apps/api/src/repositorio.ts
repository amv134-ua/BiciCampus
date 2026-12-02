import type Database from 'better-sqlite3';
import type { Estacion, VehiculoEnEstacion } from './domain/estaciones.js';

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

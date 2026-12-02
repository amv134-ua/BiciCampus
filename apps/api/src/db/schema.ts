import type Database from 'better-sqlite3';

export function crearEsquema(db: Database.Database): void {
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS estacion (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      capacidad INTEGER NOT NULL,
      activa INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS zona (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      tipo TEXT NOT NULL CHECK (tipo IN ('LIBRE','PROHIBIDA'))
    );
    CREATE TABLE IF NOT EXISTS usuario (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      rol TEXT NOT NULL CHECK (rol IN ('USUARIO','OPERARIO','GESTOR'))
    );
    CREATE TABLE IF NOT EXISTS vehiculo (
      id TEXT PRIMARY KEY,
      tipo TEXT NOT NULL CHECK (tipo IN ('BICI','PATINETE')),
      estacion_id TEXT REFERENCES estacion(id),
      estado TEXT NOT NULL CHECK (estado IN ('DISPONIBLE','RESERVADO','EN_USO','AVERIADO','FUERA_DE_ESTACION')),
      bateria INTEGER,
      zona_id TEXT REFERENCES zona(id)
    );
  `);
}

import express from 'express';
import type Database from 'better-sqlite3';
import { calcularDisponibilidad } from './domain/estaciones.js';
import { estacionesActivas, vehiculosConEstacion } from './repositorio.js';

export function createApp(db: Database.Database) {
  const app = express();
  app.use(express.json());

  app.get('/api/estaciones', (_req, res) => {
    const colacion = new Intl.Collator('es');
    const vehiculos = vehiculosConEstacion(db);
    const lista = estacionesActivas(db)
      .sort((a, b) => colacion.compare(a.nombre, b.nombre))
      .map((e) => calcularDisponibilidad(e, vehiculos));
    res.status(200).json(lista);
  });

  return app;
}

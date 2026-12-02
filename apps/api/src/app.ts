import express from 'express';
import type Database from 'better-sqlite3';
import { calcularDisponibilidad, fichaEstacion } from './domain/estaciones.js';
import { estacionActivaPorId, estacionesActivas, vehiculosConEstacion, vehiculosDeEstacion } from './repositorio.js';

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

  app.get('/api/estaciones/:id', (req, res) => {
    const estacion = estacionActivaPorId(db, req.params.id);
    if (!estacion) {
      res.status(404).json({ code: 'ESTACION_NO_ENCONTRADA', message: 'La estación no existe o no está activa.' });
      return;
    }
    res.status(200).json(fichaEstacion(estacion, vehiculosDeEstacion(db, estacion.id)));
  });

  return app;
}

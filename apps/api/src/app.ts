import express from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { calcularDisponibilidad, fichaEstacion, type EstadoVehiculo } from './domain/estaciones.js';
import { buscarVehiculos, type Filtros } from './domain/vehiculos.js';
import {
  estacionActivaPorId,
  estacionesActivas,
  todosLosVehiculos,
  vehiculosConEstacion,
  vehiculosDeEstacion,
} from './repositorio.js';

const ESTADOS: readonly EstadoVehiculo[] = ['DISPONIBLE', 'RESERVADO', 'EN_USO', 'AVERIADO', 'FUERA_DE_ESTACION'];

// Esquema de la query de GET /api/vehiculos. CR1 añadirá aquí `estado`.
const queryVehiculos = z.object({
  tipo: z.enum(['BICI', 'PATINETE']).optional(),
  bateriaMin: z
    .string()
    .trim()
    .min(1)
    .transform(Number)
    .pipe(z.number().finite().min(0).max(100))
    .optional(),
});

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

  app.get('/api/vehiculos', (req, res) => {
    const parsed = queryVehiculos.safeParse(req.query);
    if (!parsed.success) {
      res.status(422).json({ code: 'FILTRO_INVALIDO', message: 'Algún filtro de búsqueda no es válido.' });
      return;
    }
    const q = req.query;
    const filtros: Filtros = {};
    if (parsed.data.tipo) filtros.tipo = parsed.data.tipo;
    if (typeof q.estacionId === 'string' && q.estacionId !== '') filtros.estacionId = q.estacionId;
    if (q.soloDisponibles === 'true') filtros.soloDisponibles = true;
    if (parsed.data.bateriaMin !== undefined) filtros.bateriaMin = parsed.data.bateriaMin;
    if (typeof q.estado === 'string' && ESTADOS.includes(q.estado as EstadoVehiculo)) {
      filtros.estado = q.estado as EstadoVehiculo;
    }
    res.status(200).json(buscarVehiculos(todosLosVehiculos(db), filtros));
  });

  return app;
}

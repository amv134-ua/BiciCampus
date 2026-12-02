import express from 'express';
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
    const q = req.query;
    const filtros: Filtros = {};
    if (q.tipo === 'BICI' || q.tipo === 'PATINETE') filtros.tipo = q.tipo;
    if (typeof q.estacionId === 'string' && q.estacionId !== '') filtros.estacionId = q.estacionId;
    if (q.soloDisponibles === 'true') filtros.soloDisponibles = true;
    if (typeof q.bateriaMin === 'string' && q.bateriaMin.trim() !== '' && Number.isFinite(Number(q.bateriaMin))) {
      filtros.bateriaMin = Number(q.bateriaMin);
    }
    if (typeof q.estado === 'string' && ESTADOS.includes(q.estado as EstadoVehiculo)) {
      filtros.estado = q.estado as EstadoVehiculo;
    }
    res.status(200).json(buscarVehiculos(todosLosVehiculos(db), filtros));
  });

  return app;
}

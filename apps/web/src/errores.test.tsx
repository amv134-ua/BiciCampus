import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AvisoError } from './AvisoError';
import { MENSAJES, mensajeDeError } from './errores';

const CODIGOS = [
  'FILTRO_INVALIDO', 'ESTACION_NO_ENCONTRADA', 'ROL_NO_AUTORIZADO', 'VEHICULO_NO_ENCONTRADO',
  'PRESTAMO_NO_ENCONTRADO', 'PETICION_INVALIDA', 'FUERA_DE_SERVICIO', 'VEHICULO_NO_DISPONIBLE',
  'USUARIO_BLOQUEADO', 'PRESTAMO_ACTIVO', 'BATERIA_INSUFICIENTE', 'RESERVA_CADUCADA',
  'NO_ES_TITULAR', 'PRESTAMO_NO_EN_CURSO', 'ESTACION_NO_OPERATIVA', 'ESTACION_LLENA',
];

describe('errores', () => {
  it('[US-22] UI Cada código de E1 y E2 tiene mensaje propio', () => {
    expect(CODIGOS).toHaveLength(16);
    for (const c of CODIGOS) {
      const m = mensajeDeError(c, 'de la API');
      expect(MENSAJES[c], c).toBeDefined();
      expect(m).not.toBe(c);
      expect(m).not.toBe('de la API');
      expect(m.length).toBeGreaterThan(10);
    }
  });

  it('[US-40] UI Cada código de reportar tiene mensaje propio', () => {
    for (const c of ['DESCRIPCION_INVALIDA', 'TIPO_NO_APLICABLE', 'INCIDENCIA_DUPLICADA', 'LIMITE_INCIDENCIAS']) {
      const m = mensajeDeError(c, 'de la API');
      expect(MENSAJES[c], c).toBeDefined();
      expect(m).not.toBe(c);
      expect(m).not.toBe('de la API');
      expect(m.length).toBeGreaterThan(10);
    }
  });

  it('[US-17] UI Cada código de tareas tiene mensaje propio', () => {
    const textos = new Set<string>();
    for (const c of ['TAREA_NO_PENDIENTE', 'CUPO_OPERARIO', 'TAREA_NO_ENCONTRADA']) {
      const m = mensajeDeError(c, 'de la API');
      expect(MENSAJES[c], c).toBeDefined();
      expect(m).not.toBe(c);
      expect(m).not.toBe('de la API');
      expect(m.length).toBeGreaterThan(10);
      textos.add(m);
    }
    expect(textos.size).toBe(3);
  });

  it('[US-18] UI Cada código de completar tiene mensaje propio', () => {
    const textos = new Set<string>();
    const codigos = ['TAREA_NO_ASIGNADA', 'NO_ES_TITULAR', 'VEHICULOS_INSUFICIENTES', 'VEHICULO_NO_DISPONIBLE', 'ESTACION_LLENA', 'PETICION_INVALIDA'];
    for (const c of codigos) {
      const m = mensajeDeError(c, 'de la API');
      expect(MENSAJES[c], c).toBeDefined();
      expect(m).not.toBe(c);
      expect(m).not.toBe('de la API');
      expect(m.length).toBeGreaterThan(10);
      textos.add(m);
    }
    expect(textos.size).toBe(codigos.length);
  });

  it('[US-47] UI Cada código de la cola tiene mensaje propio', () => {
    for (const c of ['TRANSICION_INVALIDA', 'INCIDENCIA_NO_ENCONTRADA']) {
      const m = mensajeDeError(c, 'de la API');
      expect(MENSAJES[c], c).toBeDefined();
      expect(m).not.toBe(c);
      expect(m).not.toBe('de la API');
      expect(m.length).toBeGreaterThan(10);
    }
  });

  it('[US-22] UI Código desconocido', () => {
    render(<AvisoError error={{ code: 'OTRO_CODIGO', message: 'Mensaje de la API' }} />);
    const aviso = screen.getByRole('alert');
    expect(aviso).toHaveTextContent('OTRO_CODIGO');
    expect(aviso).toHaveTextContent('Mensaje de la API');
  });

  it('[US-22] UI Servidor no disponible', () => {
    render(<AvisoError error={{ code: 'SIN_CONEXION', message: '' }} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/no se pudo contactar con el servidor/i);
  });
});

import { describe, it, expect, vi } from 'vitest';
import { crearApi, ErrorApi } from './api';

function respuesta(estado: number, cuerpo: unknown) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });
}

describe('cliente de la API', () => {
  it('envía X-Usuario-Id en cada petición', async () => {
    const f = vi.fn().mockResolvedValue(respuesta(200, []));
    await crearApi(f, 'u2').estaciones();
    expect(f.mock.calls[0][1].headers['X-Usuario-Id']).toBe('u2');
  });

  it('un 4xx con { code, message } lanza ErrorApi', async () => {
    const f = vi.fn().mockResolvedValue(respuesta(409, { code: 'ESTACION_LLENA', message: 'x' }));
    await expect(crearApi(f, 'u1').reservar('B-001')).rejects.toMatchObject({ code: 'ESTACION_LLENA' });
    await expect(crearApi(f, 'u1').reservar('B-001')).rejects.toBeInstanceOf(ErrorApi);
  });

  it('si fetch falla lanza SIN_CONEXION', async () => {
    const f = vi.fn().mockRejectedValue(new TypeError('red'));
    await expect(crearApi(f, 'u1').estaciones()).rejects.toMatchObject({ code: 'SIN_CONEXION' });
  });

  it('vehiculos envía solo los filtros rellenados', async () => {
    const f = vi.fn().mockResolvedValue(respuesta(200, []));
    await crearApi(f, 'u1').vehiculos({ tipo: 'PATINETE', bateriaMin: '20' });
    expect(f.mock.calls[0][0]).toBe('/api/vehiculos?tipo=PATINETE&bateriaMin=20');
  });
});

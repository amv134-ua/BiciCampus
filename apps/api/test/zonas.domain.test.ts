import { describe, expect, it } from 'vitest';
import { puedeCrearZona } from '../src/domain/usuarios.js';
import { ordenarZonas, siguienteIdZona, validarAltaZona } from '../src/domain/zonas.js';

describe('puedeCrearZona', () => {
  it('solo el GESTOR puede crear zonas', () => {
    expect(puedeCrearZona('GESTOR')).toBe(true);
    expect(puedeCrearZona('USUARIO')).toBe(false);
    expect(puedeCrearZona('OPERARIO')).toBe(false);
    expect(puedeCrearZona(undefined)).toBe(false);
  });
});

describe('validarAltaZona', () => {
  it('acepta un alta válida y recorta el nombre', () => {
    expect(validarAltaZona({ nombre: '  Zona de prueba  ', tipo: 'LIBRE' })).toEqual({
      ok: true,
      alta: { nombre: 'Zona de prueba', tipo: 'LIBRE' },
    });
  });

  it('rechaza nombre vacío, solo espacios, tipo fuera de catálogo y cuerpos incompletos', () => {
    expect(validarAltaZona({ nombre: '', tipo: 'LIBRE' }).ok).toBe(false);
    expect(validarAltaZona({ nombre: '   ', tipo: 'LIBRE' }).ok).toBe(false);
    expect(validarAltaZona({ nombre: 'X', tipo: 'OTRA' }).ok).toBe(false);
    expect(validarAltaZona({ nombre: 'X' }).ok).toBe(false);
    expect(validarAltaZona(undefined).ok).toBe(false);
  });
});

describe('ids y orden de zonas', () => {
  it('el siguiente id tiene mínimo dos cifras y pasa de Z-99 a Z-100', () => {
    expect(siguienteIdZona(['Z-01', 'Z-02', 'Z-03'])).toBe('Z-04');
    expect(siguienteIdZona(['Z-01', 'Z-99'])).toBe('Z-100');
  });

  it('ordena por sufijo numérico: Z-100 después de Z-99', () => {
    const z = (id: string) => ({ id, nombre: id, tipo: 'LIBRE' as const });
    expect(ordenarZonas([z('Z-100'), z('Z-02'), z('Z-99'), z('Z-10')]).map((x) => x.id)).toEqual([
      'Z-02',
      'Z-10',
      'Z-99',
      'Z-100',
    ]);
  });
});

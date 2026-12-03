import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

function json(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });
}

const AHORA = () => Date.parse('2026-12-01T08:10:00.000Z');

const tarea = (o: Partial<Record<string, unknown>> = {}) => ({
  id: 'TA-0001',
  tipo: 'REPONER',
  estacionId: 'ST-07',
  vehiculoId: null,
  cantidad: 6,
  prioridad: 'ALTA',
  estado: 'PENDIENTE',
  asignadaA: null,
  creadaEn: '2026-12-01T07:45:00.000Z',
  hechaEn: null,
  ...o,
});
const RECARGAR = tarea({
  id: 'TA-0002',
  tipo: 'RECARGAR',
  estacionId: 'ST-07',
  vehiculoId: 'P-018',
  cantidad: null,
  prioridad: 'BAJA',
});
const INCIDENCIA = {
  id: 'INC-0001',
  vehiculoId: 'B-060',
  usuarioId: 'u2',
  tipo: 'FRENOS',
  gravedad: 'GRAVE',
  descripcion: 'Freno trasero sin respuesta',
  estado: 'ABIERTA',
  creadaEn: '2026-11-29T09:00:00.000Z',
  resueltaEn: null,
};

const estacion = (id: string, nombre: string) => ({
  id,
  nombre,
  capacidad: 12,
  bicisDisponibles: 5,
  patinetesDisponibles: 1,
  docksLibres: 6,
  semaforo: 'NORMAL',
});
const ESTACIONES = [estacion('ST-01', 'Ágora'), estacion('ST-02', 'Biblioteca'), estacion('ST-05', 'Rectorado'), estacion('ST-07', 'CPI')];

async function abrir(
  tareas: () => Response | Promise<Response>,
  tomar?: () => Response | Promise<Response>,
  completar?: (init?: RequestInit) => Response | Promise<Response>,
  usuario = 'u4',
) {
  const fetchFn = vi.fn(async (entrada: string, init?: RequestInit) => {
    const clave = `${init?.method ?? 'GET'} ${entrada}`;
    if (clave === 'GET /api/estaciones') return json(ESTACIONES);
    if (/^POST \/api\/tareas\/TA-\d+\/completar$/.test(clave) && completar) return completar(init);
    if (clave === 'GET /api/prestamos/en-curso') return json({ prestamo: null });
    if (clave === 'GET /api/incidencias') return json([INCIDENCIA]);
    if (clave === 'GET /api/tareas') return tareas();
    if (clave === 'POST /api/tareas/TA-0001/tomar' && tomar) return tomar();
    throw new TypeError(`ruta no simulada: ${clave}`);
  });
  const user = userEvent.setup();
  render(<App fetchFn={fetchFn} ahora={AHORA} />);
  await user.selectOptions(screen.getByLabelText('Usuario'), usuario);
  await user.click(screen.getByRole('button', { name: 'Cola del operario' }));
  return { user, fetchFn };
}

describe('Sección de tareas de la Cola del operario', () => {
  it('[US-16] UI Pantalla de la cola con tareas', async () => {
    await abrir(() => json([tarea(), RECARGAR]));
    const seccion = await screen.findByRole('region', { name: 'Tareas' });
    const filas = within(seccion).getAllByRole('listitem');
    expect(filas).toHaveLength(2);
    expect(filas[0]).toHaveTextContent('Reponer');
    expect(filas[0]).toHaveTextContent('ST-07');
    expect(filas[0]).toHaveTextContent('ALTA');
    expect(filas[0]).toHaveTextContent('PENDIENTE');
    expect(filas[1]).toHaveTextContent('Recargar');
    expect(filas[1]).toHaveTextContent('P-018');
    expect(await screen.findByText('«Freno trasero sin respuesta»')).toBeInTheDocument();
  });

  it('[US-16] UI Sin tareas abiertas', async () => {
    await abrir(() => json([]));
    expect(await screen.findByText('No hay tareas abiertas')).toBeInTheDocument();
  });

  it('[US-16] UI Error al pedir las tareas', async () => {
    await abrir(() => json({ code: 'ROL_NO_AUTORIZADO', message: 'x' }, 422));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('ROL_NO_AUTORIZADO');
    expect(aviso.textContent ?? '').not.toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-17] UI Tomar una tarea', async () => {
    const { user } = await abrir(
      () => json([tarea()]),
      () => json(tarea({ estado: 'ASIGNADA', asignadaA: 'u4' })),
    );
    const seccion = await screen.findByRole('region', { name: 'Tareas' });
    await user.click(await within(seccion).findByRole('button', { name: 'Tomar' }));
    const fila = await within(seccion).findByText('ASIGNADA');
    expect(fila.closest('li')).toHaveTextContent('u4');
    expect(within(seccion).queryByRole('button', { name: 'Tomar' })).toBeNull();
  });

  it('[US-17] UI Cupo completo', async () => {
    const { user } = await abrir(
      () => json([tarea()]),
      () => json({ code: 'CUPO_OPERARIO', message: 'x' }, 409),
    );
    const seccion = await screen.findByRole('region', { name: 'Tareas' });
    await user.click(await within(seccion).findByRole('button', { name: 'Tomar' }));
    const aviso = await within(seccion).findByRole('alert');
    expect(aviso).toHaveTextContent('CUPO_OPERARIO');
    expect(aviso).toHaveTextContent('3 tareas asignadas');
    expect(within(seccion).getByText('PENDIENTE')).toBeInTheDocument();
    expect(within(seccion).getByRole('button', { name: 'Tomar' })).toBeInTheDocument();
  });

  it('[US-18] UI Completar una reposición', async () => {
    const completar = vi.fn(() => json(tarea({ estado: 'HECHA', asignadaA: 'u4', hechaEn: '2026-12-01T08:10:00.000Z' })));
    const { user, fetchFn } = await abrir(() => json([tarea({ estado: 'ASIGNADA', asignadaA: 'u4' })]), undefined, completar);
    const seccion = await screen.findByRole('region', { name: 'Tareas' });
    await user.click(await within(seccion).findByRole('button', { name: 'Completar' }));
    const origen = await within(seccion).findByLabelText('Estación de origen');
    expect(within(origen).queryByRole('option', { name: /ST-07/ })).toBeNull();
    await user.selectOptions(origen, 'ST-01');
    await user.type(within(seccion).getByLabelText('Vehículos'), 'B-001, B-002');
    await user.click(within(seccion).getByRole('button', { name: 'Enviar' }));
    await within(seccion).findByText('No hay tareas abiertas');
    const llamada = fetchFn.mock.calls.find(([r]) => r === '/api/tareas/TA-0001/completar');
    expect(llamada?.[1]?.method).toBe('POST');
    expect(JSON.parse(String(llamada?.[1]?.body))).toEqual({ origenId: 'ST-01', vehiculoIds: ['B-001', 'B-002'] });
  });

  it('[US-19] UI Completar una retirada', async () => {
    const completar = vi.fn(() => json(tarea({ tipo: 'RETIRAR', estacionId: 'ST-02', estado: 'HECHA', asignadaA: 'u4' })));
    const { user, fetchFn } = await abrir(
      () => json([tarea({ tipo: 'RETIRAR', estacionId: 'ST-02', estado: 'ASIGNADA', asignadaA: 'u4' })]),
      undefined,
      completar,
    );
    const seccion = await screen.findByRole('region', { name: 'Tareas' });
    await user.click(await within(seccion).findByRole('button', { name: 'Completar' }));
    await user.selectOptions(await within(seccion).findByLabelText('Estación de destino'), 'ST-05');
    await user.type(within(seccion).getByLabelText('Vehículos'), 'B-001');
    await user.click(within(seccion).getByRole('button', { name: 'Enviar' }));
    await within(seccion).findByText('No hay tareas abiertas');
    const llamada = fetchFn.mock.calls.find(([r]) => r === '/api/tareas/TA-0001/completar');
    expect(JSON.parse(String(llamada?.[1]?.body))).toEqual({ destinoId: 'ST-05', vehiculoIds: ['B-001'] });
  });

  it('[US-20] UI Completar una recogida', async () => {
    const recoger = tarea({ tipo: 'RECOGER', estacionId: null, vehiculoId: 'P-017', cantidad: null, estado: 'ASIGNADA', asignadaA: 'u4' });
    const completar = vi.fn(() => json({ ...recoger, estado: 'HECHA' }));
    const { user, fetchFn } = await abrir(() => json([recoger]), undefined, completar);
    const seccion = await screen.findByRole('region', { name: 'Tareas' });
    await user.click(await within(seccion).findByRole('button', { name: 'Completar' }));
    await user.selectOptions(await within(seccion).findByLabelText('Estación de destino'), 'ST-02');
    expect(within(seccion).queryByLabelText('Vehículos')).toBeNull();
    await user.click(within(seccion).getByRole('button', { name: 'Enviar' }));
    await within(seccion).findByText('No hay tareas abiertas');
    const llamada = fetchFn.mock.calls.find(([r]) => r === '/api/tareas/TA-0001/completar');
    expect(JSON.parse(String(llamada?.[1]?.body))).toEqual({ estacionId: 'ST-02' });
  });

  it('[US-20] UI Completar una recarga', async () => {
    const recargar = { ...RECARGAR, estado: 'ASIGNADA', asignadaA: 'u4' };
    const completar = vi.fn(() => json({ ...recargar, estado: 'HECHA' }));
    const { user, fetchFn } = await abrir(() => json([recargar]), undefined, completar);
    const seccion = await screen.findByRole('region', { name: 'Tareas' });
    await user.click(await within(seccion).findByRole('button', { name: 'Completar' }));
    await within(seccion).findByText('No hay tareas abiertas');
    const llamada = fetchFn.mock.calls.find(([r]) => r === '/api/tareas/TA-0002/completar');
    expect(llamada?.[1]?.method).toBe('POST');
    expect(llamada?.[1]?.body).toBeUndefined();
  });

  it('[US-18] UI Solo el titular ve «Completar»', async () => {
    await abrir(() => json([tarea(), tarea({ id: 'TA-0003', estado: 'ASIGNADA', asignadaA: 'u9' })]));
    const seccion = await screen.findByRole('region', { name: 'Tareas' });
    expect(await within(seccion).findAllByRole('listitem')).toHaveLength(2);
    expect(within(seccion).queryByRole('button', { name: 'Completar' })).toBeNull();
  });

  it('[US-18] UI Estación llena a la vista', async () => {
    const { user } = await abrir(
      () => json([tarea({ estado: 'ASIGNADA', asignadaA: 'u4' })]),
      undefined,
      () => json({ code: 'ESTACION_LLENA', message: 'x' }, 409),
    );
    const seccion = await screen.findByRole('region', { name: 'Tareas' });
    await user.click(await within(seccion).findByRole('button', { name: 'Completar' }));
    await user.selectOptions(await within(seccion).findByLabelText('Estación de origen'), 'ST-01');
    await user.type(within(seccion).getByLabelText('Vehículos'), 'B-001');
    await user.click(within(seccion).getByRole('button', { name: 'Enviar' }));
    const aviso = await within(seccion).findByRole('alert');
    expect(aviso).toHaveTextContent('ESTACION_LLENA');
    expect(aviso).toHaveTextContent('no tiene docks libres');
    expect(within(seccion).getByText('ASIGNADA')).toBeInTheDocument();
    expect(within(seccion).getByRole('button', { name: 'Completar' })).toBeInTheDocument();
  });
});

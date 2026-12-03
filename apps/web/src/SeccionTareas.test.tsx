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

async function abrir(tareas: () => Response | Promise<Response>, tomar?: () => Response | Promise<Response>) {
  const fetchFn = vi.fn(async (entrada: string, init?: RequestInit) => {
    const clave = `${init?.method ?? 'GET'} ${entrada}`;
    if (clave === 'GET /api/estaciones') return json([]);
    if (clave === 'GET /api/prestamos/en-curso') return json({ prestamo: null });
    if (clave === 'GET /api/incidencias') return json([INCIDENCIA]);
    if (clave === 'GET /api/tareas') return tareas();
    if (clave === 'POST /api/tareas/TA-0001/tomar' && tomar) return tomar();
    throw new TypeError(`ruta no simulada: ${clave}`);
  });
  const user = userEvent.setup();
  render(<App fetchFn={fetchFn} ahora={AHORA} />);
  await user.selectOptions(screen.getByLabelText('Usuario'), 'u4');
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
});

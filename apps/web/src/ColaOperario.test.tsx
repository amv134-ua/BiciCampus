import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

function json(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });
}

const AHORA = () => Date.parse('2026-12-01T08:10:00.000Z');

const inc = (o: Partial<Record<string, unknown>> = {}) => ({
  id: 'INC-0001',
  vehiculoId: 'B-060',
  usuarioId: 'u2',
  tipo: 'FRENOS',
  gravedad: 'GRAVE',
  descripcion: 'Freno trasero sin respuesta',
  estado: 'ABIERTA',
  creadaEn: '2026-11-29T09:00:00.000Z',
  resueltaEn: null,
  ...o,
});
const LEVE = inc({
  id: 'INC-0002',
  vehiculoId: 'B-004',
  tipo: 'LUCES',
  gravedad: 'LEVE',
  descripcion: 'Luz trasera no enciende',
  creadaEn: '2026-11-28T09:00:00.000Z',
});

type Respuesta = Response | (() => Response | Promise<Response>);

async function abrirCola(rutas: Record<string, Respuesta[] | Respuesta>, usuario = 'u4') {
  const llamadas: { clave: string; cuerpo?: string }[] = [];
  const fetchFn = vi.fn(async (entrada: string, init?: RequestInit) => {
    const clave = `${init?.method ?? 'GET'} ${entrada}`;
    llamadas.push({ clave, cuerpo: init?.body as string | undefined });
    if (clave === 'GET /api/estaciones') return json([]);
    if (clave === 'GET /api/prestamos/en-curso') return json({ prestamo: null });
    if (clave === 'GET /api/tareas' && rutas[clave] === undefined) return json([]);
    const r = rutas[clave];
    if (r === undefined) throw new TypeError(`ruta no simulada: ${clave}`);
    if (Array.isArray(r)) {
      const siguiente = r.length > 1 ? r.shift()! : r[0]!;
      return typeof siguiente === 'function' ? (siguiente as () => Response)() : siguiente;
    }
    return typeof r === 'function' ? r() : r;
  });
  const user = userEvent.setup();
  render(<App fetchFn={fetchFn} ahora={AHORA} />);
  await user.selectOptions(screen.getByLabelText('Usuario'), usuario);
  await user.click(screen.getByRole('button', { name: 'Cola del operario' }));
  return { user, llamadas };
}

describe('Cola del operario · acceso y pantalla', () => {
  it('[US-46] UI El botón solo aparece para el operario', async () => {
    const fetchFn = vi.fn(async (entrada: string) =>
      entrada === '/api/prestamos/en-curso' ? json({ prestamo: null }) : json([]),
    );
    const user = userEvent.setup();
    render(<App fetchFn={fetchFn} ahora={AHORA} />);
    const boton = () => screen.queryByRole('button', { name: 'Cola del operario' });
    expect(boton()).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Usuario'), 'u4');
    expect(boton()).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Panel de flota' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Usuario'), 'u5');
    expect(boton()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Panel de flota' })).toBeInTheDocument();
  });

  it('[US-46] UI Pantalla de la cola (R10)', async () => {
    const { llamadas } = await abrirCola({ 'GET /api/incidencias': json([inc(), LEVE]) });
    const filas = await screen.findAllByRole('listitem');
    expect(filas).toHaveLength(2);
    expect(filas[0]).toHaveTextContent('GRAVE B-060 Frenos «Freno trasero sin respuesta» ABIERTA Tomar');
    expect(filas[1]).toHaveTextContent('LEVE B-004 Luces «Luz trasera no enciende» ABIERTA Tomar');
    expect(within(filas[0]!).getByRole('button', { name: 'Tomar' })).toBeInTheDocument();
    expect(llamadas.some((l) => l.clave === 'GET /api/incidencias')).toBe(true);
  });

  it('[US-46] UI Las resueltas no salen en la cola', async () => {
    await abrirCola({ 'GET /api/incidencias': json([inc(), inc({ id: 'INC-0003', vehiculoId: 'B-005', estado: 'RESUELTA' })]) });
    const filas = await screen.findAllByRole('listitem');
    expect(filas).toHaveLength(1);
    expect(filas[0]).toHaveTextContent('B-060');
  });

  it('[US-46] UI Cola vacía', async () => {
    await abrirCola({ 'GET /api/incidencias': json([]) });
    expect(await screen.findByText('No hay incidencias abiertas')).toBeInTheDocument();
  });

  it('[US-46] UI Error al cargar la cola', async () => {
    await abrirCola({
      'GET /api/incidencias': json({ code: 'ROL_NO_AUTORIZADO', message: 'de la API' }, 422),
    });
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('ROL_NO_AUTORIZADO');
    expect(aviso).toHaveTextContent('Tu usuario no puede realizar esta acción');
  });
});

describe('Cola del operario · tomar y resolver', () => {
  it('[US-47] UI Botones de la cola (R9)', async () => {
    const { user, llamadas } = await abrirCola({
      'GET /api/incidencias': json([inc()]),
      'PATCH /api/incidencias/INC-0001': json(inc({ estado: 'EN_REPARACION' })),
    });
    await user.click(await screen.findByRole('button', { name: 'Tomar' }));
    const fila = (await screen.findAllByRole('listitem'))[0]!;
    expect(fila).toHaveTextContent('EN_REPARACION');
    expect(within(fila).getByRole('button', { name: 'Resolver' })).toBeInTheDocument();
    expect(llamadas.find((l) => l.clave === 'PATCH /api/incidencias/INC-0001')?.cuerpo).toBe(
      JSON.stringify({ estado: 'EN_REPARACION' }),
    );
  });

  it('[US-47] UI Error al tomar', async () => {
    const { user } = await abrirCola({
      'GET /api/incidencias': json([inc()]),
      'PATCH /api/incidencias/INC-0001': json({ code: 'TRANSICION_INVALIDA', message: 'de la API' }, 409),
    });
    await user.click(await screen.findByRole('button', { name: 'Tomar' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('TRANSICION_INVALIDA');
    expect(aviso).toHaveTextContent('Ese cambio de estado no está permitido');
    expect(aviso).toHaveFocus();
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('ABIERTA');
    expect(screen.getByRole('button', { name: 'Tomar' })).toBeInTheDocument();
  });

  it('[US-48] UI Pantalla tras resolver (R11)', async () => {
    const { user, llamadas } = await abrirCola({
      'GET /api/incidencias': [json([inc({ estado: 'EN_REPARACION' })]), json([])],
      'PATCH /api/incidencias/INC-0001': json(inc({ estado: 'RESUELTA' })),
    });
    await user.click(await screen.findByRole('button', { name: 'Resolver' }));
    expect(await screen.findByText('No hay incidencias abiertas')).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(llamadas.find((l) => l.clave === 'PATCH /api/incidencias/INC-0001')?.cuerpo).toBe(
      JSON.stringify({ estado: 'RESUELTA' }),
    );
    expect(llamadas.filter((l) => l.clave === 'GET /api/incidencias')).toHaveLength(2);
  });
});

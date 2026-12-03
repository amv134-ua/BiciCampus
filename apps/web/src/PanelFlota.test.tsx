import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

function json(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });
}

// Martes 1-dic-2026, 09:10 en Madrid (CET): 08:10Z.
const AHORA = () => Date.parse('2026-12-01T08:10:00.000Z');

const PANEL_BASE = {
  disponibilidadPct: 100,
  vehiculosDisponibles: 79,
  vehiculosOperativos: 79,
  viajesHoy: 0,
  ingresosHoyCent: 0,
  incidenciasAbiertas: { total: 1, graves: 1, leves: 0 },
  topEstaciones: [],
  tareasAbiertas: 0,
  tiempoMedioResolucionMin: 0,
};

async function abrirPanel(panel: object | Response = {}, usuario = 'u5') {
  const llamadas: { clave: string; usuario?: string }[] = [];
  const fetchFn = vi.fn(async (entrada: string, init?: RequestInit) => {
    const clave = `${init?.method ?? 'GET'} ${entrada}`;
    llamadas.push({ clave, usuario: (init?.headers as Record<string, string> | undefined)?.['X-Usuario-Id'] });
    if (clave === 'GET /api/estaciones') return json([]);
    if (clave === 'GET /api/prestamos/en-curso') return json({ prestamo: null });
    if (clave === 'GET /api/panel') return panel instanceof Response || panel instanceof Promise ? panel : json({ ...PANEL_BASE, ...panel });
    throw new TypeError(`ruta no simulada: ${clave}`);
  });
  const user = userEvent.setup();
  render(<App fetchFn={fetchFn} ahora={AHORA} />);
  await user.selectOptions(screen.getByLabelText('Usuario'), usuario);
  await user.click(screen.getByRole('button', { name: 'Panel de flota' }));
  return { user, llamadas };
}

describe('Panel de flota · acceso y título', () => {
  it('[US-49] UI El botón solo aparece para el gestor', async () => {
    const fetchFn = vi.fn(async (entrada: string) =>
      entrada === '/api/prestamos/en-curso' ? json({ prestamo: null }) : json([]),
    );
    const user = userEvent.setup();
    render(<App fetchFn={fetchFn} ahora={AHORA} />);
    expect(screen.queryByRole('button', { name: 'Panel de flota' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Usuario'), 'u5');
    expect(screen.getByRole('button', { name: 'Panel de flota' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Usuario'), 'u4');
    expect(screen.queryByRole('button', { name: 'Panel de flota' })).not.toBeInTheDocument();
  });

  it('[US-49] UI Título del panel', async () => {
    const { llamadas } = await abrirPanel();
    expect(await screen.findByRole('heading', { name: 'Panel de flota · hoy 01/12' })).toBeInTheDocument();
    expect(llamadas.find((l) => l.clave === 'GET /api/panel')?.usuario).toBe('u5');
  });

  it('[US-49] UI Error al cargar el panel', async () => {
    await abrirPanel(json({ code: 'ROL_NO_AUTORIZADO', message: 'x' }, 422));
    expect(await screen.findByText('ROL_NO_AUTORIZADO')).toBeInTheDocument();
    expect(screen.getByText('Tu usuario no puede realizar esta acción. Elige otro usuario.')).toBeInTheDocument();
  });

  it('[US-49] UI El panel se cierra al cambiar a un usuario no gestor y es excluyente con Mi cuenta', async () => {
    const { user } = await abrirPanel();
    expect(await screen.findByText('Disponibilidad 100,0 %')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Usuario'), 'u1');
    expect(screen.queryByRole('heading', { name: /Panel de flota/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Panel de flota' })).not.toBeInTheDocument();
  });
});

describe('Panel de flota · indicadores', () => {
  it('[US-49] UI Indicadores de disponibilidad, viajes, ingresos e incidencias', async () => {
    await abrirPanel({ disponibilidadPct: 98.7, viajesHoy: 1, ingresosHoyCent: 0 });
    expect(await screen.findByText('Disponibilidad 98,7 %')).toBeInTheDocument();
    expect(screen.getByText('Viajes hoy 1')).toBeInTheDocument();
    expect(screen.getByText('Ingresos 0,00 €')).toBeInTheDocument();
    expect(screen.getByText('Incidencias 1 (1 grave)')).toBeInTheDocument();
  });

  it('[US-49] UI Pantalla del panel con los indicadores de tareas', async () => {
    await abrirPanel({ tareasAbiertas: 3, tiempoMedioResolucionMin: 45 });
    expect(await screen.findByText('Tareas abiertas 3')).toBeInTheDocument();
    expect(screen.getByText('Tiempo medio de resolución 45 min')).toBeInTheDocument();
    expect(screen.getByText('Disponibilidad 100,0 %')).toBeInTheDocument();
    expect(screen.getByText('Viajes hoy 0')).toBeInTheDocument();
    expect(screen.getByText('Ingresos 0,00 €')).toBeInTheDocument();
    expect(screen.getByText('Incidencias 1 (1 grave)')).toBeInTheDocument();
  });

  it('[US-49] UI Sin tareas', async () => {
    await abrirPanel({ tareasAbiertas: 0, tiempoMedioResolucionMin: 0 });
    expect(await screen.findByText('Tareas abiertas 0')).toBeInTheDocument();
    expect(screen.getByText('Tiempo medio de resolución 0 min')).toBeInTheDocument();
  });

  it('[US-49] UI Disponibilidad con denominador cero', async () => {
    await abrirPanel({ disponibilidadPct: 0, vehiculosOperativos: 0 });
    expect(await screen.findByText('Disponibilidad 0,0 %')).toBeInTheDocument();
  });

  it('[US-49] UI Mientras carga se muestra el aviso', async () => {
    let resolver: (r: Response) => void = () => {};
    const pendiente = new Promise<Response>((r) => (resolver = r));
    await abrirPanel(pendiente as unknown as Response);
    expect(await screen.findByText('Cargando el panel…')).toBeInTheDocument();
    resolver(json(PANEL_BASE));
    await screen.findByText('Disponibilidad 100,0 %');
    expect(screen.queryByText('Cargando el panel…')).not.toBeInTheDocument();
  });

  it('[US-50] UI Ingresos en euros con coma', async () => {
    await abrirPanel({ ingresosHoyCent: 1100, viajesHoy: 1 });
    expect(await screen.findByText('Ingresos 11,00 €')).toBeInTheDocument();
    expect(screen.getByText('Viajes hoy 1')).toBeInTheDocument();
  });

  it('[US-51] UI Desglose de incidencias', async () => {
    await abrirPanel({ incidenciasAbiertas: { total: 2, graves: 1, leves: 1 } });
    expect(await screen.findByText('Incidencias 2 (1 grave)')).toBeInTheDocument();
  });

  it('[US-51] UI Incidencias graves en plural', async () => {
    await abrirPanel({ incidenciasAbiertas: { total: 3, graves: 2, leves: 1 } });
    expect(await screen.findByText('Incidencias 3 (2 graves)')).toBeInTheDocument();
  });

  it('[US-52] UI Top de estaciones', async () => {
    await abrirPanel({
      topEstaciones: [
        { estacionId: 'ST-01', nombre: 'Ágora', salidas: 3 },
        { estacionId: 'ST-06', nombre: 'Área Deportiva', salidas: 2 },
        { estacionId: 'ST-03', nombre: 'ETSINF', salidas: 1 },
      ],
    });
    expect(await screen.findByText('Top salidas (7 d): ST-01 Ágora · ST-06 Área Deportiva · ST-03 ETSINF')).toBeInTheDocument();
  });

  it('[US-52] UI Top vacío', async () => {
    await abrirPanel({ topEstaciones: [] });
    expect(await screen.findByText('Top salidas (7 d): sin salidas')).toBeInTheDocument();
  });
});

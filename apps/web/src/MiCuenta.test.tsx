import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

function json(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });
}

const ESTACIONES = [
  { id: 'ST-01', nombre: 'Ágora', capacidad: 16, bicisDisponibles: 10, patinetesDisponibles: 4, docksLibres: 2, semaforo: 'NORMAL' },
  { id: 'ST-05', nombre: 'ETSA', capacidad: 12, bicisDisponibles: 0, patinetesDisponibles: 0, docksLibres: 12, semaforo: 'VACIA' },
];

const CUENTA_BASE = {
  bono: null,
  prestamoEnCurso: null,
  pagadoHoyCent: 0,
  topeDiarioCent: 600,
  recargosHoyCent: 0,
  bloqueadoHasta: null,
  excesos30Dias: 0,
  historial: [],
};

const viaje = (id: string, codigo: string, vehiculoId: string, minutos: number, totalCent: number) => ({
  id,
  codigo,
  vehiculoId,
  usuarioId: 'u1',
  estacionOrigenId: 'ST-01',
  estacionDestinoId: 'ST-05',
  inicio: '2026-11-23T08:00:00.000Z',
  fin: '2026-11-23T09:00:00.000Z',
  minutos,
  estado: 'FINALIZADO',
  importeCent: totalCent,
  recargoCent: 0,
  totalCent,
  bonoAplicado: null,
});

// Martes 1-dic-2026, 09:10 en Madrid (CET): 08:10Z.
const AHORA = () => Date.parse('2026-12-01T08:10:00.000Z');

type Manejador = (init?: RequestInit) => Response | Promise<Response>;

async function abrirCuenta(cuenta: object, rutas: Record<string, Manejador> = {}, usuario = 'u1') {
  const llamadas: { clave: string; cuerpo?: string }[] = [];
  const tabla: Record<string, Manejador> = {
    'GET /api/estaciones': () => json(ESTACIONES),
    'GET /api/prestamos/en-curso': () => json({ prestamo: null }),
    [`GET /api/usuarios/${usuario}/cuenta`]: () => json({ ...CUENTA_BASE, ...cuenta }),
    ...rutas,
  };
  const fetchFn = vi.fn(async (entrada: string, init?: RequestInit) => {
    const clave = `${init?.method ?? 'GET'} ${entrada}`;
    llamadas.push({ clave, cuerpo: init?.body as string | undefined });
    const m = tabla[clave];
    if (!m) throw new TypeError(`ruta no simulada: ${clave}`);
    return m(init);
  });
  const user = userEvent.setup();
  render(<App fetchFn={fetchFn} ahora={AHORA} />);
  if (usuario !== 'u1') await user.selectOptions(screen.getByLabelText('Usuario'), usuario);
  await user.click(screen.getByRole('button', { name: 'Mi cuenta' }));
  await screen.findByRole('heading', { name: 'Mi cuenta' });
  return { user, llamadas };
}

describe('Mi cuenta · cargos y bloqueo', () => {
  it('[US-38] UI Total pagado hoy', async () => {
    await abrirCuenta({ pagadoHoyCent: 500, recargosHoyCent: 0 });
    expect(await screen.findByText('Hoy has pagado 5,00 € de 6,00 € (tope diario)')).toBeInTheDocument();
    expect(screen.queryByText(/de recargos/)).not.toBeInTheDocument();
  });

  it('[US-38] UI Recargos aparte', async () => {
    await abrirCuenta({ pagadoHoyCent: 600, recargosHoyCent: 500 });
    expect(await screen.findByText('Hoy has pagado 6,00 € de 6,00 € (tope diario)')).toBeInTheDocument();
    expect(screen.getByText('+ 5,00 € de recargos')).toBeInTheDocument();
  });

  it('[US-38] UI Bloqueo en lugar del aviso', async () => {
    await abrirCuenta({ bloqueadoHasta: '2026-11-27T09:00:00.000Z', excesos30Dias: 2 }, {}, 'u3');
    expect(await screen.findByText('Bloqueada hasta 27/11/2026 a las 10:00')).toBeInTheDocument();
    expect(screen.queryByText(/Llevas 1 exceso/)).not.toBeInTheDocument();
  });

  it('[US-38] UI Fecha de bloqueo en dd/mm/aaaa', async () => {
    await abrirCuenta({ bloqueadoHasta: '2026-11-27T09:00:00.000Z', excesos30Dias: 2 }, {}, 'u3');
    expect(await screen.findByText(/27\/11\/2026/)).toBeInTheDocument();
    expect(screen.queryByText(/2026-11-27/)).not.toBeInTheDocument();
  });

  it('[US-38] UI Aviso de un exceso', async () => {
    await abrirCuenta({ excesos30Dias: 1 });
    expect(
      await screen.findByText('Llevas 1 exceso de uso en los últimos 30 días. Al segundo: 7 días bloqueada.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Bloqueada hasta/)).not.toBeInTheDocument();
  });

  it('[US-38] UI Sin excesos no hay aviso', async () => {
    await abrirCuenta({ excesos30Dias: 0 });
    await screen.findByText(/Hoy has pagado/);
    expect(screen.queryByText(/Bloqueada hasta/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Llevas 1 exceso/)).not.toBeInTheDocument();
  });
});

describe('Mi cuenta · bono, viaje en curso e historial', () => {
  it('[US-39] UI Sin bono', async () => {
    await abrirCuenta({ bono: null });
    expect(await screen.findByText('Bono: ninguno')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Contratar bono' })).toBeInTheDocument();
  });

  it('[US-39] UI Con bono vigente se muestran sus fechas y no se ofrece contratar', async () => {
    await abrirCuenta({ bono: { id: 'BN-001', tipo: 'PLUS', desde: '2026-11-15', hasta: '2026-12-14' } }, {}, 'u2');
    expect(await screen.findByText('Bono Plus del 15/11/2026 al 14/12/2026')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Contratar bono' })).not.toBeInTheDocument();
  });

  it('[US-39] UI Historial y viaje en curso', async () => {
    await abrirCuenta({
      prestamoEnCurso: { ...viaje('PR-9', 'BC-7K3Q', 'B-001', 0, 0), estado: 'EN_CURSO', fin: null, minutos: null },
      historial: [viaje('PR-2', 'BC-AAAA', 'B-014', 46, 100), viaje('PR-1', 'BC-BBBB', 'P-003', 10, 200)],
    });
    const curso = await screen.findByRole('region', { name: 'Viaje en curso' });
    expect(within(curso).getByText('BC-7K3Q')).toBeInTheDocument();
    const filas = within(screen.getByRole('list', { name: 'Historial de viajes' })).getAllByRole('listitem');
    expect(filas).toHaveLength(2);
    expect(filas[0]).toHaveTextContent('BC-AAAA · B-014 · Ágora → ETSA · 23/11/2026 · 46 min · 1,00 €');
    expect(filas[1]).toHaveTextContent('BC-BBBB · P-003 · Ágora → ETSA · 23/11/2026 · 10 min · 2,00 €');
  });

  it('[US-39] UI Historial vacío', async () => {
    await abrirCuenta({ historial: [] });
    expect(await screen.findByText('Aún no has hecho ningún viaje')).toBeInTheDocument();
  });

  it('[US-39] UI Bono vigente con fechas en español', async () => {
    await abrirCuenta({ bono: { id: 'BN-001', tipo: 'PLUS', desde: '2026-11-15', hasta: '2026-12-14' } }, {}, 'u2');
    expect(await screen.findByText(/del 15\/11\/2026 al 14\/12\/2026/)).toBeInTheDocument();
    expect(screen.queryByText(/2026-11-15/)).not.toBeInTheDocument();
  });

  it('[US-39] UI Sin viaje en curso', async () => {
    await abrirCuenta({ prestamoEnCurso: null });
    expect(await screen.findByText('No tienes ningún viaje en curso')).toBeInTheDocument();
  });
});

describe('Mi cuenta · contratar bono', () => {
  it('[US-37] UI La fecha de inicio viene rellenada con hoy', async () => {
    const { user } = await abrirCuenta({});
    await user.click(await screen.findByRole('button', { name: 'Contratar bono' }));
    expect(screen.getByLabelText('Fecha de inicio')).toHaveValue('2026-12-01');
  });

  it('[US-37] UI Contratar un bono', async () => {
    let contratado = false;
    const { user, llamadas } = await abrirCuenta(
      {},
      {
        'POST /api/usuarios/u1/bonos': () => {
          contratado = true;
          return json({ id: 'BN-003', usuarioId: 'u1', tipo: 'PLUS', desde: '2026-12-01', hasta: '2026-12-30' }, 201);
        },
        'GET /api/usuarios/u1/cuenta': () =>
          json(contratado ? { ...CUENTA_BASE, bono: { id: 'BN-003', tipo: 'PLUS', desde: '2026-12-01', hasta: '2026-12-30' } } : CUENTA_BASE),
      },
    );
    await user.click(await screen.findByRole('button', { name: 'Contratar bono' }));
    await user.selectOptions(screen.getByLabelText('Tipo de bono'), 'BONO_PLUS');
    const fecha = screen.getByLabelText('Fecha de inicio');
    await user.clear(fecha);
    await user.type(fecha, '2026-12-01');
    await user.click(screen.getByRole('button', { name: 'Contratar' }));
    expect(await screen.findByText('Bono Plus del 01/12/2026 al 30/12/2026')).toBeInTheDocument();
    const envio = llamadas.find((l) => l.clave === 'POST /api/usuarios/u1/bonos')!;
    expect(JSON.parse(envio.cuerpo!)).toEqual({ tipo: 'BONO_PLUS', desde: '2026-12-01' });
    expect(screen.queryByRole('button', { name: 'Contratar bono' })).not.toBeInTheDocument();
  });

  it('[US-37] UI Error al contratar', async () => {
    const { user } = await abrirCuenta(
      {},
      { 'POST /api/usuarios/u2/bonos': () => json({ code: 'BONO_YA_ACTIVO', message: 'Ya activo.' }, 409) },
      'u2',
    );
    await user.click(await screen.findByRole('button', { name: 'Contratar bono' }));
    await user.click(screen.getByRole('button', { name: 'Contratar' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('BONO_YA_ACTIVO');
    expect(aviso).toHaveTextContent(/ya tienes un bono vigente/i);
    expect(aviso).toHaveFocus();
  });

  it('[US-37] UI Error de fecha no permitida con su mensaje en castellano', async () => {
    const { user } = await abrirCuenta(
      {},
      { 'POST /api/usuarios/u1/bonos': () => json({ code: 'FECHA_NO_PERMITIDA', message: 'x' }, 422) },
    );
    await user.click(await screen.findByRole('button', { name: 'Contratar bono' }));
    await user.click(screen.getByRole('button', { name: 'Contratar' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('FECHA_NO_PERMITIDA');
    expect(aviso).toHaveTextContent(/anterior a hoy/i);
  });

  it('[US-37] UI Los controles tienen nombre accesible', async () => {
    const { user } = await abrirCuenta({});
    await user.click(await screen.findByRole('button', { name: 'Contratar bono' }));
    expect(screen.getByRole('combobox', { name: 'Tipo de bono' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Fecha de inicio' })).toBeInTheDocument();
  });
});

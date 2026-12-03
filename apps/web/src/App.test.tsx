import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

type Manejador = (init?: RequestInit) => Response | Promise<Response>;

function json(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });
}

const ESTACIONES = [
  { id: 'ST-01', nombre: 'Ágora', capacidad: 16, bicisDisponibles: 10, patinetesDisponibles: 4, docksLibres: 2, semaforo: 'NORMAL' },
  { id: 'ST-05', nombre: 'ETSA', capacidad: 12, bicisDisponibles: 0, patinetesDisponibles: 0, docksLibres: 12, semaforo: 'VACIA' },
  { id: 'ST-07', nombre: 'CPI', capacidad: 8, bicisDisponibles: 5, patinetesDisponibles: 3, docksLibres: 0, semaforo: 'LLENA' },
];

const FICHA_ST01 = {
  ...ESTACIONES[0],
  vehiculos: [
    { id: 'B-001', tipo: 'BICI', estado: 'DISPONIBLE', bateria: null, reservable: true, marca: null },
    { id: 'P-001', tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 100, reservable: true, marca: null },
    { id: 'P-002', tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 80, reservable: true, marca: null },
  ],
};

const PRESTAMO = {
  id: 'PR-1',
  codigo: 'BC-7K3Q',
  vehiculoId: 'B-001',
  usuarioId: 'u1',
  estacionOrigenId: 'ST-01',
  inicio: '2026-12-03T09:00:00.000Z',
  fin: null,
  minutos: null,
  estado: 'EN_CURSO',
};
const AHORA_PRESTAMO = () => Date.parse(PRESTAMO.inicio) + (23 * 60 + 41) * 1000;

function servidor(rutas: Record<string, Manejador> = {}) {
  const base: Record<string, Manejador> = {
    'GET /api/estaciones': () => json(ESTACIONES),
    'GET /api/prestamos/en-curso': () => json({ prestamo: null }),
    'GET /api/estaciones/ST-01': () => json(FICHA_ST01),
  };
  const tabla = { ...base, ...rutas };
  const llamadas: { clave: string; usuario: string | undefined; cuerpo?: string }[] = [];
  const fetchFn = vi.fn(async (entrada: string, init?: RequestInit) => {
    const clave = `${init?.method ?? 'GET'} ${entrada}`;
    const cabeceras = init?.headers as Record<string, string> | undefined;
    llamadas.push({ clave, usuario: cabeceras?.['X-Usuario-Id'], cuerpo: init?.body as string | undefined });
    const m = tabla[clave];
    if (!m) throw new TypeError(`ruta no simulada: ${clave}`);
    return m(init);
  });
  const veces = (clave: string) => llamadas.filter((l) => l.clave === clave).length;
  return { fetchFn, llamadas, veces, tabla };
}

function fila(nombre: string) {
  return screen.getByRole('listitem', { name: nombre });
}

async function conFicha(rutas: Record<string, Manejador> = {}, ahora?: () => number) {
  const s = servidor(rutas);
  const user = userEvent.setup();
  render(<App fetchFn={s.fetchFn} ahora={ahora} />);
  await screen.findByRole('heading', { name: 'Ágora' });
  await user.click(within(fila('Ágora')).getByRole('button', { name: 'Ver' }));
  await screen.findByText(/Ficha de Ágora/);
  return { s, user };
}

describe('cabecera', () => {
  it('[US-1] UI El selector ofrece los cinco usuarios demo', async () => {
    const s = servidor();
    render(<App fetchFn={s.fetchFn} />);
    const selector = screen.getByLabelText('Usuario') as HTMLSelectElement;
    const opciones = within(selector).getAllByRole('option').map((o) => o.textContent);
    expect(opciones).toHaveLength(5);
    for (const [i, nombre] of ['Laia Ferrer', 'Marc Soler', 'Nerea Climent', 'Pau Gisbert', 'Joan Martí'].entries()) {
      expect(opciones[i]).toContain(`u${i + 1} ${nombre}`);
    }
    expect(selector.value).toBe('u1');
    await screen.findByRole('heading', { name: 'Ágora' });
  });

  it('[US-1] UI Las peticiones llevan el usuario elegido', async () => {
    const s = servidor();
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} />);
    await screen.findByRole('heading', { name: 'Ágora' });
    await user.selectOptions(screen.getByLabelText('Usuario'), 'u2');
    await waitFor(() => expect(s.llamadas.some((l) => l.usuario === 'u2')).toBe(true));
    const deU2 = s.llamadas.filter((l) => l.usuario === 'u2').map((l) => l.clave);
    expect(deU2).toContain('GET /api/prestamos/en-curso');
    expect(s.llamadas.filter((l) => l.clave === 'GET /api/estaciones').every((l) => l.usuario !== undefined)).toBe(true);
  });
});

describe('lista de estaciones', () => {
  it('[US-1] UI Cada estación muestra su disponibilidad', async () => {
    const s = servidor();
    render(<App fetchFn={s.fetchFn} />);
    await screen.findByRole('heading', { name: 'Ágora' });
    const f = within(fila('Ágora'));
    expect(f.getByText('10 bicis')).toBeInTheDocument();
    expect(f.getByText('4 patinetes')).toBeInTheDocument();
    expect(f.getByText('Docks libres 2')).toBeInTheDocument();
    expect(f.getByText('NORMAL')).toBeInTheDocument();
    expect(f.getByRole('button', { name: 'Ver' })).toBeInTheDocument();
  });

  it('[US-1] UI Singular con una sola unidad', async () => {
    const lista = [{ ...ESTACIONES[2], bicisDisponibles: 1, patinetesDisponibles: 1 }, ESTACIONES[1]];
    const s = servidor({ 'GET /api/estaciones': () => json(lista) });
    render(<App fetchFn={s.fetchFn} />);
    await screen.findByRole('heading', { name: 'CPI' });
    const f = within(fila('CPI'));
    expect(f.getByText('1 bici')).toBeInTheDocument();
    expect(f.getByText('1 patinete')).toBeInTheDocument();
    expect(within(fila('ETSA')).getByText('0 patinetes')).toBeInTheDocument();
    expect(screen.queryByText('1 bicis')).toBeNull();
  });

  it('[US-1] UI El semáforo se distingue por texto', async () => {
    const s = servidor();
    render(<App fetchFn={s.fetchFn} />);
    await screen.findByRole('heading', { name: 'Ágora' });
    expect(within(fila('CPI')).getByText('LLENA')).toBeInTheDocument();
    expect(within(fila('ETSA')).getByText('VACIA')).toBeInTheDocument();
  });
});

describe('ficha de estación', () => {
  it('[US-2] UI La ficha lista los vehículos de la estación', async () => {
    await conFicha();
    const b = screen.getByRole('listitem', { name: 'B-001' });
    expect(b).toHaveTextContent('DISPONIBLE');
    expect(screen.getByRole('listitem', { name: 'P-001' })).toHaveTextContent('Batería 100 %');
  });

  it('[US-4] UI Un patinete con batería baja lleva la marca', async () => {
    const ficha = {
      ...ESTACIONES[2],
      vehiculos: [{ id: 'P-018', tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 19, reservable: false, marca: 'batería baja' }],
    };
    const s = servidor({ 'GET /api/estaciones/ST-07': () => json(ficha) });
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} />);
    await screen.findByRole('heading', { name: 'CPI' });
    await user.click(within(fila('CPI')).getByRole('button', { name: 'Ver' }));
    const p = await screen.findByRole('listitem', { name: 'P-018' });
    expect(within(p).getByText('batería baja')).toBeInTheDocument();
    expect(within(p).getByRole('button', { name: 'Reservar (10 min)' })).toBeDisabled();
  });

  it('[US-2] UI Estación inexistente', async () => {
    const s = servidor({
      'GET /api/estaciones/ST-01': () => json({ code: 'ESTACION_NO_ENCONTRADA', message: 'No existe' }, 404),
    });
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} />);
    await screen.findByRole('heading', { name: 'Ágora' });
    await user.click(within(fila('Ágora')).getByRole('button', { name: 'Ver' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('ESTACION_NO_ENCONTRADA');
    expect(aviso).toHaveTextContent('La estación no existe');
  });
});

describe('búsqueda', () => {
  const PATINETES = [
    { id: 'P-001', tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 100, reservable: true, marca: null, estacionId: 'ST-01' },
    { id: 'P-002', tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 80, reservable: true, marca: null, estacionId: 'ST-01' },
  ];

  it('[US-3] UI Buscar patinetes con batería mínima', async () => {
    const s = servidor({ 'GET /api/vehiculos?tipo=PATINETE&bateriaMin=20': () => json(PATINETES) });
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} />);
    await screen.findByRole('heading', { name: 'Ágora' });
    await user.selectOptions(screen.getByLabelText('Tipo'), 'PATINETE');
    await user.type(screen.getByLabelText('Batería ≥'), '20');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('P-002')).toBeInTheDocument();
    expect(screen.getByText('P-001')).toBeInTheDocument();
    expect(s.veces('GET /api/vehiculos?tipo=PATINETE&bateriaMin=20')).toBe(1);
  });

  it('[US-3] UI Búsqueda sin resultados', async () => {
    const s = servidor({ 'GET /api/vehiculos': () => json([]) });
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} />);
    await screen.findByRole('heading', { name: 'Ágora' });
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('No hay vehículos que cumplan los filtros')).toBeInTheDocument();
  });

  it('[US-3] UI Los filtros tienen etiqueta', async () => {
    const s = servidor();
    render(<App fetchFn={s.fetchFn} />);
    expect(screen.getByLabelText('Tipo')).toBeInTheDocument();
    expect(screen.getByLabelText('Estación')).toBeInTheDocument();
    expect(screen.getByLabelText('Batería ≥')).toBeInTheDocument();
    expect(screen.getByLabelText('Solo disponibles')).toBeInTheDocument();
    await screen.findByRole('heading', { name: 'Ágora' });
  });

  it('[US-5] UI Batería fuera de rango', async () => {
    const s = servidor({
      'GET /api/vehiculos?tipo=PATINETE': () => json(PATINETES),
      'GET /api/vehiculos?bateriaMin=150': () => json({ code: 'FILTRO_INVALIDO', message: 'Filtro inválido' }, 422),
    });
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} />);
    await screen.findByRole('heading', { name: 'Ágora' });
    await user.selectOptions(screen.getByLabelText('Tipo'), 'PATINETE');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    await screen.findByText('P-002');
    await user.selectOptions(screen.getByLabelText('Tipo'), '');
    await user.type(screen.getByLabelText('Batería ≥'), '150');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('FILTRO_INVALIDO');
    expect(aviso).toHaveTextContent(/entre 0 y 100/);
    expect(screen.getByText('P-002')).toBeInTheDocument();
  });
});

describe('reservar y desbloquear', () => {
  it('[US-22] UI Reservar un vehículo', async () => {
    const { s, user } = await conFicha({
      'POST /api/vehiculos/P-002/reservar': () =>
        json({ id: 'R-1', vehiculoId: 'P-002', usuarioId: 'u1', creadaEn: '2026-12-03T08:10:00.000Z', expiraEn: '2026-12-03T08:20:00.000Z', estado: 'ACTIVA' }, 201),
    });
    const antes = { estaciones: s.veces('GET /api/estaciones'), ficha: s.veces('GET /api/estaciones/ST-01') };
    await user.click(within(screen.getByRole('listitem', { name: 'P-002' })).getByRole('button', { name: 'Reservar (10 min)' }));
    expect(await screen.findByText('Reservado hasta 09:20')).toBeInTheDocument();
    await waitFor(() => {
      expect(s.veces('GET /api/estaciones')).toBeGreaterThan(antes.estaciones);
      expect(s.veces('GET /api/estaciones/ST-01')).toBeGreaterThan(antes.ficha);
    });
  });

  it('[US-23] UI Desbloquear un vehículo', async () => {
    let prestamo: unknown = null;
    const { user } = await conFicha({
      'POST /api/vehiculos/B-001/desbloquear': () => {
        prestamo = PRESTAMO;
        return json(PRESTAMO, 201);
      },
      'GET /api/prestamos/en-curso': () => json({ prestamo }),
    });
    await user.click(within(screen.getByRole('listitem', { name: 'B-001' })).getByRole('button', { name: 'Desbloquear' }));
    expect(await screen.findByText('Tu préstamo BC-7K3Q')).toBeInTheDocument();
  });

  it('[US-23] UI Batería insuficiente al desbloquear', async () => {
    const ficha = {
      ...FICHA_ST01,
      vehiculos: [{ id: 'P-018', tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 19, reservable: false, marca: 'batería baja' }],
    };
    const { user } = await conFicha({
      'GET /api/estaciones/ST-01': () => json(ficha),
      'POST /api/vehiculos/P-018/desbloquear': () => json({ code: 'BATERIA_INSUFICIENTE', message: 'x' }, 409),
    });
    await user.click(within(screen.getByRole('listitem', { name: 'P-018' })).getByRole('button', { name: 'Desbloquear' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('BATERIA_INSUFICIENTE');
    expect(aviso).toHaveTextContent('menos del 20 % de batería');
  });

  it('[US-24] UI Fuera de horario', async () => {
    const ficha = {
      ...FICHA_ST01,
      vehiculos: [
        ...FICHA_ST01.vehiculos,
        { id: 'B-003', tipo: 'BICI', estado: 'DISPONIBLE', bateria: null, reservable: true, marca: null },
      ],
    };
    const { user } = await conFicha({
      'GET /api/estaciones/ST-01': () => json(ficha),
      'POST /api/vehiculos/B-003/reservar': () => json({ code: 'FUERA_DE_SERVICIO', message: 'x' }, 409),
    });
    await user.click(within(screen.getByRole('listitem', { name: 'B-003' })).getByRole('button', { name: 'Reservar (10 min)' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('FUERA_DE_SERVICIO');
    expect(aviso).toHaveTextContent('de 07:00 a 22:00');
  });

  it('[US-22] UI Código desconocido', async () => {
    const { user } = await conFicha({
      'POST /api/vehiculos/B-001/reservar': () => json({ code: 'OTRO_CODIGO', message: 'Mensaje de la API' }, 409),
    });
    await user.click(within(screen.getByRole('listitem', { name: 'B-001' })).getByRole('button', { name: 'Reservar (10 min)' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('OTRO_CODIGO');
    expect(aviso).toHaveTextContent('Mensaje de la API');
  });

  it('[US-22] UI Servidor no disponible', async () => {
    const { user } = await conFicha({
      'POST /api/vehiculos/B-001/reservar': () => {
        throw new TypeError('Failed to fetch');
      },
    });
    await user.click(within(screen.getByRole('listitem', { name: 'B-001' })).getByRole('button', { name: 'Reservar (10 min)' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudo contactar con el servidor/i);
  });
});

describe('préstamo en curso', () => {
  const conPrestamo = { 'GET /api/prestamos/en-curso': () => json({ prestamo: PRESTAMO }) };

  it('[US-23] UI El préstamo en curso sobrevive a la recarga', async () => {
    const s = servidor(conPrestamo);
    render(<App fetchFn={s.fetchFn} ahora={AHORA_PRESTAMO} />);
    expect(await screen.findByText('Tu préstamo BC-7K3Q')).toBeInTheDocument();
    expect(await screen.findByText('B-001 · desde Ágora · 00:23:41')).toBeInTheDocument();
    expect(screen.getByLabelText('Devolver en')).toBeInTheDocument();
  });

  it('[US-23] UI Sin préstamo no se muestra el panel', async () => {
    const s = servidor();
    render(<App fetchFn={s.fetchFn} />);
    await screen.findByRole('heading', { name: 'Ágora' });
    expect(screen.queryByText(/Tu préstamo/)).not.toBeInTheDocument();
  });

  it('[US-27] UI Devolver en una estación', async () => {
    const s = servidor({
      ...conPrestamo,
      'POST /api/prestamos/PR-1/devolver': () => {
        s.tabla['GET /api/prestamos/en-curso'] = () => json({ prestamo: null });
        return json({ ...PRESTAMO, minutos: 40, estado: 'FINALIZADO' });
      },
    });
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} ahora={AHORA_PRESTAMO} />);
    await screen.findByText('Tu préstamo BC-7K3Q');
    await within(screen.getByLabelText('Devolver en')).findByRole('option', { name: 'ETSA' });
    await user.selectOptions(screen.getByLabelText('Devolver en'), 'ETSA');
    await user.click(screen.getByRole('button', { name: 'Devolver' }));
    expect(await screen.findByText('Devuelto en 40 minutos')).toBeInTheDocument();
    expect(JSON.parse(s.llamadas.find((l) => l.clave === 'POST /api/prestamos/PR-1/devolver')!.cuerpo!)).toEqual({ estacionId: 'ST-05' });
    expect(screen.queryByText(/Tu préstamo/)).not.toBeInTheDocument();
  });

  async function devolverConRespuesta(respuesta: object) {
    const s = servidor({
      ...conPrestamo,
      'POST /api/prestamos/PR-1/devolver': () => {
        s.tabla['GET /api/prestamos/en-curso'] = () => json({ prestamo: null });
        return json({ ...PRESTAMO, estado: 'FINALIZADO', minutos: 31, ...respuesta });
      },
    });
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} ahora={AHORA_PRESTAMO} />);
    await screen.findByText('Tu préstamo BC-7K3Q');
    await within(screen.getByLabelText('Devolver en')).findByRole('option', { name: 'ETSA' });
    await user.click(screen.getByRole('button', { name: 'Devolver' }));
    await screen.findByRole('region', { name: 'Importe de tu viaje' });
    return within(screen.getByRole('region', { name: 'Importe de tu viaje' }));
  }

  it('[US-31] UI Se muestra el importe al devolver', async () => {
    const resumen = await devolverConRespuesta({ importeCent: 50, recargoCent: 0, totalCent: 50, bonoAplicado: null });
    expect(resumen.getByText('Importe').nextSibling).toHaveTextContent('0,50 €');
    expect(resumen.queryByText('Recargo')).not.toBeInTheDocument();
    expect(resumen.queryByText(/bono/i)).not.toBeInTheDocument();
  });

  it('[US-35] UI Se muestra el recargo y el total', async () => {
    const resumen = await devolverConRespuesta({ importeCent: 600, recargoCent: 500, totalCent: 1100, bonoAplicado: null });
    expect(resumen.getByText('Importe').nextSibling).toHaveTextContent('6,00 €');
    expect(resumen.getByText('Recargo').nextSibling).toHaveTextContent('5,00 €');
    expect(resumen.getByText('Total').nextSibling).toHaveTextContent('11,00 €');
  });

  it('[US-32] UI Se indica el bono aplicado', async () => {
    const resumen = await devolverConRespuesta({ importeCent: 100, recargoCent: 0, totalCent: 100, bonoAplicado: 'PLUS' });
    expect(resumen.getByText(/Se ha aplicado el bono Plus/)).toBeInTheDocument();
  });

  it('[US-23] UI Cambiar de usuario recarga el préstamo', async () => {
    const s = servidor({
      'GET /api/prestamos/en-curso': (init) => {
        const u = (init?.headers as Record<string, string>)['X-Usuario-Id'];
        return json({ prestamo: u === 'u1' ? PRESTAMO : null });
      },
    });
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} ahora={AHORA_PRESTAMO} />);
    await screen.findByText('Tu préstamo BC-7K3Q');
    await user.selectOptions(screen.getByLabelText('Usuario'), 'u2');
    await waitFor(() => expect(screen.queryByText(/Tu préstamo/)).not.toBeInTheDocument());
    expect(s.llamadas.some((l) => l.clave === 'GET /api/prestamos/en-curso' && l.usuario === 'u2')).toBe(true);
  });

  it('[US-28] UI Estación llena al devolver', async () => {
    const s = servidor({
      ...conPrestamo,
      'POST /api/prestamos/PR-1/devolver': () => json({ code: 'ESTACION_LLENA', message: 'x' }, 409),
    });
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} ahora={AHORA_PRESTAMO} />);
    await screen.findByText('Tu préstamo BC-7K3Q');
    await within(screen.getByLabelText('Devolver en')).findByRole('option', { name: 'CPI' });
    await user.selectOptions(screen.getByLabelText('Devolver en'), 'CPI');
    await user.click(screen.getByRole('button', { name: 'Devolver' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('ESTACION_LLENA');
    expect(screen.getByText('Tu préstamo BC-7K3Q')).toBeInTheDocument();
  });
});

describe('accesibilidad', () => {
  it('[US-1] UI Todos los controles tienen nombre accesible', async () => {
    const s = servidor({ 'GET /api/prestamos/en-curso': () => json({ prestamo: PRESTAMO }) });
    const user = userEvent.setup();
    render(<App fetchFn={s.fetchFn} ahora={AHORA_PRESTAMO} />);
    await screen.findByText('Tu préstamo BC-7K3Q');
    await screen.findByRole('heading', { name: 'Ágora' });
    await user.click(within(fila('Ágora')).getByRole('button', { name: 'Ver' }));
    await screen.findByText('P-001');
    const controles = screen.getAllByRole('button').concat(
      screen.getAllByRole('combobox'),
      screen.getAllByRole('textbox'),
      screen.getAllByRole('checkbox'),
    );
    expect(controles.length).toBeGreaterThan(10);
    for (const c of controles) expect(c).toHaveAccessibleName();
  });
});

describe('aviso de error a la vista', () => {
  const original = Element.prototype.scrollIntoView;
  afterEach(() => {
    Element.prototype.scrollIntoView = original;
  });

  async function pulsarDesbloquearP018(codigo: string) {
    const ficha = {
      ...FICHA_ST01,
      vehiculos: [{ id: 'P-018', tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 19, reservable: false, marca: 'batería baja' }],
    };
    const { user } = await conFicha({
      'GET /api/estaciones/ST-01': () => json(ficha),
      'POST /api/vehiculos/P-018/desbloquear': () => json({ code: codigo, message: 'x' }, 409),
    });
    const boton = () => within(screen.getByRole('listitem', { name: 'P-018' })).getByRole('button', { name: 'Desbloquear' });
    return { user, boton };
  }

  it('[US-23] UI El aviso de error queda a la vista', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { user, boton } = await pulsarDesbloquearP018('BATERIA_INSUFICIENTE');
    await user.click(boton());
    const aviso = await screen.findByRole('alert');
    expect(scroll).toHaveBeenCalled();
    expect(document.activeElement).toBe(aviso);
  });

  it('[US-23] UI Un segundo error también queda a la vista', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { user, boton } = await pulsarDesbloquearP018('BATERIA_INSUFICIENTE');
    await user.click(boton());
    const aviso = await screen.findByRole('alert');
    expect(document.activeElement).toBe(aviso);
    const llamadas = scroll.mock.calls.length;
    (document.activeElement as HTMLElement).blur();
    await user.click(boton());
    await waitFor(() => expect(scroll.mock.calls.length).toBeGreaterThan(llamadas));
    expect(document.activeElement).toBe(screen.getByRole('alert'));
  });
});

describe('reportar incidencia', () => {
  const INCIDENCIA = {
    id: 'INC-0002', vehiculoId: 'B-001', usuarioId: 'u1', tipo: 'LUCES', gravedad: 'LEVE',
    descripcion: 'Luz trasera no enciende', estado: 'ABIERTA', creadaEn: '2026-12-03T08:10:00.000Z', resueltaEn: null,
  };
  const original = Element.prototype.scrollIntoView;
  afterEach(() => {
    Element.prototype.scrollIntoView = original;
  });

  async function abrirFormulario(rutas: Record<string, Manejador>, vehiculo = 'B-001') {
    const r = await conFicha(rutas);
    const tarjeta = () => within(screen.getByRole('listitem', { name: vehiculo }));
    await r.user.click(tarjeta().getByRole('button', { name: 'Reportar incidencia' }));
    return { ...r, tarjeta };
  }

  it('[US-40] UI Formulario de la ficha', async () => {
    const { s, user, tarjeta } = await abrirFormulario({ 'POST /api/vehiculos/B-001/incidencias': () => json(INCIDENCIA, 201) });
    await user.selectOptions(tarjeta().getByLabelText('Tipo de incidencia'), 'LUCES');
    await user.type(tarjeta().getByLabelText('Descripción'), 'Luz trasera no enciende');
    const antes = s.veces('GET /api/estaciones/ST-01');
    await user.click(tarjeta().getByRole('button', { name: 'Guardar incidencia' }));
    expect(await screen.findByText('Incidencia registrada: queda ABIERTA')).toBeInTheDocument();
    const envio = s.llamadas.find((l) => l.clave === 'POST /api/vehiculos/B-001/incidencias')!;
    expect(JSON.parse(envio.cuerpo!)).toEqual({ tipo: 'LUCES', descripcion: 'Luz trasera no enciende' });
    await waitFor(() => expect(s.veces('GET /api/estaciones/ST-01')).toBeGreaterThan(antes));
    expect(tarjeta().queryByRole('button', { name: 'Guardar incidencia' })).toBeNull();
  });

  it('[US-40] UI Tipo no aplicable', async () => {
    const { user, tarjeta } = await abrirFormulario({
      'POST /api/vehiculos/B-001/incidencias': () => json({ code: 'TIPO_NO_APLICABLE', message: 'x' }, 422),
    });
    await user.selectOptions(tarjeta().getByLabelText('Tipo de incidencia'), 'BATERIA');
    await user.type(tarjeta().getByLabelText('Descripción'), 'Indicador sin carga');
    await user.click(tarjeta().getByRole('button', { name: 'Guardar incidencia' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('TIPO_NO_APLICABLE');
    expect(aviso).toHaveTextContent(/patinetes/);
  });

  it('[US-41] UI Descripción inválida', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { user, tarjeta } = await abrirFormulario({
      'POST /api/vehiculos/B-001/incidencias': () => json({ code: 'DESCRIPCION_INVALIDA', message: 'x' }, 422),
    });
    await user.type(tarjeta().getByLabelText('Descripción'), 'mal');
    await user.click(tarjeta().getByRole('button', { name: 'Guardar incidencia' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('DESCRIPCION_INVALIDA');
    expect(aviso).toHaveTextContent(/entre 5 y 200/);
    expect(scroll).toHaveBeenCalled();
    expect(document.activeElement).toBe(aviso);
  });

  it('[US-44] UI Incidencia duplicada', async () => {
    const { user, tarjeta } = await abrirFormulario({
      'POST /api/vehiculos/B-001/incidencias': () => json({ code: 'INCIDENCIA_DUPLICADA', message: 'x' }, 409),
    });
    await user.selectOptions(tarjeta().getByLabelText('Tipo de incidencia'), 'LUCES');
    await user.type(tarjeta().getByLabelText('Descripción'), 'Sigue sin encender');
    await user.click(tarjeta().getByRole('button', { name: 'Guardar incidencia' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('INCIDENCIA_DUPLICADA');
    expect(aviso).toHaveTextContent(/sigue sin resolverse/);
  });

  it('[US-45] UI Límite de incidencias', async () => {
    const { user, tarjeta } = await abrirFormulario({
      'POST /api/vehiculos/B-001/incidencias': () => json({ code: 'LIMITE_INCIDENCIAS', message: 'x' }, 409),
    });
    await user.type(tarjeta().getByLabelText('Descripción'), 'Sexta incidencia del día');
    await user.click(tarjeta().getByRole('button', { name: 'Guardar incidencia' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('LIMITE_INCIDENCIAS');
    expect(aviso).toHaveTextContent(/máximo de 5/);
  });

  it('[US-42] UI Vehículo averiado', async () => {
    const ficha = {
      ...FICHA_ST01,
      vehiculos: [
        { id: 'B-003', tipo: 'BICI', estado: 'AVERIADO', bateria: null, reservable: false, marca: null },
        { id: 'B-001', tipo: 'BICI', estado: 'DISPONIBLE', bateria: null, reservable: true, marca: null },
      ],
    };
    await conFicha({ 'GET /api/estaciones/ST-01': () => json(ficha) });
    const averiado = within(screen.getByRole('listitem', { name: 'B-003' }));
    expect(averiado.getByRole('button', { name: 'Reservar (10 min)' })).toBeDisabled();
    expect(averiado.getByRole('button', { name: 'Desbloquear' })).toBeDisabled();
    expect(within(screen.getByRole('listitem', { name: 'B-001' })).getByRole('button', { name: 'Desbloquear' })).toBeEnabled();
  });

  describe('desde el panel Tu préstamo', () => {
    const PRESTAMO_B006 = { ...PRESTAMO, vehiculoId: 'B-006' };
    async function abrirPanel(rutas: Record<string, Manejador>) {
      const s = servidor({ 'GET /api/prestamos/en-curso': () => json({ prestamo: PRESTAMO_B006 }), ...rutas });
      const user = userEvent.setup();
      render(<App fetchFn={s.fetchFn} ahora={AHORA_PRESTAMO} />);
      const region = await screen.findByRole('region', { name: /Tu préstamo/ });
      const panel = () => within(screen.getByRole('region', { name: /Tu préstamo/ }));
      await user.click(within(region).getByRole('button', { name: 'Reportar incidencia' }));
      return { s, user, panel };
    }

    it('[US-40] UI Reportar desde el panel Tu préstamo', async () => {
      const { s, user, panel } = await abrirPanel({
        'POST /api/vehiculos/B-006/incidencias': () => json({ ...INCIDENCIA, vehiculoId: 'B-006', tipo: 'FRENOS' }, 201),
      });
      await user.selectOptions(panel().getByLabelText('Tipo de incidencia'), 'FRENOS');
      await user.type(panel().getByLabelText('Descripción'), 'Freno trasero sin respuesta');
      await user.click(panel().getByRole('button', { name: 'Guardar incidencia' }));
      expect(await screen.findByText('Incidencia registrada: queda ABIERTA')).toBeInTheDocument();
      const envio = s.llamadas.find((l) => l.clave === 'POST /api/vehiculos/B-006/incidencias')!;
      expect(JSON.parse(envio.cuerpo!)).toEqual({ tipo: 'FRENOS', descripcion: 'Freno trasero sin respuesta' });
    });

    it('[US-41] UI Error al reportar desde el panel Tu préstamo', async () => {
      Element.prototype.scrollIntoView = vi.fn();
      const { user, panel } = await abrirPanel({
        'POST /api/vehiculos/B-006/incidencias': () => json({ code: 'DESCRIPCION_INVALIDA', message: 'x' }, 422),
      });
      await user.type(panel().getByLabelText('Descripción'), 'mal');
      await user.click(panel().getByRole('button', { name: 'Guardar incidencia' }));
      const aviso = await screen.findByRole('alert');
      expect(aviso).toHaveTextContent('DESCRIPCION_INVALIDA');
      expect(aviso).toHaveTextContent(/entre 5 y 200/);
      expect(document.activeElement).toBe(aviso);
    });
  });
});

describe('ficha de estación: texto', () => {
  it('[US-2] UI Espacio entre patinetes y disponibles', async () => {
    await conFicha();
    const p = await screen.findByText(/Ficha de Ágora/);
    expect(p.textContent).toContain('patinetes disponibles');
    expect(p.textContent).not.toContain('patinetesdisponibles');
  });
});

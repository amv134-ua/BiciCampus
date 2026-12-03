import { useEffect, useState, type FormEvent } from 'react';
import {
  ErrorApi,
  type Api,
  type BonoCuenta,
  type Cuenta,
  type Estacion,
  type Prestamo,
  type TipoBonoContratable,
} from './api';
import { AvisoError, type ErrorMostrado } from './AvisoError';
import { formatearEuros } from './euros';

const NOMBRE_BONO: Record<string, string> = { BASICO: 'Básico', PLUS: 'Plus' };

const partesMadrid = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const diaMadrid = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** «27/11/2026 a las 10:00» en Europe/Madrid. */
function diaYHora(iso: string): string {
  const p = Object.fromEntries(partesMadrid.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.day}/${p.month}/${p.year} a las ${p.hour}:${p.minute}`;
}

/** «2026-11-15» (API) a «15/11/2026». */
function fechaEspanola(ymd: string): string {
  const [a, m, d] = ymd.split('-');
  return `${d}/${m}/${a}`;
}

/** Fecha dd/mm/aaaa de un instante ISO, en Europe/Madrid. */
function fechaDeInstante(iso: string): string {
  return diaYHora(iso).split(' a las ')[0];
}

function comoError(e: unknown): ErrorMostrado {
  if (e instanceof ErrorApi) return { code: e.code, message: e.message };
  return { code: 'SIN_CONEXION', message: '' };
}

function textoBono(b: BonoCuenta): string {
  return `Bono ${NOMBRE_BONO[b.tipo] ?? b.tipo} del ${fechaEspanola(b.desde)} al ${fechaEspanola(b.hasta)}`;
}

export function MiCuenta({
  api,
  estaciones,
  ahora,
}: {
  api: Api;
  estaciones: Estacion[];
  ahora: () => number;
}) {
  const [cuenta, setCuenta] = useState<Cuenta | null>(null);
  const [error, setError] = useState<ErrorMostrado | null>(null);
  const [formAbierto, setFormAbierto] = useState(false);
  const [tipo, setTipo] = useState<TipoBonoContratable>('BONO_BASICO');
  const [desde, setDesde] = useState('');
  const [contratado, setContratado] = useState<BonoCuenta | null>(null);

  useEffect(() => {
    let vigente = true;
    setError(null);
    api
      .cuenta()
      .then((c) => vigente && setCuenta(c))
      .catch((e) => vigente && setError(comoError(e)));
    return () => {
      vigente = false;
    };
  }, [api]);

  const nombre = (id: string | null | undefined) =>
    id ? (estaciones.find((e) => e.id === id)?.nombre ?? id) : '';

  function abrirFormulario() {
    setDesde(diaMadrid.format(new Date(ahora())));
    setError(null);
    setFormAbierto(true);
  }

  async function contratar(ev: FormEvent) {
    ev.preventDefault();
    setError(null);
    try {
      const bono = await api.contratarBono(tipo, desde);
      setContratado(bono);
      setFormAbierto(false);
      setCuenta(await api.cuenta());
    } catch (e) {
      setError(comoError(e));
    }
  }

  const bono = cuenta?.bono ?? contratado;

  return (
    <div className="cuenta">
      <h2>Mi cuenta</h2>
      <AvisoError error={error} />
      {cuenta && (
        <>
          <section aria-labelledby="cuenta-hoy">
            <h3 id="cuenta-hoy">Cargos de hoy</h3>
            <p>
              Hoy has pagado {formatearEuros(cuenta.pagadoHoyCent)} de {formatearEuros(cuenta.topeDiarioCent)} (tope diario)
            </p>
            {cuenta.recargosHoyCent > 0 && <p>+ {formatearEuros(cuenta.recargosHoyCent)} de recargos</p>}
            {cuenta.bloqueadoHasta ? (
              <p className="bloqueo">Bloqueada hasta {diaYHora(cuenta.bloqueadoHasta)}</p>
            ) : (
              cuenta.excesos30Dias === 1 && (
                <p className="exceso">
                  Llevas 1 exceso de uso en los últimos 30 días. Al segundo: 7 días bloqueada.
                </p>
              )
            )}
          </section>

          <section aria-labelledby="cuenta-bono">
            <h3 id="cuenta-bono">Bono</h3>
            {bono ? (
              <p>{textoBono(bono)}</p>
            ) : (
              <>
                <p>Bono: ninguno</p>
                {!formAbierto && (
                  <button type="button" onClick={abrirFormulario}>
                    Contratar bono
                  </button>
                )}
              </>
            )}
            {!bono && formAbierto && (
              <form className="form-bono" onSubmit={contratar}>
                <div className="campo">
                  <label htmlFor="tipo-bono">Tipo de bono</label>
                  <select id="tipo-bono" value={tipo} onChange={(e) => setTipo(e.target.value as TipoBonoContratable)}>
                    <option value="BONO_BASICO">Básico</option>
                    <option value="BONO_PLUS">Plus</option>
                  </select>
                </div>
                <div className="campo">
                  <label htmlFor="fecha-bono">Fecha de inicio</label>
                  <input
                    id="fecha-bono"
                    type="text"
                    inputMode="numeric"
                    placeholder="AAAA-MM-DD"
                    aria-describedby="ayuda-fecha-bono"
                    value={desde}
                    onChange={(e) => setDesde(e.target.value)}
                  />
                  <span id="ayuda-fecha-bono" className="ayuda">
                    Formato AAAA-MM-DD. El bono dura 30 días.
                  </span>
                </div>
                <button type="submit">Contratar</button>
              </form>
            )}
          </section>

          <section aria-labelledby="cuenta-curso">
            <h3 id="cuenta-curso">Viaje en curso</h3>
            {cuenta.prestamoEnCurso ? (
              <EnCurso p={cuenta.prestamoEnCurso} nombre={nombre} />
            ) : (
              <p>No tienes ningún viaje en curso</p>
            )}
          </section>

          <section aria-labelledby="cuenta-historial">
            <h3 id="cuenta-historial">Historial de viajes</h3>
            {cuenta.historial.length === 0 && <p>Aún no has hecho ningún viaje</p>}
            <ul className="lista" aria-labelledby="cuenta-historial">
              {cuenta.historial.map((p) => (
                <li key={p.id} className="historial-viaje">
                  <strong>{p.codigo}</strong> · {p.vehiculoId} · {nombre(p.estacionOrigenId)} →{' '}
                  {nombre(p.estacionDestinoId)} · {fechaDeInstante(p.fin ?? p.inicio)} · {p.minutos ?? 0} min · {formatearEuros(p.totalCent ?? 0)}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function EnCurso({ p, nombre }: { p: Prestamo; nombre: (id: string | null | undefined) => string }) {
  return (
    <p>
      <strong>{p.codigo}</strong> · {p.vehiculoId} · desde {nombre(p.estacionOrigenId)}
    </p>
  );
}

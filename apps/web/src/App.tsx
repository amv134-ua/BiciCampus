import { useEffect, useMemo, useState } from 'react';
import {
  crearApi,
  ErrorApi,
  type Estacion,
  type FetchFn,
  type FichaEstacion as Ficha,
  type Filtros,
  type Prestamo,
  type VehiculoBuscado,
} from './api';
import { AvisoError, type ErrorMostrado } from './AvisoError';
import { Busqueda } from './Busqueda';
import { Cabecera, USUARIOS_DEMO, type Vista } from './Cabecera';
import { ColaOperario } from './ColaOperario';
import { FichaEstacion } from './FichaEstacion';
import { ListaEstaciones } from './ListaEstaciones';
import { MiCuenta } from './MiCuenta';
import { PanelFlota } from './PanelFlota';
import { PanelPrestamo } from './PanelPrestamo';
import { ResumenDevolucion } from './ResumenDevolucion';

const hora = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function comoError(e: unknown): ErrorMostrado {
  if (e instanceof ErrorApi) return { code: e.code, message: e.message };
  return { code: 'SIN_CONEXION', message: '' };
}

export interface AppProps {
  fetchFn?: FetchFn;
  /** Reloj inyectable en milisegundos. */
  ahora?: () => number;
}

export function App({ fetchFn, ahora = Date.now }: AppProps) {
  const [usuarioId, setUsuarioId] = useState('u1');
  const api = useMemo(
    () => crearApi(fetchFn ?? ((entrada, init) => fetch(entrada, init)), usuarioId),
    [fetchFn, usuarioId],
  );

  const [estaciones, setEstaciones] = useState<Estacion[]>([]);
  const [prestamo, setPrestamo] = useState<Prestamo | null>(null);
  const [fichaId, setFichaId] = useState<string | null>(null);
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [filtros, setFiltros] = useState<Filtros | null>(null);
  const [resultados, setResultados] = useState<VehiculoBuscado[] | null>(null);
  const [error, setError] = useState<ErrorMostrado | null>(null);
  const [errorBusqueda, setErrorBusqueda] = useState<ErrorMostrado | null>(null);
  const [estado, setEstado] = useState<string | null>(null);
  const [devuelto, setDevuelto] = useState<Prestamo | null>(null);
  const [vista, setVista] = useState<Vista>('estaciones');

  // Carga inicial y al cambiar de usuario.
  useEffect(() => {
    let vigente = true;
    setError(null);
    setErrorBusqueda(null);
    setEstado(null);
    api
      .estaciones()
      .then((e) => vigente && setEstaciones(e))
      .catch((e) => vigente && setError(comoError(e)));
    api
      .prestamoEnCurso()
      .then((p) => vigente && setPrestamo(p))
      .catch((e) => vigente && setError(comoError(e)));
    return () => {
      vigente = false;
    };
  }, [api]);

  /** Vuelve a pedir lo que hay en pantalla tras una acción con éxito. */
  async function recargar(f: Filtros | null = filtros, id: string | null = fichaId) {
    try {
      const [e, p, fi, r] = await Promise.all([
        api.estaciones(),
        api.prestamoEnCurso(),
        id ? api.ficha(id) : Promise.resolve(null),
        f ? api.vehiculos(f) : Promise.resolve(null),
      ]);
      setEstaciones(e);
      setPrestamo(p);
      if (fi) setFicha(fi);
      if (r) setResultados(r);
    } catch (e) {
      setError(comoError(e));
    }
  }

  async function ver(id: string) {
    setError(null);
    setEstado(null);
    try {
      const fi = await api.ficha(id);
      setFichaId(id);
      setFicha(fi);
    } catch (e) {
      setError(comoError(e));
    }
  }

  async function buscar(nuevos: Filtros) {
    setErrorBusqueda(null);
    try {
      const r = await api.vehiculos(nuevos);
      setFiltros(nuevos);
      setResultados(r);
    } catch (e) {
      setErrorBusqueda(comoError(e));
    }
  }

  async function reservar(id: string) {
    setError(null);
    setEstado(null);
    try {
      const reserva = await api.reservar(id);
      setEstado(`Reservado hasta ${hora.format(new Date(reserva.expiraEn))}`);
      await recargar();
    } catch (e) {
      setError(comoError(e));
    }
  }

  async function desbloquear(id: string) {
    setError(null);
    setEstado(null);
    try {
      const nuevo = await api.desbloquear(id);
      setPrestamo(nuevo);
      await recargar();
    } catch (e) {
      setError(comoError(e));
    }
  }

  async function reportar(id: string, tipo: string, descripcion: string): Promise<ErrorMostrado | null> {
    setError(null);
    setEstado(null);
    try {
      await api.reportarIncidencia(id, tipo, descripcion);
    } catch (e) {
      return comoError(e);
    }
    setEstado('Incidencia registrada: queda ABIERTA');
    await recargar();
    return null;
  }

  async function devolver(prestamoId: string, estacionId: string) {
    setError(null);
    setEstado(null);
    setDevuelto(null);
    try {
      const fin = await api.devolver(prestamoId, estacionId);
      setPrestamo(null);
      setDevuelto(fin);
      setEstado(`Devuelto en ${fin.minutos ?? 0} minutos`);
      await recargar();
    } catch (e) {
      setError(comoError(e));
    }
  }

  const acciones = { onReservar: reservar, onDesbloquear: desbloquear, onReportar: reportar };

  return (
    <>
      <Cabecera
        usuarioId={usuarioId}
        vista={vista}
        onAlternar={(v) => setVista((actual) => (actual === v ? 'estaciones' : v))}
        onCambiar={(id) => {
          setUsuarioId(id);
          // «Panel de flota» y «Cola del operario» se cierran si el rol ya no corresponde.
          const rol = USUARIOS_DEMO.find((u) => u.id === id)?.rol;
          setVista((actual) =>
            (actual === 'panel' && rol !== 'GESTOR') || (actual === 'cola' && rol !== 'OPERARIO') ? 'estaciones' : actual,
          );
          setPrestamo(null);
          setDevuelto(null);
        }}
      />
      {vista === 'panel' ? (
        <main>
          <PanelFlota key={usuarioId} api={api} ahora={ahora} />
        </main>
      ) : vista === 'cola' ? (
        <main>
          <ColaOperario key={usuarioId} api={api} />
        </main>
      ) : vista === 'cuenta' ? (
        <main>
          <MiCuenta key={usuarioId} api={api} estaciones={estaciones} ahora={ahora} />
        </main>
      ) : (
      <main>
        <AvisoError error={error} />
        {estado && (
          <p role="status" className="estado">
            {estado}
          </p>
        )}
        {devuelto && <ResumenDevolucion prestamo={devuelto} />}
        {prestamo && (
          <PanelPrestamo prestamo={prestamo} estaciones={estaciones} ahora={ahora} onDevolver={devolver} onReportar={reportar} />
        )}
        <Busqueda
          estaciones={estaciones}
          resultados={resultados}
          error={errorBusqueda}
          onBuscar={buscar}
          acciones={acciones}
        />
        <ListaEstaciones estaciones={estaciones} fichaAbierta={fichaId} onVer={ver}>
          {ficha && ficha.id === fichaId && <FichaEstacion ficha={ficha} acciones={acciones} />}
        </ListaEstaciones>
      </main>
      )}
    </>
  );
}

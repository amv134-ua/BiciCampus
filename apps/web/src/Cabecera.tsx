export const USUARIOS_DEMO = [
  { id: 'u1', nombre: 'Laia Ferrer', rol: 'USUARIO' },
  { id: 'u2', nombre: 'Marc Soler', rol: 'USUARIO' },
  { id: 'u3', nombre: 'Nerea Climent', rol: 'USUARIO' },
  { id: 'u4', nombre: 'Pau Gisbert', rol: 'OPERARIO' },
  { id: 'u5', nombre: 'Joan Martí', rol: 'GESTOR' },
] as const;

/** Vistas excluyentes de la aplicación (sin router). */
export type Vista = 'estaciones' | 'cuenta' | 'panel' | 'cola';

export function Cabecera({
  usuarioId,
  onCambiar,
  vista = 'estaciones',
  onAlternar,
}: {
  usuarioId: string;
  onCambiar: (id: string) => void;
  vista?: Vista;
  /** Abre la vista indicada o, si ya está abierta, vuelve a estaciones. */
  onAlternar?: (vista: Exclude<Vista, 'estaciones'>) => void;
}) {
  const rol = USUARIOS_DEMO.find((u) => u.id === usuarioId)?.rol;
  return (
    <header className="cabecera">
      <h1>BiciCampus</h1>
      <div className="campo">
        <label htmlFor="selector-usuario">Usuario</label>
        <select id="selector-usuario" value={usuarioId} onChange={(e) => onCambiar(e.target.value)}>
          {USUARIOS_DEMO.map((u) => (
            <option key={u.id} value={u.id}>
              {u.id} {u.nombre} ({u.rol})
            </option>
          ))}
        </select>
      </div>
      {onAlternar && (
        <button type="button" onClick={() => onAlternar('cuenta')}>
          {vista === 'cuenta' ? 'Volver a estaciones' : 'Mi cuenta'}
        </button>
      )}
      {onAlternar && rol === 'GESTOR' && (
        <button type="button" onClick={() => onAlternar('panel')}>
          {vista === 'panel' ? 'Volver a estaciones' : 'Panel de flota'}
        </button>
      )}
      {onAlternar && rol === 'OPERARIO' && (
        <button type="button" onClick={() => onAlternar('cola')}>
          {vista === 'cola' ? 'Volver a estaciones' : 'Cola del operario'}
        </button>
      )}
    </header>
  );
}

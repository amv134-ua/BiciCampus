export const USUARIOS_DEMO = [
  { id: 'u1', nombre: 'Laia Ferrer', rol: 'USUARIO' },
  { id: 'u2', nombre: 'Marc Soler', rol: 'USUARIO' },
  { id: 'u3', nombre: 'Nerea Climent', rol: 'USUARIO' },
  { id: 'u4', nombre: 'Pau Gisbert', rol: 'OPERARIO' },
  { id: 'u5', nombre: 'Joan Martí', rol: 'GESTOR' },
] as const;

export function Cabecera({
  usuarioId,
  onCambiar,
  viendoCuenta = false,
  onAlternarCuenta,
  viendoPanel = false,
  onAlternarPanel,
}: {
  usuarioId: string;
  onCambiar: (id: string) => void;
  viendoCuenta?: boolean;
  onAlternarCuenta?: () => void;
  viendoPanel?: boolean;
  onAlternarPanel?: () => void;
}) {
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
      {onAlternarCuenta && (
        <button type="button" onClick={onAlternarCuenta}>
          {viendoCuenta ? 'Volver a estaciones' : 'Mi cuenta'}
        </button>
      )}
      {onAlternarPanel && USUARIOS_DEMO.find((u) => u.id === usuarioId)?.rol === 'GESTOR' && (
        <button type="button" onClick={onAlternarPanel}>
          {viendoPanel ? 'Volver a estaciones' : 'Panel de flota'}
        </button>
      )}
    </header>
  );
}

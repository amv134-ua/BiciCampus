import type Database from 'better-sqlite3';

export function crearEsquema(db: Database.Database): void {
  db.pragma('foreign_keys = ON');
  // Bases locales que crearon `tarea` con el CHECK antiguo (`EN_CURSO` en lugar de `ASIGNADA`): se descarta y se
  // recrea más abajo. Es seguro porque hasta ahora la tabla solo puede contener tareas PENDIENTE (regenerables).
  const sqlTarea = (db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'tarea'").get() as
    | { sql: string }
    | undefined)?.sql;
  if (sqlTarea?.includes('EN_CURSO')) db.exec('DROP TABLE tarea');
  db.exec(`
    CREATE TABLE IF NOT EXISTS estacion (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      capacidad INTEGER NOT NULL,
      activa INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS zona (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      tipo TEXT NOT NULL CHECK (tipo IN ('LIBRE','PROHIBIDA'))
    );
    CREATE TABLE IF NOT EXISTS usuario (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      rol TEXT NOT NULL CHECK (rol IN ('USUARIO','OPERARIO','GESTOR'))
    );
    CREATE TABLE IF NOT EXISTS vehiculo (
      id TEXT PRIMARY KEY,
      tipo TEXT NOT NULL CHECK (tipo IN ('BICI','PATINETE')),
      estacion_id TEXT REFERENCES estacion(id),
      estado TEXT NOT NULL CHECK (estado IN ('DISPONIBLE','RESERVADO','EN_USO','AVERIADO','FUERA_DE_ESTACION')),
      bateria INTEGER,
      zona_id TEXT REFERENCES zona(id)
    );
    CREATE TABLE IF NOT EXISTS reserva (
      id TEXT PRIMARY KEY,
      vehiculo_id TEXT NOT NULL REFERENCES vehiculo(id),
      usuario_id TEXT NOT NULL REFERENCES usuario(id),
      creada_en TEXT NOT NULL,
      expira_en TEXT NOT NULL,
      estado TEXT NOT NULL CHECK (estado IN ('ACTIVA','CONSUMIDA','CADUCADA','CANCELADA'))
    );
    CREATE TABLE IF NOT EXISTS prestamo (
      id TEXT PRIMARY KEY,
      codigo TEXT NOT NULL UNIQUE,
      vehiculo_id TEXT NOT NULL REFERENCES vehiculo(id),
      usuario_id TEXT NOT NULL REFERENCES usuario(id),
      estacion_origen_id TEXT NOT NULL REFERENCES estacion(id),
      estacion_destino_id TEXT REFERENCES estacion(id),
      zona_destino_id TEXT REFERENCES zona(id),
      inicio TEXT NOT NULL,
      fin TEXT,
      minutos INTEGER,
      estado TEXT NOT NULL CHECK (estado IN ('EN_CURSO','FINALIZADO')),
      excedido INTEGER NOT NULL DEFAULT 0,
      importe_cent INTEGER,
      recargo_cent INTEGER,
      bono_aplicado TEXT CHECK (bono_aplicado IN ('BASICO','PLUS'))
    );
    CREATE TABLE IF NOT EXISTS bono (
      id TEXT PRIMARY KEY,
      usuario_id TEXT NOT NULL REFERENCES usuario(id),
      tipo TEXT NOT NULL CHECK (tipo IN ('BASICO','PLUS')),
      desde TEXT NOT NULL,
      hasta TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS incidencia (
      id TEXT PRIMARY KEY,
      vehiculo_id TEXT NOT NULL REFERENCES vehiculo(id),
      usuario_id TEXT NOT NULL REFERENCES usuario(id),
      tipo TEXT NOT NULL CHECK (tipo IN ('FRENOS','PINCHAZO','BATERIA','LUCES','CADENA','OTRO')),
      gravedad TEXT NOT NULL CHECK (gravedad IN ('GRAVE','LEVE')),
      estado TEXT NOT NULL CHECK (estado IN ('ABIERTA','EN_REPARACION','RESUELTA')),
      descripcion TEXT NOT NULL,
      creada_en TEXT NOT NULL,
      resuelta_en TEXT
    );
    CREATE TABLE IF NOT EXISTS tarea (
      id TEXT PRIMARY KEY,
      tipo TEXT NOT NULL CHECK (tipo IN ('REPONER','RETIRAR','RECOGER','RECARGAR')),
      estacion_id TEXT REFERENCES estacion(id),
      vehiculo_id TEXT REFERENCES vehiculo(id),
      cantidad INTEGER,
      prioridad TEXT NOT NULL CHECK (prioridad IN ('ALTA','MEDIA','BAJA')),
      estado TEXT NOT NULL CHECK (estado IN ('PENDIENTE','ASIGNADA','HECHA','CANCELADA')),
      asignada_a TEXT REFERENCES usuario(id),
      creada_en TEXT NOT NULL,
      hecha_en TEXT
    );
  `);
  // Bases anteriores a E4: `reserva.estado` no admite CANCELADA; se reconstruye la tabla en una transacción.
  const sqlReserva = (db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'reserva'").get() as
    | { sql: string }
    | undefined)?.sql;
  if (sqlReserva && !sqlReserva.includes('CANCELADA')) {
    db.transaction(() => {
      db.exec(`
        ALTER TABLE reserva RENAME TO reserva_antigua;
        CREATE TABLE reserva (
          id TEXT PRIMARY KEY,
          vehiculo_id TEXT NOT NULL REFERENCES vehiculo(id),
          usuario_id TEXT NOT NULL REFERENCES usuario(id),
          creada_en TEXT NOT NULL,
          expira_en TEXT NOT NULL,
          estado TEXT NOT NULL CHECK (estado IN ('ACTIVA','CONSUMIDA','CADUCADA','CANCELADA'))
        );
        INSERT INTO reserva SELECT id, vehiculo_id, usuario_id, creada_en, expira_en, estado FROM reserva_antigua;
        DROP TABLE reserva_antigua;
      `);
    })();
  }
  // Bases de datos anteriores a E3: añade las columnas de importe si faltan.
  const columnas = (db.prepare('PRAGMA table_info(prestamo)').all() as { name: string }[]).map((c) => c.name);
  if (!columnas.includes('importe_cent')) db.exec('ALTER TABLE prestamo ADD COLUMN importe_cent INTEGER');
  if (!columnas.includes('recargo_cent')) db.exec('ALTER TABLE prestamo ADD COLUMN recargo_cent INTEGER');
  if (!columnas.includes('bono_aplicado')) {
    db.exec("ALTER TABLE prestamo ADD COLUMN bono_aplicado TEXT CHECK (bono_aplicado IN ('BASICO','PLUS'))");
  }
}

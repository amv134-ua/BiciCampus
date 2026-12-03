// `npm run dev`: arranca la API (3001) y la web (5173) a la vez.
// - Ctrl+C (o la salida de cualquiera de las dos) para las dos, con todos sus procesos hijos.
// - Sin dependencias; vale en Windows, macOS y Linux.
import { spawn, spawnSync } from 'node:child_process';

const esWindows = process.platform === 'win32';

const tareas = [
  { nombre: 'api', comando: 'npm run dev -w apps/api' },
  { nombre: 'web', comando: 'npm run dev -w apps/web' },
];

let cerrando = false;

/** Mata el proceso y todo su árbol (npm lanza node, que lanza tsx o vite). */
function matar(hijo) {
  if (hijo.pid === undefined || hijo.exitCode !== null) return;
  if (esWindows) {
    spawnSync('taskkill', ['/PID', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' });
    return;
  }
  try {
    process.kill(-hijo.pid, 'SIGTERM'); // grupo de procesos propio (detached)
  } catch {
    hijo.kill('SIGTERM');
  }
}

function cerrar(codigo) {
  if (cerrando) return;
  cerrando = true;
  for (const hijo of hijos) matar(hijo);
  process.exit(codigo);
}

// shell: true hace falta en Windows para ejecutar npm (npm.cmd); detached da a cada
// tarea su propio grupo de procesos en POSIX para poder pararla entera.
const hijos = tareas.map(({ nombre, comando }) => {
  const hijo = spawn(comando, { stdio: 'inherit', shell: true, detached: !esWindows });
  hijo.on('error', (e) => {
    console.error(`[dev] No se pudo arrancar ${nombre}: ${e.message}`);
    cerrar(1);
  });
  hijo.on('exit', (codigo, senal) => {
    if (cerrando) return;
    console.error(`[dev] ${nombre} terminó (${senal ?? `código ${codigo}`}); se paran las dos.`);
    cerrar(codigo ?? 1);
  });
  return hijo;
});

for (const senal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
  process.on(senal, () => cerrar(0));
}

console.log('[dev] API en http://localhost:3001/api · web en http://localhost:5173 · Ctrl+C para parar');

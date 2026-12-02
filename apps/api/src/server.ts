import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createApp } from './app.js';
import { dbPath } from './db/path.js';
import { crearEsquema } from './db/schema.js';

mkdirSync(dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
crearEsquema(db);
createApp(db).listen(3001, () => console.log('API en http://localhost:3001/api'));

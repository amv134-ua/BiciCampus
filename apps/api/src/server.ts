import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createApp } from './app.js';
import { dbPath } from './db/path.js';
import { sembrarSiVacia } from './db/seed.js';

mkdirSync(dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
if (sembrarSiVacia(db)) console.log('Base vacía: semilla aplicada.');
createApp(db).listen(3001, () => console.log('API en http://localhost:3001/api'));

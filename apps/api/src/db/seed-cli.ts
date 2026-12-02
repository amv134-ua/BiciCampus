import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { dbPath } from './path.js';
import { sembrar } from './seed.js';

mkdirSync(dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
sembrar(db);
db.close();
console.log(`Semilla aplicada en ${dbPath}`);

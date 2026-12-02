import { fileURLToPath } from 'node:url';

export const dbPath = fileURLToPath(new URL('../../data/bicicampus.db', import.meta.url));

// Renomeia dist/index.html para dist/n_mapa_mental.html (arquivo único entregue aos usuários).
import { existsSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(import.meta.dirname, '..', 'dist');
const from = join(dist, 'index.html');
const to = join(dist, 'n_mapa_mental.html');

if (!existsSync(from)) {
  console.error('dist/index.html não encontrado — rode "vite build" antes.');
  process.exit(1);
}
renameSync(from, to);
console.log(
  `✓ dist/n_mapa_mental.html (${(statSync(to).size / 1024).toFixed(0)} KB) — abra com dois cliques.`,
);

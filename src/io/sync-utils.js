/** Funções puras da sincronização com pasta (testáveis sem navegador). */

import { isSafeId } from '../core/sanitize.js';

/** Título do mapa → nome de arquivo válido no Windows/macOS. */
export function safeName(title) {
  const t = String(title || 'Sem título')
    .replace(/[\\/:*?"<>|\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
    .replace(/[. ]+$/, '');
  return t || 'Sem título';
}

/** O conteúdo lido da pasta tem a forma mínima de um mapa? */
export function isMapData(m) {
  return !!(
    m &&
    typeof m === 'object' &&
    isSafeId(m.id) &&
    m.root &&
    typeof m.root === 'object' &&
    Array.isArray(m.root.children)
  );
}

/**
 * Decide o que fazer com cada mapa. Recebe três Map: id → "updated" no navegador,
 * id → "updated" na pasta e id → horário da exclusão. A ação mais recente vence.
 */
export function planSync(local, remote, deleted) {
  const plan = { dropLocal: [], dropRemote: [], pull: [], push: [], revive: [] };
  for (const id of new Set([...local.keys(), ...remote.keys()])) {
    const l = local.get(id) ?? -1,
      r = remote.get(id) ?? -1;
    if (deleted.has(id)) {
      if (Math.max(l, r) <= deleted.get(id)) {
        if (local.has(id)) plan.dropLocal.push(id);
        if (remote.has(id)) plan.dropRemote.push(id);
        continue;
      }
      plan.revive.push(id); // editado depois da exclusão
    }
    if (r > l) plan.pull.push(id);
    else if (l > r) plan.push.push(id);
  }
  return plan;
}

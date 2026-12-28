/** Funções puras da sincronização com pasta (testáveis sem navegador). */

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
    typeof m.id === 'string' &&
    m.root &&
    typeof m.root === 'object' &&
    Array.isArray(m.root.children)
  );
}

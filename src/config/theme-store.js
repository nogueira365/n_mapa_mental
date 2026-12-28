/** Temas criados pelo usuário (localStorage) e acesso unificado aos temas. */
import { DEFAULT_THEME, TDEF, THEMES } from './themes.js';
import { cleanThemes } from '../core/sanitize.js';
import { LS } from '../core/storage.js';

export const CUSTOM = cleanThemes(LS.get('mm.themes', {}));
export const saveThemes = () => LS.set('mm.themes', CUSTOM);
export const allThemes = () => ({ ...THEMES, ...CUSTOM });
export const themeExists = (id) => !!(Object.hasOwn(CUSTOM, id) || Object.hasOwn(THEMES, id));
/** Acrescenta temas vindos de fora, sem substituir os existentes. */
export function addThemes(themes) {
  let added = false;
  for (const [id, t] of Object.entries(cleanThemes(themes)))
    if (!themeExists(id)) {
      CUSTOM[id] = t;
      added = true;
    }
  if (added) saveThemes();
}
export const getTheme = (id) => ({ ...TDEF, ...(CUSTOM[id] || THEMES[id] || THEMES[DEFAULT_THEME]) });

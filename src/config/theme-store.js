/** Temas criados pelo usuário (localStorage) e acesso unificado aos temas. */
import { DEFAULT_THEME, TDEF, THEMES } from './themes.js';
import { LS } from '../core/storage.js';

export const CUSTOM = LS.get('mm.themes', {});
export const saveThemes = () => LS.set('mm.themes', CUSTOM);
export const allThemes = () => ({ ...THEMES, ...CUSTOM });
export const themeExists = (id) => !!(CUSTOM[id] || THEMES[id]);
export const getTheme = (id) => ({ ...TDEF, ...(CUSTOM[id] || THEMES[id] || THEMES[DEFAULT_THEME]) });

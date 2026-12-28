/** Preferências do usuário (aparência, tema padrão, autor, ícones recentes). */
import { LS } from './storage.js';

export const prefs = Object.assign({ dark: 'auto', sb: true, insp: true }, LS.get('mm.prefs', {}));
export const savePrefs = () => LS.set('mm.prefs', prefs);

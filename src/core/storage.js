/** Wrapper do localStorage com fallback em memória e aviso de cota. */
import { clone } from './utils.js';
import { toast } from '../ui/toast.js';

export const MEM = {};
export const LS = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      if (v != null) return JSON.parse(v);
    } catch (e) {}
    return k in MEM ? clone(MEM[k]) : d;
  },
  set(k, v) {
    MEM[k] = clone(v);
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (e) {
      toast('⚠️ Não foi possível salvar no navegador. Exporte um backup (Exportar → Backup).', 6000);
      return false;
    }
  },
  del(k) {
    delete MEM[k];
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
};

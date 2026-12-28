/** Wrapper do localStorage com fallback em memória e aviso de cota. */
import { clone } from './utils.js';
import { toast } from '../ui/toast.js';

export const MEM = {};
const UNSAVED = new Set();
export const LS = {
  get(k, d) {
    // O que não coube no navegador vale enquanto a página estiver aberta.
    if (UNSAVED.has(k)) return clone(MEM[k]);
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
      UNSAVED.delete(k);
      return true;
    } catch (e) {
      UNSAVED.add(k);
      toast('⚠️ Não foi possível salvar no navegador. Exporte um backup (Exportar → Backup).', 6000);
      return false;
    }
  },
  /** Chaves gravadas que começam com o prefixo. */
  keys(prefix) {
    const out = new Set(Object.keys(MEM));
    try {
      for (let i = 0; i < localStorage.length; i++) out.add(localStorage.key(i));
    } catch (e) {}
    return [...out].filter((k) => k.startsWith(prefix));
  },
  del(k) {
    delete MEM[k];
    UNSAVED.delete(k);
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
};

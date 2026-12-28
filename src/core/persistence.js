/** Índice de mapas, salvamento com debounce e abertura de mapas. */
import { fi } from '../config/icons.js';
import { ensureSides } from './model.js';
import { S } from './state.js';
import { LS } from './storage.js';
import { $ } from './utils.js';
import { render } from '../render/render.js';
import { fit } from '../render/viewport.js';
import { renderSidebar } from '../ui/sidebar.js';
import { toast } from '../ui/toast.js';

export function loadIndex() {
  S.index = LS.get('mm.index', []);
}
export function saveIndex() {
  LS.set('mm.index', S.index);
}
export function setStatus(t) {
  const e = $('#status');
  e.innerHTML = t === 'Salvando…' ? fi('clock') : t === 'Não salvo!' ? fi('warning') : fi('cloud');
  e.classList.toggle('warn', t === 'Não salvo!');
  e.title =
    t === 'Salvando…'
      ? 'Salvando…'
      : t === 'Não salvo!'
        ? 'Não foi possível salvar — faça um backup'
        : 'Salvo neste navegador';
}
export function saveMap() {
  saveT = null;
  if (!S.map) return;
  S.map.updated = Date.now();
  const ok = LS.set('mm.map.' + S.map.id, S.map);
  const title = S.map.root.text || 'Sem título';
  const e = S.index.find((x) => x.id === S.map.id);
  if (e) {
    e.title = title;
    e.updated = S.map.updated;
  } else S.index.unshift({ id: S.map.id, title, updated: S.map.updated });
  saveIndex();
  renderSidebar();
  setStatus(ok ? 'Salvo' : 'Não salvo!');
}
export let saveT = null;
export function cancelSave() {
  clearTimeout(saveT);
  saveT = null;
}
export function scheduleSave() {
  setStatus('Salvando…');
  clearTimeout(saveT);
  saveT = setTimeout(saveMap, 400);
}
export function flushSave() {
  if (saveT) {
    clearTimeout(saveT);
    saveMap();
  }
}
export function addMapToStore(m) {
  LS.set('mm.map.' + m.id, m);
  S.index.unshift({ id: m.id, title: m.root.text || 'Sem título', updated: m.updated || Date.now() });
  saveIndex();
}
export function openMap(id) {
  flushSave();
  const m = LS.get('mm.map.' + id, null);
  if (!m) {
    toast('Mapa não encontrado');
    return;
  }
  m.links = m.links || [];
  ensureSides(m);
  S.map = m;
  S.sel = m.root.id;
  S.selLink = null;
  S.undo = [];
  S.redo = [];
  S.focusId = null;
  S.connectFrom = null;
  S.hits = [];
  S.hitI = -1;
  $('#q').value = '';
  $('#qn').textContent = '';
  LS.set('mm.last', id);
  render();
  requestAnimationFrame(() => fit());
  renderSidebar();
  setStatus('');
}

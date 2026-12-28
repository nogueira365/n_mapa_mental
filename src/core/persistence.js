/** Índice de mapas, salvamento com debounce e abertura de mapas. */
import { fi } from '../config/icons.js';
import { SYNC, syncWrite } from '../io/folder-sync.js';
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
let lastStatus = '';
export function setStatus(t) {
  if (t !== undefined) lastStatus = t;
  t = lastStatus;
  const e = $('#status'),
    sy = SYNC.state,
    warn = t === 'Não salvo!' || sy === 'error' || sy === 'prompt';
  e.innerHTML =
    t === 'Salvando…' || sy === 'busy'
      ? fi('clock')
      : t === 'Não salvo!' || sy === 'error'
        ? fi('warning')
        : sy === 'ok'
          ? fi('cloud') + '<i class="sdot"></i>'
          : fi('cloud');
  e.classList.toggle('warn', warn);
  e.classList.toggle('synced', sy === 'ok');
  const where =
    sy === 'ok'
      ? `Salvo neste navegador e na pasta “${SYNC.dir?.name}”`
      : sy === 'prompt'
        ? 'Salvo neste navegador — clique para reconectar a pasta de sincronização'
        : sy === 'error'
          ? `Salvo neste navegador — erro na pasta: ${SYNC.error}`
          : 'Salvo neste navegador — clique para sincronizar com uma pasta (ex.: Google Drive)';
  e.title =
    t === 'Salvando…' ? 'Salvando…' : t === 'Não salvo!' ? 'Não foi possível salvar — faça um backup' : where;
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
  if (ok) syncWrite(S.map.id);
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
  syncWrite(m.id);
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

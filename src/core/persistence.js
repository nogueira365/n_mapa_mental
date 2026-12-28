/** Índice de mapas, salvamento com debounce e abertura de mapas. */
import { fi } from '../config/icons.js';
import { SYNC, syncWrite } from '../io/folder-sync.js';
import { finishEdit } from '../features/editing.js';
import { endPresent } from '../features/presentation.js';
import { ensureSides } from './model.js';
import { S } from './state.js';
import { LS } from './storage.js';
import { $ } from './utils.js';
import { render } from '../render/render.js';
import { fit } from '../render/viewport.js';
import { closePop } from '../ui/popover.js';
import { renderSidebar } from '../ui/sidebar.js';
import { toast } from '../ui/toast.js';

export function loadIndex() {
  const saved = LS.get('mm.index', []);
  S.index = (Array.isArray(saved) ? saved : []).filter((e) => e && LS.get('mm.map.' + e.id, null)?.root);
  // Recupera mapas que existem mas saíram da lista (ex.: duas abas gravando ao mesmo tempo).
  const known = new Set(S.index.map((e) => e.id));
  LS.keys('mm.map.').forEach((k) => {
    const id = k.slice(7),
      m = known.has(id) ? null : LS.get(k, null);
    if (m?.root?.children)
      S.index.push({ id, title: m.root.text || 'Sem título', updated: m.updated || Date.now() });
  });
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
/** Guarda um mapa novo. Devolve false se o navegador não tiver espaço. */
export function addMapToStore(m) {
  const ok = LS.set('mm.map.' + m.id, m);
  S.index.unshift({ id: m.id, title: m.root.text || 'Sem título', updated: m.updated || Date.now() });
  saveIndex();
  syncWrite(m.id);
  return ok;
}
export function openMap(id) {
  if (S.map) {
    if (S.editing) finishEdit(true);
    endPresent();
    closePop();
  }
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
  S.multi.clear();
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

/** Outra aba do app gravou: atualiza a lista e, se não houver edição pendente aqui, o mapa aberto. */
export function watchOtherTabs() {
  window.addEventListener('storage', (e) => {
    if (!e.key?.startsWith('mm.map.') && e.key !== 'mm.index') return;
    loadIndex();
    const id = S.map?.id,
      other = e.key === 'mm.map.' + id && LS.get(e.key, null);
    if (other && !saveT && !S.editing && (other.updated || 0) > (S.map.updated || 0)) {
      openMap(id);
      toast('Este mapa foi alterado em outra aba e foi atualizado aqui');
    } else renderSidebar();
  });
}

/** Cartões flutuantes, menus, modo foco, busca e aparência. */
import { fi } from '../config/icons.js';
import { commit, redo, undo } from '../core/history.js';
import { find, newMap, normalizeMap, walk } from '../core/model.js';
import { expandLevel, setFocus } from '../core/operations.js';
import { addMapToStore, cancelSave, flushSave, openMap, saveIndex } from '../core/persistence.js';
import { prefs, savePrefs } from '../core/prefs.js';
import { S } from '../core/state.js';
import { LS } from '../core/storage.js';
import { $, $$, esc, norm } from '../core/utils.js';
import { finishEdit, startEdit } from '../features/editing.js';
import { endPresent, goSlide, startPresent } from '../features/presentation.js';
import { jumpTo } from '../features/selection.js';
import { doExport } from '../io/export.js';
import {
  SYNC,
  connectFolder,
  disconnectFolder,
  reconnectFolder,
  syncNow,
  syncRemove,
  syncSupported,
  syncWrite,
} from '../io/folder-sync.js';
import { importFile } from '../io/import.js';
import { render } from '../render/render.js';
import { applyTransform, fit, fitSoon, zoomAt } from '../render/viewport.js';
import { closePop } from './popover.js';
import { renderSidebar, renderTasks } from './sidebar.js';
import { openThemes } from './themes-dialog.js';
import { toast } from './toast.js';
import { renderTop } from './topbar.js';

export function openMenu(id, btn) {
  const m = $('#' + id),
    was = !m.hidden;
  closeMenus();
  if (was) return;
  renderTop();
  m.hidden = false;
  const r = btn.getBoundingClientRect(),
    mw = m.offsetWidth,
    mh = m.offsetHeight;
  let top = r.bottom + 6;
  if (top + mh > innerHeight - 8) top = Math.max(8, r.top - mh - 6);
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - mw - 8)) + 'px';
  m.style.top = top + 'px';
}
export function closeMenus() {
  $$('.menu').forEach((m) => (m.hidden = true));
}
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.menu,[data-menu]')) closeMenus();
});
export function openSide(on) {
  document.body.classList.toggle('sbopen', on);
  if (on) renderSidebar();
}
$('#bSide').onclick = () => {
  closeMenus();
  openSide(!document.body.classList.contains('sbopen'));
};
$('#bSideClose').onclick = () => openSide(false);
$('#scrim').onclick = () => openSide(false);
$('#bMenu').onclick = (e) => openMenu('mMain', e.currentTarget);
$('#bView').onclick = (e) => openMenu('mView', e.currentTarget);
/** Monta o menu de níveis conforme a profundidade real do mapa e marca o nível visível. */
function renderLevelsMenu() {
  let max = 0,
    shown = 0;
  walk(S.map.root, (n, p, d) => {
    if (d > max) max = d;
  });
  (function vis(n, d) {
    if (d > shown) shown = d;
    if (!n.collapsed) n.children.forEach((c) => vis(c, d + 1));
  })(S.map.root, 0);
  const ord = (i) => `${i}º`;
  let h = '';
  for (let lv = 1; lv < max; lv++)
    h += `<button data-lv="${lv}" class="${shown === lv ? 'on' : ''}">${lv === 1 ? 'Mostrar só o 1º nível' : `Mostrar até o ${ord(lv)} nível`}</button>`;
  h += `<button data-lv="" class="${shown === max ? 'on' : ''}">Expandir tudo${max > 1 ? ` (${max} níveis)` : ''}</button>`;
  $('#mLevels').innerHTML = h;
}
$('#bLevels').onclick = (e) => {
  if ($('#mLevels').hidden) renderLevelsMenu();
  openMenu('mLevels', e.currentTarget);
};
/* Menu do ícone de nuvem: sincronização com uma pasta (ex.: Google Drive para computador). */
function renderSyncMenu() {
  const m = $('#mSync'),
    st = SYNC.state,
    hora = SYNC.last
      ? new Date(SYNC.last).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      : '';
  let h = '<div class="mhead">Salvar na nuvem</div>';
  if (!syncSupported)
    h +=
      '<div class="mnote">Este navegador não permite salvar direto numa pasta. Use o <b>Chrome</b> ou o <b>Edge</b>, ou use <b>Backup de todos os mapas</b>.</div>';
  else if (st === 'off')
    h +=
      '<div class="mnote">Os mapas estão salvos só neste navegador. Escolha uma pasta dentro do <b>Google Drive</b> (ou OneDrive) no seu computador para guardá-los na nuvem e abri-los em outros computadores.</div>' +
      `<button data-sy="connect">${fi('folder', 'mic')}Escolher pasta de sincronização…</button>`;
  else {
    const nome = esc(SYNC.dir?.name || '');
    h +=
      st === 'prompt'
        ? `<div class="mnote">O navegador precisa da sua permissão de novo para usar a pasta <b>${nome}</b>.</div><button data-sy="reconnect">${fi('unlock', 'mic')}Permitir acesso à pasta</button>`
        : st === 'error'
          ? `<div class="mnote warn">Problema com a pasta <b>${nome}</b>: ${esc(SYNC.error)}</div><button data-sy="reconnect">${fi('refresh', 'mic')}Tentar de novo</button>`
          : `<div class="mnote">Pasta: <b>${nome}</b>${hora ? ` · sincronizado às ${hora}` : ''}</div><button data-sy="now">${fi('refresh', 'mic')}Sincronizar agora</button>`;
    h += `<hr><button data-sy="connect">${fi('folder', 'mic')}Trocar de pasta…</button><button data-sy="off">${fi('x-plain', 'mic')}Desconectar pasta</button>`;
  }
  m.innerHTML = h;
}
$('#status').onclick = (e) => {
  if ($('#mSync').hidden) renderSyncMenu();
  openMenu('mSync', e.currentTarget);
};
$('#mSync').onclick = (e) => {
  const a = e.target.closest('[data-sy]')?.dataset.sy;
  if (!a) return;
  closeMenus();
  if (a === 'connect') connectFolder();
  else if (a === 'reconnect') reconnectFolder();
  else if (a === 'now') syncNow();
  else if (a === 'off') disconnectFolder();
};
$('#bUndo').onclick = undo;
$('#bRedo').onclick = redo;
$('#mMain').onclick = (e) => {
  const m = e.target.closest('[data-m]')?.dataset.m;
  if (!m) return;
  closeMenus();
  switch (m) {
    case 'new':
      $('#bNewMap').click();
      break;
    case 'maps':
      openSide(true);
      break;
    case 'import':
      openMenu('mImport', $('#bImport'));
      break;
    case 'export':
      openMenu('mExport', $('#bExport'));
      break;
    case 'backup':
      doExport('all');
      break;
    case 'themes':
      openThemes();
      break;
    case 'dark':
      prefs.dark = { auto: 'dark', dark: 'light', light: 'auto' }[prefs.dark] || 'auto';
      savePrefs();
      applyDark();
      render();
      toast(
        'Aparência: ' + { auto: 'automática (segue o Windows)', dark: 'escura', light: 'clara' }[prefs.dark],
      );
      break;
    case 'zen':
      toggleZen(true);
      break;
    case 'present':
      startPresent();
      break;
    case 'help':
      $('#help').showModal();
      break;
  }
};
export const VICO = {
  map: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="2.6"/><circle cx="4.5" cy="5" r="1.8"/><circle cx="19.5" cy="5" r="1.8"/><circle cx="4.5" cy="19" r="1.8"/><circle cx="19.5" cy="19" r="1.8"/><path d="M10.2 10.2L6 6.4M13.8 10.2L18 6.4M10.2 13.8L6 17.6M13.8 13.8L18 17.6"/></svg>',
  zen: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>',
  list: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/></svg>',
};
$$('#mView .mi-ico').forEach((e) => (e.innerHTML = VICO[e.dataset.ico]));
$('#mView').onclick = (e) => {
  const b = e.target.closest('[data-mode],[data-l]');
  if (!b) return;
  closeMenus();
  if (S.editing) finishEdit(true);
  S.multi.clear();
  closePop();
  const md = b.dataset.mode;
  if (md === 'zen') {
    toggleZen(true);
    return;
  }
  if (md === 'list') {
    toggleZen(false);
    if (S.view !== 'list') {
      S.view = 'list';
      render();
    }
    return;
  }
  if (md === 'map') {
    const wasZen = document.body.classList.contains('zen');
    toggleZen(false);
    if (S.view !== 'map') {
      S.view = 'map';
      render();
      fitSoon();
    } else if (!wasZen) renderTop();
    return;
  }
  if (S.view !== 'map') {
    S.view = 'map';
    render();
  }
  if (b.dataset.l !== S.map.layout)
    commit(() => {
      S.map.layout = b.dataset.l;
    });
  fitSoon();
};
$('#mLevels').onclick = (e) => {
  const b = e.target.closest('[data-lv]');
  if (!b) return;
  closeMenus();
  expandLevel(b.dataset.lv === '' ? null : +b.dataset.lv);
};
export const mt = $('#mapTitle');
mt.addEventListener('input', () => {
  mt.size = Math.max(6, Math.min(40, mt.value.length + 1));
});
mt.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') {
    e.preventDefault();
    mt.blur();
  } else if (e.key === 'Escape') {
    mt.value = S.map.root.text;
    mt.blur();
  }
});
mt.addEventListener('change', () => {
  const v = mt.value.trim();
  if (v && v !== S.map.root.text)
    commit(() => {
      S.map.root.text = v;
    });
  else renderTop();
});
$('#bSearch').onclick = () => {
  const sb = $('#searchBox');
  if (sb.classList.contains('open') && !$('#q').value) {
    sb.classList.remove('open');
    return;
  }
  sb.classList.add('open');
  $('#q').focus();
};
$('#q').addEventListener('blur', () => {
  if (!$('#q').value) $('#searchBox').classList.remove('open');
});
$('#focusChip').onclick = (e) => {
  if (e.target.closest('#bUnfocus')) setFocus(null);
};
$('#bZo').onclick = () => zoomAt(1 / 1.2);
$('#bZi').onclick = () => zoomAt(1.2);
$('#bZr').onclick = () => fit();
$('#bThemes').onclick = openThemes;
export function toggleZen(on) {
  on = on == null ? !document.body.classList.contains('zen') : on;
  if (on === document.body.classList.contains('zen')) return;
  const c = $('#canvas'),
    wx = (c.clientWidth / 2 - S.panX) / S.zoom,
    wy = (c.clientHeight / 2 - S.panY) / S.zoom;
  closePop();
  closeMenus();
  openSide(false);
  if (on && S.view !== 'map') {
    S.view = 'map';
    render();
  }
  document.body.classList.toggle('zen', on);
  requestAnimationFrame(() => {
    if (on) {
      fit();
      return;
    }
    S.panX = c.clientWidth / 2 - wx * S.zoom;
    S.panY = c.clientHeight / 2 - wy * S.zoom;
    applyTransform();
  });
  renderTop();
  if (on) toast('Modo foco — para voltar, use o seletor no canto inferior direito ou Ctrl+Shift+F');
}
$('#bZen').onclick = () => toggleZen(true);
$('#zExit').onclick = () => toggleZen(false);
$('#zZo').onclick = () => zoomAt(1 / 1.2);
$('#zZi').onclick = () => zoomAt(1.2);
$('#zZr').onclick = () => fit();
$('#bPresent').onclick = startPresent;
$('#pNext').onclick = () => goSlide(S.present.i + 1);
$('#pPrev').onclick = () => goSlide(S.present.i - 1);
$('#pExit').onclick = endPresent;
export function applyDark() {
  if (prefs.dark === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = prefs.dark;
}
$('#bRestore').onclick = () => {
  $('#fImport').accept = '.json';
  $('#fImport').click();
};
$('#fImport').onchange = (e) => {
  const f = e.target.files[0];
  if (f) importFile(f);
  e.target.value = '';
};
$('#bBackup').onclick = () => doExport('all');
$('#bExport').onclick = (e) => openMenu('mExport', e.currentTarget);
$('#bImport').onclick = (e) => openMenu('mImport', e.currentTarget);
export const ALL_IMP = '.json,.md,.markdown,.txt,.mm,.opml,.xml,.png,.svg';
$('#mImport').onclick = (e) => {
  const b = e.target.closest('[data-imp]');
  if (!b) return;
  closeMenus();
  const f = $('#fImport');
  f.accept = b.dataset.imp === '*' ? ALL_IMP : b.dataset.imp;
  f.click();
};
$('#mExport').onclick = (e) => {
  const x = e.target.closest('[data-x]')?.dataset.x;
  if (!x) return;
  closeMenus();
  doExport(x);
};
export const qi = $('#q');
qi.addEventListener('input', () => {
  const q = norm(qi.value.trim());
  S.hits = [];
  S.hitI = -1;
  if (q && S.map)
    walk(S.map.root, (n) => {
      if (norm(n.text).includes(q) || norm(n.note).includes(q)) S.hits.push(n.id);
    });
  $('#qn').textContent = q ? (S.hits.length ? `${S.hits.length}` : '0') : '';
  render({ keepInspector: true });
});
qi.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    S.hits = S.hits.filter((id) => find(id)); // tópicos excluídos depois da busca
    if (!S.hits.length) {
      $('#qn').textContent = '0';
      return;
    }
    S.hitI = (S.hitI + (e.shiftKey ? -1 : 1) + S.hits.length) % S.hits.length;
    $('#qn').textContent = `${S.hitI + 1}/${S.hits.length}`;
    jumpTo(S.hits[S.hitI]);
    qi.focus();
  } else if (e.key === 'Escape') {
    qi.value = '';
    qi.dispatchEvent(new Event('input'));
    qi.blur();
  }
});
$('#bNewMap').onclick = () => {
  flushSave();
  const m = newMap('Novo mapa');
  addMapToStore(m);
  openMap(m.id);
  setTimeout(() => startEdit(m.root.id), 80);
};
$('#mapFilter').oninput = renderSidebar;
$('#mapList').onclick = (e) => {
  const it = e.target.closest('.mi');
  if (!it) return;
  const id = it.dataset.id,
    a = e.target.closest('[data-a]')?.dataset.a;
  if (a === 'ren') {
    const m = id === S.map?.id ? S.map : LS.get('mm.map.' + id, null);
    if (!m) return;
    const t = prompt('Novo nome do mapa:', m.root.text);
    if (t == null || !t.trim()) return;
    if (m === S.map)
      commit(() => {
        m.root.text = t.trim();
      });
    else {
      m.root.text = t.trim();
      m.updated = Date.now();
      LS.set('mm.map.' + id, m);
      const e2 = S.index.find((x) => x.id === id);
      if (e2) {
        e2.title = m.root.text;
        e2.updated = m.updated;
      }
      saveIndex();
      renderSidebar();
      syncWrite(id);
    }
    return;
  }
  if (a === 'dup') {
    flushSave();
    const m = LS.get('mm.map.' + id, null);
    if (!m) return;
    const c = normalizeMap(m);
    c.root.text += ' (cópia)';
    addMapToStore(c);
    openMap(c.id);
    toast('Mapa duplicado');
    return;
  }
  if (a === 'del') {
    const e2 = S.index.find((x) => x.id === id);
    if (
      !confirm(
        `Excluir o mapa "${e2?.title}"?\n\nEsta ação não pode ser desfeita (a menos que você tenha um backup).`,
      )
    )
      return;
    LS.del('mm.map.' + id);
    syncRemove(id);
    S.index = S.index.filter((x) => x.id !== id);
    saveIndex();
    if (id === S.map?.id) {
      cancelSave();
      if (!S.index.length) {
        const m = newMap('Novo mapa');
        addMapToStore(m);
      }
      S.map = null;
      openMap(S.index[0].id);
    } else renderSidebar();
    toast('Mapa excluído');
    return;
  }
  if (id !== S.map?.id) openMap(id);
  openSide(false);
};
$$('.stabs button').forEach(
  (b) =>
    (b.onclick = () => {
      S.sideTab = b.dataset.t;
      $$('.stabs button').forEach((x) => x.classList.toggle('on', x === b));
      $('#paneMaps').hidden = S.sideTab !== 'maps';
      $('#paneTasks').hidden = S.sideTab !== 'tasks';
      renderSidebar();
    }),
);
$('#taskFilter').onchange = renderTasks;
$('#taskList').onclick = (e) => {
  const it = e.target.closest('.ti');
  if (!it) return;
  const n = find(it.dataset.id)?.node;
  if (!n) return;
  if (e.target.matches('input[type=checkbox]')) {
    commit(() => {
      n.task.done = e.target.checked;
    });
    return;
  }
  jumpTo(n.id);
};
window.addEventListener('beforeunload', () => {
  if (S.editing) finishEdit(true);
  flushSave();
});
window.addEventListener('resize', () => applyTransform());

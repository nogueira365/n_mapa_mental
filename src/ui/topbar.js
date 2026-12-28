/** Atualiza título, desfazer/refazer, seletor de visão e indicadores. */
import { find } from '../core/model.js';
import { S } from '../core/state.js';
import { $, $$, esc } from '../core/utils.js';
import { VICO } from './shell.js';

export function renderTop() {
  if (!S.map) return;
  const title = S.map.root.text || 'Sem título',
    mt = $('#mapTitle');
  if (document.activeElement !== mt) {
    mt.value = title;
    mt.size = Math.max(6, Math.min(40, title.length + 1));
  }
  document.title = title + ' · n_mapa_mental';
  $('#bUndo').disabled = !S.undo.length;
  $('#bRedo').disabled = !S.redo.length;
  const zen = document.body.classList.contains('zen'),
    mode = zen ? 'zen' : S.view === 'list' ? 'list' : 'map';
  $$('#mView [data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
  $$('#mView [data-l]').forEach((b) =>
    b.classList.toggle('on', S.view === 'map' && b.dataset.l === S.map.layout),
  );
  $('#viewLbl').textContent = { map: 'Vista do mapa', zen: 'Modo foco', list: 'Lista de tópicos' }[mode];
  $('#viewIco').innerHTML = VICO[mode];
  const fc = $('#focusChip');
  if (S.focusId) {
    const n = find(S.focusId)?.node;
    fc.hidden = false;
    fc.innerHTML = `🔍 Foco no ramo: <b>${esc((n?.text || '').slice(0, 28))}</b><button id="bUnfocus" title="Sair do foco">✕</button>`;
  } else fc.hidden = true;
  const hb = $('#hint');
  hb.hidden = !S.connectFrom;
  hb.textContent = 'Clique no tópico de destino para conectar · Esc cancela';
}

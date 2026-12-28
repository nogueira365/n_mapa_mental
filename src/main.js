/**
 * Ponto de entrada do aplicativo n_mapa_mental.
 *
 * Ordem de carregamento:
 *  1. estilos;
 *  2. módulos com efeitos colaterais (registram eventos de DOM);
 *  3. inicialização: carrega mapas salvos ou cria o mapa de exemplo.
 */
import './styles/base.css';
import './styles/shell.css';
import './styles/drawer.css';
import './styles/canvas.css';
import './styles/icons.css';
import './styles/toolbar.css';
import './styles/themes.css';
import './styles/outline.css';
import './styles/controls.css';
import './styles/presentation.css';
import './styles/dialogs.css';

// Módulos que registram eventos ao serem carregados
import './ui/popover.js';
import './ui/themes-dialog.js';
import './ui/shell.js';
import './features/outline.js';
import './events/canvas.js';
import './events/keyboard.js';

import { fi } from './config/icons.js';
import { addMapToStore, loadIndex, openMap, setStatus } from './core/persistence.js';
import { sampleMap } from './core/sample.js';
import { S } from './core/state.js';
import { LS } from './core/storage.js';
import { $$ } from './core/utils.js';
import { initSync, onSyncChange } from './io/folder-sync.js';
import { buildToolbar } from './ui/popover.js';
import { applyDark } from './ui/shell.js';

function init() {
  $$('[data-fi]').forEach((e) => {
    e.outerHTML = fi(e.dataset.fi, 'mic');
  });
  buildToolbar();
  applyDark();
  loadIndex();
  S.index = S.index.filter((e) => LS.get('mm.map.' + e.id, null));
  if (!S.index.length) addMapToStore(sampleMap());
  const last = LS.get('mm.last', null);
  openMap(S.index.some((e) => e.id === last) ? last : S.index[0].id);
  onSyncChange(() => setStatus());
  initSync();
}

init();

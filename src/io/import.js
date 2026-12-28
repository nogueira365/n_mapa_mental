/** Importação de arquivos (todos os formatos suportados e backups). */
import { addThemes, themeExists } from '../config/theme-store.js';
import { normalizeMap } from '../core/model.js';
import { addMapToStore, openMap } from '../core/persistence.js';
import { prefs, savePrefs } from '../core/prefs.js';
import { b64dec, pngReadData } from './embed.js';
import { parseMM, parseOPML, parseOutline } from './parsers.js';
import { toast } from '../ui/toast.js';

export async function importFile(file) {
  let ext = file.name.split('.').pop().toLowerCase(),
    txt;
  const base = file.name.replace(/\.[^.]+$/, '');
  let maps = [];
  if (ext === 'pdf') {
    toast('O PDF não guarda os dados do mapa. Importe o PNG, SVG ou JSON exportado por este app.', 6000);
    return;
  }
  if (ext === 'png') {
    txt = pngReadData(new Uint8Array(await file.arrayBuffer()));
    if (!txt) {
      toast(
        'Esta imagem não contém os dados do mapa — só dá para importar PNG exportado por este app.',
        6000,
      );
      return;
    }
    ext = 'json';
  } else {
    txt = await file.text();
    if (ext === 'svg') {
      const m = txt.match(/<mmdata[^>]*>([^<]+)<\/mmdata>/);
      if (!m) {
        toast('Este SVG não contém os dados do mapa — só dá para importar SVG exportado por este app.', 6000);
        return;
      }
      try {
        txt = b64dec(m[1].trim());
      } catch (e) {
        toast('Os dados do mapa dentro deste SVG estão corrompidos.', 5000);
        return;
      }
      ext = 'json';
    }
  }
  try {
    if (ext === 'json') {
      const o = JSON.parse(txt);
      if (o.themes && typeof o.themes === 'object') {
        addThemes(o.themes);
        if (o.defaultTheme && themeExists(o.defaultTheme) && !prefs.defaultTheme) {
          prefs.defaultTheme = o.defaultTheme;
          savePrefs();
        }
      }
      if (Array.isArray(o.maps)) maps = o.maps.filter((m) => m && m.root).map((m) => normalizeMap(m));
      else if (o.root) maps = [normalizeMap(o)];
      else if (o.text != null || o.children) maps = [normalizeMap({ root: o })];
    } else if (ext === 'mm') maps = [normalizeMap({ root: parseMM(txt) })];
    else if (ext === 'opml' || (ext === 'xml' && /<opml/i.test(txt)))
      maps = [normalizeMap({ root: parseOPML(txt) })];
    else {
      const r = parseOutline(txt, base);
      if (r) maps = [normalizeMap({ root: r })];
    }
  } catch (e) {
    toast('Arquivo inválido: ' + e.message, 5000);
    return;
  }
  if (!maps.length) {
    toast('Nada para importar nesse arquivo');
    return;
  }
  const saved = maps.reverse().map(addMapToStore);
  openMap(maps[maps.length - 1].id);
  if (saved.includes(false)) {
    toast('⚠️ Sem espaço no navegador: parte do que foi importado some ao fechar a página.', 8000);
    return;
  }
  toast(maps.length > 1 ? `${maps.length} mapas importados` : 'Mapa importado');
}

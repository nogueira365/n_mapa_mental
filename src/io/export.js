/** Exportação: SVG/PNG/PDF a partir do desenho, JSON, Markdown, TXT, .mm e backup. */
import { DEFAULT_THEME } from '../config/themes.js';
import { CUSTOM } from '../config/theme-store.js';
import { flushSave } from '../core/persistence.js';
import { prefs } from '../core/prefs.js';
import { S } from '../core/state.js';
import { LS } from '../core/storage.js';
import { $, cvVar, esc, today } from '../core/utils.js';
import { finishEdit } from '../features/editing.js';
import { pngWithData, svgWithData } from './embed.js';
import { toMM, toMarkdown, toText } from './formats.js';
import { bounds } from '../render/layout.js';
import { L, render } from '../render/render.js';
import { toast } from '../ui/toast.js';

export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1500);
}
export const fileName = () =>
  (S.map.root.text || 'mapa')
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .trim()
    .slice(0, 60) || 'mapa';
export function ensureMapView() {
  if (S.view !== 'map') {
    S.view = 'map';
    render();
  }
  if (S.editing) finishEdit(true);
}
export function buildSVG() {
  ensureMapView();
  const pad = 40,
    b = bounds(),
    W = Math.ceil(b.x2 - b.x1 + pad * 2),
    H = Math.ceil(b.y2 - b.y1 + pad * 2),
    ox = b.x1 - pad,
    oy = b.y1 - pad;
  const ctx = document.createElement('canvas').getContext('2d');
  let out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${ox} ${oy} ${W} ${H}"><rect x="${ox}" y="${oy}" width="${W}" height="${H}" fill="${cvVar('--canvas') || '#fff'}"/>`;
  const edges = $('#edges').cloneNode(true);
  edges.querySelectorAll('.relhit').forEach((p) => p.remove());
  out += edges.innerHTML;
  const clear = (c) => !c || c === 'transparent' || /rgba\(.*,\s*0\)$/.test(c);
  const ff = (s) => s.fontFamily.replace(/"/g, "'");
  const wrap = (txt, maxW) => {
    const lines = [];
    txt.split('\n').forEach((par) => {
      let line = '';
      par.split(/(\s+)/).forEach((tok) => {
        const tryL = line + tok;
        if (ctx.measureText(tryL).width <= maxW || !line.trim()) {
          if (ctx.measureText(tryL).width > maxW && !line.trim()) {
            let part = '';
            for (const ch of tok) {
              if (ctx.measureText(part + ch).width > maxW && part) {
                lines.push(part);
                part = ch;
              } else part += ch;
            }
            line = part;
          } else line = tryL;
        } else {
          lines.push(line.trimEnd());
          line = tok.trimStart();
        }
      });
      lines.push(line.trimEnd());
    });
    return lines;
  };
  L.forEach((bx) => {
    const el = bx.el,
      st = getComputedStyle(el),
      x = bx.x,
      y = bx.y,
      w = bx.w,
      h = bx.h;
    const bg = st.backgroundColor,
      bw = parseFloat(st.borderTopWidth) || 0,
      bbw = parseFloat(st.borderBottomWidth) || 0,
      rad = parseFloat(st.borderTopLeftRadius) || 0;
    const dash = (s, w) =>
      s === 'dashed'
        ? ` stroke-dasharray="${w * 3} ${w * 2}"`
        : s === 'dotted'
          ? ` stroke-dasharray="${w} ${w * 1.6}" stroke-linecap="round"`
          : '';
    if (!clear(bg) || bw > 0)
      out += `<rect x="${x + bw / 2}" y="${y + bw / 2}" width="${w - bw}" height="${h - bw}" rx="${rad}" fill="${clear(bg) ? 'none' : bg}" ${bw > 0 ? `stroke="${st.borderTopColor}" stroke-width="${bw}"${dash(st.borderTopStyle, bw)}` : ''}/>`;
    else if (bbw > 0)
      out += `<line x1="${x}" y1="${y + h - bbw / 2}" x2="${x + w}" y2="${y + h - bbw / 2}" stroke="${st.borderBottomColor}" stroke-width="${bbw}"${dash(st.borderBottomStyle, bbw)}/>`;
    const im = el.querySelector('.nimg');
    if (im)
      out += `<image x="${x + im.offsetLeft}" y="${y + im.offsetTop}" width="${im.offsetWidth}" height="${im.offsetHeight}" href="${im.getAttribute('src')}" preserveAspectRatio="none"/>`;
    const nr = el.getBoundingClientRect(),
      zz = S.zoom;
    el.querySelectorAll('svg.fic').forEach((sv) => {
      const r = sv.getBoundingClientRect(),
        col = getComputedStyle(sv).color;
      out += `<svg x="${x + (r.left - nr.left) / zz}" y="${y + (r.top - nr.top) / zz}" width="${r.width / zz}" height="${r.height / zz}" viewBox="0 0 24 24" fill="none" stroke="${col}" color="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${sv.innerHTML}</svg>`;
    });
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let tn;
    while ((tn = tw.nextNode())) {
      const pe = tn.parentElement;
      if (!tn.textContent.trim() || pe.closest('.ntext,.tog,svg')) continue;
      const rg = document.createRange();
      rg.selectNodeContents(tn);
      const r = rg.getClientRects()[0];
      if (!r) continue;
      const s3 = getComputedStyle(pe);
      out += `<text x="${x + (r.left - nr.left) / zz}" y="${y + (r.top + r.height / 2 - nr.top) / zz}" dominant-baseline="central" font-family="${ff(s3)}" font-size="${s3.fontSize}" font-weight="${s3.fontWeight}" fill="${s3.color}" xml:space="preserve">${esc(tn.textContent)}</text>`;
    }
    el.querySelectorAll('.ntext,.tog').forEach((sp) => {
      const s2 = getComputedStyle(sp);
      if (s2.opacity === '0') return;
      const txt = sp.textContent;
      if (!txt.trim()) return;
      const sx = x + sp.offsetLeft,
        sy = y + sp.offsetTop;
      if (sp.classList.contains('tog')) {
        out += `<circle cx="${sx + sp.offsetWidth / 2}" cy="${sy + sp.offsetHeight / 2}" r="${sp.offsetWidth / 2}" fill="${s2.backgroundColor}" stroke="${s2.borderTopColor}" stroke-width="1.5"/><text x="${sx + sp.offsetWidth / 2}" y="${sy + sp.offsetHeight / 2}" text-anchor="middle" dominant-baseline="central" font-family="${ff(s2)}" font-size="${s2.fontSize}" font-weight="700" fill="${s2.color}">${esc(txt)}</text>`;
        return;
      }
      ctx.font = `${s2.fontStyle} ${s2.fontWeight} ${s2.fontSize} ${s2.fontFamily}`;
      let lh = parseFloat(s2.lineHeight);
      if (isNaN(lh)) lh = parseFloat(s2.fontSize) * 1.35;
      let lines = [txt];
      if (sp.classList.contains('ntext')) {
        const want = Math.max(1, Math.round(sp.offsetHeight / lh));
        let mw = sp.offsetWidth + 0.5;
        lines = wrap(txt, mw);
        for (let k = 0; k < 40 && lines.length < want; k++) {
          mw -= 2;
          lines = wrap(txt, mw);
        }
      }
      const dl = s2.textDecorationLine || 'none',
        op = parseFloat(s2.opacity);
      const deco = (dl !== 'none' ? ` text-decoration="${dl}"` : '') + (op < 1 ? ` opacity="${op}"` : '');
      lines.forEach((ln, i) => {
        out += `<text x="${sx}" y="${sy + lh * (i + 0.5)}" dominant-baseline="central" font-family="${ff(s2)}" font-size="${s2.fontSize}" font-weight="${s2.fontWeight}" font-style="${s2.fontStyle}" fill="${s2.color}"${deco} xml:space="preserve">${esc(ln)}</text>`;
      });
    });
  });
  return { svg: out + '</svg>', W, H };
}
export function exportPNG(nm) {
  const { svg, W, H } = buildSVG();
  const img = new Image();
  img.onload = () => {
    try {
      let sc = 2;
      while ((W * sc > 16000 || H * sc > 16000 || W * H * sc * sc > 2.6e8) && sc > 0.25) sc /= 2;
      const c = document.createElement('canvas');
      c.width = Math.round(W * sc);
      c.height = Math.round(H * sc);
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(
        (bl) =>
          bl
            ? pngWithData(bl)
                .then((b) => download(b, nm + '.png'))
                .catch(() => download(bl, nm + '.png'))
            : toast('Falha ao gerar PNG — use SVG'),
        'image/png',
      );
    } catch (e) {
      toast('O navegador bloqueou o PNG — exporte em SVG ou PDF');
    }
  };
  img.onerror = () => toast('Falha ao gerar PNG — tente SVG');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
export function exportPDF() {
  const { svg, W, H } = buildSVG();
  const w = window.open('', '_blank');
  if (!w) {
    toast('Permita pop-ups para gerar o PDF');
    return;
  }
  w.document.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${esc(S.map.root.text || 'Mapa')}</title><style>@page{size:A4 ${W >= H ? 'landscape' : 'portrait'};margin:10mm}html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center}svg{max-width:100%;max-height:100vh;width:auto;height:auto}</style></head><body>${svg.replace('<svg ', `<svg preserveAspectRatio="xMidYMid meet" style="width:100%;height:auto" `)}<script>window.onload=()=>setTimeout(()=>{window.focus();window.print()},350)<' + '/script></body></html>`,
  );
  w.document.close();
}
export function doExport(x) {
  flushSave();
  const nm = fileName();
  try {
    switch (x) {
      case 'png':
        exportPNG(nm);
        break;
      case 'svg':
        download(new Blob([svgWithData(buildSVG().svg)], { type: 'image/svg+xml' }), nm + '.svg');
        break;
      case 'pdf':
        exportPDF();
        break;
      case 'json':
        download(
          new Blob(
            [
              JSON.stringify(
                { app: 'n_mapa_mental', version: 1, ...S.map, themeData: CUSTOM[S.map.theme] || undefined },
                null,
                1,
              ),
            ],
            { type: 'application/json' },
          ),
          nm + '.json',
        );
        break;
      case 'md':
        download(new Blob([toMarkdown(S.map.root)], { type: 'text/markdown' }), nm + '.md');
        break;
      case 'txt':
        download(new Blob([toText(S.map.root)], { type: 'text/plain' }), nm + '.txt');
        break;
      case 'mm':
        download(
          new Blob([`<map version="1.0.1">${toMM(S.map.root)}</map>`], { type: 'application/xml' }),
          nm + '.mm',
        );
        break;
      case 'all': {
        const maps = S.index.map((e) => LS.get('mm.map.' + e.id, null)).filter(Boolean);
        download(
          new Blob(
            [
              JSON.stringify({
                app: 'n_mapa_mental',
                version: 1,
                exported: new Date().toISOString(),
                themes: CUSTOM,
                defaultTheme: prefs.defaultTheme || DEFAULT_THEME,
                maps,
              }),
            ],
            { type: 'application/json' },
          ),
          `backup-mapas-${today()}.json`,
        );
        toast(`Backup com ${maps.length} mapa(s) baixado`);
        break;
      }
    }
  } catch (e) {
    console.error(e);
    toast('Erro ao exportar: ' + e.message);
  }
}

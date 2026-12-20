// Structured table viewer for the observation engine — a real HTML table, so text stays sharp at any size.
// Text size, fit to width, full screen, high contrast, sticky header, row/column focus (learning mode),
// hidden cells (missing-information mode), tappable cells (change detection) and evidence highlighting
// with scroll-into-view.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './ui.jsx';
import { tx } from '../obs/core.js';

const SIZES = [12, 14, 16, 18, 21, 24, 28, 34];
// spoken names of the review marks (the colour alone is not the message)
const HL_LABEL = { ok: ['correct cell', 'doğru hücre'], miss: ['the answer was here', 'doğru cevap burada'], focus: ['question cell', 'soru hücresi'], near: ['your answer was here', 'senin cevabın buradaydı'] };

export default function ObsTable({ t, lang, hidden = [], highlight = [], focusCell, tapMode = false, tapped = [], onTapCell, marks = {}, learn = false, title, stateKey }) {
  const [size, setSize] = useState(() => { try { return +sessionStorage.getItem('obs-tsize') || 2; } catch (e) { return 2; } });
  const [hc, setHc] = useState(false);
  const [full, setFull] = useState(false);
  const [hover, setHover] = useState(null);
  const wrap = useRef(null);
  const root = useRef(null);
  useEffect(() => { try { sessionStorage.setItem('obs-tsize', String(size)); } catch (e) {} }, [size]);
  const hk = new Set(hidden.map(([r, c]) => `${r}:${c}`));
  const hl = new Map(highlight.map((h) => [`${h.cell[0]}:${h.cell[1]}`, h.kind || 'focus']));
  const tp = new Set(tapped);
  // scroll the focused cell into view
  useEffect(() => {
    if (!focusCell || !wrap.current) return;
    const el = wrap.current.querySelector(`[data-cell="${focusCell.cell[0]}:${focusCell.cell[1]}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  }, [focusCell && focusCell.nonce]);
  const fitWidth = () => {
    const w = wrap.current; if (!w) return;
    const tbl = w.querySelector('table'); if (!tbl) return;
    // pick the largest size whose table still fits the available width
    let best = 0;
    for (let i = 0; i < SIZES.length; i++) { tbl.style.fontSize = SIZES[i] + 'px'; if (tbl.scrollWidth <= w.clientWidth - 4) best = i; }
    tbl.style.fontSize = '';
    setSize(best);
  };
  const toggleFull = () => {
    if (!full) { setFull(true); root.current && root.current.requestFullscreen && root.current.requestFullscreen().catch(() => {}); }
    else { setFull(false); document.fullscreenElement && document.exitFullscreen && document.exitFullscreen().catch(() => {}); }
  };
  useEffect(() => {
    const on = () => { if (!document.fullscreenElement && full) setFull(false); };
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, [full]);
  const cellText = (ri, key) => { const v = t.rows[ri][key]; if (v == null || v === '') return '—'; const out = t.fmt(ri, key, lang); return key === 'chg' && typeof v === 'number' && v > 0 ? '+' + out : out; };
  // trade side (blue bid / orange ask) for market tables; header gets the same class so the word carries the meaning
  const sideOf = (key) => (t.kind === 'orderbook' ? (key === 'bid' || key === 'bsz' ? 'side-bid' : key === 'ask' || key === 'asz' ? 'side-ask' : '') : t.kind === 'fx' ? (key === 'bid' ? 'side-bid' : key === 'ask' ? 'side-ask' : '') : '');
  const SYM = new Set(['pair', 'train', 'sku', 'ref', 'id', 'code']);
  return (
    <div ref={root} class={`otb ${hc ? 'hc' : ''} ${full ? 'otb-full' : ''}`} data-notr>
      <div class="otb-tools" role="toolbar" aria-label={lang === 'tr' ? 'Tablo araçları' : 'Table tools'}>
        {title && <b class="otb-title">{title}</b>}
        {(t.kind === 'fx' || t.kind === 'orderbook') && <span class="otb-sim" title={lang === 'tr' ? 'Üretilmiş, simüle edilmiş kotasyonlar' : 'Generated, simulated quotes'}>SIM</span>}
        <button onClick={() => setSize(Math.max(0, size - 1))} aria-label={lang === 'tr' ? 'Yazıyı küçült' : 'Smaller text'} title={lang === 'tr' ? 'Küçült' : 'Smaller'}><Icon name="zoomOut" size={17} /></button>
        <span class="otb-size">{SIZES[size]}px</span>
        <button onClick={() => setSize(Math.min(SIZES.length - 1, size + 1))} aria-label={lang === 'tr' ? 'Yazıyı büyüt' : 'Larger text'} title={lang === 'tr' ? 'Büyüt' : 'Larger'}><Icon name="zoomIn" size={17} /></button>
        <button onClick={fitWidth} title={lang === 'tr' ? 'Genişliğe sığdır' : 'Fit to width'} aria-label={lang === 'tr' ? 'Genişliğe sığdır' : 'Fit to width'}><Icon name="fit" size={17} /></button>
        <button onClick={() => setHc(!hc)} aria-pressed={hc} title={lang === 'tr' ? 'Yüksek kontrast' : 'High contrast'} aria-label={lang === 'tr' ? 'Yüksek kontrast' : 'High contrast'}><Icon name="eye" size={17} /></button>
        <button onClick={toggleFull} aria-pressed={full} title={lang === 'tr' ? 'Tam ekran' : 'Full screen'} aria-label={lang === 'tr' ? 'Tam ekran' : 'Full screen'}><Icon name={full ? 'x' : 'expand'} size={17} /></button>
      </div>
      <div class="otb-wrap" ref={wrap}>
        <table style={{ fontSize: SIZES[size] + 'px' }} onMouseLeave={() => setHover(null)}>
          <thead>
            <tr><th class="otb-rn">#</th>{t.cols.map((c) => <th class={[c.type !== 'text' ? 'num' : '', sideOf(c.key)].join(' ')} scope="col">{tx(c.label, lang)}</th>)}</tr>
          </thead>
          <tbody>
            {t.rows.map((row, ri) => (
              <tr class={learn && hover && hover[0] === ri ? 'focus-row' : ''}>
                <th class="otb-rn" scope="row">{ri + 1}</th>
                {t.cols.map((c) => {
                  const k = `${ri}:${c.key}`;
                  const isH = hk.has(k);
                  const h = hl.get(k);
                  const mk = marks[k];
                  const side = sideOf(c.key);
                  const v = row[c.key];
                  const sign = c.key === 'chg' && typeof v === 'number' ? (v > 0 ? 'pos' : v < 0 ? 'neg' : '') : '';
                  const best = t.kind === 'orderbook' && ri === 0 && (c.key === 'bid' || c.key === 'ask') ? 'best' : '';
                  const cls = [side, best, sign, SYM.has(c.key) ? 'sym' : '', c.type !== 'text' ? 'num' : '', isH ? 'hid' : '', h ? `hl-${h}` : '', tapMode ? 'tappable' : '', tp.has(k) ? 'tapped' : '', mk ? `mk-${mk}` : '', learn && hover && hover[1] === c.key ? 'focus-col' : ''].join(' ');
                  const txt = isH ? '?' : typeof row[c.key] === 'object' ? tx(row[c.key], lang) : cellText(ri, c.key);
                  return tapMode ? (
                    <td class={cls} data-cell={k}><button class="otb-cell" aria-pressed={tp.has(k)} onClick={() => onTapCell && onTapCell(k)}>{txt}</button></td>
                  ) : (
                    <td class={cls} data-cell={k} aria-label={h ? `${txt} · ${HL_LABEL[h] ? HL_LABEL[h][lang === 'tr' ? 1 : 0] : ''}` : undefined} onMouseEnter={() => learn && setHover([ri, c.key])}>{txt}</td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

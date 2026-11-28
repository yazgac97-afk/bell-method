// 11.0: KaTeX typesetting. Formulas are rendered to HTML strings (no DOM work), cached,
// and marked data-notr so the i18n layer never touches TeX output.
import katex from 'katex';
const cache = new Map();
export function texHTML(src, display = false) {
  const k = (display ? 'D' : 'I') + src;
  let h = cache.get(k);
  if (h == null) {
    try { h = katex.renderToString(src, { displayMode: display, throwOnError: false, output: 'htmlAndMathml', strict: 'ignore' }); }
    catch { h = src; }
    if (cache.size > 400) cache.clear();
    cache.set(k, h);
  }
  return h;
}
export function Tex({ children, tex, block = false, label }) {
  const src = tex ?? (Array.isArray(children) ? children.join('') : String(children ?? ''));
  const Tag = block ? 'div' : 'span';
  return <Tag class={`tex ${block ? 'tex-block' : ''}`} data-notr tabIndex={block ? 0 : undefined} aria-label={label} dangerouslySetInnerHTML={{ __html: texHTML(src, block) }} />;
}

// Draws a generated observation scene (src/obs/scene.js) as SVG — sharp at every zoom level.
// The drawing reads only the manifest, so what you see is exactly what the questions are about.
import { COLORS } from '../obs/core.js';

const C = (c) => (COLORS[c] ? COLORS[c].hex : c);
const dark = (hex, k = 0.72) => { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`; };
const STROKE = '#1d1f24';

function Clock({ w, time, face = '#f6f3ea', rim }) {
  const r = w / 2 - 4;
  const [h, m] = time;
  const ma = (m / 60) * 360, ha = ((h % 12) / 12) * 360 + (m / 60) * 30;
  const hand = (ang, len, wd) => <line x1="0" y1="0" x2={Math.sin((ang * Math.PI) / 180) * len} y2={-Math.cos((ang * Math.PI) / 180) * len} stroke={STROKE} stroke-width={wd} stroke-linecap="round" />;
  return (
    <g>
      <circle r={r} fill={face} stroke={rim} stroke-width={Math.max(4, w * 0.07)} />
      {[...Array(12)].map((_, i) => <line x1="0" y1={-r * 0.86} x2="0" y2={-r * (i % 3 ? 0.78 : 0.7)} stroke={STROKE} stroke-width={i % 3 ? 1.5 : 3} transform={`rotate(${i * 30})`} />)}
      {hand(ha, r * 0.5, Math.max(3, w * 0.05))}
      {hand(ma, r * 0.78, Math.max(2, w * 0.03))}
      <circle r="3" fill={STROKE} />
    </g>
  );
}

// each drawer gets the object and draws centred on (0,0) within w × h
const D = {
  book: (o) => <g><rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} rx="3" fill={C(o.color)} stroke={STROKE} stroke-width="2" /><rect x={-o.w / 2 + 4} y={-o.h / 2 + o.h * 0.15} width={o.w - 8} height={o.h * 0.1} fill={C(o.color2 || 'white')} /><rect x={-o.w / 2 + 4} y={o.h / 2 - o.h * 0.25} width={o.w - 8} height={o.h * 0.06} fill={C(o.color2 || 'white')} /></g>,
  mug: (o) => <g><rect x={-o.w / 2} y={-o.h / 2} width={o.w * 0.72} height={o.h} rx="6" fill={C(o.color)} stroke={STROKE} stroke-width="2" /><path d={`M ${o.w * 0.22} ${-o.h * 0.25} q ${o.w * 0.32} 0 ${o.w * 0.28} ${o.h * 0.25} q -2 ${o.h * 0.22} -${o.w * 0.28} ${o.h * 0.22}`} fill="none" stroke={C(o.color)} stroke-width={o.w * 0.1} /></g>,
  vase: (o) => <path d={`M ${-o.w * 0.2} ${-o.h / 2} L ${o.w * 0.2} ${-o.h / 2} Q ${o.w * 0.1} ${-o.h * 0.25} ${o.w / 2} ${o.h * 0.1} Q ${o.w * 0.45} ${o.h / 2} 0 ${o.h / 2} Q ${-o.w * 0.45} ${o.h / 2} ${-o.w / 2} ${o.h * 0.1} Q ${-o.w * 0.1} ${-o.h * 0.25} ${-o.w * 0.2} ${-o.h / 2} Z`} fill={C(o.color)} stroke={STROKE} stroke-width="2" />,
  candle: (o) => <g><rect x={-o.w / 2} y={-o.h / 2 + o.h * 0.18} width={o.w} height={o.h * 0.82} rx="3" fill={C(o.color)} stroke={STROKE} stroke-width="2" /><line x1="0" y1={-o.h / 2 + o.h * 0.18} x2="0" y2={-o.h / 2 + o.h * 0.1} stroke={STROKE} stroke-width="2" />{o.lit && <path d={`M 0 ${-o.h / 2 - 2} q ${o.w * 0.5} ${o.h * 0.08} 0 ${o.h * 0.12} q ${-o.w * 0.5} ${-o.h * 0.04} 0 ${-o.h * 0.12}`} fill="#f5a623" stroke="#c46a00" stroke-width="1.5" />}</g>,
  lamp: (o) => <g><path d={`M ${-o.w * 0.4} ${-o.h * 0.05} L ${o.w * 0.4} ${-o.h * 0.05} L ${o.w * 0.25} ${-o.h / 2} L ${-o.w * 0.25} ${-o.h / 2} Z`} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><rect x="-3" y={-o.h * 0.05} width="6" height={o.h * 0.48} fill="#555" /><rect x={-o.w * 0.3} y={o.h * 0.42} width={o.w * 0.6} height={o.h * 0.08} rx="3" fill="#444" /></g>,
  plant: (o) => <g><path d={`M ${-o.w * 0.32} ${o.h * 0.05} L ${o.w * 0.32} ${o.h * 0.05} L ${o.w * 0.24} ${o.h / 2} L ${-o.w * 0.24} ${o.h / 2} Z`} fill={C(o.color)} stroke={STROKE} stroke-width="2" />{[-0.3, 0, 0.3].map((k) => <ellipse cx={o.w * k} cy={-o.h * 0.2} rx={o.w * 0.17} ry={o.h * 0.26} fill="#3b8a3e" stroke="#21502a" stroke-width="2" transform={`rotate(${k * 50} ${o.w * k} ${-o.h * 0.2})`} />)}</g>,
  bottle: (o) => <path d={`M ${-o.w * 0.18} ${-o.h / 2} h ${o.w * 0.36} v ${o.h * 0.2} q ${o.w * 0.32} ${o.h * 0.06} ${o.w * 0.32} ${o.h * 0.2} v ${o.h * 0.6} h ${-o.w} v ${-o.h * 0.6} q 0 ${-o.h * 0.14} ${o.w * 0.32} ${-o.h * 0.2} Z`} fill={C(o.color)} stroke={STROKE} stroke-width="2" />,
  box: (o) => <g><rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><line x1="0" y1={-o.h / 2} x2="0" y2={o.h / 2} stroke={dark(C(o.color))} stroke-width="4" /></g>,
  ball: (o) => <g><circle r={o.w / 2} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><path d={`M ${-o.w / 2} 0 Q 0 ${o.h * 0.3} ${o.w / 2} 0`} fill="none" stroke={STROKE} stroke-width="1.5" /></g>,
  apple: (o) => <g><path d={`M 0 ${-o.h * 0.3} C ${o.w * 0.6} ${-o.h * 0.6} ${o.w * 0.7} ${o.h * 0.4} 0 ${o.h / 2} C ${-o.w * 0.7} ${o.h * 0.4} ${-o.w * 0.6} ${-o.h * 0.6} 0 ${-o.h * 0.3} Z`} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><line x1="0" y1={-o.h * 0.3} x2={o.w * 0.08} y2={-o.h / 2} stroke="#5a3b1c" stroke-width="3" /></g>,
  globe: (o) => <g><circle cy={-o.h * 0.1} r={o.w * 0.42} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><ellipse cy={-o.h * 0.1} rx={o.w * 0.18} ry={o.w * 0.42} fill="none" stroke={STROKE} stroke-width="1.5" /><line x1={-o.w * 0.42} y1={-o.h * 0.1} x2={o.w * 0.42} y2={-o.h * 0.1} stroke={STROKE} stroke-width="1.5" /><rect x="-3" y={o.h * 0.25} width="6" height={o.h * 0.15} fill="#555" /><rect x={-o.w * 0.28} y={o.h * 0.4} width={o.w * 0.56} height={o.h * 0.1} fill="#555" /></g>,
  frame: (o) => <g><rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><rect x={-o.w / 2 + 10} y={-o.h / 2 + 10} width={o.w - 20} height={o.h - 20} fill="#e9e4d8" /><circle cx="0" cy={-o.h * 0.08} r={o.h * 0.13} fill="#b0a48c" /><path d={`M ${-o.w * 0.22} ${o.h * 0.3} q ${o.w * 0.22} ${-o.h * 0.3} ${o.w * 0.44} 0`} fill="#b0a48c" /></g>,
  clock: (o) => <Clock w={o.w} time={o.time} rim={C(o.color)} />,
  hat: (o) => <g><ellipse cy={o.h * 0.32} rx={o.w / 2} ry={o.h * 0.18} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><path d={`M ${-o.w * 0.3} ${o.h * 0.3} L ${-o.w * 0.26} ${-o.h / 2} L ${o.w * 0.26} ${-o.h / 2} L ${o.w * 0.3} ${o.h * 0.3} Z`} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><rect x={-o.w * 0.29} y={o.h * 0.05} width={o.w * 0.58} height={o.h * 0.12} fill={dark(C(o.color), 0.5)} /></g>,
  // desk items (top view, drawn horizontally; the group rotates them)
  pen: (o) => <g><rect x={-o.w0 / 2} y={-o.h0 / 2} width={o.w0 * 0.82} height={o.h0} rx={o.h0 / 2} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><path d={`M ${o.w0 * 0.32} ${-o.h0 / 2} L ${o.w0 / 2} 0 L ${o.w0 * 0.32} ${o.h0 / 2} Z`} fill="#e8d9b5" stroke={STROKE} stroke-width="1.5" /><circle cx={o.w0 / 2 - 2} cy="0" r="2" fill={STROKE} /></g>,
  key: (o) => <g><circle cx={-o.w0 * 0.3} r={o.h0 * 0.5} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><circle cx={-o.w0 * 0.3} r={o.h0 * 0.18} fill="#c9b48a" /><rect x={-o.w0 * 0.12} y={-o.h0 * 0.12} width={o.w0 * 0.6} height={o.h0 * 0.24} fill={C(o.color)} stroke={STROKE} stroke-width="1.5" /><rect x={o.w0 * 0.3} y={o.h0 * 0.1} width={o.w0 * 0.07} height={o.h0 * 0.25} fill={C(o.color)} /><rect x={o.w0 * 0.4} y={o.h0 * 0.1} width={o.w0 * 0.07} height={o.h0 * 0.18} fill={C(o.color)} /></g>,
  phone: (o) => <g><rect x={-o.w0 / 2} y={-o.h0 / 2} width={o.w0} height={o.h0} rx="10" fill={C(o.color)} stroke={STROKE} stroke-width="2" /><rect x={-o.w0 / 2 + 6} y={-o.h0 / 2 + 10} width={o.w0 - 12} height={o.h0 - 24} rx="3" fill="#20242c" /><circle cy={o.h0 / 2 - 7} r="3" fill="#666" /></g>,
  glasses: (o) => <g><circle cx={-o.w0 * 0.25} r={o.h0 * 0.45} fill="#cfe3ee" fill-opacity=".5" stroke={C(o.color)} stroke-width="5" /><circle cx={o.w0 * 0.25} r={o.h0 * 0.45} fill="#cfe3ee" fill-opacity=".5" stroke={C(o.color)} stroke-width="5" /><line x1={-o.w0 * 0.06} y1="0" x2={o.w0 * 0.06} y2="0" stroke={C(o.color)} stroke-width="4" /></g>,
  notebook: (o) => <g><rect x={-o.w0 / 2} y={-o.h0 / 2} width={o.w0} height={o.h0} rx="4" fill={C(o.color)} stroke={STROKE} stroke-width="2" /><rect x={-o.w0 / 2} y={-o.h0 / 2} width={o.w0 * 0.1} height={o.h0} fill={dark(C(o.color))} /><rect x={-o.w0 * 0.2} y={-o.h0 * 0.2} width={o.w0 * 0.5} height={o.h0 * 0.22} rx="3" fill="#f6f3ea" stroke={STROKE} /><text x={o.w0 * 0.05} y={-o.h0 * 0.03} font-size={o.h0 * 0.16} font-family="Inter, sans-serif" font-weight="700" text-anchor="middle" fill={STROKE}>{o.label}</text></g>,
  coin: (o) => <g><circle r={o.w0 / 2} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><circle r={o.w0 / 2 - 5} fill="none" stroke={dark(C(o.color), 0.6)} stroke-width="1.5" /><text y={o.w0 * 0.14} font-size={o.w0 * 0.4} font-family="Inter, sans-serif" font-weight="700" text-anchor="middle" fill={o.color === 'black' || o.color === 'navy' ? '#fff' : STROKE}>{o.value}</text></g>,
  scissors: (o) => <g><circle cx={-o.w0 * 0.33} cy={-o.h0 * 0.22} r={o.h0 * 0.22} fill="none" stroke={C(o.color)} stroke-width="6" /><circle cx={-o.w0 * 0.33} cy={o.h0 * 0.22} r={o.h0 * 0.22} fill="none" stroke={C(o.color)} stroke-width="6" /><path d={`M ${-o.w0 * 0.15} ${-o.h0 * 0.12} L ${o.w0 / 2} ${o.h0 * 0.05} M ${-o.w0 * 0.15} ${o.h0 * 0.12} L ${o.w0 / 2} ${-o.h0 * 0.05}`} stroke="#8d9299" stroke-width="5" stroke-linecap="round" /></g>,
  cupd: (o) => <g><circle r={o.w0 * 0.55} fill="#f2efe6" stroke={STROKE} stroke-width="2" /><circle r={o.w0 * 0.38} fill={C(o.color)} stroke={STROKE} stroke-width="2" /><circle r={o.w0 * 0.27} fill="#5b3a21" /><rect x={o.w0 * 0.36} y="-6" width={o.w0 * 0.22} height="12" rx="5" fill={C(o.color)} stroke={STROKE} stroke-width="1.5" /></g>,
  wallclock: (o) => <Clock w={o.w} time={o.time} rim={C(o.color)} />,
  picture: (o) => (
    <g>
      <rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} fill={C(o.color)} stroke={STROKE} stroke-width="2" />
      <rect x={-o.w / 2 + 12} y={-o.h / 2 + 12} width={o.w - 24} height={o.h - 24} fill="#dfe8ef" />
      {o.motif === 'sun' && <circle cy="-6" r={o.h * 0.18} fill="#f0b429" stroke="#b07b00" stroke-width="2" />}
      {o.motif === 'boat' && <g><path d={`M ${-o.w * 0.25} ${o.h * 0.12} h ${o.w * 0.5} l ${-o.w * 0.08} ${o.h * 0.14} h ${-o.w * 0.34} Z`} fill="#7a4a24" /><path d={`M 0 ${o.h * 0.1} V ${-o.h * 0.28} L ${o.w * 0.18} ${o.h * 0.08} Z`} fill="#fff" stroke={STROKE} /></g>}
      {o.motif === 'tree' && <g><rect x="-5" y={o.h * 0.02} width="10" height={o.h * 0.24} fill="#6b4423" /><circle cy={-o.h * 0.08} r={o.h * 0.2} fill="#3f8a43" /></g>}
      {o.motif === 'house' && <g><rect x={-o.w * 0.17} y={-o.h * 0.04} width={o.w * 0.34} height={o.h * 0.28} fill="#c96b4b" /><path d={`M ${-o.w * 0.22} ${-o.h * 0.04} L 0 ${-o.h * 0.28} L ${o.w * 0.22} ${-o.h * 0.04} Z`} fill="#7a3324" /></g>}
    </g>
  ),
  building: (o) => {
    const doorW = Math.min(70, o.w * 0.28), doorH = 120;
    const cols = Math.min(3, Math.max(1, Math.ceil(o.windows / 3))), rowsW = Math.ceil(o.windows / cols);
    const ww = Math.min(52, (o.w - 40) / cols - 16), wh = 46;
    const top = -o.h / 2 + 30;
    const avail = o.h - doorH - 70;
    const gapY = Math.min(70, avail / Math.max(1, rowsW));
    return (
      <g>
        <rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} fill={o.color} stroke={STROKE} stroke-width="2" />
        <rect x={-o.w / 2 - 6} y={-o.h / 2 - 10} width={o.w + 12} height="14" fill={dark(o.color, 0.6)} />
        {[...Array(o.windows)].map((_, i) => { const c = i % cols, rr = Math.floor(i / cols); const x = -((cols * (ww + 16)) - 16) / 2 + c * (ww + 16); return <g><rect x={x} y={top + rr * gapY} width={ww} height={wh} fill="#9fc3dd" stroke={STROKE} stroke-width="2" /><line x1={x + ww / 2} y1={top + rr * gapY} x2={x + ww / 2} y2={top + rr * gapY + wh} stroke={STROKE} stroke-width="1.5" /></g>; })}
        {o.sign && <g><rect x={-o.w * 0.42} y={o.h / 2 - doorH - 52} width={o.w * 0.84} height="36" rx="3" fill="#1f2a37" /><text y={o.h / 2 - doorH - 27} font-size={Math.min(20, (o.w * 0.84) / (o.sign.length * 0.72))} font-family="Inter, sans-serif" font-weight="700" letter-spacing="1" text-anchor="middle" fill="#f4e7c5">{o.sign}</text></g>}
        {o.awning && <path d={`M ${-doorW} ${o.h / 2 - doorH - 12} h ${doorW * 2} l 14 22 h ${-doorW * 2 - 28} Z`} fill={C(o.awning)} stroke={STROKE} stroke-width="1.5" />}
        <rect x={-doorW / 2} y={o.h / 2 - doorH} width={doorW} height={doorH} fill={C(o.door)} stroke={STROKE} stroke-width="2" />
        <circle cx={doorW / 2 - 10} cy={o.h / 2 - doorH / 2} r="4" fill="#e2c26b" />
        <rect x={doorW / 2 + 6} y={o.h / 2 - doorH + 8} width="38" height="26" rx="3" fill="#f6f3ea" stroke={STROKE} stroke-width="1.5" />
        <text x={doorW / 2 + 25} y={o.h / 2 - doorH + 27} font-size="17" font-family="Inter, sans-serif" font-weight="700" text-anchor="middle" fill={STROKE}>{o.num}</text>
      </g>
    );
  },
  car: (o) => (
    <g>
      <path d={`M ${-o.w / 2} ${o.h * 0.25} v ${-o.h * 0.3} q 0 -10 12 -12 l ${o.w * 0.12} -4 q ${o.w * 0.1} ${-o.h * 0.32} ${o.w * 0.22} ${-o.h * 0.32} h ${o.w * 0.28} q ${o.w * 0.12} 0 ${o.w * 0.2} ${o.h * 0.32} l ${o.w * 0.1} 4 q 12 2 12 12 v ${o.h * 0.3} Z`} fill={C(o.color)} stroke={STROKE} stroke-width="2" />
      <path d={`M ${-o.w * 0.18} ${-o.h * 0.1} q ${o.w * 0.06} ${-o.h * 0.24} ${o.w * 0.14} ${-o.h * 0.26} h ${o.w * 0.2} q ${o.w * 0.08} 0 ${o.w * 0.14} ${o.h * 0.26} Z`} fill="#bcd6e6" stroke={STROKE} stroke-width="1.5" />
      <circle cx={-o.w * 0.28} cy={o.h * 0.28} r={o.h * 0.2} fill="#222" /><circle cx={o.w * 0.28} cy={o.h * 0.28} r={o.h * 0.2} fill="#222" />
    </g>
  ),
  streetlamp: (o) => <g><rect x="-4" y={-o.h / 2 + 20} width="8" height={o.h - 20} fill="#2f3237" /><rect x="-16" y={-o.h / 2} width="32" height="26" rx="4" fill="#f3e3a1" stroke="#2f3237" stroke-width="3" /></g>,
  person: (o) => <g><circle cy={-o.h * 0.38} r={o.w * 0.3} fill="#d9b38c" stroke={STROKE} stroke-width="1.5" /><path d={`M ${-o.w / 2} ${o.h * 0.1} q 0 ${-o.h * 0.38} ${o.w / 2} ${-o.h * 0.38} q ${o.w / 2} 0 ${o.w / 2} ${o.h * 0.38} Z`} fill={C(o.color)} stroke={STROKE} stroke-width="1.5" /><rect x={-o.w * 0.32} y={o.h * 0.1} width={o.w * 0.26} height={o.h * 0.4} fill="#3a3f47" /><rect x={o.w * 0.06} y={o.h * 0.1} width={o.w * 0.26} height={o.h * 0.4} fill="#3a3f47" /></g>,
  desk: (o) => {
    const w = o.w, h = o.h;
    return (
      <g>
        <ellipse cy={h * 0.36} rx={w * 0.12} ry={h * 0.1} fill={C(o.chair)} stroke={STROKE} stroke-width="2" />
        <rect x={-w / 2} y={-h / 2} width={w} height={h * 0.72} rx="6" fill="#b8936a" stroke={STROKE} stroke-width="2" />
        {/* monitor */}
        <rect x={-w * 0.17} y={-h * 0.44} width={w * 0.34} height={h * 0.26} rx="4" fill={o.monitor ? '#7cc4f2' : '#22262d'} stroke={STROKE} stroke-width="2" />
        {o.monitor && <rect x={-w * 0.13} y={-h * 0.4} width={w * 0.18} height={h * 0.04} fill="#e9f6ff" />}
        <rect x={-w * 0.03} y={-h * 0.18} width={w * 0.06} height={h * 0.05} fill="#444" />
        {/* papers */}
        {[...Array(o.papers)].map((_, i) => <rect x={-w * 0.44 + i * 9} y={-h * 0.36 + i * 7} width={w * 0.14} height={h * 0.2} fill="#fbfaf6" stroke="#888" stroke-width="1.2" transform={`rotate(${-8 + i * 6} ${-w * 0.37} ${-h * 0.26})`} />)}
        {/* mug */}
        {o.mug && <g transform={`translate(${w * 0.3} ${-h * 0.32})`}><rect x="-14" y="-16" width="24" height="30" rx="4" fill={C(o.mug)} stroke={STROKE} stroke-width="1.5" /><path d="M 10 -8 q 10 0 8 8 q -2 6 -8 6" fill="none" stroke={C(o.mug)} stroke-width="4" /></g>}
        {/* plant */}
        {o.plant && <g transform={`translate(${w * 0.38} ${-h * 0.05})`}><rect x="-12" y="0" width="24" height="18" fill="#a2553a" stroke={STROKE} stroke-width="1.2" /><circle cy="-6" r="14" fill="#3b8a3e" stroke="#21502a" stroke-width="1.5" /></g>}
        {/* name plate */}
        <rect x={-w * 0.2} y={h * 0.04} width={w * 0.4} height={h * 0.12} rx="3" fill="#f6f3ea" stroke={STROKE} stroke-width="1.5" />
        <text y={h * 0.13} font-size={Math.min(22, h * 0.09)} font-family="Inter, sans-serif" font-weight="700" text-anchor="middle" fill={STROKE}>{o.name}</text>
      </g>
    );
  },
};

function Background({ sc }) {
  const { W, H, bg } = sc;
  if (bg.kind === 'shelf') return (
    <g>
      <rect width={W} height={H} fill="#e8e0d0" />
      <rect y="0" width={W} height="270" fill="#d9cdb7" />
      <rect x="110" y="270" width="1390" height="720" fill="#6e4a2c" stroke="#3a2614" stroke-width="4" />
      <rect x="128" y="286" width="1354" height="690" fill="#8a6440" />
      {bg.boards.map((y) => <rect x="120" y={y - 12} width="1370" height="22" fill="#5b3c22" />)}
    </g>
  );
  if (bg.kind === 'desk') return (
    <g>
      <rect width={W} height={H} fill="#a57a4f" />
      {[...Array(14)].map((_, i) => <line x1="0" y1={i * 75 + 20} x2={W} y2={i * 75 + 10} stroke="#94693f" stroke-width="3" opacity=".6" />)}
      <rect x="10" y="10" width={W - 20} height={H - 20} fill="none" stroke="#6d4a28" stroke-width="10" />
    </g>
  );
  if (bg.kind === 'street') return (
    <g>
      <rect width={W} height={H} fill="#bcd9ee" />
      <rect y="820" width={W} height="40" fill="#b4aea4" />
      <rect y="860" width={W} height="140" fill="#55595f" />
      {[...Array(9)].map((_, i) => <rect x={i * 190 + 20} y="955" width="110" height="10" fill="#e9e4d4" />)}
    </g>
  );
  if (bg.kind === 'office') return (
    <g>
      <rect width={W} height={H} fill="#d7dce2" />
      {[...Array(16)].map((_, i) => <line x1={i * 100} y1="0" x2={i * 100} y2={H} stroke="#c9cfd6" stroke-width="2" />)}
    </g>
  );
  return <rect width={W} height={H} fill="#ddd" />;
}

// highlight: [{x,y,w,h,kind:'ok'|'miss'|'focus'|'wrong', n}]
export default function ObsScene({ sc, highlights = [], marks = [], label }) {
  return (
    <svg viewBox={`0 0 ${sc.W} ${sc.H}`} width={sc.W} height={sc.H} class="obs-svg" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'}>
      <Background sc={sc} />
      {sc.objects.filter((o) => !o.hidden).map((o) => {
        const draw = D[o.type];
        if (!draw) return null;
        const rot = o.rot && sc.kind === 'desk' ? `rotate(${o.rot})` : '';
        return <g transform={`translate(${o.x} ${o.y}) ${rot}`}>{draw(o)}</g>;
      })}
      {highlights.map((h) => (
        <g class={`obs-hl ${h.kind || 'focus'}`}>
          <rect x={h.x - 10} y={h.y - 10} width={h.w + 20} height={h.h + 20} rx="12" />
          {h.n != null && <g transform={`translate(${h.x - 10} ${h.y - 10})`}><circle r="17" /><text y="6" text-anchor="middle">{h.n}</text></g>}
        </g>
      ))}
      {marks.map((m) => <g class={`obs-mark ${m.ok === true ? 'ok' : m.ok === false ? 'bad' : ''}`} transform={`translate(${m.x} ${m.y})`}><circle r="26" /><circle r="5" /></g>)}
    </svg>
  );
}

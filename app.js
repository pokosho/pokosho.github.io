/* Apacheta — app de cerros y senderos de Chile. Sin backend: todo queda en este dispositivo. */
(() => {
'use strict';

/* ================= datos ================= */
const RAD = Math.PI / 180;
const hav = (a, b) => {
  const dLa = (b[0] - a[0]) * RAD, dLo = (b[1] - a[1]) * RAD;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(dLo / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
};
// al publicar, .github/scripts/pack.py empaqueta cada línea como polyline de Google con 3 valores por punto
// (lat y lon ×1e5, altura en m), un 25 % menos de descarga; en el repositorio siguen siendo listas de números
function unpack(s) {
  const out = [], acc = [0, 0, 0];
  for (let i = 0, n = 0; i < s.length; n++) {
    let r = 0, sh = 0, b;
    do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
    acc[n % 3] += r & 1 ? ~(r >> 1) : r >> 1;
    out.push(n % 3 < 2 ? acc[n % 3] / 1e5 : acc[2]);
  }
  return out;
}
const T = (window.RUTAS_DATA ? window.RUTAS_DATA.trails : []).map((t, i) => {
  const pts = [], line = typeof t.line === 'string' ? unpack(t.line) : t.line;
  for (let k = 0; k < line.length; k += 3) pts.push([line[k], line[k + 1], line[k + 2]]);
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + hav(pts[k - 1], pts[k]));
  return Object.assign(t, { pts, cum, len: cum[cum.length - 1], order: i, act: t.act || 'trek', photos: t.photos || [] });
});
const byId = Object.fromEntries(T.map(t => [t.id, t]));
const DIFF = [null,
  { n: 'Fácil', v: '--d1', hex: '#1f9d55' },
  { n: 'Moderado', v: '--d2', hex: '#2f6fde' },
  { n: 'Difícil', v: '--d3', hex: '#e8710a' },
  { n: 'Experto', v: '--d4', hex: '#22262b' }];
const KIND = { cerro: 'Cerro', sendero: 'Sendero', cascada: 'Cascada', laguna: 'Laguna', quebrada: 'Quebrada', mirador: 'Mirador', parque: 'Running', ciclismo: 'Bici de ruta', mtb: 'Mountain bike', gravel: 'Gravel' };
const ACT = { trek: { n: 'Trekking', i: 'mtn' }, run: { n: 'Running', i: 'run' }, bike: { n: 'Bici de ruta', i: 'bike' }, mtb: { n: 'MTB', i: 'bike' }, gravel: { n: 'Gravel', i: 'bike' } };
const ACTC = { cerro: ['mtn', '#e8590c', 'Cerros'], sendero: ['route', '#2f9e44', 'Senderos'], mirador: ['eye', '#1c7ed6', 'Miradores'], parques: ['tree', '#0c8599', 'Parques'],
  run: ['run', '#d6245f', 'Running'], bike: ['bike', '#d99100', 'Bici'], mtb: ['bike', '#7048e8', 'MTB'], all: ['map', '#10243a', 'Todo'] };
const ACTF = { all: 'Todo', cerro: 'Cerros', sendero: 'Senderos', mirador: 'Miradores', parques: 'Parques', run: 'Running', bike: 'Bici de ruta', mtb: 'MTB y gravel' };
// créditos de las fotos según de dónde vienen (Commons o Flickr)
const phSrc = ph => [ph.some(x => !/flickr\.com/.test(x.p)) && '<a href="https://commons.wikimedia.org" target="_blank" rel="noopener">Wikimedia Commons</a>', ph.some(x => /flickr\.com/.test(x.p)) && '<a href="https://www.flickr.com" target="_blank" rel="noopener">Flickr</a>'].filter(Boolean).join(' y ');
const isSendero = t => t.act === 'trek' && t.kind !== 'cerro' && t.kind !== 'mirador';
const TAGS = { vistas: 'Vistas', atardecer: 'Atardecer', gratis: 'Gratis', bosque: 'Bosque', transporte: 'Transporte público',
  agua: 'Agua en ruta', nieve: 'Nieve en invierno', 'niños': 'Apto niños', historia: 'Historia', 'alta-montaña': 'Alta montaña',
  'multi-día': 'Varios días', glaciar: 'Glaciar', cascada: 'Cascada', laguna: 'Laguna', plano: 'Plano', sombra: 'Sombra',
  pavimento: 'Pavimento', ripio: 'Ripio', singletrack: 'Singletrack', costa: 'Costa', desierto: 'Desierto', 'volcán': 'Volcán' };
// regiones de norte a sur; solo se muestran las que tienen rutas
const REGIONS = ['Arica y Parinacota', 'Tarapacá', 'Antofagasta', 'Atacama', 'Coquimbo', 'Valparaíso', 'Metropolitana', "O'Higgins", 'Maule', 'Ñuble', 'Biobío', 'La Araucanía', 'Los Ríos', 'Los Lagos', 'Aysén', 'Magallanes'];
const REGS = REGIONS.filter(r => T.some(t => t.region === r));
const CERROS = T.filter(t => t.kind === 'cerro');
// Parques: cada uno agrupa las rutas de Apacheta que están dentro de él
const PK = (window.PARKS_DATA ? window.PARKS_DATA.parks : []).map(p => Object.assign(p, { photos: p.photos || [], rts: p.routes.map(id => byId[id]).filter(Boolean) }));
const pkById = Object.fromEntries(PK.map(p => [p.id, p]));
const PARK_OF = {};
PK.forEach(p => p.routes.forEach(id => { if (!PARK_OF[id]) PARK_OF[id] = p; }));
const PKC = '#2b8a3e';
const isMtn = t => t.kind === 'cerro';
const endName = t => isMtn(t) ? 'cumbre' : 'meta';

/* ================= íconos ================= */
const CLOUD = 'M7 15h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 6.5 4.3 4.3 0 0 0 7 15z';
const IC = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  nav: '<path d="M12 2l7 19-7-4-7 4 7-19z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>',
  sign: '<path d="M12 3v18M5 6h11l3 3-3 3H5z"/>',
  route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
  mtn: '<path d="M3 20l6-10 4 6 2-3 6 7z"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  locate: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  pause: '<path d="M8 4v16M16 4v16"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  filter: '<path d="M3 5h18M6 12h12M10 19h4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  partly: '<path d="M8 3v1.5M3.5 8H5M4.8 4.8l1 1M11.2 4.8l-1 1"/><path d="M5.5 10.5A3.5 3.5 0 0 1 11 6.6"/><path d="M9 20h9a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8.6 12 3.9 3.9 0 0 0 9 20z"/>',
  cloud: '<path d="' + CLOUD + '" transform="translate(0 3)"/>',
  rain: '<path d="' + CLOUD + '"/><path d="M8 21l1-3M12 21l1-3M16 21l1-3"/>',
  snow: '<path d="' + CLOUD + '"/><path d="M8 19h.01M12 19h.01M16 19h.01M10 22h.01M14 22h.01"/>',
  storm: '<path d="' + CLOUD + '"/><path d="M13 15l-2 4h3l-2 4"/>',
  fog: '<path d="M4 8h16M4 12h16M6 16h12M8 20h8"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  offline: '<path d="M7 17a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.5a3.8 3.8 0 0 1-1 7.5"/><path d="M12 11v9M9 17l3 3 3-3"/>',
  bus: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 21v-3M16 21v-3"/>',
  ticket: '<path d="M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z"/><path d="M14 7v12"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
  bike: '<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h6l3.5 7.5M9 9l3 7.5 3-7.5M14 5h2.5l-1.5 4"/>',
  run: '<circle cx="15" cy="4.5" r="2"/><path d="M7 21l3.5-6 3 2.5V22M5 11.5l3-3.5h5l2.5 4 3.5 1M10.5 15l1-6"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  news: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  leaf: '<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15"/><path d="M5 19l7-7"/>',
  pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  people: '<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M2 20c.8-3.6 3.2-6 6-6s5.2 2.4 6 6M14 20c.4-2.6 1.6-4.6 3-4.6s3 1.6 3.5 4.6"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-9 8"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  tree: '<path d="M12 22v-5"/><path d="M12 2 6 10h3l-4 6h14l-4-6h3z"/>'
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const fillIcons = (root = document) => root.querySelectorAll('i[data-i]').forEach(e => { e.innerHTML = ic(e.dataset.i); });

/* ================= estado local ================= */
const KEY = 'rutastgo:v1';
const defState = () => ({ fav: {}, done: {}, reviews: {}, acts: [], pace: 'normal', offline: {}, layer: 'topo', seen: [] });
let S = defState();
try { S = Object.assign(defState(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* sin almacenamiento */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('No se pudo guardar en este dispositivo'); } };
// otra pestaña guardó: tomar sus datos, para que esta (al abrir una ficha, por ejemplo) no los pise con una copia vieja
addEventListener('storage', e => { if (e.key === KEY && e.newValue) try { S = Object.assign(defState(), JSON.parse(e.newValue)); } catch (er) { /* dato dañado: se ignora */ } });
const PACE = { lento: 1.25, normal: 1, rapido: 0.8 };

/* ================= utilidades ================= */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (n, d = 0) => Number(n).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: d });
const fKm = km => nf(km, km < 100 ? 1 : 0) + ' km';
const fM = m => nf(Math.round(m)) + ' m';
const tMin = t => Math.round(t.min * (PACE[S.pace] || 1) / 5) * 5;
const fDur = min => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`; };
const durOf = t => t.days ? t.days : fDur(tMin(t));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// dibujo del recorrido grabado (como las miniaturas de Strava): lat/lon a un cuadro de 56×56, sin mapa
function trackSvg(P) {
  if (P.length < 2) return '';
  const k = Math.cos(P[0][0] * RAD), xs = P.map(p => p[1] * k), ys = P.map(p => -p[0]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), sc = 48 / Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0, 1e-6);
  const ox = (56 - (Math.max(...xs) - x0) * sc) / 2, oy = (56 - (Math.max(...ys) - y0) * sc) / 2;
  const L = P.map((p, i) => `${(ox + (xs[i] - x0) * sc).toFixed(1)},${(oy + (ys[i] - y0) * sc).toFixed(1)}`).join(' ');
  return `<svg class="trk" viewBox="0 0 56 56" aria-hidden="true"><polyline points="${L}"/></svg>`;
}
const fDate = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }); };
const isDesk = () => matchMedia('(min-width:960px)').matches;
const myRating = id => { const r = (S.reviews[id] || []).filter(x => x.r); return r.length ? r.reduce((a, b) => a + b.r, 0) / r.length : 0; };
const isDone = id => (S.done[id] || []).length > 0;
let toastT;
function toast(msg, ms = 2600) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, ms); }
function stars(v, size = '') { let h = ''; for (let i = 1; i <= 5; i++) h += `<span class="${v >= i - .25 ? 'f' : ''}">${ic('star', size)}</span>`; return `<span class="stars" aria-label="${nf(v, 1)} de 5">${h}</span>`; }
function pointAt(t, s) {
  const c = t.cum; s = Math.max(0, Math.min(t.len, s));
  let lo = 0, hi = c.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; }
  const f = (s - c[lo]) / ((c[hi] - c[lo]) || 1), a = t.pts[lo], b = t.pts[hi];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
// s0: si se da, solo mira el tramo cercano a donde ibas (de 100 m atrás a 1 km adelante), para no
// confundir la ida con la vuelta cuando una ruta pasa dos veces por el mismo camino
function nearest(t, p, s0) {
  const k = Math.cos(p[0] * RAD), M = 111320;
  let best = { d: Infinity, s: 0 };
  for (let i = 0; i < t.pts.length - 1; i++) {
    if (s0 != null && (t.cum[i + 1] < s0 - 100 || t.cum[i] > s0 + 1000)) continue;
    const a = t.pts[i], b = t.pts[i + 1];
    const ax = a[1] * k * M, ay = a[0] * M, bx = b[1] * k * M, by = b[0] * M, px = p[1] * k * M, py = p[0] * M;
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
    const d = Math.hypot(ax + u * dx - px, ay + u * dy - py);
    if (d < best.d) best = { d, s: t.cum[i] + u * (t.cum[i + 1] - t.cum[i]) };
  }
  return best;
}

/* ================= clima 7 días y alertas (Open-Meteo) ================= */
// El clima viene de dos fuentes:
//  1) data/weather.json, que un robot de GitHub Actions renueva en el servidor (tiempo actual cada
//     30-60 min según la cuota, pronóstico cada 3 h) aunque nadie tenga la app abierta;
//  2) si ese archivo tiene más de 75 minutos o no está, la app lo pide directo a Open-Meteo.
// En el dispositivo se guarda la última copia y se vuelve a revisar cada 30 minutos, al cambiar
// el día, al volver a la app y al recuperar la conexión. Si falla, reintenta a los 2 minutos.
const WXKEY = 'rutastgo:wx2', CITY = [-33.4378, -70.6504, 570];
const WX_MAX_AGE = 30 * 60e3, WX_SRV_MAX = 75 * 60e3, WX_RETRY = 2 * 60e3, WX_OLD = 3 * 3600e3;
let WXB = null, wxFailAt = 0;
try { WXB = JSON.parse(localStorage.getItem(WXKEY) || 'null'); } catch (e) { WXB = null; }
const isoD = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// "got" = cuándo lo recibió este teléfono; "at" = cuándo se descargó el pronóstico.
// Una hora "en el futuro" (por ejemplo, si cambió el reloj del teléfono) cuenta como vencida.
const wxFresh = () => {
  if (!WXB || WXB.date !== today() || !wxOk(WXB.by)) return false; // incluye rutas nuevas sin clima
  const got = Date.now() - (WXB.got || WXB.at), age = Date.now() - WXB.at;
  return got >= 0 && got < WX_MAX_AGE && age < WX_MAX_AGE + WX_SRV_MAX;
};
async function getJson(url, ms) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(to); }
}
const wxOk = (by) => by && by._city && by._city.d && !T.some(t => !by[t.id] || !by[t.id].d);
// 1) clima del robot (mismo sitio, rápido y disponible sin conexión desde la caché)
async function wxFromServer() {
  const js = await getJson('data/weather.json', 8000);
  const age = Date.now() - js.at;
  if (js.date !== today() || age > WX_SRV_MAX || age < -10 * 60e3 || !wxOk(js.by)) throw new Error('clima del servidor vencido');
  return { at: Math.min(js.at, Date.now()), date: js.date, days: js.days, by: js.by, aq: js.aq || null, src: 'robot' };
}
// 2) directo a Open-Meteo desde el teléfono
async function wxFromApi() {
  const locs = [{ id: '_city', p: CITY, e: CITY[2] }, ...T.map(t => ({ id: t.id, p: t.top, e: t.summit || t.maxEle }))];
  const daily = 'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_min,precipitation_sum,snowfall_sum,precipitation_probability_max,wind_gusts_10m_max,wind_speed_10m_max,uv_index_max,sunrise,sunset';
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + locs.map(l => l.p[0].toFixed(4)).join(',') + '&longitude=' + locs.map(l => l.p[1].toFixed(4)).join(',') +
    '&elevation=' + locs.map(l => Math.round(l.e)).join(',') + '&daily=' + daily + '&current=temperature_2m,apparent_temperature,wind_speed_10m,wind_gusts_10m,weather_code&timezone=auto&forecast_days=7';
  const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${CITY[0]}&longitude=${CITY[1]}&hourly=pm2_5&timezone=America%2FSantiago&forecast_days=5`;
  const [js, aq] = await Promise.all([getJson(url, 20000), getJson(aqUrl, 12000).catch(() => null)]);
  const arr = Array.isArray(js) ? js : [js], by = {};
  arr.forEach((r, i) => { if (locs[i]) by[locs[i].id] = { d: r.daily, c: r.current }; });
  let aqd = null;
  if (aq && aq.hourly) {
    const m = {};
    aq.hourly.time.forEach((x, i) => { const v = aq.hourly.pm2_5[i]; if (v != null) (m[x.slice(0, 10)] = m[x.slice(0, 10)] || []).push(v); });
    aqd = Object.fromEntries(Object.entries(m).filter(([, v]) => v.length >= 12).map(([d, v]) => [d, Math.round(v.reduce((a, b) => a + b, 0) / v.length)]));
  }
  if (!wxOk(by)) throw new Error('pronóstico incompleto');
  return { at: Date.now(), date: today(), days: by._city.d.time, by, aq: aqd || (WXB && WXB.aq) || null, src: 'app' };
}
// force = botón "Actualizar ahora": va directo a Open-Meteo
function loadWx(force) {
  if (!force && wxFresh()) return Promise.resolve(WXB);
  if (!force && Date.now() - wxFailAt < WX_RETRY) return Promise.reject(new Error('reintento pendiente'));
  if (loadWx.p) return loadWx.p;
  loadWx.p = (async () => {
    let w = null;
    if (!force) { try { w = await wxFromServer(); } catch (e) { w = null; } }
    // si el robot trae algo más viejo que lo que ya tenemos, se pide directo
    if (!w || (WXB && WXB.date === w.date && w.at < WXB.at)) w = await wxFromApi();
    w.got = Date.now();
    WXB = w; wxFailAt = 0;
    try { localStorage.setItem(WXKEY, JSON.stringify(WXB)); } catch (e) { /* sin espacio */ }
    return WXB;
  })().catch(e => { wxFailAt = Date.now(); throw e; }).finally(() => { loadWx.p = null; });
  return loadWx.p;
}const agoTxt = ms => { const m = Math.round((Date.now() - ms) / 60e3); return m < 1 ? 'recién' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim() : 'hace más de un día'; };
// Índices de los días de pronóstico desde hoy (si el pronóstico guardado es de ayer, se corre).
const wxDays = () => { if (!WXB) return []; const k = WXB.days.indexOf(today()); return k < 0 ? [] : WXB.days.slice(k).map((d, j) => ({ d, i: k + j })); };
const dayName = (d, j, short) => j === 0 ? 'Hoy' : j === 1 && !short ? 'Mañana' : new Date(d + 'T12:00').toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric' });
const LV = [{ n: 'Buen día', c: 'l0', i: 'shield' }, { n: 'Precaución', c: 'l1', i: 'alert' }, { n: 'No recomendado', c: 'l2', i: 'alert' }];
function alertsFor(t, i) {
  const w = WXB && WXB.by[t.id]; if (!w || !w.d || w.d.time[i] == null) return null;
  const d = w.d, R = []; let lv = 0;
  const add = (l, txt) => { R.push({ l, txt }); lv = Math.max(lv, l); };
  const top = t.summit || t.maxEle, low = Math.min(t.startEle, t.minEle || t.startEle);
  const mount = t.act === 'trek' || t.act === 'mtb' || t.act === 'gravel' || top > 1500, high = top >= 2500, urban = t.act === 'run' || t.act === 'bike';
  const code = d.weather_code[i], tmax = d.temperature_2m_max[i], tmin = d.temperature_2m_min[i], fl = d.apparent_temperature_min[i];
  const tlow = tmax + 0.0065 * (top - low);
  const rain = d.precipitation_sum[i] || 0, snow = d.snowfall_sum[i] || 0, pp = d.precipitation_probability_max[i] || 0, gust = d.wind_gusts_10m_max[i] || 0;
  if (code >= 95) add(mount ? 2 : 1, 'Tormentas eléctricas: evita cumbres, filos y zonas abiertas.');
  if (snow >= 5) add(2, `Nevadas (${nf(snow, 0)} cm): sendero cubierto y riesgo en pendientes.`);
  else if (snow >= 0.5) add(1, 'Nieve ligera en altura: puede haber hielo.');
  if (rain >= 10) add(mount ? 2 : 1, `Lluvia intensa (${nf(rain, 0)} mm): barro, crecidas y piedras sueltas.`);
  else if (rain >= 2 || pp >= 60) add(1, `Lluvia probable (${pp}%): terreno resbaladizo.`);
  if (gust >= 70) add(mount || t.act === 'bike' ? 2 : 1, `Ráfagas de ${nf(gust)} km/h.`);
  else if (gust >= 50) add(1, `Viento fuerte: ráfagas de ${nf(gust)} km/h.`);
  if (tlow >= 35) add(!urban && low < 1200 ? 2 : 1, `Calor extremo (~${Math.round(tlow)}° en la parte baja): sal al amanecer y lleva el doble de agua.`);
  else if (tlow >= 30) add(1, `Calor (~${Math.round(tlow)}°): empieza temprano y lleva más agua.`);
  if (tmin <= -10 || fl <= -15) add(high ? 2 : 1, `Frío extremo en altura (sensación de ${Math.round(fl)}°).`);
  else if (high && tmin <= -4) add(1, `Bajo cero arriba (mínima de ${Math.round(tmin)}°).`);
  const aq = WXB.aq && WXB.aq[d.time[i]];
  if (aq != null && aq >= 80) add(aq >= 110 && urban ? 2 : 1, `Mala calidad del aire (PM2,5 ≈ ${aq} µg/m³): evita el ejercicio intenso.`);
  return { lv, R, code, tmax, tmin, gust, pp, uv: d.uv_index_max[i], aq };
}
let wxDay = 0; // día elegido en Explorar (0 = hoy)
function wxBadge(t, short) {
  const day = wxDays()[wxDay]; if (!day) return '';
  const a = alertsFor(t, day.i); if (!a) return '';
  const L_ = LV[a.lv];
  return `<span class="wxb ${L_.c}" title="${esc(a.R.map(r => r.txt).join(' '))}">${ic(L_.i)}${short ? '' : L_.n}${wxDay ? ` · ${esc(dayName(day.d, wxDay))}` : ''}</span>`;
}
// Aplica el pronóstico vigente a todo lo que está en pantalla: tarjetas, lista filtrada y
// ordenada, franja de 7 días, detalle de la ruta, mapa y eventos.
let wxPaintKey = '';
function paintWx() {
  const n = wxDays().length;
  if (wxDay > Math.max(0, n - 1)) wxDay = Math.max(0, n - 1);
  wxPaintKey = today() + '|' + (WXB ? WXB.at : 0);
  if (view === 'explorar' && (F.ok || F.sort === 'wx')) refreshList();
  document.querySelectorAll('[data-w]').forEach(el => { const t = byId[el.dataset.w]; if (t) { el.innerHTML = wxBadge(t); } });
  const cw = document.getElementById('citywx'); if (cw) { cw.innerHTML = cityWx(); }
  const wk = document.getElementById('wkd'); if (wk) wk.innerHTML = weekendHTML();
  if (cur && view === 'ruta') weather(cur);
  if (view === 'mapa' && !isDesk()) drawOverview(filtered(), false);
  document.querySelectorAll('[data-evw]').forEach(el => { const e = evById(el.dataset.evw); el.innerHTML = e ? evWx(e) : ''; });
  fillIcons(document.body);
}
// Vuelve a filtrar y ordenar la lista de Explorar sin perder la búsqueda ni el scroll.
function refreshList() {
  const el = $('#list'); if (!el) return;
  if (F.act === 'parques') {
    const PL = parksFiltered();
    el.innerHTML = parksHTML(PL); fillIcons(el);
    const b = $('.bar b'); if (b) b.textContent = `${PL.length} ${PL.length === 1 ? 'parque' : 'parques'}${nearTxt()}`;
    if (isDesk()) drawParks(PL, false);
    return;
  }
  const L2 = filtered();
  el.innerHTML = L2.map(t => card(t)).join('') || EMPTY();
  fillIcons(el);
  const b = $('.bar b'); if (b) b.textContent = `${L2.length} ${L2.length === 1 ? 'ruta' : 'rutas'}${nearTxt()}`;
  if (isDesk()) drawOverview(L2, false);
}
function cityWx() {
  const ds = wxDays(), c = WXB && WXB.by._city;
  if (!c || !ds.length) return `<div class="muted small">${navigator.onLine === false ? 'Sin conexión: el clima se actualizará solo al volver la señal.' : wxFailAt ? 'No se pudo cargar el clima. Reintentando en unos minutos…' : 'Cargando el clima de Santiago…'}</div>`;
  const cnt = [0, 0, 0];
  T.forEach(t => { const a = alertsFor(t, ds[wxDay] ? ds[wxDay].i : ds[0].i); if (a) cnt[a.lv]++; });
  const days = ds.map(({ d, i }, j) => {
    const [ii] = wmo(c.d.weather_code[i]), aq = WXB.aq && WXB.aq[d];
    return `<button class="wday ${j === wxDay ? 'on' : ''}" data-wday="${j}" title="${esc(dayName(d, j))}"><span>${esc(dayName(d, j, true))}</span>${ic(ii)}<b>${Math.round(c.d.temperature_2m_max[i])}°</b><small>${Math.round(c.d.temperature_2m_min[i])}°</small>${aq != null && aq >= 50 ? `<em class="aqd ${aq >= 80 ? 'bad' : ''}">${ic('leaf')}</em>` : ''}</button>`;
  }).join('');
  const sel = ds[wxDay] || ds[0];
  return `<div class="wdays">${days}</div>
  <div class="wsum small"><span class="wxb l0">${ic('shield')}${cnt[0]} buen día</span><span class="wxb l1">${ic('alert')}${cnt[1]} precaución</span><span class="wxb l2">${ic('alert')}${cnt[2]} no recomendadas</span>
  <span class="muted">· ${esc(dayName(sel.d, wxDay))}</span></div>
  <div class="wupd small ${Date.now() - WXB.at > WX_OLD ? 'old' : ''}">${ic('clock')}<span>Actualizado ${agoTxt(WXB.at)} (${hm(new Date(WXB.at))})${Date.now() - WXB.at > WX_OLD ? ' · sin conexión, se renovará al volver la señal' : ' · se renueva solo cada 30 min'}</span><button class="wref" data-act="wxnow" aria-label="Actualizar el clima ahora" title="Actualizar ahora">${ic('refresh')}</button></div>`;
}

/* ================= miniatura SVG ================= */
function thumb(t, fit = 'none') {
  const [a, b, c, d] = t.bbox, k = Math.cos(t.start[0] * RAD);
  const w = (d - b) * k || 1e-6, h = (c - a) || 1e-6, sc = Math.min(80 / w, 52 / h);
  const ox = 50 - w * sc / 2, oy = 8 + (52 - h * sc) / 2;
  const step = Math.max(1, Math.ceil(t.pts.length / 90));
  const line = t.pts.filter((_, i) => i % step === 0 || i === t.pts.length - 1)
    .map(p => `${(ox + (p[1] - b) * k * sc).toFixed(1)},${(oy + (c - p[0]) * sc).toFixed(1)}`).join(' ');
  const pr = t.prof, mn = Math.min(...pr), mx = Math.max(...pr);
  const area = '0,100 ' + pr.map((e, i) => `${(i / (pr.length - 1) * 100).toFixed(1)},${(98 - (e - mn) / ((mx - mn) || 1) * 26).toFixed(1)}`).join(' ') + ' 100,100';
  const s0 = line.split(' ')[0].split(',');
  const col = DIFF[t.diff].hex;
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="${fit}" aria-hidden="true">
<polygon points="${area}" fill="${col}" opacity=".18"/>
<polyline points="${line}" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>
<polyline points="${line}" fill="none" stroke="var(--brand)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
<circle cx="${s0[0]}" cy="${s0[1]}" r="3.6" fill="${col}" stroke="#fff" stroke-width="1.5"/></svg>`;
}
const diffPill = t => `<span class="pill"><span class="dot" style="background:var(${DIFF[t.diff].v})"></span>${DIFF[t.diff].n}</span>`;

function card(t, extra = '') {
  const r = myRating(t.id), fav = S.fav[t.id];
  const dist = userPos ? `<span>${ic('locate')}a ${fKm(hav(userPos, t.start) / 1000)}</span>` : '';
  const ph = t.photos[0];
  return `<a class="card" href="#/ruta/${t.id}" data-id="${t.id}">
  <div class="thumb">${ph ? `<img src="${esc(ph.s)}" srcset="${esc(ph.s)} 330w, ${esc(ph.u)} 960w" sizes="(min-width:960px) 420px, 100vw" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()"><span class="tact">${ic(ACT[t.act].i)}</span>` : thumb(t, 'xMidYMid meet')}</div>
  <div>
    <div class="badges">${diffPill(t)}${t.act !== 'trek' ? `<span class="tagc">${ACT[t.act].n}</span>` : ''}${t.classic ? '<span class="tagc">Clásico</span>' : ''}${isDone(t.id) ? `<span class="tagc">${ic('check')} Hecho</span>` : ''}</div>
    <h3>${esc(t.name)}</h3>
    <div class="where">${esc(t.sub ? t.sub + ' · ' : '')}${esc(t.comuna)}</div>
    <div class="stats"><span>${ic('route')}${fKm(t.km)}</span><span>${ic('trend')}${fM(t.gain)}</span><span>${ic('clock')}${durOf(t)}</span>${dist}</div>
    <div class="cfoot">${r ? stars(r) : ''}<span data-w="${t.id}">${wxBadge(t)}</span></div>${extra}
  </div>
  <button class="fav ${fav ? 'on' : ''}" data-fav="${t.id}" aria-label="${fav ? 'Quitar de guardados' : 'Guardar'}">${ic('heart')}</button>
</a>`;
}

function parkCard(p) {
  const ph = p.photos[0] || (p.rts[0] && p.rts[0].photos[0]);
  const dist = userPos ? `<span>${ic('locate')}a ${fKm(hav(userPos, p.c) / 1000)}</span>` : '';
  return `<a class="card" href="#/parque/${p.id}" data-pk="${p.id}">
  <div class="thumb">${ph ? `<img src="${esc(ph.s)}" srcset="${esc(ph.s)} 330w, ${esc(ph.u)} 960w" sizes="(min-width:960px) 420px, 100vw" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()"><span class="tact">${ic('tree')}</span>` : (p.rts[0] ? thumb(p.rts[0], 'xMidYMid meet') : '')}</div>
  <div>
    <div class="badges"><span class="tagc">${esc(p.type)}</span></div>
    <h3>${esc(p.name)}</h3>
    <div class="where">${esc(p.sub ? p.sub + ' · ' : '')}${esc(p.comuna)}</div>
    <div class="stats"><span>${ic('route')}${p.rts.length} ${p.rts.length === 1 ? 'ruta' : 'rutas'}</span><span>${ic('ticket')}${p.free ? 'Gratis' : 'Pagado'}</span>${dist}</div>
  </div>
</a>`;
}
function parksFiltered() {
  const q = norm(F.q.trim());
  const res = PK.filter(p => inNear(p.c) && (!q || norm([p.name, p.sub, p.type, p.comuna, p.zone, p.region, p.inside.join(' '), p.rts.map(t => t.name).join(' ')].join(' ')).includes(q)));
  if (F.sort === 'near' && userPos) res.sort((a, b) => hav(userPos, a.c) - hav(userPos, b.c));
  return res;
}
function parksHTML(list) {
  if (!list.length) return `<div class="empty">${isNear() ? `No hay parques a menos de ${NEAR_KM} km de ti.` : 'No hay parques con esa búsqueda.'}</div>`;
  if (F.sort === 'near' && userPos) return list.map(parkCard).join('');
  return REGIONS.map(r => { const G = list.filter(p => p.region === r); return G.length ? `<h2 class="lhead">${r === 'Metropolitana' ? 'Región Metropolitana' : r} <span class="muted">(${G.length})</span></h2>${G.map(parkCard).join('')}` : ''; }).join('');
}

/* ================= filtros ================= */
const NEAR_KM = 40; // «Cerca de mí»: solo lo que está a este radio o menos
const isNear = () => F.sort === 'near' && !!userPos;
const inNear = c => !isNear() || hav(userPos, c) <= NEAR_KM * 1000;
const nearTxt = () => isNear() ? ` a menos de ${NEAR_KM} km` : '';
// Sin resultados: si fue una búsqueda, sugiere rutas que comparten alguna palabra (de 4 letras o más)
const EMPTY = () => {
  const w = norm(F.q).split(/\s+/).filter(x => x.length >= 4 && !['cerro', 'parque', 'sendero', 'ruta'].includes(x));
  const sug = w.length ? T.filter(t => { const h = norm([t.name, t.sub, t.zone, t.region, t.comuna, t.park].join(' ')); return w.some(x => h.includes(x) || h.includes(x.slice(0, -1))); }).slice(0, 5) : [];
  const msg = isNear() ? `No hay rutas a menos de ${NEAR_KM} km de ti.` : F.q ? `No encontramos «${esc(F.q)}». Prueba con el nombre de un cerro, un parque, una comuna o una región.` : 'No hay rutas con esos filtros.';
  return `<div class="empty">${msg}<br><button class="btn" data-act="clear" style="margin-top:12px">${F.q ? 'Borrar búsqueda y filtros' : 'Limpiar filtros'}</button></div>${sug.length ? `<h3>Quizás buscabas</h3><div class="list">${sug.map(t => card(t)).join('')}</div>` : ''}`;
};
const F = { q: '', act: 'all', diff: new Set(), len: '', gain: '', dur: '', reg: '', zone: '', tags: new Set(), sort: 'rec', ok: false };
const actOk = t => F.act === 'all' || (F.act === 'cerro' ? t.kind === 'cerro' : F.act === 'sendero' ? isSendero(t) : F.act === 'mirador' ? t.kind === 'mirador' : F.act === 'parques' ? !!PARK_OF[t.id] : F.act === 'mtb' ? t.act === 'mtb' || t.act === 'gravel' : t.act === F.act);
const RANGES = {
  len: { '': 'Cualquiera', a: '< 5 km', b: '5–10 km', c: '10–20 km', d: '> 20 km' },
  gain: { '': 'Cualquiera', a: '< 500 m', b: '500–1.000 m', c: '1.000–2.000 m', d: '> 2.000 m' },
  dur: { '': 'Cualquiera', a: '< 3 h', b: '3–6 h', c: '6–10 h', d: '> 10 h o varios días' }
};
const inR = (v, key, cuts) => !key || (key === 'a' ? v < cuts[0] : key === 'b' ? v >= cuts[0] && v < cuts[1] : key === 'c' ? v >= cuts[1] && v < cuts[2] : v >= cuts[2]);
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// nivel de alerta de una ruta para el día elegido (sin pronóstico cuenta como 1)
const wxLv = t => { const dd = wxDays()[wxDay], a = dd && alertsFor(t, dd.i); return a ? a.lv : 1; };
function filtered() {
  const q = norm(F.q.trim());
  const res = T.filter(t => {
    if (q && !norm([t.name, t.sub, t.zone, t.region, t.comuna, t.park, ACT[t.act].n, KIND[t.kind]].join(' ')).includes(q)) return false;
    if (!actOk(t)) return false;
    if (!inNear(t.start)) return false;
    if (F.ok) { const dd = wxDays()[wxDay], a = dd && alertsFor(t, dd.i); if (a && a.lv > 0) return false; }
    if (F.diff.size && !F.diff.has(t.diff)) return false;
    if (!inR(t.km, F.len, [5, 10, 20])) return false;
    if (!inR(t.gain, F.gain, [500, 1000, 2000])) return false;
    if (!inR(t.days ? 9999 : tMin(t), F.dur, [180, 360, 600])) return false;
    if (F.reg && t.region !== F.reg) return false;
    if (F.zone && t.zone !== F.zone) return false;
    for (const g of F.tags) if (!t.tags.includes(g)) return false;
    return true;
  });
  const by = {
    rec: (a, b) => (b.classic - a.classic) || a.order - b.order,
    wx: (a, b) => wxLv(a) - wxLv(b) || (b.classic - a.classic) || a.order - b.order,
    near: (a, b) => userPos ? hav(userPos, a.start) - hav(userPos, b.start) : a.order - b.order,
    km: (a, b) => a.km - b.km, kmd: (a, b) => b.km - a.km,
    gain: (a, b) => a.gain - b.gain, gaind: (a, b) => b.gain - a.gain,
    alt: (a, b) => (b.summit || b.maxEle) - (a.summit || a.maxEle), dur: (a, b) => a.min - b.min,
    rate: (a, b) => myRating(b.id) - myRating(a.id) || a.order - b.order
  };
  return res.sort(by[F.sort] || by.rec);
}
const nFilters = () => F.ok + F.diff.size + !!F.len + !!F.gain + !!F.dur + !!F.reg + !!F.zone + F.tags.size;

/* ================= mapa ================= */
const BASES = {
  topo: { n: 'Topográfico', u: 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png', o: { maxZoom: 17, maxNativeZoom: 17, attribution: 'Mapa © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA) · Datos © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' } },
  calles: { n: 'Calles', u: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', o: { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' } },
  sat: { n: 'Satélite', u: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', o: { maxZoom: 19, maxNativeZoom: 18, attribution: 'Imágenes © Esri, Maxar, Earthstar Geographics' } }
};
const baseLayer = key => L.tileLayer(BASES[key].u, Object.assign({ crossOrigin: true }, BASES[key].o));
function makeMap(el, opts = {}) {
  const m = L.map(el, Object.assign({ zoomControl: !matchMedia('(pointer:coarse)').matches, attributionControl: true, preferCanvas: false }, opts)).setView([-33.43, -70.55], 10);
  m._base = baseLayer(S.layer in BASES ? S.layer : 'topo').addTo(m);
  m.attributionControl.setPrefix('');
  return m;
}
function setBase(m, key) { if (!m) return; m.removeLayer(m._base); m._base = baseLayer(key).addTo(m); }

let map = null, ov = null, sel = null, hoverMk = null, meMk = null, meAcc = null, userPos = null, mini = null;
function ensureMap() {
  if (map) return map;
  map = makeMap('map');
  ov = L.layerGroup().addTo(map);
  sel = L.layerGroup().addTo(map);
  return map;
}
const markerIcon = t => L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [4, 30], html: `<div class="tmark" style="background:${DIFF[t.diff].hex}"><span>${t.act !== 'trek' ? ic(ACT[t.act].i) : t.kind === 'cerro' ? '▲' : t.kind === 'mirador' ? '◆' : '●'}</span></div>` });
function drawOverview(list, fit) {
  ensureMap(); ov.clearLayers(); sel.clearLayers();
  list.forEach(t => L.polyline(t.pts.map(p => [p[0], p[1]]), { color: '#d6245f', weight: 3, opacity: .55 }).on('click', () => pick(t.id)).addTo(ov));
  const G = new Map();
  list.forEach(t => { const k = t.start[0].toFixed(3) + ',' + t.start[1].toFixed(3); if (!G.has(k)) G.set(k, []); G.get(k).push(t); });
  for (const g of G.values()) {
    const t = g[0];
    if (g.length === 1) {
      L.marker(t.start, { icon: markerIcon(t), title: t.name, riseOnHover: true })
        .bindTooltip(esc(t.name), { direction: 'top', offset: [12, -30], className: 'tt' })
        .on('click', () => pick(t.id)).addTo(ov);
    } else {
      const icon = L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [4, 30], html: `<div class="tmark" style="background:#d6245f"><span>${g.length}</span></div>` });
      L.marker(t.start, { icon, title: g.map(x => x.name).join(', '), riseOnHover: true })
        .bindTooltip(`${g.length} rutas desde aquí`, { direction: 'top', offset: [12, -30], className: 'tt' })
        .on('click', () => pickGroup(g)).addTo(ov);
    }
  }
  if (fit && list.length) {
    const core = list.filter(t => t.zone !== 'Cordillera de la Costa' && t.start[1] > -80); // sin Rapa Nui: si no, el encuadre es casi todo océano
    map.invalidateSize();
    map.fitBounds(L.latLngBounds((core.length ? core : list).map(t => t.start)).pad(.12), { maxZoom: 13 });
  }
}
function drawTrail(m, t, layer) {
  const ll = t.pts.map(p => [p[0], p[1]]);
  L.polyline(ll, { color: '#fff', weight: 9, opacity: .95 }).addTo(layer);
  L.polyline(ll, { color: '#d6245f', weight: 5 }).addTo(layer);
  L.marker(t.start, { icon: L.divIcon({ className: '', iconSize: [18, 18], html: `<div class="pin" style="background:#1f9d55"></div>` }), title: 'Inicio' }).bindTooltip('Inicio', { className: 'tt' }).addTo(layer);
  const end = t.type === 'loop' ? t.top : t.pts[t.pts.length - 1];
  const endLbl = isMtn(t) ? 'Cumbre' : t.type === 'loop' ? 'Punto más alto' : 'Destino';
  L.marker([end[0], end[1]], { icon: L.divIcon({ className: '', iconSize: [18, 18], html: `<div class="pin" style="background:#22262b"></div>` }), title: endLbl })
    .bindTooltip(endLbl, { className: 'tt' }).addTo(layer);
  m.invalidateSize();
  m.fitBounds(L.latLngBounds(ll).pad(.12));
}
function pick(id) {
  const t = byId[id];
  if (view === 'mapa' && !isDesk()) {
    const mc = $('#mapCard'); mc.innerHTML = card(t); mc.hidden = false; fillIcons(mc);
    sel.clearLayers(); L.polyline(t.pts.map(p => [p[0], p[1]]), { color: '#d6245f', weight: 6 }).addTo(sel);
    return;
  }
  if (view === 'explorar' || view === 'mapa' || view === 'guardados') {
    document.querySelectorAll('.card.sel').forEach(e => e.classList.remove('sel'));
    const c = document.querySelector(`.panel .card[data-id="${id}"]`);
    if (c) { c.classList.add('sel'); c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    sel.clearLayers(); L.polyline(t.pts.map(p => [p[0], p[1]]), { color: '#d6245f', weight: 6 }).addTo(sel);
    if (!c) location.hash = '#/ruta/' + id;
  } else location.hash = '#/ruta/' + id;
}
function pickGroup(g) {
  const mc = $('#mapCard');
  mc.innerHTML = `<div class="mcl"><div class="mch"><b>${g.length} rutas desde ${esc(g[0].trailhead.split(',')[0].split('(')[0].trim())}</b><button class="fav" style="position:static" data-act="mcclose" aria-label="Cerrar">${ic('x')}</button></div>${g.map(t => card(t)).join('')}</div>`;
  mc.hidden = false; fillIcons(mc);
  sel.clearLayers();
  g.forEach(t => L.polyline(t.pts.map(p => [p[0], p[1]]), { color: '#d6245f', weight: 6 }).addTo(sel));
}
const parkIcon = () => L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [4, 30], html: `<div class="tmark" style="background:${PKC}"><span>${ic('leaf')}</span></div>` });
const parkLines = (p, layer, style) => p.rts.forEach(t => L.polyline(t.pts.map(q => [q[0], q[1]]), style).addTo(layer));
function drawParks(list, fit) {
  ensureMap(); ov.clearLayers(); sel.clearLayers();
  list.forEach(p => {
    p.rts.forEach(t => L.polyline(t.pts.map(q => [q[0], q[1]]), { color: PKC, weight: 3, opacity: .55 }).on('click', () => pickPark(p.id)).addTo(ov));
    L.marker(p.c, { icon: parkIcon(), title: p.name, riseOnHover: true })
      .bindTooltip(esc(p.name), { direction: 'top', offset: [12, -30], className: 'tt' })
      .on('click', () => pickPark(p.id)).addTo(ov);
  });
  if (fit && list.length) {
    const core = list.filter(p => p.zone !== 'Cordillera de la Costa' && p.c[1] > -80); // sin Rapa Nui
    map.invalidateSize();
    map.fitBounds(L.latLngBounds((core.length ? core : list).map(p => p.c)).pad(.12), { maxZoom: 13 });
  }
}
function pickPark(id) {
  const p = pkById[id];
  if (view === 'mapa' && !isDesk()) {
    const mc = $('#mapCard'); mc.innerHTML = parkCard(p); mc.hidden = false; fillIcons(mc);
    sel.clearLayers(); parkLines(p, sel, { color: PKC, weight: 6 });
    return;
  }
  if (view === 'explorar' || view === 'mapa') {
    document.querySelectorAll('.card.sel').forEach(e => e.classList.remove('sel'));
    const c = document.querySelector(`.panel .card[data-pk="${id}"]`);
    if (c) { c.classList.add('sel'); c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    sel.clearLayers(); parkLines(p, sel, { color: PKC, weight: 6 });
    if (!c) location.hash = '#/parque/' + id;
  } else location.hash = '#/parque/' + id;
}
function setHover(t, s) {
  const maps = [isDesk() ? map : mini].filter(Boolean);
  maps.forEach(m => {
    if (s == null) { if (m._hv) { m.removeLayer(m._hv); m._hv = null; } return; }
    const p = pointAt(t, s);
    if (!m._hv) m._hv = L.circleMarker([p[0], p[1]], { radius: 7, color: '#fff', weight: 3, fillColor: '#d6245f', fillOpacity: 1 }).addTo(m);
    else m._hv.setLatLng([p[0], p[1]]);
  });
}

/* ---- capa y ubicación ---- */
function layerMenu() {
  const m = $('#layerMenu');
  if (!m.hidden) { m.hidden = true; return; }
  m.innerHTML = Object.entries(BASES).map(([k, b]) => `<button data-layer="${k}" class="${S.layer === k ? 'on' : ''}">${b.n}</button>`).join('');
  m.hidden = false;
}
function locate(center = true) {
  if (!navigator.geolocation) { toast('Este dispositivo no entrega ubicación'); return Promise.resolve(null); }
  return new Promise(res => navigator.geolocation.getCurrentPosition(p => {
    userPos = [p.coords.latitude, p.coords.longitude];
    if (map) {
      if (!meMk) { meMk = L.marker(userPos, { icon: L.divIcon({ className: '', iconSize: [18, 18], html: '<div class="me"></div>' }), zIndexOffset: 1000 }).addTo(map); }
      else meMk.setLatLng(userPos);
      if (center) map.setView(userPos, Math.max(map.getZoom(), 13));
    }
    res(userPos);
  }, e => { toast(e.code === 1 ? 'Permiso de ubicación denegado' : 'No se pudo obtener tu ubicación'); res(null); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }));
}

/* ================= router ================= */
let view = '', cur = null, curPk = null, curCol = null, exploreScroll = 0, navCount = 0;
const panel = $('#panel');
function route() {
  const parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
  const v = parts[0] || 'explorar', id = parts[1];
  if (view === 'explorar') exploreScroll = isDesk() ? panel.scrollTop : window.scrollY;
  if (view === 'nav' && v !== 'nav') { if (NAV && NAV.rec) { saveNav(); toast('Recorrido guardado en Actividad'); } stopNavUI(); }
  navCount++;
  if (mini) { mini.remove(); mini = null; }
  $('#mapCard').hidden = true; $('#layerMenu').hidden = true; $('#hud').hidden = true;
  view = ({ '': 'explorar', mapa: 'mapa', ruta: 'ruta', nav: 'nav', parque: 'parque', guardados: 'guardados', actividad: 'actividad', acerca: 'acerca', noticias: 'noticias', coleccion: 'coleccion' })[v] || 'explorar';
  document.body.dataset.view = view;
  document.querySelectorAll('[data-tab]').forEach(a => a.classList.toggle('on', a.dataset.tab === (view === 'ruta' || view === 'nav' || view === 'parque' || view === 'coleccion' ? 'explorar' : view)));
  cur = view !== 'parque' && id && byId[id] ? byId[id] : null;
  curPk = view === 'parque' && id ? pkById[id] || null : null;
  if ((view === 'ruta' || view === 'nav') && !cur) { location.hash = '#/'; return; }
  if (view === 'parque' && !curPk) { location.hash = '#/'; return; }
  curCol = view === 'coleccion' ? colById[id] || null : null;
  if (view === 'coleccion' && !curCol) { location.hash = '#/'; return; }
  ({ explorar: vExplore, mapa: vMapa, ruta: vTrail, nav: vNav, parque: vPark, guardados: vSaved, actividad: vActivity, acerca: vAbout, noticias: vNews, coleccion: vCol })[view]();
  fillIcons(panel);
  if (map) setTimeout(() => map.invalidateSize(), 50);
  if (view === 'explorar') { requestAnimationFrame(() => { if (isDesk()) panel.scrollTop = exploreScroll; else window.scrollTo(0, exploreScroll); }); }
  else { if (isDesk()) panel.scrollTop = 0; else window.scrollTo(0, 0); }
}

/* ================= vistas ================= */
function installHint() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone;
  // Android y computador: Chrome ofrece instalar (deferredInstall); se muestra recién después de mirar dos rutas
  const and = !ios && deferredInstall && S.seen.length >= 2;
  if (!(ios || and) || S.hideHint) return '';
  return `<div class="box small" style="margin-bottom:12px;display:flex;gap:10px;align-items:flex-start">${ic('info')}<div style="flex:1">${ios ? '<b>Instálala en tu iPhone:</b> toca <b>Compartir</b> en Safari y luego <b>Agregar a pantalla de inicio</b>.'
    : `<b>Instala Apacheta:</b> se abre como app, sin barra del navegador y con tus mapas guardados para usar sin señal.<br><button class="btn primary" data-act="install" style="margin-top:8px;height:40px">${ic('download')}Instalar</button>`}</div><button class="fav" style="position:static" data-act="hidehint" aria-label="Ocultar">${ic('x')}</button></div>`;
}
// perfil de elevación real como línea blanca sobre una foto (Ruta del día y portada de la ficha)
const profSvg = pr => {
  const mn = Math.min(...pr), mx = Math.max(...pr);
  const l = pr.map((e, i) => `${(i / (pr.length - 1) * 100).toFixed(1)},${(39 - (e - mn) / ((mx - mn) || 1) * 34).toFixed(1)}`).join(' ');
  return `<svg class="hprof" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,40 ${l} 100,40"/><polyline points="${l}"/></svg>`;
};
// color de la categoría de una ruta (el mismo de los mosaicos de la portada)
const catOf = t => t.act !== 'trek' ? (t.act === 'gravel' ? 'mtb' : t.act) : t.kind === 'cerro' ? 'cerro' : t.kind === 'mirador' ? 'mirador' : 'sendero';
const sh = (i, txt) => `<h2 class="sh">${ic(i)}<span>${txt}</span></h2>`;
function cover(photos, name, top, prof) {
  const ph = photos[0];
  return `<div class="dcover">${ph ? `<img src="${esc(ph.u)}" alt="${esc(name)}" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${prof ? profSvg(prof) : ''}
  <button class="dback" data-act="back" aria-label="Volver">${ic('back')}</button>
  ${ph ? `<button class="dpics" data-act="photos" data-i="0" aria-label="Ver ${photos.length > 1 ? `las ${photos.length} fotos` : 'la foto'} en grande">${ic('photo')}${photos.length}</button>` : ''}
  <div class="hb">${top}</div></div>
  ${ph ? `<p class="dcred"><a href="${esc(ph.p)}" target="_blank" rel="noopener">Foto: ${esc(ph.a)}, ${esc(ph.l)}</a></p>` : ''}`;
}
// Ruta del día: un clásico con foto, distinto cada día, con su perfil de elevación real dibujado encima.
// Prefiere tu región (si la elegiste en «Para ti») y, con pronóstico cargado, las rutas sin alertas hoy.
function heroDay() {
  const narrow = (L, f) => { const x = L.filter(f); return x.length ? x : L; };
  let pool = T.filter(t => t.photos.length);
  if (S.prefs && S.prefs.reg) pool = narrow(pool, t => t.region === S.prefs.reg);
  // con gustos elegidos: dentro de su nivel y, si se puede, de lo que le gusta hacer (antes salía una de 14 h a quien eligió «Intermedio»)
  if (S.prefs) pool = narrow(pool, t => t.diff <= LVL[S.prefs.lvl || 2].max);
  if (S.prefs && S.prefs.acts.length) pool = narrow(pool, t => S.prefs.acts.includes(catOf(t)));
  if (wxDays().length) pool = narrow(pool, t => wxLv(t) === 0);
  const cl = pool.filter(t => t.classic); if (cl.length >= 7) pool = cl; // las clásicas, si alcanzan para no repetir en la semana
  const t = pool[Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) % pool.length];
  if (!t) return '';
  return `<a class="hero" href="#/ruta/${t.id}"><img src="${esc(t.photos[0].u)}" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
  ${profSvg(t.prof)}
  <div class="hb"><span class="hk">${ic('star')}Ruta del día</span><h2>${esc(t.name)}</h2>
  <div class="hs"><span>${ic('route')}${fKm(t.km)}</span><span>${ic('trend')}${fM(t.gain)}</span><span>${ic('clock')}${durOf(t)}</span><span class="hd" style="--c:${DIFF[t.diff].hex}">${DIFF[t.diff].n}</span></div></div></a>`;
}
/* ================= colecciones y «Para ti»: ideas para salir, como las colecciones de Komoot ================= */
const tg = (t, ...g) => g.some(x => (t.tags || []).includes(x));
const RM = t => t.region === 'Metropolitana';
const SUR = REGIONS.slice(REGIONS.indexOf('La Araucanía'));
const COLS = [
  { id: 'partir', n: 'Para partir', d: 'Cortas y fáciles cerca de Santiago', i: 'route', c: '#2f9e44', f: t => RM(t) && t.act === 'trek' && t.diff === 1 && t.km <= 8 },
  { id: 'cumbres', n: 'Cumbres de Santiago', d: 'Los cerros que se ven desde la ciudad', i: 'mtn', c: '#e8590c', f: t => RM(t) && t.kind === 'cerro' },
  { id: 'agua', n: 'Cascadas y lagunas', d: 'Caminatas con premio al final', i: 'drop', c: '#1c7ed6', f: t => t.act === 'trek' && (t.kind === 'cascada' || t.kind === 'laguna' || tg(t, 'cascada', 'laguna')) },
  { id: 'metro', n: 'En metro o micro', d: 'Sin auto, saliendo desde Santiago', i: 'bus', c: '#7048e8', f: t => RM(t) && tg(t, 'transporte') },
  { id: 'ninos', n: 'Con niños', d: 'Cortas y entretenidas para toda la familia', i: 'people', c: '#f08c00', f: t => tg(t, 'niños') && t.diff <= 2 },
  { id: 'atardecer', n: 'Para ver el atardecer', d: 'Miradores y cumbres con el sol cayendo', i: 'sun', c: '#e64980', f: t => tg(t, 'atardecer') },
  { id: 'volcanes', n: 'Volcanes', d: 'Del altiplano a la Patagonia', i: 'mtn', c: '#c92a2a', f: t => tg(t, 'volcán') },
  { id: 'hielo', n: 'Glaciares y alta montaña', d: 'Para quienes ya tienen experiencia', i: 'snow', c: '#1098ad', f: t => tg(t, 'glaciar', 'alta-montaña', 'nieve') },
  { id: 'desierto', n: 'Desierto y altiplano', d: 'Salares, oasis y quebradas del norte', i: 'sun', c: '#d9480f', f: t => tg(t, 'desierto', 'altiplano', 'oasis', 'dunas') },
  { id: 'bosque', n: 'Bosques del sur', d: 'Araucarias, alerces y selva valdiviana', i: 'tree', c: '#2b8a3e', f: t => SUR.includes(t.region) && tg(t, 'bosque', 'araucarias', 'alerces') },
  { id: 'costa', n: 'Junto al mar', d: 'Senderos y miradores de la costa', i: 'wind', c: '#1971c2', f: t => tg(t, 'costa', 'playa') },
  { id: 'trote', n: 'Para correr en Santiago', d: 'Parques y circuitos planos', i: 'run', c: '#d6245f', f: t => RM(t) && t.act === 'run' },
  { id: 'pedal', n: 'Para pedalear', d: 'Ruta, MTB y gravel', i: 'bike', c: '#d99100', f: t => t.act === 'bike' || t.act === 'mtb' || t.act === 'gravel' }
];
const colById = Object.fromEntries(COLS.map(c => [c.id, c]));
// las clásicas y con foto primero, para que la portada de cada colección sea una foto
const colList = c => T.filter(c.f).sort((a, b) => (!!b.classic - !!a.classic) || (!!b.photos.length - !!a.photos.length) || a.diff - b.diff || a.km - b.km);
const phOf = L => (L.find(t => t.photos.length) || {}).photos;
// tarjeta chica con foto para los carruseles
function rcard(t) {
  const [i, c] = ACTC[catOf(t)], ph = t.photos[0];
  return `<a class="rc" href="#/ruta/${t.id}" style="--c:${c}">${ph ? `<img src="${esc(ph.s || ph.u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ic(i)}
  <span class="rcb"><b>${esc(t.name)}</b><small>${fKm(t.km)} · ${durOf(t)} · ${DIFF[t.diff].n}</small></span>${isDone(t.id) ? `<span class="rcn">${ic('check')}Hecha</span>` : ''}</a>`;
}
function colsHTML() {
  const used = new Set(); // cada colección con una foto de portada distinta
  const cards = COLS.map(c => { const L = colList(c), t0 = L.find(t => t.photos.length && !used.has(t.photos[0].u)) || L.find(t => t.photos.length), ph = t0 && t0.photos; if (ph) used.add(ph[0].u); return L.length < 3 ? '' : `<a class="rc col" href="#/coleccion/${c.id}" style="--c:${c.c}">${ph ? `<img src="${esc(ph[0].s || ph[0].u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ic(c.i)}
  <span class="rcn">${ic(c.i)}${L.length} rutas</span><span class="rcb"><b>${c.n}</b><small>${c.d}</small></span></a>`; }).join('');
  return `<div class="secth"><h2>Colecciones</h2></div><div class="rail" role="list">${cards}</div>`;
}
// «Para ti»: lo que elegiste que te gusta, a tu nivel y en tu región, con buen clima y sin repetir lo ya hecho
const PREF_ACTS = ['cerro', 'sendero', 'mirador', 'run', 'bike', 'mtb'];
const LVL = [null, { n: 'Tranquilo', d: 'Fáciles', max: 1 }, { n: 'Intermedio', d: 'Fáciles y moderadas', max: 2 }, { n: 'Exigente', d: 'Todas, también las difíciles', max: 4 }];
function forYou() {
  const P = S.prefs; if (!P || !P.acts.length) return [];
  return T.filter(t => P.acts.includes(catOf(t)) && t.diff <= LVL[P.lvl || 2].max && (!P.reg || t.region === P.reg))
    .sort((a, b) => isDone(a.id) - isDone(b.id) || wxLv(a) - wxLv(b) || (!!b.photos.length - !!a.photos.length) || (!!b.classic - !!a.classic)).slice(0, 12);
}
const prefChips = () => PREF_ACTS.map(k => `<button class="chip ${S.prefs && S.prefs.acts.includes(k) ? 'on' : ''}" data-act="pref" data-k="${k}" aria-pressed="${!!(S.prefs && S.prefs.acts.includes(k))}" style="--c:${ACTC[k][1]}">${ic(ACTC[k][0])}${ACTC[k][2]}</button>`).join('');
function forYouHTML() {
  if (!S.prefs) return `<div class="box pick"><b>¿Qué te gusta hacer?</b><p class="small muted">Elige y te armamos un inicio con rutas para ti. Todo es gratis y sin cuenta: navegación, mapas sin señal, GPX y avisos.</p><div class="chips wrap">${prefChips()}</div></div>`;
  const L = forYou(), P = S.prefs;
  return `<div class="secth"><h2>Para ti</h2><button class="lnk" data-act="prefs">${ic('filter')}Ajustar</button></div>
  ${L.length ? `<p class="small muted secs">${LVL[P.lvl || 2].n} · ${P.reg ? esc(P.reg) : 'todo Chile'} · las con mejor clima primero</p><div class="rail" role="list">${L.map(rcard).join('')}</div>` : `<p class="muted small">No hay rutas con esos gustos${P.reg ? ' en ' + esc(P.reg) : ''}. <button class="lnk" data-act="prefs">Ajusta tus gustos</button></p>`}`;
}
// «Visto hace poco»: las últimas fichas que abriste, para volver a una que estabas mirando
function recentHTML() {
  const L = S.seen.map(id => byId[id]).filter(Boolean);
  return L.length < 2 ? '' : `<div class="secth"><h2>Visto hace poco</h2></div><div class="rail" role="list">${L.map(t => rcard(t)).join('')}</div>`;
}
// «Buen clima este finde»: rutas de tu región sin ninguna alerta el próximo sábado y domingo
function weekendHTML() {
  const W = wxDays().filter(x => [6, 0].includes(new Date(x.d + 'T12:00').getDay())).slice(0, 2);
  if (!W.length) return '';
  const reg = (S.prefs && S.prefs.reg) || 'Metropolitana';
  const seen = new Set(S.prefs ? forYou().map(t => t.id) : []); // sin repetir lo que ya muestra «Para ti»
  const L = T.filter(t => t.region === reg && !seen.has(t.id) && (!S.prefs || t.diff <= LVL[S.prefs.lvl || 2].max) && W.every(x => { const a = alertsFor(t, x.i); return a && a.lv === 0; }))
    .sort((a, b) => isDone(a.id) - isDone(b.id) || (!!b.photos.length - !!a.photos.length) || (!!b.classic - !!a.classic) || a.diff - b.diff).slice(0, 10);
  if (L.length < 3) return '';
  const dn = x => new Date(x.d + 'T12:00').toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric' });
  return `<div class="secth"><h2>Buen clima este finde</h2></div>
  <p class="small muted secs">Sin alertas el ${W.map(dn).join(' y el ')} · ${esc(reg)}</p><div class="rail" role="list">${L.map(rcard).join('')}</div>`;
}
// «Eventos esta semana» en el inicio (los eventos son de la Región Metropolitana)
function evSoonHTML() {
  if (S.prefs && S.prefs.reg && S.prefs.reg !== 'Metropolitana') return '';
  const d7 = isoD(new Date(Date.now() + 7 * 864e5));
  const L = evAll().filter(e => e.date <= d7).sort((a, b) => !!a.rec - !!b.rec).slice(0, 3).sort((a, b) => a.date.localeCompare(b.date));
  return L.length ? `<div class="secth"><h2>Eventos esta semana</h2><a class="lnk" href="#/noticias">Ver todos${ic('next')}</a></div><div class="evl">${L.map(evCard).join('')}</div>` : '';
}
function prefsSheet() {
  const P = S.prefs || (S.prefs = { acts: [], lvl: 2, reg: 'Metropolitana' });
  sheet(`<h2>Tus gustos</h2><p class="muted small">Con esto armamos «Para ti» en el inicio. Queda solo en este dispositivo.</p>
  <h3>Qué te gusta hacer</h3><div class="chips wrap">${prefChips()}</div>
  <h3>Tu nivel</h3><div class="chips wrap">${[1, 2, 3].map(l => `<button class="chip ${P.lvl === l ? 'on' : ''}" data-act="plvl" data-l="${l}">${LVL[l].n} <span class="muted small">${LVL[l].d}</span></button>`).join('')}</div>
  <h3>Dónde sales</h3><select id="preg" class="f"><option value="">Todo Chile</option>${REGS.map(r => `<option ${P.reg === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
  <div class="foot"><button class="btn primary" data-act="close">Listo</button></div>`, s => $('#preg', s).addEventListener('change', e => { P.reg = e.target.value; save(); }));
}
function vCol() {
  const c = curCol, L = colList(c), ph = phOf(L) || [];
  panel.innerHTML = `<div class="dpage" style="--c:${c.c}">${cover(ph.slice(0, 1), c.n, `<span class="pill">${ic(c.i)}Colección</span><h1>${c.n}</h1><p class="sub">${c.d} · ${L.length} rutas</p>`, null)}
  ${(d => `<div class="box goal colp"><div class="gh"><b>Desafío: ${d ? `llevas ${d} de ${L.length}` : `completa las ${L.length}`}</b><span class="muted small">${d === L.length ? '¡Completada!' : `${Math.round(d / L.length * 100)}%`}</span></div><div class="meter"><i style="width:${d / L.length * 100}%"></i></div><span class="small muted">Marca cada ruta como hecha desde su ficha o al terminar de navegarla.</span></div>`)(L.filter(t => isDone(t.id)).length)}
  <div class="list" style="margin-top:14px">${L.map(t => card(t)).join('')}</div></div>`;
  if (isDesk()) drawOverview(L, true);
}
function vExplore() {
  const pk = F.act === 'parques';
  const list = pk ? [] : filtered(), PL = pk ? parksFiltered() : [], nf_ = nFilters();
  const nAct = a => T.filter(t => a === 'mtb' ? t.act === 'mtb' || t.act === 'gravel' : t.act === a).length;
  const cnt = { cerro: CERROS.length, sendero: T.filter(isSendero).length, mirador: T.filter(t => t.kind === 'mirador').length, parques: PK.length, run: nAct('run'), bike: nAct('bike'), mtb: nAct('mtb'), all: T.length };
  const tiles = Object.entries(ACTC).map(([k, [i, c, n]]) => `<button class="tile ${F.act === k ? 'on' : ''}" data-actf="${k}" style="--c:${c}" aria-pressed="${F.act === k}">${ic(i)}<b>${n}</b><small>${cnt[k]}</small></button>`).join('');
  const quick = [
    `<button class="chip ${nf_ ? 'on' : ''}" data-act="filters">${ic('filter')}Filtros${nf_ ? ' · ' + nf_ : ''}</button>`,
    `<button class="chip ${F.ok ? 'on' : ''}" data-act="okday">${ic('shield')}Sin alertas de clima</button>`,
    ...[1, 2, 3, 4].map(d => `<button class="chip ${F.diff.has(d) ? 'on' : ''}" data-diff="${d}"><span class="dot" style="background:var(${DIFF[d].v})"></span>${DIFF[d].n}</button>`),
    `<button class="chip ${F.sort === 'near' ? 'on' : ''}" data-act="near">${ic('locate')}Cerca de mí</button>`,
    `<button class="chip ${F.tags.has('transporte') ? 'on' : ''}" data-tag="transporte">Transporte público</button>`,
    `<button class="chip ${F.tags.has('gratis') ? 'on' : ''}" data-tag="gratis">Gratis</button>`
  ].join('');
  panel.innerHTML = `
  <h1 class="vh">Apacheta: rutas al aire libre en Chile</h1>
  ${heroDay()}
  <label class="search">${ic('search')}<input id="q" type="search" placeholder="${pk ? 'Busca un parque o comuna' : 'Busca un cerro, parque o comuna'}" value="${esc(F.q)}" autocomplete="off" enterkeyhint="search" aria-label="Buscar"></label>
  ${F.q ? '' : forYouHTML() + recentHTML() + `<div id="wkd">${weekendHTML()}</div>`}
  <div class="tiles" role="group" aria-label="Tipo de actividad">${tiles}</div>
  <div id="insthint">${installHint()}</div>
  ${F.q ? '' : colsHTML() + evSoonHTML()}
  <div class="box citybox"><div class="cbh"><b>Clima en Santiago, 7 días</b><a class="small" href="#/noticias">${ic('news')}Eventos</a></div><div id="citywx">${cityWx()}</div></div>
  ${pk ? `<div class="chips"><button class="chip ${F.sort === 'near' ? 'on' : ''}" data-act="near">${ic('locate')}Cerca de mí</button></div>
  <div class="bar"><b>${PL.length} ${PL.length === 1 ? 'parque' : 'parques'}${nearTxt()}</b><span class="muted small">Con todo lo que hay dentro y sus rutas</span></div>
  <div class="list" id="list">${parksHTML(PL)}</div>` : `<div class="chips">${quick}</div>
  <div class="bar"><b>${list.length} ${list.length === 1 ? 'ruta' : 'rutas'}${nearTxt()}</b>
    <select id="sort" aria-label="Ordenar">${[['rec', 'Recomendadas'], ['wx', 'Mejor clima'], ['near', 'Más cerca'], ['km', 'Más cortas'], ['kmd', 'Más largas'], ['gain', 'Menor desnivel'], ['gaind', 'Mayor desnivel'], ['alt', 'Más altas'], ['dur', 'Más rápidas'], ['rate', 'Mi valoración']].map(([k, n]) => `<option value="${k}" ${F.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div class="list" id="list">${list.length ? list.map(t => card(t)).join('') : EMPTY()}</div>`}`;
  const q = $('#q');
  q.addEventListener('input', () => { F.q = q.value; refreshList(); });
  const so = $('#sort');
  if (so) so.addEventListener('change', async e => { F.sort = e.target.value; if (F.sort === 'near' && !userPos) await locate(false); route(); });
  const fit = F.reg !== (vExplore.reg || ''); vExplore.reg = F.reg; // al cambiar de región, el mapa va a ella
  if (isDesk()) { if (pk) drawParks(PL, fit); else drawOverview(list, fit); }
  if (isDesk() && !vExplore.fitted) { vExplore.fitted = true; map.fitBounds(L.latLngBounds(T.filter(t => t.region === 'Metropolitana' && t.zone !== 'Cordillera de la Costa').map(t => t.start)).pad(.1)); }
}
function vMapa() {
  ensureMap();
  if (isDesk()) { vExplore(); return; }
  panel.innerHTML = '';
  const fit = !vMapa.fitted || F.reg !== (vMapa.reg || ''); vMapa.reg = F.reg;
  if (F.act === 'parques') drawParks(parksFiltered(), fit); else drawOverview(filtered(), fit);
  vMapa.fitted = true;
}

const kv = (k, v) => v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
const galHTML = (photos, name) => photos.length ? `<div class="gal" aria-label="Fotos">${photos.map((p, i) => `<figure><button class="gimg" data-act="photos" data-i="${i + 1}" aria-label="Ver foto ${i + 2} en grande"><img src="${esc(p.u)}" alt="${esc(name)}, foto ${i + 2}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.closest('figure').remove()"></button><figcaption><a href="${esc(p.p)}" target="_blank" rel="noopener">Foto: ${esc(p.a)} · ${esc(p.l)}</a></figcaption></figure>`).join('')}</div>` : '';
const goBtns = (c, bus) => `<div class="gobtns">
    ${bus ? `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${c[0]},${c[1]}&travelmode=transit">${ic('bus')}En transporte público</a>` : ''}
    <a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${c[0]},${c[1]}">${ic('sign')}Google Maps</a>
    <a class="btn" target="_blank" rel="noopener" href="https://maps.apple.com/?daddr=${c[0]},${c[1]}">${ic('sign')}Apple Maps</a>
    <a class="btn" target="_blank" rel="noopener" href="https://waze.com/ul?ll=${c[0]},${c[1]}&navigate=yes">${ic('sign')}Waze</a>
  </div>`;
/* ================= compartir: imagen para historias (como las de Strava o Relive) ================= */
const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
// enlace para compartir: una página con la foto y el nombre para la vista previa (la genera .github/scripts/pages.py al publicar)
const shareUrl = (k, id) => new URL(`${k}/${id}`, location.origin + location.pathname).href;
const hm = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
async function storyImg(t) {
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = ACTC[catOf(t)][1]; g.fillRect(0, 0, W, H);
  const ph = t.photos[0];
  if (ph) { try { const bm = await createImageBitmap(await (await fetch(ph.u, { mode: 'cors', cache: 'reload' })).blob()), k = Math.max(W / bm.width, H / bm.height); g.drawImage(bm, (W - bm.width * k) / 2, (H - bm.height * k) / 2, bm.width * k, bm.height * k); } catch (e) { /* sin foto: queda el color de la categoría */ } }
  const gr = g.createLinearGradient(0, 0, 0, H);
  [[0, .55], [.16, 0], [.42, .08], [.62, .6], [1, .94]].forEach(([o, a]) => gr.addColorStop(o, `rgba(9,22,36,${a})`));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  try { const lg = new Image(); lg.src = 'icons/logo.svg'; await lg.decode(); g.drawImage(lg, 64, 64, 100, 100); } catch (e) { /* sin logo */ }
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = `800 58px ${FONT}`; g.fillText('Apacheta', 186, 116);
  // de abajo hacia arriba: pie, cifras, lugar, nombre, etiquetas y perfil
  g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `600 32px ${FONT}`; g.fillText('Apacheta: rutas al aire libre en Chile · pokosho.github.io', 64, 1886);
  if (ph) { g.font = `500 26px ${FONT}`; g.fillText(`Foto: ${ph.a}, ${ph.l}`.slice(0, 80), 64, 1844); } // la licencia de la foto pide el crédito
  [[fKm(t.km), t.type === 'loop' ? 'circuito' : 'ida y vuelta'], [fM(t.gain), 'de subida'], [durOf(t), 'estimado']].forEach(([v, l], k) => {
    const x = 64 + k * 330; g.fillStyle = '#fff'; g.font = `800 66px ${FONT}`; g.fillText(v, x, 1716); g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `600 34px ${FONT}`; g.fillText(l, x, 1764);
  });
  g.fillStyle = 'rgba(255,255,255,.88)'; g.font = `600 44px ${FONT}`; g.fillText(`${t.comuna} · ${t.region}`.slice(0, 44), 64, 1610);
  g.font = `850 104px ${FONT}`; g.fillStyle = '#fff';
  const lines = [], words = t.name.split(' ');
  for (const w of words) { const l = lines.length ? lines[lines.length - 1] + ' ' + w : w; if (lines.length && g.measureText(l).width > W - 128) lines.push(w); else if (lines.length) lines[lines.length - 1] = l; else lines.push(w); }
  const L = lines.slice(0, 2); L.forEach((l, k) => g.fillText(l, 64, 1530 - (L.length - 1 - k) * 112));
  const top = 1530 - (L.length - 1) * 112 - 100;
  const pill = (txt, x, bg, fg) => { g.font = `800 38px ${FONT}`; const w = g.measureText(txt).width + 52; g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(x, top - 52, w, 66, 33) : g.rect(x, top - 52, w, 66); g.fill(); g.fillStyle = fg; g.fillText(txt, x + 26, top - 6); return x + w + 14; };
  let x = pill(DIFF[t.diff].n, 64, DIFF[t.diff].hex, '#fff');
  const dn = S.done[t.id]; if (dn && dn.length) pill(`¡Lo hice! · ${fDate(dn[dn.length - 1])}`, x, '#fff', '#10243a');
  const pr = t.prof, mn = Math.min(...pr), mx = Math.max(...pr), y1 = top - 110, h = 230;
  const P = pr.map((e, i) => [i / (pr.length - 1) * W, y1 - (e - mn) / ((mx - mn) || 1) * h]);
  g.beginPath(); g.moveTo(0, y1 + 40); P.forEach(([a, b]) => g.lineTo(a, b)); g.lineTo(W, y1 + 40); g.closePath(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill();
  g.beginPath(); P.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke();
  return new Promise(r => cv.toBlob(r, 'image/png'));
}
function shareSheet(t) { return shareImg(t.name, slug(t.name), () => storyImg(t), shareUrl('r', t.id)); }
async function shareImg(title, fname, make, link) {
  sheet(`<h2>Compartir</h2><div class="story"><div class="sk">Creando la imagen…</div></div>
  <div class="foot">${link ? `<button class="btn" data-act="sharelink">${ic('share')}Enviar enlace</button>` : ''}<button class="btn primary" id="shimg" disabled>${ic('download')}Compartir imagen</button></div>`);
  const blob = await make(), s = $('#sheet');
  if (s.hidden || !$('#shimg', s) || !blob) return;
  const url = URL.createObjectURL(blob), file = new File([blob], `apacheta-${fname}.png`, { type: 'image/png' });
  $('.story', s).innerHTML = `<img src="${url}" alt="Imagen para historias: ${esc(title)}">`;
  const b = $('#shimg', s); b.disabled = false;
  b.onclick = async () => {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title, text: `${title} · ${link || new URL('.', location.href).href}` }); } catch (e) { /* cancelado */ } }
    else { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); toast('Imagen descargada'); }
  };
}
// «Tu año en Apacheta»: resumen para historias, con lo marcado como hecho este año
function yearStats(y) {
  let n = 0, km = 0, gain = 0; const per = {}, reg = new Set();
  for (const [id, ds] of Object.entries(S.done)) {
    const t = byId[id], k = t ? ds.filter(d => String(d).startsWith(y)).length : 0;
    if (!k) continue;
    n += k; km += k * t.km; gain += k * t.gain; per[id] = k; reg.add(t.region);
  }
  const ids = Object.keys(per), top = ids.sort((a, b) => per[b] - per[a])[0];
  return { n, km, gain, rutas: ids.length, cumbres: ids.filter(id => isMtn(byId[id])).length, reg: reg.size, top: top && byId[top], topN: top ? per[top] : 0 };
}
async function yearImg(y, st) {
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, '#f0436f'); gr.addColorStop(.65, '#a8174a'); gr.addColorStop(1, '#4a0a22'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(0, H);
  [[0, 1560], [180, 1450], [330, 1520], [520, 1330], [700, 1480], [860, 1400], [1080, 1500], [1080, H]].forEach(([a, b]) => g.lineTo(a, b)); g.fill();
  try { const lg = new Image(); lg.src = 'icons/logo.svg'; await lg.decode(); g.drawImage(lg, 64, 64, 100, 100); } catch (e) { /* sin logo */ }
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = `800 58px ${FONT}`; g.fillText('Apacheta', 186, 116);
  g.textBaseline = 'alphabetic'; g.font = `850 210px ${FONT}`; g.fillText(`Mi ${y}`, 64, 440);
  g.font = `700 56px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText('al aire libre', 70, 520);
  [[nf(st.n), st.n === 1 ? 'salida' : 'salidas'], [fKm(st.km), 'recorridos'], [fM(st.gain), 'de desnivel'], [nf(st.cumbres), st.cumbres === 1 ? 'cumbre' : 'cumbres'], [nf(st.rutas), st.rutas === 1 ? 'ruta distinta' : 'rutas distintas'], [nf(st.reg), st.reg === 1 ? 'región' : 'regiones']]
    .forEach(([v, l], k) => { const x = 64 + (k % 2) * 500, yy = 720 + Math.floor(k / 2) * 230; g.fillStyle = '#fff'; g.font = `850 104px ${FONT}`; g.fillText(v, x, yy); g.fillStyle = 'rgba(255,255,255,.8)'; g.font = `600 40px ${FONT}`; g.fillText(l, x, yy + 56); });
  if (st.top) {
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = `600 40px ${FONT}`; g.fillText(st.topN > 1 ? `Mi ruta favorita (${st.topN} veces)` : 'Una de mis rutas', 64, 1470);
    g.fillStyle = '#fff'; g.font = `850 74px ${FONT}`; g.fillText(st.top.name.length > 24 ? st.top.name.slice(0, 23) + '…' : st.top.name, 64, 1556);
  }
  g.fillStyle = 'rgba(255,255,255,.8)'; g.font = `600 32px ${FONT}`; g.fillText('Apacheta: rutas al aire libre en Chile · pokosho.github.io', 64, 1872);
  return new Promise(r => cv.toBlob(r, 'image/png'));
}
// «Avisar a alguien»: tu plan y hora de regreso por WhatsApp, por si no das señales (AllTrails lo cobra)
function planSheet(t) {
  const d = new Date(Date.now() + 10 * 6e4); d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
  sheet(`<h2>Avisar a alguien</h2><p class="muted small">Manda tu plan a alguien de confianza: qué ruta haces, desde dónde y a qué hora deberías volver. Si no das señales, sabrá dónde buscarte.</p>
  <label class="f2"><b>Salgo a las</b> <input type="time" id="pt" class="f" value="${hm(d)}"></label>
  <div class="box small pmsg" id="pmsg"></div>
  <div class="foot"><button class="btn" id="pcopy">Copiar</button><a class="btn primary" id="pwa" target="_blank" rel="noopener">${ic('share')}Enviar por WhatsApp</a></div>`, s => {
    let msg = '';
    const paint = () => {
      const [h, m] = ($('#pt', s).value || '08:00').split(':').map(Number), st = new Date(); st.setHours(h, m, 0, 0);
      const back = new Date(Math.ceil((st.getTime() + tMin(t) * 6e4 * 1.15) / 3e5) * 3e5), late = new Date(back.getTime() + 60 * 6e4);
      msg = `Voy a hacer ${t.name}${t.sub ? ` (${t.sub})` : ''}, en ${t.comuna}, ${t.region}: ${fKm(t.km)}, ${fM(t.gain)} de subida, ${t.days ? t.days : 'unas ' + durOf(t)}.\n`
        + `Salgo a las ${hm(st)} desde: ${t.trailhead || 'el inicio de la ruta'}.\n`
        + (t.days ? `Si al terminar no te he escrito, llama al 133 (Carabineros) y diles dónde estoy.\n` : `Debería volver cerca de las ${hm(back)}. Si a las ${hm(late)} no te he escrito, llama al 133 (Carabineros) y diles dónde estoy.\n`)
        + `Inicio en el mapa: https://maps.google.com/?q=${t.start[0]},${t.start[1]}\nLa ruta: ${shareUrl('r', t.id)}`;
      $('#pmsg', s).textContent = msg; $('#pwa', s).href = 'https://wa.me/?text=' + encodeURIComponent(msg);
    };
    $('#pt', s).addEventListener('input', paint); paint();
    $('#pcopy', s).addEventListener('click', async () => { try { await navigator.clipboard.writeText(msg); toast('Mensaje copiado'); } catch (e) { toast('No se pudo copiar'); } });
  });
}
// «Qué llevar»: lista armada con la duración, altura, tipo y etiquetas de la ruta
function packHTML(t) {
  const m = tMin(t), top = t.summit || t.maxEle, g = new Set(t.tags), wheel = ['bike', 'mtb', 'gravel'].includes(t.act);
  const L = [
    ['drop', 'Agua', t.water || ''],
    ['sun', 'Bloqueador, gorro y lentes de sol', 'El sol de Chile quema rápido, sobre todo en altura.'],
    ['nav', 'Teléfono cargado y batería extra', 'Descarga el mapa offline antes de salir.'],
    m >= 150 && ['leaf', 'Comida', 'Algo salado y algo dulce para el camino.'],
    (top >= 1500 || g.has('alta-montaña')) && ['wind', 'Capas de abrigo y cortaviento', `Arriba (${fM(top)}) hace más frío y viento que en la base.`],
    (m >= 240 || t.days) && ['clock', 'Linterna frontal', 'Por si la vuelta se alarga y oscurece.'],
    t.act === 'trek' && t.gain >= 700 && ['trend', 'Bastones', `Ayudan en la bajada de ${fM(t.gain)}.`],
    t.act === 'trek' && t.diff >= 3 && ['plus', 'Botiquín', 'Vendas, parches para ampollas y analgésico.'],
    (g.has('glaciar') || g.has('alta-montaña')) && ['snow', 'Equipo para nieve', 'Si hay nieve: crampones o grampones. Pregunta antes de ir.'],
    wheel && ['bike', 'Casco y kit de pinchazos', 'Cámara o tarugos, bombín y desatornillador.'],
    t.days && ['tree', 'Carpa y saco de dormir', 'Revisa dónde está permitido acampar.'],
    (g.has('laguna') || g.has('costa') || g.has('cascada')) && ['drop', 'Traje de baño y toalla', 'Por si te dan ganas de mojarte.'],
  ].filter(Boolean);
  return `${sh('check', 'Qué llevar')}<div class="box pack">${L.map(([i, n, d]) => `<label><input type="checkbox"><span>${ic(i)}<b>${n}</b>${d ? `<small class="muted">${esc(d)}</small>` : ''}</span></label>`).join('')}</div>`;
}
// «Cerca de aquí»: las rutas que parten más cerca de esta, para seguir explorando la zona
function nearHTML(t) {
  const L = T.filter(o => o !== t).map(o => [o, hav(t.start, o.start)]).filter(([, d]) => d < 60e3).sort((a, b) => a[1] - b[1]).slice(0, 10);
  return L.length ? `${sh('pin', 'Cerca de aquí')}<div class="rail" role="list">${L.map(([o]) => rcard(o)).join('')}</div>` : '';
}
// «¿Es para mí?»: compara con lo que ya hiciste en la misma actividad (subir a pie no es lo mismo que en bici)
function fitHTML(t) {
  const D = Object.keys(S.done).filter(id => id !== t.id && isDone(id)).map(id => byId[id]).filter(o => o && o.act === t.act);
  if (!D.length || isDone(t.id)) return '';
  // parecida: desnivel y distancia a menos de ~25-30 % (el +50 evita que las rutas planas se vean muy distintas)
  const [o, d] = D.map(o => [o, Math.abs(Math.log((o.gain + 50) / (t.gain + 50))) + Math.abs(Math.log(o.km / t.km))]).sort((a, b) => a[1] - b[1])[0];
  if (d < .5) return `<p class="fit">${ic('check')}<span>Parecida a <a href="#/ruta/${o.id}">${esc(o.name)}</a>, que ya hiciste.</span></p>`;
  const max = Math.max(...D.map(o => o.gain));
  if (t.gain > max * 1.3 + 100) return `<p class="fit up">${ic('trend')}<span>Sube ${fM(t.gain)}: bastante más que cualquier ruta que hayas hecho (tu máximo: ${fM(max)}).</span></p>`;
  return '';
}
function vTrail() {
  const t = cur, fav = S.fav[t.id], r = myRating(t.id), revs = S.reviews[t.id] || [];
  S.seen = [t.id, ...S.seen.filter(x => x !== t.id)].slice(0, 10); save();
  const off = S.offline[t.id], pk = PARK_OF[t.id];
  const gmaps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${t.name} ${t.comuna} Chile`);
  panel.innerHTML = `<div class="dpage" style="--c:${ACTC[catOf(t)][1]}">
  ${cover(t.photos, t.name, `<div class="badges">${diffPill(t)}<span class="tagc">${KIND[t.kind]}</span>${t.classic ? '<span class="tagc">Clásico</span>' : ''}${isDone(t.id) ? `<span class="tagc">${ic('check')} Completado</span>` : ''}</div>
    <h1>${esc(t.name)}</h1>
    <div class="sub">${esc(t.sub ? t.sub + ', ' : '')}${esc(t.comuna)}</div>`, t.prof)}
  <div class="dstats">
    <div>${ic('route')}<b>${fKm(t.km)}</b><small>${t.type === 'loop' ? 'circuito' : 'ida y vuelta'}</small></div>
    <div>${ic('trend')}<b>${fM(t.gain)}</b><small>de subida</small></div>
    <div>${ic('clock')}<b>${durOf(t)}</b><small>estimado</small></div>
  </div>
  <div class="dmore"><span>${ic('mtn')}${isMtn(t) ? 'Cumbre' : 'Punto más alto'} <b>${fM(t.summit || t.maxEle)}</b></span><span>${ic('flag')}Inicio <b>${fM(t.startEle)}</b></span>${pk ? `<span>${ic('tree')}<a href="#/parque/${pk.id}">${esc(t.park)}</a></span>` : ''}${r ? `<span>${stars(r)}</span>` : ''}<span data-w="${t.id}">${wxBadge(t)}</span></div>${fitHTML(t)}
  <a class="btn primary dgo" href="#/nav/${t.id}">${ic('nav')}Navegar la ruta</a>
  <button class="btn dplan" data-act="plan">${ic('shield')}Avisar a alguien antes de salir</button>
  <div class="actions">
    <button class="act ${fav ? 'on' : ''}" data-fav="${t.id}">${ic('heart')}${fav ? 'Guardado' : 'Guardar'}</button>
    <button class="act ${off ? 'on' : ''}" data-act="offline">${ic('offline')}<span id="offTxt">${off ? 'Offline listo' : 'Mapa offline'}</span></button>
    <button class="act" data-act="gpx">${ic('download')}GPX</button>
    <button class="act" data-act="share">${ic('share')}Compartir</button>
  </div>
  <div class="mini" id="mini"></div>
  ${sh('trend', 'Perfil de elevación')}
  <div class="prof" id="prof"><span class="readout" id="ro">Toca o pasa el cursor</span><svg role="img" aria-label="Perfil de elevación de la ida"></svg></div>
  <p class="src" style="margin-top:6px">Perfil del tramo de ida (${fKm(t.oneKm)}). Tiempo con ritmo «${S.pace}»; cámbialo en Actividad.</p>
  ${sh('info', 'Cómo es')}
  <p>${esc(t.desc)}</p>
  ${t.tags.length ? `<div class="badges">${t.tags.map(g => `<span class="pill">${esc(TAGS[g] || g)}</span>`).join('')}</div>` : ''}
  ${(c => c.length ? `<div class="chips wrap incol">${c.map(x => `<a class="chip" href="#/coleccion/${x.id}" style="--c:${x.c}">${ic(x.i)}${x.n}</a>`).join('')}</div>` : '')(COLS.filter(c => c.f(t)))}
  ${galHTML(t.photos.slice(1), t.name)}
  ${pk ? `<a class="box gbox pkbox" href="#/parque/${pk.id}">${ic('leaf')}<span><b>Está en ${esc(pk.name)}</b><br><span class="muted small">Mira qué más hay en el parque${pk.rts.length === 2 ? ' y su otra ruta' : pk.rts.length > 2 ? ` y sus otras ${pk.rts.length - 1} rutas` : ''}.</span></span>${ic('next')}</a>` : ''}
  ${sh('sun', 'Clima y alertas, 7 días')}
  <div id="wx" class="box small muted">Cargando pronóstico…</div>
  ${sh('sign', 'Cómo llegar y acceso')}
  <div class="box"><dl class="kv">
    ${kv('Inicio', t.trailhead)}${kv('Administra', t.park)}${kv('Entrada', t.fee)}${kv('Horario', t.hours)}${kv('Mascotas', t.pets)}${kv('Transporte', t.transport)}
  </dl>
  ${goBtns(t.start, t.tags.includes('transporte'))}
  <p class="src" style="margin:10px 0 0">Tarifas y horarios son referenciales: confírmalos con el parque antes de ir.</p></div>
  ${sh('cal', 'Cuándo ir')}
  <div class="box"><dl class="kv">${kv('Mejor época', t.season)}${kv('Agua', t.water)}</dl></div>
  ${packHTML(t)}
  ${t.tips.length ? `${sh('check', 'Consejos')}<div class="box"><ul class="bul">${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
  ${t.warn.length ? `${sh('alert', 'Precauciones')}<div class="box warnbox"><ul class="bul">${t.warn.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
  ${sh('star', 'Valoraciones y reseñas')}
  <a class="box gbox" href="${gmaps}" target="_blank" rel="noopener">${ic('star')}<span><b>Ver valoraciones y fotos de otras personas</b><br><span class="muted small">Se abren en Google Maps, con sus reseñas públicas.</span></span>${ic('ext')}</a>
  <h3>Tus reseñas</h3>
  <div class="btnrow"><button class="btn primary" data-act="review">${ic('plus')}Escribir reseña</button>
    <button class="btn" data-act="done">${ic('check')}${isDone(t.id) ? 'Completado (' + S.done[t.id].length + ')' : 'Marcar completado'}</button></div>
  <div id="revs" style="margin-top:8px">${revs.length ? revs.slice().reverse().map(x => `<div class="review"><div>${stars(x.r)} <span class="muted small">${fDate(x.d)}</span></div>${x.c && x.c.length ? `<div class="badges" style="margin-top:6px">${x.c.map(c => `<span class="pill">${esc(c)}</span>`).join('')}</div>` : ''}${x.txt ? `<p style="margin:6px 0 0">${esc(x.txt)}</p>` : ''}</div>`).join('') : '<p class="muted small">Aún no escribes reseñas de esta ruta. Quedan guardadas solo en este dispositivo.</p>'}</div>
  ${nearHTML(t)}
  ${sh('ext', 'Fuentes')}
  <p class="src">Trazado calculado sobre senderos de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>${t.osm ? ` (<a href="https://www.openstreetmap.org/relation/${t.osm}" target="_blank" rel="noopener">ruta OSM</a>)` : ''} con elevación SRTM. ${t.src.map(s => `Datos de referencia: <a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a> (CC BY-SA).`).join(' ')}${t.photos.length ? ` Fotos de ${phSrc(t.photos)} con licencias libres (autor y licencia en cada foto).` : ''} La ruta puede diferir del terreno: lleva siempre criterio, agua y abrigo.</p></div>`;

  if (isDesk()) {
    ensureMap(); ov.clearLayers(); sel.clearLayers();
    T.forEach(o => { if (o !== t) L.polyline(o.pts.map(p => [p[0], p[1]]), { color: '#d6245f', weight: 2, opacity: .3 }).addTo(ov); });
    drawTrail(map, t, sel);
  } else {
    mini = makeMap('mini', { zoomControl: false, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }); // sin animación: route() lo borra al cambiar de vista y Leaflet falla si está animando
    drawTrail(mini, t, L.layerGroup().addTo(mini));
  }
  profile($('#prof'), t);
  weather(t);
}

/* ---- página de un parque ---- */
function vPark() {
  const p = curPk;
  const gmaps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${p.name} ${p.comuna.split(' · ')[0]} Chile`);
  panel.innerHTML = `<div class="dpage" style="--c:${ACTC.parques[1]}">
  ${cover(p.photos, p.name, `<div class="badges"><span class="tagc">${esc(p.type)}</span>${p.free ? '<span class="tagc">Gratis</span>' : ''}</div>
    <h1>${esc(p.name)}</h1>
    <div class="sub">${esc(p.sub ? p.sub + ', ' : '')}${esc(p.comuna)}</div>`)}
  <div class="dgorow"><a class="btn primary dgo" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.c[0]},${p.c[1]}">${ic('sign')}Cómo llegar</a>
  <button class="btn dshare" data-act="pkshare" aria-label="Compartir" title="Compartir">${ic('share')}</button></div>
  <div class="mini" id="mini"></div>
  <p>${esc(p.desc)}</p>
  ${galHTML(p.photos.slice(1), p.name)}
  ${p.note ? `<div class="box warnbox small">${esc(p.note)}</div>` : ''}
  ${sh('tree', 'Qué hay dentro')}
  <div class="box"><ul class="bul">${p.inside.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  ${sh('route', `Rutas en este parque (${p.rts.length})`)}
  <div class="list">${p.rts.map(t => card(t)).join('')}</div>
  ${sh('ticket', 'Entrada, horario y acceso')}
  <div class="box"><dl class="kv">${kv('Entrada', p.fee)}${kv('Horario', p.hours)}${kv('Mascotas', p.pets)}${kv('Transporte', p.transport)}${kv('Administra', p.admin)}</dl>
  ${goBtns(p.c)}
  <p class="src" style="margin:10px 0 0">Tarifas y horarios son referenciales: confírmalos con el parque antes de ir.</p></div>
  ${sh('star', 'Valoraciones')}
  <a class="box gbox" href="${gmaps}" target="_blank" rel="noopener">${ic('star')}<span><b>Ver valoraciones y fotos de otras personas</b><br><span class="muted small">Se abren en Google Maps, con sus reseñas públicas.</span></span>${ic('ext')}</a>
  ${sh('ext', 'Fuentes')}
  <p class="src">Información reunida de: ${p.src.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join(' · ')}. Textos propios de Apacheta.${p.photos.length ? ` Fotos de ${phSrc(p.photos)} con licencias libres (autor y licencia en cada foto).` : ''} Los horarios, tarifas y servicios cambian: revisa siempre los canales oficiales del parque.</p></div>`;

  const draw = (m, layer) => {
    const b = L.latLngBounds([p.c]);
    p.rts.forEach(t => {
      const ll = t.pts.map(q => [q[0], q[1]]);
      L.polyline(ll, { color: '#fff', weight: 8, opacity: .9 }).addTo(layer);
      L.polyline(ll, { color: '#d6245f', weight: 4 }).bindTooltip(esc(t.name), { sticky: true, className: 'tt' }).on('click', () => { location.hash = '#/ruta/' + t.id; }).addTo(layer);
      b.extend(L.latLngBounds(ll));
    });
    L.marker(p.c, { icon: parkIcon(), title: p.name }).bindTooltip(esc(p.name), { direction: 'top', offset: [12, -30], className: 'tt' }).addTo(layer);
    m.invalidateSize();
    m.fitBounds(b.pad(.1));
  };
  if (isDesk()) {
    ensureMap(); ov.clearLayers(); sel.clearLayers();
    PK.forEach(o => { if (o !== p) L.marker(o.c, { icon: parkIcon(), title: o.name, opacity: .55 }).on('click', () => { location.hash = '#/parque/' + o.id; }).addTo(ov); });
    draw(map, sel);
  } else {
    mini = makeMap('mini', { zoomControl: false, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }); // sin animación: route() lo borra al cambiar de vista y Leaflet falla si está animando
    draw(mini, L.layerGroup().addTo(mini));
  }
}

/* ---- perfil interactivo ---- */
function profile(box, t) {
  const svg = box.querySelector('svg'), ro = box.querySelector('.readout');
  const p = t.prof, n = p.length, mn = Math.min(...p), mx = Math.max(...p);
  const step = mx - mn > 1200 ? 500 : mx - mn > 500 ? 200 : 100;
  const lo = Math.floor(mn / step) * step, hi = Math.max(lo + step, Math.ceil(mx / step) * step);
  let W = 600; const H = 170, pl = 46, pr = 10, pt = 14, pb = 24;
  const X = i => pl + (W - pl - pr) * i / (n - 1), Y = e => pt + (H - pt - pb) * (1 - (e - lo) / (hi - lo));
  function draw() {
    W = Math.max(280, svg.clientWidth || 600);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    let g = '';
    for (let e = lo; e <= hi; e += step) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(e)}" y2="${Y(e)}" stroke="var(--line)"/><text x="${pl - 6}" y="${Y(e) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${nf(e)}</text>`;
    const km = t.oneKm, kstep = km > 12 ? 4 : km > 6 ? 2 : km > 2.5 ? 1 : .5;
    for (let k = 0; k <= km + 1e-9; k += kstep) g += `<text x="${pl + (W - pl - pr) * k / km}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--muted)">${nf(k, kstep < 1 ? 1 : 0)} km</text>`;
    const line = p.map((e, i) => `${X(i).toFixed(1)},${Y(e).toFixed(1)}`).join(' ');
    svg.innerHTML = `<defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--c,var(--brand))" stop-opacity=".45"/><stop offset="1" stop-color="var(--c,var(--brand))" stop-opacity=".04"/></linearGradient></defs>${g}
    <polygon points="${pl},${H - pb} ${line} ${W - pr},${H - pb}" fill="url(#pg)"/><polyline points="${line}" fill="none" stroke="var(--c,var(--brand))" stroke-width="2.5" stroke-linejoin="round"/>
    <line id="cl" x1="0" x2="0" y1="${pt}" y2="${H - pb}" stroke="var(--ink)" stroke-width="1" opacity="0"/><circle id="cc" r="5" fill="var(--c,var(--brand))" stroke="#fff" stroke-width="2" opacity="0"/>`;
  }
  function move(ev) {
    const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * (W / r.width);
    const i = Math.max(0, Math.min(n - 1, Math.round((x - pl) / (W - pl - pr) * (n - 1))));
    const s = t.len * i / (n - 1);
    const cl = svg.querySelector('#cl'), cc = svg.querySelector('#cc');
    cl.setAttribute('x1', X(i)); cl.setAttribute('x2', X(i)); cl.setAttribute('opacity', '.5');
    cc.setAttribute('cx', X(i)); cc.setAttribute('cy', Y(p[i])); cc.setAttribute('opacity', '1');
    const g = i > 0 ? (p[i] - p[i - 1]) / ((t.len / (n - 1)) || 1) * 100 : 0;
    ro.textContent = `${nf(s / 1000, 2)} km · ${nf(p[i])} m · ${g >= 0 ? '+' : ''}${nf(g)} %`;
    setHover(t, s);
  }
  function leave() { const cl = svg.querySelector('#cl'), cc = svg.querySelector('#cc'); if (cl) { cl.setAttribute('opacity', '0'); cc.setAttribute('opacity', '0'); } ro.textContent = 'Toca o pasa el cursor'; setHover(t, null); }
  draw();
  const obs = new ResizeObserver(draw); obs.observe(svg);
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerdown', move);
  svg.addEventListener('pointerleave', leave);
}

/* ---- clima (Open-Meteo) ---- */
function wmo(c) {
  if (c === 0) return ['sun', 'Despejado'];
  if (c <= 2) return ['partly', 'Parcial'];
  if (c === 3) return ['cloud', 'Nublado'];
  if (c === 45 || c === 48) return ['fog', 'Niebla'];
  if (c >= 51 && c <= 67) return ['rain', 'Lluvia'];
  if (c >= 71 && c <= 77) return ['snow', 'Nieve'];
  if (c >= 80 && c <= 82) return ['rain', 'Chubascos'];
  if (c === 85 || c === 86) return ['snow', 'Nieve'];
  if (c >= 95) return ['storm', 'Tormenta'];
  return ['cloud', '—'];
}
function weather(t) {
  const box = $('#wx'); if (!box) return;
  const w = WXB && WXB.by[t.id], ds = wxDays();
  if (!w || !ds.length) {
    box.className = 'box small muted';
    box.textContent = loadWx.p ? 'Cargando pronóstico…' : 'Sin pronóstico por ahora (¿sin conexión?). Se actualiza solo al volver la señal.';
    return;
  }
  const ele = t.summit || t.maxEle, d = w.d, c = w.c;
  // conserva los días que la persona dejó abiertos cuando el pronóstico se renueva
  const was = box.dataset.t === t.id ? new Set([...box.querySelectorAll('details[open]')].map(x => x.dataset.d)) : null;
  const i0 = ds[0].i, sunset = d.sunset[i0].slice(11, 16), sunrise = d.sunrise[i0].slice(11, 16);
  const [sh, sm] = sunset.split(':').map(Number), latest = sh * 60 + sm - tMin(t) - 30;
  const rows = ds.map(({ d: x, i }, j) => {
    const a = alertsFor(t, i), [ii, nn] = wmo(d.weather_code[i]), L_ = LV[a.lv];
    return `<details class="wrow ${L_.c}" data-d="${x}" ${(was ? was.has(x) : j === 0 && a.lv) ? 'open' : ''}><summary><span class="wd">${esc(dayName(x, j))}</span>${ic(ii)}<span class="wt"><b>${Math.round(d.temperature_2m_max[i])}°</b> / ${Math.round(d.temperature_2m_min[i])}°</span><span class="ww muted">${ic('wind')}${Math.round(d.wind_gusts_10m_max[i])}</span><span class="wxb ${L_.c}">${ic(L_.i)}${L_.n}</span></summary>
      <div class="wdet small">${nn} · lluvia ${d.precipitation_probability_max[i] ?? 0}% (${nf(d.precipitation_sum[i] || 0, 1)} mm) · ráfagas ${Math.round(d.wind_gusts_10m_max[i])} km/h · UV ${Math.round(d.uv_index_max[i] ?? 0)}${a.aq != null ? ` · PM2,5 ≈ ${a.aq} µg/m³` : ''}
      ${a.R.length ? `<ul class="bul">${a.R.map(r => `<li>${esc(r.txt)}</li>`).join('')}</ul>` : '<p style="margin:6px 0 0">Sin alertas: buen día para salir. Lleva igual agua, protector y abrigo.</p>'}</div></details>`;
  }).join('');
  const [ci, cn] = c ? wmo(c.weather_code) : ['cloud', ''];
  box.className = ''; box.dataset.t = t.id;
  box.innerHTML = `<div class="box">${c && WXB.date === today() && Date.now() - WXB.at < WX_OLD ? `<div class="wxnow">${ic(ci)}<div><div class="t">${Math.round(c.temperature_2m)}°</div><div class="muted small">Ahora en ${isMtn(t) ? 'la cumbre' : 'el punto más alto'}: ${cn} · sensación ${Math.round(c.apparent_temperature)}° · viento ${Math.round(c.wind_speed_10m)} km/h (ráfagas ${Math.round(c.wind_gusts_10m)})</div></div></div>` : ''}
    <div class="wrows">${rows}</div>
    <p class="small" style="margin:10px 0 0">Hoy sale el sol a las ${sunrise} y se pone a las ${sunset}. ${t.days ? '' : latest > 0 ? `Para volver con luz, empieza antes de las <b>${String(Math.floor(latest / 60)).padStart(2, '0')}:${String(latest % 60).padStart(2, '0')}</b>.` : ''}</p>
    <p class="src" style="margin:6px 0 0">Pronóstico a ${fM(ele)} de <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a> · actualizado ${agoTxt(WXB.at)}, se renueva solo cada 30 min · Las alertas son orientativas: revisa también los avisos oficiales.</p></div>`;
  fillIcons(box);
}

/* ================= navegación GPS ================= */
let NAV = null;
function vNav() {
  const t = cur;
  ensureMap(); ov.clearLayers(); sel.clearLayers();
  drawTrail(map, t, sel);
  panel.innerHTML = isDesk() ? `<button class="back" data-act="back">${ic('back')}Volver</button><h1>${esc(t.name)}</h1><p class="lead">Modo navegación. En el celular la pantalla se mantiene encendida mientras grabas.</p>` : '';
  const hud = $('#hud'); hud.hidden = false;
  hud.innerHTML = `
  <div class="hudtop"><b>${esc(t.name)}<br><span class="muted small" id="nvState">Buscando GPS…</span></b><button class="x" data-act="navexit" aria-label="Salir">${ic('x')}</button></div>
  <div class="offroute" id="nvOff" hidden>Estás fuera de la ruta</div>
  <div class="hudbot">
    <div class="hudstats">
      <div><b id="nvRem">–</b><small id="nvRemL">A la ${t.kind === 'cerro' ? 'cumbre' : 'meta'}</small></div>
      <div><b id="nvAlt">–</b><small>Altura</small></div>
      <div><b id="nvTime">0:00</b><small>Tiempo</small></div>
      <div><b id="nvKm">0,0</b><small>Recorrido km</small></div>
      <div><b id="nvGain">0</b><small>Desnivel + m</small></div>
      <div><b id="nvAcc">–</b><small>Precisión</small></div>
    </div>
    <div class="hudbtns">
      <button class="btn primary" data-act="navrec" id="nvRec">${ic('play')}Grabar</button>
      <button class="btn" data-act="navstop" id="nvStop" disabled>${ic('stop')}Terminar</button>
      <button class="btn" data-act="navcenter" aria-label="Centrar en mí">${ic('locate')}</button>
      <button class="btn" data-act="plan" aria-label="Avisar a alguien" title="Avisar a alguien">${ic('shield')}</button>
    </div>
  </div>`;
  fillIcons(hud);
  NAV = { t, rec: false, paused: false, pts: [], km: 0, gain: 0, lastAlt: null, start: 0, acc: 0, follow: true, reached: false, track: L.polyline([], { color: '#2f6fde', weight: 4 }).addTo(sel) };
  if (!navigator.geolocation) { $('#nvState').textContent = 'Este dispositivo no tiene GPS disponible'; return; }
  NAV.watch = navigator.geolocation.watchPosition(onPos, e => { $('#nvState').textContent = e.code === 1 ? 'Permiso de ubicación denegado' : 'Sin señal GPS'; }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
  NAV.tick = setInterval(navTick, 1000);
  if (!vNav.bound) { vNav.bound = true; map.on('dragstart', () => { if (NAV) NAV.follow = false; }); }
}
// pitido corto para los avisos de navegación (la pantalla puede ir en el bolsillo)
function beep() { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + .35); o.onended = () => a.close(); } catch (e) { /* sin audio */ } }
const say = txt => { try { const u = new SpeechSynthesisUtterance(txt); u.lang = 'es-CL'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* sin voz */ } };
const buzz = pat => { try { if (navigator.vibrate) navigator.vibrate(pat); } catch (e) { /* sin vibración */ } };
function onPos(p) {
  if (!NAV) return;
  const c = p.coords, here = [c.latitude, c.longitude], t = NAV.t;
  userPos = here;
  if (!meMk) meMk = L.marker(here, { icon: L.divIcon({ className: '', iconSize: [18, 18], html: '<div class="me"></div>' }), zIndexOffset: 1000 }).addTo(map); else meMk.setLatLng(here);
  if (!meAcc) meAcc = L.circle(here, { radius: c.accuracy, color: '#2f6fde', weight: 1, fillOpacity: .08 }).addTo(map); else meAcc.setLatLng(here).setRadius(c.accuracy);
  if (NAV.follow) map.panTo(here);
  const tol = Math.max(60, c.accuracy * 1.2);
  let nr = NAV.s != null ? nearest(t, here, NAV.s) : null;
  if (!nr || nr.d > tol) nr = nearest(t, here);
  const off = nr.d > tol;
  if (!off) NAV.s = nr.s;
  $('#nvOff').hidden = !off;
  if (off) $('#nvOff').textContent = `Estás a ${fM(nr.d)} de la ruta`;
  // aviso al salirse (como las alertas de desvío que otras apps cobran), sin repetir más de una vez por minuto
  if (off && !NAV.wasOff && Date.now() - (NAV.alertAt || 0) > 60e3) { NAV.alertAt = Date.now(); buzz([300, 150, 300]); beep(); setTimeout(() => say(`Te saliste de la ruta. Estás a ${Math.round(nr.d)} metros.`), 400); }
  NAV.wasOff = off;
  // llegada: casi al final del trazado o, en ida y vuelta, a 40 m del punto final (algunos trazados terminan con un ramal de ida y vuelta)
  const atEnd = !off && (nr.s > t.len - 60 || (t.type === 'out' && hav(here, t.pts[t.pts.length - 1]) < 40));
  if (atEnd && !NAV.reached) { buzz(200); toast(`¡Llegaste a la ${endName(t)}!`); say(`Llegaste a la ${endName(t)}`); }
  if (atEnd) NAV.reached = true;
  const rem = t.type === 'out' && NAV.reached ? nr.s : t.len - nr.s;
  $('#nvRem').textContent = fKm(rem / 1000).replace(' km', '') + ' km';
  // hora de llegada: en ida y vuelta, ~60 % del tiempo es la subida y ~40 % la bajada
  const eta = new Date(Date.now() + tMin(t) * 6e4 * (t.type === 'out' ? (NAV.reached ? .4 : .6) : 1) * rem / t.len);
  $('#nvRemL').textContent = `${NAV.reached && t.type === 'out' ? 'Al inicio' : `A la ${t.kind === 'cerro' ? 'cumbre' : 'meta'}`} · ${hm(eta)}`;
  const alt = c.altitude != null ? c.altitude : pointAt(t, nr.s)[2];
  $('#nvAlt').textContent = nf(alt) + ' m';
  $('#nvAcc').textContent = '±' + nf(c.accuracy) + ' m';
  $('#nvState').textContent = NAV.rec ? (NAV.paused ? 'En pausa' : 'Grabando') : 'GPS listo · toca Grabar para registrar';
  if (NAV.rec && !NAV.paused && c.accuracy <= 50) {
    const last = NAV.pts[NAV.pts.length - 1];
    const d = last ? hav(last, here) : 0;
    if (!last || d >= 5) {
      NAV.pts.push([+here[0].toFixed(6), +here[1].toFixed(6), c.altitude != null ? Math.round(c.altitude) : null, Date.now()]);
      NAV.km += d / 1000;
      if (c.altitude != null) {
        if (NAV.lastAlt == null) NAV.lastAlt = c.altitude;
        else if (c.altitude - NAV.lastAlt >= 4) { NAV.gain += c.altitude - NAV.lastAlt; NAV.lastAlt = c.altitude; }
        else if (NAV.lastAlt - c.altitude >= 4) NAV.lastAlt = c.altitude;
      }
      NAV.track.addLatLng(here);
      $('#nvKm').textContent = nf(NAV.km, 1); $('#nvGain').textContent = nf(NAV.gain);
    }
  }
}
function navTick() {
  if (!NAV || !NAV.rec) return;
  const secs = NAV.elapsed + (NAV.paused ? 0 : (Date.now() - NAV.since) / 1000);
  const h = Math.floor(secs / 3600), m = Math.floor(secs % 3600 / 60), s = Math.floor(secs % 60);
  $('#nvTime').textContent = h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
async function wake(on) {
  try {
    if (on && 'wakeLock' in navigator) { NAV.wl = await navigator.wakeLock.request('screen'); }
    else if (!on && NAV && NAV.wl) { await NAV.wl.release(); NAV.wl = null; }
  } catch (e) { /* no disponible */ }
}
document.addEventListener('visibilitychange', () => { if (NAV && NAV.rec && document.visibilityState === 'visible') wake(true); });
function navRec() {
  if (!NAV.rec) { NAV.rec = true; NAV.paused = false; NAV.start = Date.now(); NAV.since = Date.now(); NAV.elapsed = 0; wake(true); }
  else if (!NAV.paused) { NAV.paused = true; NAV.elapsed += (Date.now() - NAV.since) / 1000; }
  else { NAV.paused = false; NAV.since = Date.now(); }
  $('#nvRec').innerHTML = NAV.paused ? ic('play') + 'Seguir' : ic('pause') + 'Pausar';
  $('#nvStop').disabled = false;
  $('#nvState').textContent = NAV.paused ? 'En pausa' : 'Grabando';
}
function saveNav() {
  const secs = NAV.rec ? NAV.elapsed + (NAV.paused ? 0 : (Date.now() - NAV.since) / 1000) : 0;
  const t = NAV.t, saved = NAV.pts.length >= 2;
  if (saved) S.acts.unshift({ id: 'a' + Date.now(), trail: t.id, start: NAV.start, secs: Math.round(secs), km: +NAV.km.toFixed(2), gain: Math.round(NAV.gain), pts: NAV.pts });
  if (NAV.reached) { (S.done[t.id] = S.done[t.id] || []).push(today()); }
  save();
  return { secs, saved, reached: NAV.reached, t };
}
function navFinish() {
  if (!NAV) return;
  const before = bVals(), { secs, saved, reached, t } = saveNav(), up = newBadges(before);
  stopNavUI();
  sheet(`<h2>${reached ? '¡Ruta completada!' : 'Actividad terminada'}</h2>
    <div class="row" style="border:0;padding-top:0;justify-content:flex-start">${saved ? trackSvg(S.acts[0].pts) : ''}<p style="margin:0">${esc(t.name)}<br><span class="muted small">${fKm(saved ? S.acts[0].km : 0)} · ${fDur(secs / 60)}${saved ? ` · +${nf(S.acts[0].gain)} m` : ''}</span></p></div>
    ${up.map(([b, , l]) => `<p class="newb" style="--c:${b.c}">${ic(b.i)}<b>¡Nuevo logro! ${b.n}: ${MEDAL[l]}</b></p>`).join('')}
    <p class="muted small">${saved ? 'Quedó guardada en Actividad. Puedes exportarla como GPX.' : 'No se registraron puntos suficientes para guardar el recorrido.'}</p>
    ${reached ? `<button class="btn primary" data-act="share2" data-id="${t.id}" style="width:100%;justify-content:center">${ic('share')}Compartir imagen de la ruta</button>` : ''}
    <div class="foot">${saved ? `<button class="btn" data-act="actgpx" data-a="${S.acts[0].id}">${ic('download')}GPX</button>` : ''}<button class="btn ${reached ? '' : 'primary'}" data-act="review2" data-id="${t.id}">Escribir reseña</button><button class="btn" data-act="close">Cerrar</button></div>`);
  location.hash = '#/ruta/' + t.id;
}
function stopNavUI() {
  if (!NAV) return;
  if (NAV.watch != null) navigator.geolocation.clearWatch(NAV.watch);
  clearInterval(NAV.tick); wake(false);
  if (meAcc) { map.removeLayer(meAcc); meAcc = null; }
  $('#hud').hidden = true; NAV = null;
}

/* ================= guardados / actividad / acerca ================= */
function vSaved() {
  const favs = T.filter(t => S.fav[t.id]), done = T.filter(t => isDone(t.id)), offs = T.filter(t => S.offline[t.id]);
  const sec = (title, L, empty) => `<h2>${title} <span class="muted">(${L.length})</span></h2>${L.length ? `<div class="list">${L.map(t => card(t)).join('')}</div>` : `<p class="muted">${empty}</p>`}`;
  panel.innerHTML = `<h1>Guardados</h1><p class="lead">Tus listas viven en este dispositivo. Usa Actividad → Respaldo para pasarlas a otro.</p>
  ${sec('Quiero ir', favs, 'Toca el corazón en una ruta para guardarla aquí.')}
  ${sec('Completados', done, 'Marca rutas como completadas desde su ficha o al terminar la navegación.')}
  ${sec('Mapas offline', offs, 'Descarga el mapa de una ruta para usarlo sin señal en la montaña.')}`;
  if (isDesk()) drawOverview(favs.length ? favs : T, false);
}
/* ================= logros y desafíos: metas que se cumplen saliendo (como las insignias de Strava) ================= */
const nDone = () => Object.values(S.done).reduce((a, x) => a + x.length, 0);
const BADGES = [
  { id: 'salidas', n: 'Salidas', i: 'flag', c: '#d6245f', u: 'salidas', lv: [1, 10, 25], f: () => nDone() },
  { id: 'cumbres', n: 'Cumbres', i: 'mtn', c: '#e8590c', u: 'cerros', lv: [1, 5, 15], f: D => D.filter(isMtn).length },
  { id: 'desnivel', n: 'Desnivel', i: 'trend', c: '#7048e8', u: 'm', lv: [1000, 4000, 8849], f: D => D.reduce((a, t) => a + t.gain * S.done[t.id].length, 0), d: 'El oro es subir lo que mide el Everest' },
  { id: 'km', n: 'Kilómetros', i: 'route', c: '#2f9e44', u: 'km', lv: [25, 100, 500], f: D => D.reduce((a, t) => a + t.km * S.done[t.id].length, 0) },
  { id: 'regiones', n: 'De Arica a Magallanes', i: 'map', c: '#1c7ed6', u: 'regiones', lv: [2, 6, 16], f: D => new Set(D.map(t => t.region)).size },
  { id: 'agua', n: 'Cascadas y lagunas', i: 'drop', c: '#1098ad', u: 'rutas', lv: [1, 5, 12], f: D => D.filter(colById.agua.f).length },
  { id: 'parques', n: 'Parques', i: 'tree', c: '#2b8a3e', u: 'parques', lv: [1, 5, 15], f: D => new Set(D.map(t => PARK_OF[t.id] && PARK_OF[t.id].id).filter(Boolean)).size },
  { id: 'altura', n: 'Altura', i: 'snow', c: '#0c8599', u: 'm', lv: [2000, 3000, 4500], f: D => Math.max(0, ...D.map(t => t.summit || t.maxEle || 0)), d: 'El punto más alto al que has llegado' },
  { id: 'volcanes', n: 'Volcanes', i: 'mtn', c: '#c92a2a', u: 'volcanes', lv: [1, 3, 6], f: D => D.filter(t => tg(t, 'volcán')).length },
  { id: 'estaciones', n: 'Todo el año', i: 'sun', c: '#f08c00', u: 'estaciones', lv: [2, 3, 4], f: () => new Set(Object.values(S.done).flat().map(d => Math.floor((+String(d).slice(5, 7) % 12) / 3))).size, d: 'Sal en verano, otoño, invierno y primavera' }
];
const MEDAL = ['Por desbloquear', 'Bronce', 'Plata', 'Oro'];
const bVals = () => { const D = T.filter(t => isDone(t.id)); return BADGES.map(b => b.f(D)); };
const lvlOf = (b, v) => b.lv.filter(x => v >= x).length;
function badgeHTML(b, v) {
  const l = lvlOf(b, v), next = b.lv[l];
  return `<div class="bdg l${l}" style="--c:${b.c}" title="${esc(b.d || '')}"><span class="bi">${ic(b.i)}</span><b>${b.n}</b><small>${MEDAL[l]}</small>
  <span class="meter"><i style="width:${next ? Math.min(100, v / next * 100) : 100}%"></i></span><small class="muted">${next ? `${nf(Math.floor(v))} de ${nf(next)} ${b.u}` : '¡Nivel máximo!'}</small></div>`;
}
// al marcar una ruta como hecha: si sube algún logro, se celebra
const newBadges = before => { const after = bVals(); return BADGES.map((b, k) => [b, lvlOf(b, before[k]), lvlOf(b, after[k])]).filter(([, a, z]) => z > a); };
function celebrate(before, t) {
  const up = newBadges(before);
  if (!up.length) return false;
  const [b, , l] = up[up.length - 1];
  sheet(`<div class="cele" style="--c:${b.c}"><div class="bdg big l${l}"><span class="bi">${ic(b.i)}</span></div><p class="hk">¡Nuevo logro!</p><h2>${b.n}: ${MEDAL[l]}</h2>
  <p class="muted">${l < 3 ? `Próximo nivel: ${nf(b.lv[l])} ${b.u}.` : 'Llegaste al nivel más alto.'}${up.length > 1 ? ` Y desbloqueaste ${up.length - 1} logro${up.length > 2 ? 's' : ''} más.` : ''}</p>
  <div class="foot" style="justify-content:center"><a class="btn" href="#/actividad" data-act="close">Ver mis logros</a>${t ? `<button class="btn primary" data-act="share2" data-id="${t.id}">${ic('share')}Compartir</button>` : `<button class="btn primary" data-act="close">Seguir</button>`}</div></div>`);
  return true;
}
function vActivity() {
  const done = T.filter(t => isDone(t.id)), cd = CERROS.filter(t => isDone(t.id));
  const km = done.reduce((a, t) => a + t.km * S.done[t.id].length, 0), gain = done.reduce((a, t) => a + t.gain * S.done[t.id].length, 0);
  const pct = Math.round(cd.length / CERROS.length * 100);
  const V = bVals(), got = BADGES.reduce((a, b, k) => a + lvlOf(b, V[k]), 0);
  const ch = COLS.map(c => { const L = colList(c), d = L.filter(t => isDone(t.id)).length; return { c, n: L.length, d }; }).filter(x => x.n >= 3).sort((a, b) => b.d / b.n - a.d / a.n || a.n - b.n);
  const mo = new Set([...Object.values(S.done).flat().map(d => String(d).slice(0, 7)), ...S.acts.map(a => isoD(new Date(a.start)).slice(0, 7))]);
  const ym = today().slice(0, 7), nMes = Object.values(S.done).flat().filter(d => String(d).startsWith(ym)).length, GOAL = 4;
  let streak = 0; for (let d = new Date(), k = 0; k < 120; k++, d.setDate(0)) { const m = isoD(d).slice(0, 7); if (mo.has(m)) streak++; else if (k) break; }
  const mesN = new Date().toLocaleDateString('es-CL', { month: 'long' });
  panel.innerHTML = `<h1>Actividad</h1><p class="lead">Marca como hechas las rutas que completes (o grábalas con Navegar) y ve subiendo de nivel.</p>
  <div class="box goal"><div class="gh"><b>Meta de ${mesN}: ${GOAL} salidas</b><span class="muted small">${streak ? `${streak} ${streak === 1 ? 'mes' : 'meses seguidos'} saliendo` : 'Empieza tu racha'}</span></div>
  <div class="meter"><i style="width:${Math.min(100, nMes / GOAL * 100)}%"></i></div><span class="small ${nMes >= GOAL ? '' : 'muted'}">${nMes >= GOAL ? `¡Cumpliste la meta del mes con ${nMes} salidas!` : `${nMes} de ${GOAL}: una salida por semana y la cumples.`}</span></div>
  ${(ys => ys.n ? `<button class="box gbox yr" data-act="year">${ic('star')}<span><b>Tu ${ym.slice(0, 4)} en Apacheta</b><br><span class="muted small">${nf(ys.n)} ${ys.n === 1 ? 'salida' : 'salidas'}, ${fKm(ys.km)} y ${fM(ys.gain)} de desnivel. Compártelo en tus historias.</span></span>${ic('next')}</button>` : '')(yearStats(ym.slice(0, 4)))}
  <div class="kpis"><div><b>${Object.values(S.done).reduce((a, x) => a + x.length, 0)}</b><small>Salidas completadas</small></div><div><b>${nf(km, 1)}</b><small>Km recorridos</small></div><div><b>${nf(gain)}</b><small>Metros de desnivel</small></div><div><b>${S.acts.length}</b><small>Recorridos grabados</small></div></div>
  <div class="secth"><h2>Logros</h2><span class="muted small">${got} de ${BADGES.length * 3} medallas</span></div>
  <div class="bdgs">${BADGES.map((b, k) => badgeHTML(b, V[k])).join('')}</div>
  <div class="secth"><h2>Desafíos</h2><span class="muted small">Completa una colección</span></div>
  <div class="chl">${ch.map(({ c, n, d }) => `<a class="chr" href="#/coleccion/${c.id}" style="--c:${c.c}"><span class="ci">${ic(c.i)}</span><span class="cb"><b>${c.n}</b><span class="meter"><i style="width:${d / n * 100}%"></i></span><small class="muted">${d} de ${n} rutas${d === n ? ' · ¡Completado!' : ''}</small></span></a>`).join('')}</div>
  <h2>Mis cumbres <span class="muted small">${cd.length} de ${CERROS.length} (${pct}%)</span></h2>
  <div class="peaks">${CERROS.slice().sort((a, b) => (a.summit || 0) - (b.summit || 0)).map(t => `<a class="peak ${isDone(t.id) ? 'done' : ''}" href="#/ruta/${t.id}"><span class="c">${isDone(t.id) ? ic('check') : ''}</span><span>${esc(t.name.replace(/^Cerro /, ''))}<br><span class="muted">${fM(t.summit)}</span></span></a>`).join('')}</div>
  <h2>Recorridos grabados</h2>
  ${S.acts.length ? S.acts.map(a => { const t = byId[a.trail]; return `<div class="row">${trackSvg(a.pts)}<div style="flex:1;min-width:0">${t ? `<a href="#/ruta/${t.id}"><b>${esc(t.name)}</b></a>` : `<b>${esc(a.trail)}</b>`}<br><span class="muted small">${fDate(isoD(new Date(a.start)))}, ${hm(new Date(a.start))} · ${fKm(a.km)} · ${fDur(a.secs / 60)} · +${nf(a.gain)} m</span></div><div class="btnrow"><button class="btn" data-act="actgpx" data-a="${a.id}" aria-label="Exportar GPX">${ic('download')}</button><button class="btn danger" data-act="actdel" data-a="${a.id}" aria-label="Borrar">${ic('trash')}</button></div></div>`; }).join('') : '<p class="muted">Usa Navegar → Grabar en cualquier ruta para registrar tu recorrido.</p>'}
  <h2>Ajustes</h2>
  <div class="box"><label for="pace"><b>Tu ritmo</b> <span class="muted small">(ajusta los tiempos estimados)</span></label>
    <select id="pace" class="f" style="margin-top:8px"><option value="lento" ${S.pace === 'lento' ? 'selected' : ''}>Tranquilo (+25%)</option><option value="normal" ${S.pace === 'normal' ? 'selected' : ''}>Normal</option><option value="rapido" ${S.pace === 'rapido' ? 'selected' : ''}>Rápido (−20%)</option></select>
    <h3>Tema</h3><p class="small muted">Al sol, el modo claro se lee mejor.</p>
    <div class="chips wrap">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([k, n]) => `<button class="chip ${(S.theme || 'auto') === k ? 'on' : ''}" data-act="theme" data-k="${k}">${n}</button>`).join('')}</div>
    <h3>Respaldo</h3><p class="small muted">Exporta tus guardados, reseñas y recorridos para pasarlos del computador al celular o viceversa.</p>
    <div class="btnrow"><button class="btn" data-act="export">${ic('download')}Exportar respaldo</button><label class="btn">${ic('upload')}Importar respaldo<input type="file" id="imp" accept="application/json,.json" hidden></label><button class="btn danger" data-act="wipe">${ic('trash')}Borrar todo</button></div>
  </div>`;
  $('#pace').addEventListener('change', e => { S.pace = e.target.value; save(); toast('Tiempos ajustados a tu ritmo'); });
  $('#imp').addEventListener('change', e => importBackup(e.target.files[0]));
  if (isDesk()) drawOverview(done.length ? done : T, false);
}
function vAbout() {
  panel.innerHTML = `<h1>Acerca de Apacheta</h1>
  <p class="lead">Las apachetas son los montones de piedras que los caminantes andinos levantan para marcar la ruta. Esta app hace lo mismo: te marca el camino. Antes se llamaba Ruta&shy;Stgo.</p>
  <button class="btn primary" data-act="shareapp" style="margin:4px 0 8px">${ic('share')}Recomendar Apacheta</button>
  <p>App gratuita y sin suscripción para salir al aire libre en todo Chile, de Arica a Puerto Williams: cerros, senderos, miradores, parques, running, bici y MTB, con mapa topográfico, perfil de elevación, dificultad, tiempo estimado, alertas de clima a 7 días, eventos deportivos, navegación con GPS, mapas offline y exportación GPX.</p>
  <h2>Gratis de verdad</h2>
  <p class="small">Lo que otras apps de rutas cobran por suscripción, aquí es gratis y sin cuenta:</p>
  <div class="free">${[
    ['offline', 'Mapas sin señal', 'Descarga el mapa de una ruta y úsalo sin cobertura.'],
    ['download', 'GPX', 'Exporta cualquier ruta a tu reloj o GPS.'],
    ['alert', 'Aviso de desvío', 'Vibra y te avisa en voz alta si te sales del camino.'],
    ['shield', 'Avisar a alguien', 'Manda tu plan y hora de regreso por WhatsApp.'],
    ['sun', 'Clima y aire a 7 días', 'Alertas por lluvia, nieve, viento, calor y humo.'],
    ['star', 'Logros y desafíos', 'Medallas, colecciones y meta del mes.'],
  ].map(([i, n, d]) => `<div>${ic(i)}<b>${n}</b><span class="small muted">${d}</span></div>`).join('')}</div>
  <h2>Instalar</h2>
  <div class="box"><ul class="bul">
    <li><b>iPhone:</b> abre la app en Safari → botón <b>Compartir</b> → <b>Agregar a pantalla de inicio</b>.</li>
    <li><b>Computador (Chrome/Edge):</b> ícono de instalar en la barra de direcciones${deferredInstall ? ' o el botón de abajo' : ''}.</li>
  </ul>${deferredInstall ? `<button class="btn primary" data-act="install" style="margin-top:10px">${ic('download')}Instalar en este equipo</button>` : ''}</div>
  <h2>De dónde vienen los datos</h2>
  <div class="box small"><ul class="bul">
    <li>Trazados calculados sobre la red de senderos de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (ODbL) con <a href="https://brouter.de" target="_blank" rel="noopener">BRouter</a>; elevación SRTM.</li>
    <li>Distancias, desniveles y accesos contrastados con <a href="https://www.wikiexplora.com" target="_blank" rel="noopener">Wikiexplora</a> (CC BY-SA) y prensa local. Textos propios de Apacheta.</li>
    <li>Mapas: <a href="https://opentopomap.org" target="_blank" rel="noopener">OpenTopoMap</a>, OpenStreetMap y Esri World Imagery.</li>
    <li>Clima y calidad del aire: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a> (pronóstico de 7 días, se actualiza solo). Las alertas de Apacheta combinan lluvia, nieve, tormentas, viento, calor, frío y PM2,5; son orientativas.</li>
    <li>Fotos: <a href="https://commons.wikimedia.org" target="_blank" rel="noopener">Wikimedia Commons</a> y <a href="https://www.flickr.com" target="_blank" rel="noopener">Flickr</a> (vía <a href="https://openverse.org" target="_blank" rel="noopener">Openverse</a>), con licencias libres; el autor y la licencia aparecen bajo cada foto.</li>
    <li>Eventos: sitios de los organizadores y calendarios públicos de corridas; cada evento enlaza a su fuente.</li>
    <li>Las valoraciones de otras personas se consultan en Google Maps (enlace en cada ruta). Tus propias reseñas quedan solo en tu dispositivo.</li>
    <li>No contiene datos, fotos ni reseñas copiados de AllTrails ni de otras apps comerciales.</li>
  </ul></div>
  <h2>Privacidad</h2>
  <p class="small">Apacheta no tiene cuentas ni servidores propios: tus guardados, reseñas y recorridos quedan en tu dispositivo. Tu ubicación se usa solo en el dispositivo para navegar. <a href="privacidad.html">Política de privacidad</a>.</p>
  <h2>Importante</h2>
  <p class="small">Las rutas son una guía y pueden diferir del terreno. Tarifas y horarios son referenciales. Revisa el clima, avisa tu itinerario, lleva agua, abrigo, linterna y batería extra. En alta montaña, la altura y el clima pueden ser peligrosos.</p>
  <p class="src">Versión de datos ${esc(window.RUTAS_DATA ? window.RUTAS_DATA.version : '')} · ${T.length} rutas · ${PK.length} parques · eventos al ${esc(fDate(EV.updated || today()))}.</p>`;
  if (isDesk()) drawOverview(T, false);
}

/* ================= noticias: eventos deportivos ================= */
const EV = window.RUTAS_EVENTS || { items: [], recurring: [] };
const EVK = { run: 'Running', trail: 'Trail', bike: 'Ciclismo', walk: 'Caminata' };
const EF = { kind: 'all', free: false, family: false };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function nextWeekday(wd) { const d = new Date(); d.setDate(d.getDate() + (wd - d.getDay() + 7) % 7); return isoD(d); }
function evAll() {
  const td = today();
  const rec = (EV.recurring || []).map(r => Object.assign({}, r, { date: nextWeekday(r.weekday), rec: true }));
  return [...(EV.items || []).filter(e => e.date && e.date >= td), ...rec].sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''));
}
const evById = id => [...(EV.items || []), ...(EV.recurring || []).map(r => Object.assign({}, r, { date: nextWeekday(r.weekday), rec: true }))].find(e => e.id === id);
const evOk = e => (EF.kind === 'all' || e.kind === EF.kind) && (!EF.free || e.free) && (!EF.family || e.family);
function evWx(e) {
  if (!e.date || !WXB) return '';
  const day = wxDays().find(x => x.d === e.date); if (!day) return '';
  const c = WXB.by._city.d, [ii, nn] = wmo(c.weather_code[day.i]), aq = WXB.aq && WXB.aq[e.date];
  return `<span class="evwx">${ic(ii)}${Math.round(c.temperature_2m_max[day.i])}° / ${Math.round(c.temperature_2m_min[day.i])}° · ${nn}${aq != null && aq >= 80 ? ' · aire malo' : ''}</span>`;
}
function evCard(e) {
  const dt = new Date(e.date + 'T12:00'), td = today();
  const when = e.date === td ? 'Hoy' : e.rec ? 'Cada domingo' : dt.toLocaleDateString('es-CL', { weekday: 'long' });
  return `<button class="evc" data-ev="${esc(e.id)}">
    <span class="evd"><b>${dt.getDate()}</b><small>${dt.toLocaleDateString('es-CL', { month: 'short' }).replace('.', '')}</small></span>
    <span class="evb"><span class="badges"><span class="tagc">${ic(e.kind === 'bike' ? 'bike' : e.kind === 'walk' ? 'people' : 'run')} ${EVK[e.kind] || 'Evento'}</span>${e.free ? '<span class="pill gfree">Gratis</span>' : ''}${e.family ? `<span class="pill">${ic('people')}Familiar</span>` : ''}${e.status === 'tbc' ? '<span class="pill">Por confirmar</span>' : ''}${e.who ? `<span class="pill">${esc(e.who)}</span>` : ''}</span>
      <b class="evn">${esc(e.name)}</b>
      <span class="muted small">${esc(when)}${e.time ? ' · ' + esc(e.time) : ''} · ${esc(e.comuna)}</span>
      <span class="evdist">${(e.dist || []).map(x => `<span>${esc(x)}</span>`).join('')}</span>
      <span data-evw="${esc(e.id)}">${evWx(e)}</span></span></button>`;
}
function vNews() {
  const all = evAll(), list = all.filter(evOk), tbd = (EV.items || []).filter(e => !e.date && evOk(e));
  const months = new Map();
  list.forEach(e => { const k = e.date.slice(0, 7); if (!months.has(k)) months.set(k, []); months.get(k).push(e); });
  const chip = (k, n) => `<button class="chip ${EF.kind === k ? 'on' : ''}" data-evk="${k}">${n}</button>`;
  panel.innerHTML = `<h1>Eventos deportivos</h1>
  <p class="lead">Corridas, cicletadas y trail abiertos a todo público en la Región Metropolitana: fechas, lugar, distancias, precios e inscripción.</p>
  <div class="chips">${chip('all', 'Todos')}${chip('run', 'Running')}${chip('trail', 'Trail')}${chip('bike', 'Ciclismo')}
    <button class="chip ${EF.free ? 'on' : ''}" data-evf="free">Gratis</button><button class="chip ${EF.family ? 'on' : ''}" data-evf="family">${ic('people')}Familiar</button></div>
  ${list.length ? [...months.entries()].map(([k, es]) => `<h2>${esc(cap(new Date(k + '-15T12:00').toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })))}</h2><div class="evl">${es.map(evCard).join('')}</div>`).join('') : '<div class="empty">No hay eventos con esos filtros.</div>'}
  ${tbd.length ? `<h2>Próximamente · fecha por confirmar</h2><div class="evl">${tbd.map(e => `<button class="evc" data-ev="${esc(e.id)}"><span class="evd"><b>?</b><small>2027</small></span><span class="evb"><b class="evn">${esc(e.name)}</b><span class="muted small">${esc(e.comuna)} · ${esc(e.note || '')}</span></span></button>`).join('')}</div>` : ''}
  <p class="src" style="margin-top:18px">Información recopilada de organizadores y calendarios públicos (${esc(fDate(EV.updated || today()))}). Fechas, precios y cupos pueden cambiar: confirma siempre en el sitio oficial antes de inscribirte. Los eventos pasados se ocultan solos.</p>`;
  if (isDesk()) drawOverview(T, false);
}
function evSheet(id) {
  const e = evById(id); if (!e) return;
  const dt = e.date ? new Date(e.date + 'T12:00') : null;
  const kv = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${e.place}, ${e.comuna}, Chile`);
  sheet(`<div class="badges"><span class="tagc">${EVK[e.kind] || 'Evento'}</span>${e.free ? '<span class="pill gfree">Gratis</span>' : ''}${e.family ? '<span class="pill">Familiar</span>' : ''}${e.status === 'tbc' ? '<span class="pill">Por confirmar</span>' : ''}</div>
    <h2>${esc(e.name)}</h2>
    <dl class="kv">
      ${kv('Fecha', dt ? esc((e.rec ? 'Todos los domingos · próximo: ' : '') + dt.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) : 'Por confirmar')}
      ${kv('Hora', esc(e.time || 'Por confirmar'))}
      ${kv('Lugar', esc(e.place) + (norm(e.place).includes(norm(e.comuna)) ? '' : ' · ' + esc(e.comuna)))}
      ${kv('Distancias', esc((e.dist || []).join(' · ')))}
      ${kv('Valor', esc(e.price))}
      ${kv('Edad', esc(e.age || ''))}
      ${kv('Para', esc(e.who || ''))}
      ${kv('Organiza', esc(e.org || ''))}
    </dl>
    ${evWx(e) ? `<p class="small" style="margin-top:10px">Pronóstico para ese día en Santiago: ${evWx(e)}</p>` : ''}
    <p style="margin-top:12px">${esc(e.desc || '')}</p>
    ${e.note ? `<div class="box small warnbox">${esc(e.note)}</div>` : ''}
    <div class="btnrow" style="margin-top:14px">
      ${e.url ? `<a class="btn primary" href="${esc(e.url)}" target="_blank" rel="noopener">${ic('ticket')}Inscripción / sitio oficial</a>` : ''}
      <a class="btn" href="${maps}" target="_blank" rel="noopener">${ic('pin')}Cómo llegar</a>
      ${e.date ? `<button class="btn" data-act="ics" data-ev="${esc(e.id)}">${ic('cal')}Agregar al calendario</button>` : ''}
      <button class="btn" data-act="evshare" data-ev="${esc(e.id)}">${ic('share')}Compartir</button>
    </div>
    <p class="src" style="margin-top:12px">Fuente: <a href="${esc(e.src)}" target="_blank" rel="noopener">${esc((e.src || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a>. Confirma fecha, hora y valor con la organización.</p>
    <div class="foot"><button class="btn" data-act="close">Cerrar</button></div>`);
}
function icsFor(e) {
  const p = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const d = e.date.replace(/-/g, ''), t = (e.time || '').match(/^(\d{2}):(\d{2})/);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const start = t ? `DTSTART:${d}T${t[1]}${t[2]}00\r\nDURATION:PT3H` : `DTSTART;VALUE=DATE:${d}`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Apacheta//Eventos//ES', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${e.id}-${d}@apacheta`, `DTSTAMP:${stamp}`, start, `SUMMARY:${p(e.name)}`, `LOCATION:${p(e.place + ', ' + e.comuna)}`,
    `DESCRIPTION:${p([e.desc, (e.dist || []).join(' · '), e.price, e.url || e.src].filter(Boolean).join('\n'))}`, e.url ? `URL:${e.url}` : '',
    'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
}

/* ================= hojas (sheets) ================= */
// al abrir, el foco entra en la hoja (anunciada por su título); al cerrar, vuelve al botón que la abrió
let sheetOpener = null;
function sheet(html, onMount) {
  const s = $('#sheet'), opening = s.hidden, was = !opening && s.contains(document.activeElement) ? document.activeElement : null;
  if (opening) sheetOpener = document.activeElement;
  // al redibujar (p. ej. Filtros a cada toque), volver al mismo control: se reconoce por sus atributos data-*
  const key = was ? [...was.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join('') : '';
  s.innerHTML = `<div class="in" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  s.hidden = false; fillIcons(s);
  const h = $('h2', s); if (h) { h.id = 'sheetT'; $('.in', s).setAttribute('aria-labelledby', 'sheetT'); }
  if (opening || was) ((key && $(key, s)) || $('.in', s)).focus({ preventScroll: true });
  if (onMount) onMount(s);
}
// visor de fotos a pantalla completa: foto entera (sin recorte), deslizar para pasar, crédito de cada una; «atrás» en Android lo cierra
function openPhotos(photos, name, i) {
  const d = document.createElement('dialog'); d.id = 'pv'; d.setAttribute('aria-label', `Fotos de ${name}`);
  const go = k => `<button class="pvn pv${k < 0 ? 'p' : 'n'}" aria-label="Foto ${k < 0 ? 'anterior' : 'siguiente'}" onclick="this.parentNode.querySelector('.pvs').scrollBy({left:${k}*innerWidth,behavior:'smooth'})">${ic(k < 0 ? 'back' : 'next')}</button>`;
  d.innerHTML = `<div class="pvs" tabindex="0" autofocus>${photos.map((p, k) => `<figure><img src="${esc(p.u)}" alt="${esc(name)}, foto ${k + 1}" decoding="async" referrerpolicy="no-referrer"><figcaption>${photos.length > 1 ? `${k + 1} de ${photos.length} · ` : ''}<a href="${esc(p.p)}" target="_blank" rel="noopener">Foto: ${esc(p.a)}, ${esc(p.l)}</a></figcaption></figure>`).join('')}</div>
  <button class="pvx" aria-label="Cerrar fotos">${ic('x')}</button>${photos.length > 1 ? go(-1) + go(1) : ''}`;
  fillIcons(d); document.body.append(d); d.showModal();
  const st = $('.pvs', d); st.scrollLeft = i * st.clientWidth;
  history.pushState({ pv: 1 }, '');
  const shut = () => { if (!d.isConnected) return; d.remove(); if (history.state && history.state.pv) history.back(); };
  $('.pvx', d).onclick = shut; d.addEventListener('cancel', e => { e.preventDefault(); shut(); }); d.addEventListener('close', shut);
}
addEventListener('popstate', () => { const d = $('#pv'); if (d) d.remove(); }); // quitarlo abierto no dispara «close», así no retrocede dos veces
function closeSheet() {
  const s = $('#sheet'); s.hidden = true; s.innerHTML = '';
  if (sheetOpener && sheetOpener.isConnected) sheetOpener.focus({ preventScroll: true });
  sheetOpener = null;
}
function filtersSheet() {
  const chipset = (name, obj, val) => Object.entries(obj).map(([k, n]) => `<button class="chip ${val === k ? 'on' : ''}" data-f="${name}" data-v="${k}">${n}</button>`).join('');
  const draw = () => {
    sheet(`<h2>Filtros</h2>
    <div class="sec"><h3>Actividad</h3><div class="wrap">${chipset('act', ACTF, F.act)}</div></div>
    <div class="sec"><h3>Clima (${esc(wxDays()[wxDay] ? dayName(wxDays()[wxDay].d, wxDay) : 'hoy')})</h3><div class="wrap"><button class="chip ${F.ok ? 'on' : ''}" data-fok="1">${ic('shield')}Solo rutas sin alertas</button></div></div>
    <div class="sec"><h3>Dificultad</h3><div class="wrap">${[1, 2, 3, 4].map(d => `<button class="chip ${F.diff.has(d) ? 'on' : ''}" data-fd="${d}"><span class="dot" style="background:var(${DIFF[d].v})"></span>${DIFF[d].n}</button>`).join('')}</div></div>
    <div class="sec"><h3>Distancia total</h3><div class="wrap">${chipset('len', RANGES.len, F.len)}</div></div>
    <div class="sec"><h3>Desnivel</h3><div class="wrap">${chipset('gain', RANGES.gain, F.gain)}</div></div>
    <div class="sec"><h3>Duración</h3><div class="wrap">${chipset('dur', RANGES.dur, F.dur)}</div></div>
    <div class="sec"><h3>Región</h3><div class="wrap">${chipset('reg', Object.fromEntries([['', 'Todo Chile'], ...REGS.map(r => [r, r])]), F.reg)}</div></div>
    ${F.reg ? `<div class="sec"><h3>Zona</h3><div class="wrap">${chipset('zone', Object.fromEntries([['', 'Todas'], ...[...new Set(T.filter(t => t.region === F.reg).map(t => t.zone))].map(z => [z, z])]), F.zone)}</div></div>` : ''}
    <div class="sec"><h3>Características</h3><div class="wrap">${Object.entries(TAGS).map(([k, n]) => `<button class="chip ${F.tags.has(k) ? 'on' : ''}" data-ft="${k}">${n}</button>`).join('')}</div></div>
    <div class="foot"><button class="btn" data-act="clear">Limpiar</button><button class="btn primary" data-act="close">Ver ${filtered().length} rutas</button></div>`, s => {
      s.querySelector('.in').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.act === 'close') return;
        e.stopPropagation();
        if (b.dataset.f) { F[b.dataset.f] = b.dataset.v; if (b.dataset.f === 'reg') F.zone = ''; draw(); }
        else if (b.dataset.fd) { const d = +b.dataset.fd; F.diff.has(d) ? F.diff.delete(d) : F.diff.add(d); draw(); }
        else if (b.dataset.ft) { const k = b.dataset.ft; F.tags.has(k) ? F.tags.delete(k) : F.tags.add(k); draw(); }
        else if (b.dataset.fok) { F.ok = !F.ok; draw(); }
        else if (b.dataset.act === 'clear') { clearFilters(); draw(); }
      });
    });
  };
  draw();
}
function clearFilters() { F.act = 'all'; F.ok = false; F.diff.clear(); F.len = F.gain = F.dur = F.reg = F.zone = ''; F.tags.clear(); F.q = ''; if (F.sort === 'near') F.sort = 'rec'; }
function reviewSheet(id) {
  const t = byId[id]; let r = 0; const cond = new Set();
  const CONDS = ['Seco', 'Barro', 'Nieve', 'Hielo', 'Viento', 'Calor', 'Mucha gente', 'Sendero bloqueado', 'Bien señalizado'];
  sheet(`<h2>Reseña · ${esc(t.name)}</h2>
  <div class="starin" id="sr">${[1, 2, 3, 4, 5].map(i => `<button data-r="${i}" aria-label="${i} estrellas"><span>${ic('star')}</span></button>`).join('')}</div>
  <div class="sec"><h3>Fecha</h3><input type="date" id="rd" value="${today()}" max="${today()}"></div>
  <div class="sec"><h3>Condiciones</h3><div class="wrap">${CONDS.map(c => `<button class="chip" data-c="${c}">${c}</button>`).join('')}</div></div>
  <div class="sec"><h3>Comentario</h3><textarea id="rt" placeholder="¿Cómo estaba el sendero? ¿Algún consejo?"></textarea></div>
  <label class="small" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="rdone" checked style="width:20px;height:20px"> Marcar como completado</label>
  <div class="foot"><button class="btn" data-act="close">Cancelar</button><button class="btn primary" id="rsave">Guardar</button></div>`, s => {
    const paint = () => s.querySelectorAll('#sr button').forEach(b => b.firstElementChild.className = +b.dataset.r <= r ? 'f' : '');
    s.querySelector('#sr').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { r = +b.dataset.r; paint(); } });
    s.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { const c = b.dataset.c; cond.has(c) ? cond.delete(c) : cond.add(c); b.classList.toggle('on'); }));
    s.querySelector('#rsave').addEventListener('click', () => {
      if (!r) { toast('Elige de 1 a 5 estrellas'); return; }
      const d = s.querySelector('#rd').value || today();
      (S.reviews[id] = S.reviews[id] || []).push({ r, d, txt: s.querySelector('#rt').value.trim().slice(0, 2000), c: [...cond], at: Date.now() });
      const before = bVals(), dn = s.querySelector('#rdone').checked;
      if (dn) { (S.done[id] = S.done[id] || []).push(d); }
      save(); closeSheet(); if (view === 'ruta') route(); if (!(dn && celebrate(before, t))) toast('Reseña guardada');
    });
  });
}

/* ================= GPX, offline, respaldo ================= */
const xesc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
function gpx(name, pts, wpts = [], desc = '') {
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Apacheta" xmlns="http://www.topografix.com/GPX/1/1">
<metadata><name>${xesc(name)}</name>${desc ? `<desc>${xesc(desc)}</desc>` : ''}</metadata>
${wpts.map(w => `<wpt lat="${w[0]}" lon="${w[1]}"><name>${xesc(w[2])}</name></wpt>`).join('\n')}
<trk><name>${xesc(name)}</name><trkseg>
${pts.map(p => `<trkpt lat="${p[0]}" lon="${p[1]}">${p[2] != null ? `<ele>${p[2]}</ele>` : ''}${p[3] ? `<time>${new Date(p[3]).toISOString()}</time>` : ''}</trkpt>`).join('\n')}
</trkseg></trk></gpx>`;
}
function download(name, text, type) {
  const blob = new Blob([text], { type }), u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(u); a.remove(); }, 3000);
}
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function trailGpx(t) {
  const end = t.pts[t.pts.length - 1];
  download(`apacheta-${slug(t.name)}.gpx`, gpx(t.name + (t.sub ? ' – ' + t.sub : ''), t.pts, [[t.start[0], t.start[1], 'Inicio'], [end[0], end[1], t.kind === 'cerro' ? 'Cumbre' : 'Destino']],
    t.type === 'out' ? 'Tramo de ida; el regreso es por la misma ruta.' : 'Circuito.'), 'application/gpx+xml');
}
const lon2x = (lo, z) => Math.floor((lo + 180) / 360 * 2 ** z);
const lat2y = (la, z) => Math.floor((1 - Math.log(Math.tan(la * RAD) + 1 / Math.cos(la * RAD)) / Math.PI) / 2 * 2 ** z);
async function offline(t) {
  if (!('caches' in window) || !location.protocol.startsWith('http')) { toast('Los mapas offline funcionan con la app instalada desde internet'); return; }
  const [a, b, c, d] = t.bbox, pa = Math.max(.01, (c - a) * .15), po = Math.max(.01, (d - b) * .15);
  let urls = [];
  const build = zmax => { urls = []; for (let z = 11; z <= zmax; z++) for (let x = lon2x(b - po, z); x <= lon2x(d + po, z); x++) for (let y = lat2y(c + pa, z); y <= lat2y(a - pa, z); y++) urls.push(`https://a.tile.opentopomap.org/${z}/${x}/${y}.png`); };
  build(16); if (urls.length > 700) build(15); if (urls.length > 700) build(14);
  const el = $('#offTxt'), cache = await caches.open('rs-tiles-v1');
  let n = 0, fails = 0;
  const worker = async () => { while (urls.length) { const u = urls.pop(); try { if (!(await cache.match(u, { ignoreVary: true }))) { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await cache.put(u, r); else fails++; } } catch (e) { fails++; } n++; if (el) el.textContent = `Descargando ${n}…`; } };
  const total = urls.length;
  await Promise.all(Array.from({ length: 4 }, worker));
  if (fails > total * .2) { toast('Descarga incompleta: revisa tu conexión'); if (el) el.textContent = 'Reintentar'; return; }
  S.offline[t.id] = { at: Date.now(), n: total }; save();
  if (el) el.textContent = 'Offline listo';
  toast(`Mapa guardado (${total} teselas). Funciona sin señal.`);
}
function exportBackup() { download(`apacheta-respaldo-${today()}.json`, JSON.stringify(Object.assign({ app: 'Apacheta', v: 1 }, S)), 'application/json'); }
function importBackup(file) {
  if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const js = JSON.parse(fr.result);
      if (js.app !== 'Apacheta' && js.app !== 'Rut' + 'aStgo') throw new Error('x');
      for (const k of Object.keys(js.fav || {})) S.fav[k] = true;
      for (const [k, v] of Object.entries(js.done || {})) S.done[k] = [...new Set([...(S.done[k] || []), ...v])];
      for (const [k, v] of Object.entries(js.reviews || {})) { const have = new Set((S.reviews[k] || []).map(x => x.at)); S.reviews[k] = [...(S.reviews[k] || []), ...v.filter(x => !have.has(x.at))]; }
      const ids = new Set(S.acts.map(a => a.id)); S.acts = [...S.acts, ...(js.acts || []).filter(a => !ids.has(a.id))].sort((a, b) => b.start - a.start);
      save(); toast('Respaldo importado'); route();
    } catch (e) { toast('Archivo de respaldo no válido'); }
  };
  fr.readAsText(file);
}

/* ================= eventos ================= */
document.addEventListener('click', async e => {
  const favB = e.target.closest('[data-fav]');
  if (favB) {
    e.preventDefault(); e.stopPropagation();
    const id = favB.dataset.fav; if (S.fav[id]) delete S.fav[id]; else S.fav[id] = true; save();
    toast(S.fav[id] ? 'Guardada en «Quiero ir»' : 'Quitada de guardados');
    if (view === 'guardados') route(); else { favB.classList.toggle('on', !!S.fav[id]); if (favB.classList.contains('act')) favB.innerHTML = ic('heart') + (S.fav[id] ? 'Guardado' : 'Guardar'); }
    return;
  }
  const s = $('#sheet');
  if (!s.hidden && e.target === s) { closeSheet(); if (view === 'explorar') route(); return; }
  const b = e.target.closest('[data-act],[data-actf],[data-diff],[data-tag],[data-layer],[data-wday],[data-ev],[data-evk],[data-evf]');
  if (!b) { if (!$('#layerMenu').hidden && !e.target.closest('#layerMenu,#btnLayers')) $('#layerMenu').hidden = true; return; }
  if (b.dataset.layer) { S.layer = b.dataset.layer; save(); setBase(map, S.layer); setBase(mini, S.layer); $('#layerMenu').hidden = true; return; }
  if (b.dataset.actf) { F.act = b.dataset.actf; return route(); }
  if (b.dataset.wday) { wxDay = +b.dataset.wday; return paintWx(); }
  if (b.dataset.evk) { EF.kind = b.dataset.evk; return route(); }
  if (b.dataset.evf) { EF[b.dataset.evf] = !EF[b.dataset.evf]; return route(); }
  if (b.dataset.ev && !b.dataset.act) { evSheet(b.dataset.ev); return; }
  if (b.dataset.diff) { const d = +b.dataset.diff; F.diff.has(d) ? F.diff.delete(d) : F.diff.add(d); return route(); }
  if (b.dataset.tag) { const k = b.dataset.tag; F.tags.has(k) ? F.tags.delete(k) : F.tags.add(k); return route(); }
  const t = cur;
  switch (b.dataset.act) {
    case 'filters': filtersSheet(); break;
    case 'prefs': prefsSheet(); break;
    case 'pref': {
      const P = S.prefs || (S.prefs = { acts: [], lvl: 2, reg: 'Metropolitana' }), k = b.dataset.k;
      P.acts = P.acts.includes(k) ? P.acts.filter(x => x !== k) : [...P.acts, k]; save();
      if ($('#sheet').hidden) route(); else { b.classList.toggle('on'); b.setAttribute('aria-pressed', P.acts.includes(k)); }
      break;
    }
    case 'plvl': S.prefs.lvl = +b.dataset.l; save(); b.parentNode.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); break;
    case 'clear': clearFilters(); closeSheet(); route(); break;
    case 'close': closeSheet(); if (view === 'explorar' || view === 'mapa') route(); break;
    case 'near': if (F.sort === 'near') { F.sort = 'rec'; route(); } else { const p = await locate(false); if (p) { F.sort = 'near'; route(); } } break;
    case 'back': if (navCount > 1) history.back(); else location.hash = '#/'; break;
    case 'photos': { const o = view === 'parque' ? curPk : cur; openPhotos(o.photos, o.name, +b.dataset.i); break; }
    case 'gpx': trailGpx(t); break;
    case 'offline': offline(t); break;
    case 'review': reviewSheet(t.id); break;
    case 'review2': reviewSheet(b.dataset.id); break;
    case 'share2': shareSheet(byId[b.dataset.id]); break;
    case 'done': { const before = bVals(); (S.done[t.id] = S.done[t.id] || []).push(today()); save(); route(); if (!celebrate(before, t)) toast('¡Bien! Marcada como completada'); break; }
    case 'share': shareSheet(t); break;
    case 'plan': planSheet(t); break;
    case 'theme': S.theme = b.dataset.k; save(); if (window.setTheme) window.setTheme(S.theme); route(); break;
    case 'year': { const y = today().slice(0, 4); shareImg(`Mi ${y} en Apacheta`, 'mi-' + y, () => yearImg(y, yearStats(y)), ''); break; }
    case 'sharelink': {
      const url = shareUrl('r', t.id);
      if (navigator.share) { try { await navigator.share({ title: t.name, text: `${t.name}: ${fKm(t.km)}, +${fM(t.gain)}`, url }); } catch (er) { /* cancelado */ } }
      else { try { await navigator.clipboard.writeText(url); toast('Enlace copiado'); } catch (er) { toast(url); } }
      break;
    }
    case 'shareapp': {
      const url = location.origin + location.pathname, text = 'Apacheta: rutas al aire libre en todo Chile, gratis y sin cuenta. Mapas sin señal, GPX, clima y navegación.';
      if (navigator.share) { try { await navigator.share({ title: 'Apacheta', text, url }); } catch (er) { /* cancelado */ } }
      else { try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Enlace copiado'); } catch (er) { toast(url); } }
      break;
    }
    case 'pkshare': {
      if (!curPk) break;
      const url = shareUrl('parque', curPk.id);
      if (navigator.share) { try { await navigator.share({ title: curPk.name, text: `${curPk.name}: qué hay dentro y sus rutas`, url }); } catch (er) { /* cancelado */ } }
      else { try { await navigator.clipboard.writeText(url); toast('Enlace copiado'); } catch (er) { toast(url); } }
      break;
    }
    case 'navrec': navRec(); break;
    case 'navstop': navFinish(); break;
    case 'navcenter': if (NAV) NAV.follow = true; if (userPos) map.setView(userPos, Math.max(map.getZoom(), 15)); else locate(true); break;
    case 'navexit':
      if (NAV && NAV.rec) sheet(`<h2>¿Terminar la actividad?</h2><p class="muted">Se guardará lo que grabaste hasta ahora.</p><div class="foot"><button class="btn" data-act="close">Seguir grabando</button><button class="btn primary" data-act="navstop2">Terminar y guardar</button></div>`);
      else { stopNavUI(); location.hash = '#/ruta/' + cur.id; }
      break;
    case 'navstop2': closeSheet(); navFinish(); break;
    case 'actgpx': { const a = S.acts.find(x => x.id === b.dataset.a); if (a) { const tr = byId[a.trail]; download(`apacheta-${slug(tr ? tr.name : 'recorrido')}-${new Date(a.start).toISOString().slice(0, 10)}.gpx`, gpx((tr ? tr.name : 'Recorrido') + ' (grabado)', a.pts), 'application/gpx+xml'); } break; }
    case 'actdel': sheet(`<h2>¿Borrar este recorrido?</h2><p class="muted">No se puede deshacer.</p><div class="foot"><button class="btn" data-act="close">Cancelar</button><button class="btn danger" data-act="actdel2" data-a="${b.dataset.a}">Borrar</button></div>`); break;
    case 'actdel2': S.acts = S.acts.filter(x => x.id !== b.dataset.a); save(); closeSheet(); route(); break;
    case 'export': exportBackup(); break;
    case 'wipe': sheet(`<h2>¿Borrar todos tus datos?</h2><p class="muted">Se eliminan guardados, reseñas, completados y recorridos de este dispositivo. Exporta un respaldo antes si los quieres conservar.</p><div class="foot"><button class="btn" data-act="close">Cancelar</button><button class="btn danger" data-act="wipe2">Borrar todo</button></div>`); break;
    case 'wipe2': S = defState(); save(); closeSheet(); toast('Datos borrados'); route(); break;
    case 'hidehint': S.hideHint = true; save(); route(); break;
    case 'mcclose': $('#mapCard').hidden = true; sel.clearLayers(); break;
    case 'okday': F.ok = !F.ok; route(); break;
    case 'wxnow': {
      b.classList.add('spin');
      loadWx(true).then(() => { paintWx(); toast('Clima actualizado'); }, () => { paintWx(); toast(navigator.onLine === false ? 'Sin conexión: se actualizará al volver la señal' : 'No se pudo actualizar el clima, reintentando pronto'); });
      break;
    }
    case 'ics': { const ev = evById(b.dataset.ev); if (ev) download(`${slug(ev.name)}.ics`, icsFor(ev), 'text/calendar'); break; }
    case 'evshare': {
      const ev = evById(b.dataset.ev); if (!ev) break;
      const txt = `${ev.name} · ${fDate(ev.date)}${ev.time ? ' ' + ev.time : ''} · ${ev.place}, ${ev.comuna}`, url = ev.url || ev.src;
      if (navigator.share) { try { await navigator.share({ title: ev.name, text: txt, url }); } catch (er) { /* cancelado */ } }
      else { try { await navigator.clipboard.writeText(txt + ' ' + url); toast('Copiado'); } catch (er) { toast(url); } }
      break;
    }
    case 'install': if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; const h = $('#insthint'); if (h) h.innerHTML = ''; } break;
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else $('#layerMenu').hidden = true; } });
$('#btnLayers').innerHTML = ic('layers');
$('#btnLocate').innerHTML = ic('locate');
$('#btnLayers').addEventListener('click', layerMenu);
$('#btnLocate').addEventListener('click', () => locate(true));
let lastDesk = isDesk();
addEventListener('resize', () => { if (isDesk() !== lastDesk) { lastDesk = isDesk(); route(); } });
let deferredInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; const h = $('#insthint'); if (h) h.innerHTML = installHint(); });

/* ================= inicio ================= */
fillIcons();
if (!T.length) { panel.innerHTML = '<p>No se pudieron cargar las rutas.</p>'; return; }
addEventListener('hashchange', route);
ensureMap();
route();
// Clima siempre al día: se revisa cada minuto mientras la app está abierta.
// - Si el pronóstico tiene más de 30 min (o es de otro día), se descarga de nuevo.
// - A medianoche "Hoy" pasa al día siguiente y todas las alertas se recalculan.
// - Al volver a la app, al recuperar la señal o al reabrirla, se revisa de inmediato.
// Con la app cerrada no corre nada: al abrirla se actualiza lo primero.
function wxTick() {
  if (document.visibilityState === 'hidden') return;
  if (!wxFresh() && navigator.onLine !== false) loadWx().then(paintWx, paintWx);
  if (wxPaintKey && !wxPaintKey.startsWith(today() + '|')) paintWx();
  else { const cw = document.getElementById('citywx'); if (cw && !cw.contains(document.activeElement)) { cw.innerHTML = cityWx(); fillIcons(cw); } } // refresca el "hace X min"
}
if (WXB) paintWx();
loadWx().then(paintWx, paintWx);
document.addEventListener('visibilitychange', wxTick);
addEventListener('focus', wxTick);
addEventListener('pageshow', wxTick);
addEventListener('online', () => { wxFailAt = 0; wxTick(); });
setInterval(wxTick, 60e3);
// Versiones nuevas: cada publicación cambia sw.js, el teléfono lo detecta al abrir o volver a
// la app (y cada 30 min) y se recarga solo con la versión nueva. Nunca durante una navegación
// GPS ni con una ventana abierta: en ese caso espera a que cambies de pantalla.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  let ctl = navigator.serviceWorker.controller, reloading = false, pending = false;
  const doReload = () => { if (reloading) return; reloading = true; location.reload(); };
  const safe = () => view !== 'nav' && $('#sheet').hidden;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const check = () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); };
    document.addEventListener('visibilitychange', check);
    addEventListener('online', check);
    setInterval(check, 30 * 60e3);
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!ctl) { ctl = navigator.serviceWorker.controller; return; } // primera instalación: nada que recargar
    if (safe()) doReload(); else { pending = true; toast('Hay una versión nueva de Apacheta: se aplicará al terminar'); }
  });
  addEventListener('hashchange', () => { if (pending && safe()) doReload(); });
}
})();

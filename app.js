/* SHINE portfolio — content comes from content/works.json and content/site.json,
   which are edited in Pages CMS. Nothing here needs changing to add a work. */
{
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);

/* categories: keep in step with .pages.yml */
const CATS = [
  ['02', '廣告專案設計', 'Advertising Projects'],
  ['03', '品牌識別設計', 'Brand Identity'],
  ['04', '社群與網頁設計', 'Social Media & Web Design'],
  ['05', '字體設計與影像敘事', 'Typography & Visual Narrative'],
  ['06', '包裝與周邊設計', 'Packaging & Brand Collateral'],
  ['07', '刊物編排設計', 'Editorial Design']
];
const catOf = id => CATS.find(c => c[0] === id) || [id || '', '', ''];

/* paths saved by the CMS may start with "/"; the site can live in a sub-folder, so make them relative */
function src(p) {
  p = String(p || '').trim();
  if (/^https:\/\//.test(p)) return p;
  return p.replace(/^\/+/, '').replace(/\.\.\//g, '');
}
const slugify = (w, i) => {
  const s = String(w.slug || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  return s || 'work-' + (i + 1);
};
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

/* ---------- noise for the hero rock ---------- */
function hash(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= .5; } return s; }
/* ---------- hero from an image: dark pixels become big dots ---------- */
function loadImg(url) {
  return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
}
function imageField(img) {
  const iw = 420, ih = Math.round(img.naturalHeight / img.naturalWidth * iw);
  const c = document.createElement('canvas'); c.width = iw; c.height = ih;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, iw, ih); x.drawImage(img, 0, 0, iw, ih);
  let px; try { px = x.getImageData(0, 0, iw, ih).data; } catch (e) { return null; }
  return (u, v, W, H) => {
    const sc = Math.min(W / iw, H / ih), dw = iw * sc, dh = ih * sc;
    const fx = (u * W - (W - dw) / 2) / dw, fy = (v * H - (H - dh) / 2) / dh;
    if (fx < 0 || fy < 0 || fx >= 1 || fy >= 1) return 0;
    const i = ((fy * ih | 0) * iw + (fx * iw | 0)) * 4;
    return 1 - (px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11) / 255;
  };
}
function rockField(u, v) {
  const blob = (cx, cy, rad, seed, tone) => {
    const dx = u - cx, dy = (v - cy) * 1.15, dist = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    const edge = rad * (1 + .55 * (fbm(Math.cos(ang) * 1.4 + seed, Math.sin(ang) * 1.4 + seed) - .5));
    if (dist > edge) return 0;
    const inside = clamp((edge - dist) / (rad * .12), 0, 1);
    const tex = fbm(u * 7 + seed, v * 7 + seed);
    const crack = Math.abs(fbm(u * 3.2 + seed * 2, v * 3.2) - .5) < .025 ? .35 : 0;
    const light = clamp(.35 + (dx + dy) * 1.1, 0, 1);
    return inside * tone * clamp(.15 + tex * .9 + light * .5 + crack, 0, 1);
  };
  return Math.max(blob(.56, .5, .36, 3, 1), blob(.2, .78, .17, 11, .45), blob(.86, .86, .1, 19, .3));
}

/* ---------- hero halftone that the cursor pushes ---------- */
function Halftone(box, canvas, field) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dots = [], mx = -1e4, my = -1e4, raf = 0;
  function build() {
    const dpr = Math.min(devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect();
    if (!r.width) return;
    W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = W < 560 ? 7 : 9; dots = [];
    for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) {
      const d = field(x / W, y / H, W, H);
      if (d > .05) dots.push({ x, y, r: Math.sqrt(d) * g * .58, ox: 0, oy: 0, s: 1 });
    }
    draw();
  }
  function draw() {
    raf = 0; ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a0a0a'; ctx.beginPath();
    let moving = false; const R = Math.min(130, W * .22);
    for (const p of dots) {
      let tx = 0, ty = 0, ts = 1;
      const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy);
      if (!RM && d < R) { const k = 1 - d / R, f = k * k * 46; tx = dx / (d || 1) * f; ty = dy / (d || 1) * f; ts = 1 + k * 1.1; }
      p.ox += (tx - p.ox) * .14; p.oy += (ty - p.oy) * .14; p.s += (ts - p.s) * .14;
      if (Math.abs(tx - p.ox) > .15 || Math.abs(ty - p.oy) > .15 || Math.abs(ts - p.s) > .01) moving = true;
      const rr = p.r * p.s, x = p.x + p.ox, y = p.y + p.oy;
      ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, 6.2832);
    }
    ctx.fill();
    if (moving) raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  box.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; kick(); });
  box.addEventListener('pointerleave', () => { mx = my = -1e4; kick(); });
  const ro = new ResizeObserver(build); ro.observe(canvas);
  build();
  return {
    build,
    points(n) {
      const r = canvas.getBoundingClientRect(), out = [];
      for (let i = 0; i < n && dots.length; i++) { const p = dots[(Math.random() * dots.length) | 0]; out.push([r.left + p.x, r.top + p.y, p.r]); }
      return out;
    }
  };
}

/* ---------- work cards: the cover is turned into halftone automatically ---------- */
function halftoneFrom(img, dst, gap) {
  const w = 600, h = 450, c = dst.getContext('2d');
  dst.width = w; dst.height = h;
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
  const t = tmp.getContext('2d');
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s;
  t.fillStyle = '#fff'; t.fillRect(0, 0, w, h);
  t.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
  let d;
  try { d = t.getImageData(0, 0, w, h).data; } catch (e) { dst.remove(); return; }
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#0a0a0a'; c.beginPath();
  for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) {
    const i = ((y | 0) * w + (x | 0)) * 4, lum = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255;
    const r = Math.sqrt(1 - lum) * gap * .62;
    if (r > .4) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832); }
  }
  c.fill();
}
function card(w) {
  const a = el('a', 'card'); a.href = '#w-' + w._slug;
  const im = el('div', 'im');
  const img = new Image(); img.className = 'art'; img.alt = w.title || ''; img.loading = 'lazy'; img.decoding = 'async';
  const ht = el('canvas', 'ht'); ht.setAttribute('aria-hidden', 'true');
  img.addEventListener('load', () => halftoneFrom(img, ht, 8), { once: true });
  img.addEventListener('error', () => ht.remove(), { once: true });
  img.src = src(w.cover || (w.images || [])[0]);
  im.append(img, ht);
  const cap = el('div', 'cap');
  cap.append(el('span', 'n', w.category || ''), el('b', null, w.title || ''), el('span', null, catOf(w.category)[1]));
  a.append(im, cap);
  return a;
}

/* ---------- checker page change ---------- */
const wipe = $('#wipe');
let wipeMax = 0;
function buildWipe() {
  const s = Math.max(56, Math.ceil(Math.max(innerWidth, innerHeight) / 14));
  const c = Math.ceil(innerWidth / s), r = Math.ceil(innerHeight / s);
  wipe.style.gridTemplateColumns = `repeat(${c},${s}px)`; wipe.style.gridAutoRows = s + 'px';
  let h = '';
  for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) h += `<i style="--d:${(x + y) * 20}ms;background:#0a0a0a"></i>`;
  wipe.innerHTML = h; wipeMax = (c + r) * 20 + 260;
}

/* ---------- data ---------- */
let WORKS = [], SITE = {}, filter = null;

function renderSite() {
  $$('[data-site]').forEach(e => { const v = SITE[e.dataset.site]; if (v) e.textContent = v; });
  document.title = (SITE.name || 'SHINE').toUpperCase() + ' ｜ 張邵瑄 作品集';
  const photo = $('#photo');
  if (SITE.photo) photo.src = src(SITE.photo); else photo.remove();
  $('#aboutText').textContent = SITE.about || '';
  $('#edu').textContent = SITE.education ? '學歷：' + SITE.education : '';
  $('#skills').replaceChildren(...(SITE.skills || []).map(s => el('li', null, s)));
  $('#exp').replaceChildren(...(SITE.experience || []).map(x => {
    const li = el('li'); li.append(el('span', 'y', x.years || ''));
    const b = el('b', null, [x.org, x.title].filter(Boolean).join('｜')); li.append(b);
    if (x.desc) li.append(el('p', null, x.desc));
    return li;
  }));
  const mail = $('#mail');
  if (SITE.email) { mail.textContent = SITE.email; mail.href = 'mailto:' + SITE.email; } else mail.remove();
  $('#phone').textContent = SITE.phone ? '電話：' + SITE.phone : '';
  $('#year').textContent = '© ' + new Date().getFullYear();
  $('#workCount').dataset.count = WORKS.length;
  $('#catCount').dataset.count = CATS.filter(c => WORKS.some(w => w.category === c[0])).length;
}

function renderLists() {
  $('#fields').replaceChildren(...CATS.map(c => {
    const li = el('li'), a = el('a'); a.href = '#works'; a.style.textDecoration = 'none'; a.style.display = 'contents';
    a.addEventListener('click', () => { filter = c[0]; renderWorks(); });
    a.append(el('span', 'n', c[0]), el('span', 'zh', c[1]), el('span', 'en', c[2]));
    li.append(a); return li;
  }));
  const feat = WORKS.filter(w => w.featured);
  $('#featured').replaceChildren(...(feat.length ? feat : WORKS).slice(0, 6).map(card));
  const chip = (id, label) => { const b = el('button', null, label); b.type = 'button'; b.dataset.c = id ?? ''; b.addEventListener('click', () => { filter = id; renderWorks(); }); return b; };
  $('#chips').replaceChildren(chip(null, '全部'), ...CATS.map(c => chip(c[0], c[0] + ' ' + c[1])));
  $('#rl').replaceChildren(...CATS.map(c => { const b = chip(c[0], c[0]); b.title = c[1]; return b; }));
  renderWorks();
}
function renderWorks() {
  const g = $('#allWorks');
  g.classList.add('fade');
  setTimeout(() => {
    g.replaceChildren(...WORKS.filter(w => !filter || w.category === filter).map(card));
    requestAnimationFrame(() => g.classList.remove('fade'));
    $$('#chips button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.c || null) === filter)));
    $$('#rl button').forEach(b => b.classList.toggle('on', b.dataset.c === filter));
    updateRuler();
  }, RM ? 0 : 280);
}
function renderDetail(slug) {
  const i = WORKS.findIndex(w => w._slug === slug), box = $('#detail');
  if (i < 0) return false;
  const w = WORKS[i], c = catOf(w.category);
  const back = el('a', 'back', '← 全部作品'); back.href = '#works';
  const head = el('div', 'dhead');
  head.append(el('p', 'num', c[0] + ' ' + c[2]), el('h1', null, w.title || ''));
  const meta = el('dl', 'meta');
  [['分類', c[1]], ['客戶', w.client], ['年份', w.year], ['負責', w.role]].forEach(([k, v]) => { if (v) meta.append(el('dt', null, k), el('dd', null, v)); });
  const text = el('div', 'body');
  if (w.summary) text.append(el('p', null, w.summary));
  String(w.body || '').split(/\n\s*\n/).filter(s => s.trim()).forEach(t => text.append(el('p', null, t.trim())));
  const body = el('div', 'dgrid'); body.append(text, meta);
  const gal = el('div', 'gallery');
  const list = (w.images && w.images.length ? w.images : [w.cover]).filter(Boolean);
  list.forEach((p, k) => { const im = new Image(); im.src = src(p); im.alt = (w.title || '') + ' ' + (k + 1); im.loading = k ? 'lazy' : 'eager'; im.decoding = 'async'; gal.append(im); });
  const pager = el('div', 'pager');
  const link = (j, lab) => { const x = WORKS[(j + WORKS.length) % WORKS.length], a = el('a'); a.href = '#w-' + x._slug; a.append(el('small', null, lab), el('span', null, x.title)); return a; };
  if (WORKS.length > 1) pager.append(link(i - 1, '上一件'), link(i + 1, '下一件'));
  box.replaceChildren(back, head, body, gal, pager);
  return true;
}

/* ---------- views ---------- */
let current = null, busy = false, hero = null;
function viewOf(h) {
  if (/^w-[a-z0-9-]+$/.test(h)) return h;
  return ['home', 'works', 'about', 'contact'].includes(h) ? h : 'home';
}
function show(v) {
  let section = v;
  if (v.startsWith('w-')) { if (renderDetail(v.slice(2))) section = 'work'; else { v = 'works'; section = 'works'; } }
  $$('[data-view]').forEach(s => s.classList.toggle('show', s.dataset.view === section));
  $$('nav a').forEach(a => { if (a.dataset.to === section || (section === 'work' && a.dataset.to === 'works')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  current = v; scrollTo(0, 0);
  if (section === 'home' && hero) hero.build();
  observeReveals(); updateRuler();
}
async function go(v) {
  v = viewOf(v);
  if (v === current || busy) return;
  if (RM || current === null) { show(v); return; }
  busy = true;
  wipe.classList.add('on'); await sleep(wipeMax);
  show(v); await sleep(80);
  wipe.classList.remove('on'); await sleep(wipeMax);
  busy = false;
  const want = viewOf(location.hash.slice(1));
  if (want !== current) go(want);
}
addEventListener('hashchange', () => go(location.hash.slice(1)));

/* ---------- reveals, rolls, counters ---------- */
$$('.roll').forEach(a => {
  const t = a.textContent; a.setAttribute('aria-label', t); a.textContent = '';
  [...t].forEach((ch, i) => {
    const s = el('span', 'ch'); s.style.setProperty('--i', i); s.setAttribute('aria-hidden', 'true');
    const c = ch === ' ' ? '\u00a0' : ch; s.append(el('i', null, c), el('i', null, c)); a.append(s);
  });
});
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const t = e.target; io.unobserve(t);
  if (t.classList.contains('rv')) t.classList.add('in');
  if (t.dataset.count) {
    const n = +t.dataset.count, t0 = performance.now();
    const step = now => { const k = clamp((now - t0) / 1200, 0, 1); t.textContent = Math.round(easeOut(k) * n); if (k < 1) requestAnimationFrame(step); };
    if (RM) t.textContent = n; else requestAnimationFrame(step);
  }
}), { threshold: .35 });
function observeReveals() { $$('[data-view].show .rv:not(.in), [data-view].show [data-count]').forEach(e => io.observe(e)); }

function updateRuler() {
  if (current !== 'works') return;
  const g = $('#allWorks').getBoundingClientRect(), track = $('.ticks').getBoundingClientRect();
  const k = clamp((innerHeight * .6 - g.top) / Math.max(1, g.height), 0, 1);
  $('#ptr').style.left = (track.left - $('.ruler .wrap').getBoundingClientRect().left + k * track.width) + 'px';
}
addEventListener('scroll', updateRuler, { passive: true });

/* ---------- intro: squares gather into the name, then fly into the hero ---------- */
let seen = false;
try { seen = sessionStorage.getItem('shine-intro') === '1'; } catch (e) {}
async function intro() {
  const cv = $('#intro'), pic = $('#heroPic');
  if (RM || seen || current !== 'home') { cv.remove(); pic.classList.remove('wait'); return; }
  try { sessionStorage.setItem('shine-intro', '1'); } catch (e) {}
  const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), ctx = cv.getContext('2d');
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const o = off.getContext('2d'), word = String(SITE.name || 'SHINE').toUpperCase(), fs = Math.min(W * 1.2 / Math.max(5, word.length), H * .42);
  o.font = `600 ${fs}px Archivo, sans-serif`; try { o.fontStretch = 'expanded'; } catch (e) {}
  o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(word, W / 2, H / 2 - fs * .05);
  const step = Math.max(6, Math.round(fs / 24)), data = o.getImageData(0, 0, W, H).data, pts = [];
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
  const ends = hero.points(pts.length);
  const parts = pts.map(([x, y], i) => {
    const e = ends[i] || [W / 2, H / 2, 2];
    return { sx: Math.random() * W, sy: Math.random() * H, tx: x, ty: y, ex: e[0], ey: e[1], er: e[2], d: Math.random() * .4, g: hash(i, 9) < .18 ? '#8a8a8a' : '#0a0a0a' };
  });
  const sz = step * .82, A = 1500, B = 700, C = 900, T = A + B + C;
  const t0 = performance.now(); let skip = false;
  const end = () => { skip = true; };
  cv.addEventListener('click', end); addEventListener('keydown', end, { once: true });
  const caption = String(SITE.caption || '').toUpperCase();
  await new Promise(res => {
    const frame = now => {
      const t = skip ? T : now - t0;
      ctx.clearRect(0, 0, W, H);
      const bg = t < A + B + 200 ? 1 : 1 - clamp((t - A - B - 200) / (C - 200), 0, 1);
      ctx.fillStyle = `rgba(255,255,255,${bg})`; ctx.fillRect(0, 0, W, H);
      if (caption && t > A * .55 && t < A + B + 300) {
        ctx.globalAlpha = clamp((t - A * .55) / 400, 0, 1) * (1 - clamp((t - A - B) / 300, 0, 1));
        ctx.fillStyle = '#0a0a0a'; ctx.font = `500 ${Math.max(12, fs * .07)}px Archivo, sans-serif`; ctx.textAlign = 'center';
        try { ctx.letterSpacing = '0.32em'; } catch (e) {}
        ctx.fillText(caption, W / 2, H / 2 + fs * .62); ctx.globalAlpha = 1;
      }
      for (const p of parts) {
        let x, y, r, round;
        if (t < A) { const k = easeOut(clamp((t / A - p.d) / (1 - p.d), 0, 1)); x = p.sx + (p.tx - p.sx) * k; y = p.sy + (p.ty - p.sy) * k; r = sz / 2; round = 0; }
        else if (t < A + B) { x = p.tx; y = p.ty; r = sz / 2; round = clamp((t - A) / B, 0, 1); }
        else { const k = ease(clamp((t - A - B) / C, 0, 1)); x = p.tx + (p.ex - p.tx) * k; y = p.ty + (p.ey - p.ty) * k; r = sz / 2 + (p.er - sz / 2) * k; round = 1; }
        ctx.fillStyle = p.g;
        if (round < .5) ctx.fillRect(x - r, y - r, r * 2, r * 2);
        else { ctx.beginPath(); ctx.arc(x, y, Math.max(.3, r * (round < 1 ? .8 + round * .2 : 1)), 0, 6.2832); ctx.fill(); }
      }
      if (t > A + B + C * .55) pic.classList.remove('wait');
      if (t >= T) res(); else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  pic.classList.remove('wait'); cv.remove();
}

/* ---------- boot ---------- */
async function load(path) { const r = await fetch(path, { cache: 'no-cache' }); if (!r.ok) throw new Error(path + ' ' + r.status); return r.json(); }
async function boot() {
  buildWipe(); addEventListener('resize', buildWipe);
  try {
    const [w, s] = await Promise.all([load('content/works.json'), load('content/site.json')]);
    SITE = s || {};
    WORKS = (w && Array.isArray(w.works) ? w.works : []).filter(x => x && (x.cover || (x.images || []).length));
    WORKS = WORKS.map((x, i) => [x, i]).sort((a, b) => {
      const oa = Number.isFinite(+a[0].order) && a[0].order !== '' && a[0].order != null ? +a[0].order : 1e9 + a[1];
      const ob = Number.isFinite(+b[0].order) && b[0].order !== '' && b[0].order != null ? +b[0].order : 1e9 + b[1];
      return oa - ob || a[1] - b[1];
    }).map(p => p[0]);
    const used = new Set();
    WORKS.forEach((x, i) => { let s2 = slugify(x, i); while (used.has(s2)) s2 += '-' + (i + 1); used.add(s2); x._slug = s2; });
  } catch (e) {
    const m = el('p', 'err', '作品資料讀取失敗，請稍後重新整理。'); $('#featured').replaceChildren(m);
  }
  renderSite(); renderLists();
  show(viewOf(location.hash.slice(1)));
  const coverImg = SITE.cover ? await Promise.race([loadImg(src(SITE.cover)), sleep(3000).then(() => null)]) : null;
  hero = Halftone($('#heroPic'), $('#hero'), (coverImg && imageField(coverImg)) || rockField);
  await Promise.race([Promise.all([document.fonts.load('600 100px Archivo')]), sleep(1500)]).catch(() => {});
  await intro();
}
boot();
}

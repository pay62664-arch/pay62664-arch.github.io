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

/* categories come from site.json; these are used only if that list is missing */
const DEFAULT_CATS = [
  ['02', '廣告專案設計', 'Advertising Projects'],
  ['03', '品牌識別設計', 'Brand Identity'],
  ['04', '社群與網頁設計', 'Social Media & Web Design'],
  ['05', '字體設計與影像敘事', 'Typography & Visual Narrative'],
  ['06', '包裝與周邊設計', 'Packaging & Brand Collateral'],
  ['07', '刊物編排設計', 'Editorial Design']
].map(([num, zh, en]) => ({ num, zh, en, image: 'uploads/units/' + num + '.jpg' }));
let CATS = DEFAULT_CATS;
const catOf = id => CATS.find(c => c.num === id);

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
function img(path, alt, eager) { const i = new Image(); i.src = src(path); i.alt = alt || ''; i.decoding = 'async'; if (!eager) i.loading = 'lazy'; return i; }
const jt = (tag, text) => el(tag, 'jt', text);

/* ---------- text motion ---------- */
/* split a heading into characters that rise one after another */
function splitRise(node) {
  const text = node.textContent; node.setAttribute('aria-label', text); node.textContent = '';
  let i = 0;
  for (const ch of text) {
    if (ch === ' ') { node.append(' '); continue; }
    const c = el('span', 'c'), inner = el('i', null, ch);
    c.setAttribute('aria-hidden', 'true'); inner.style.setProperty('--i', i++); c.append(inner); node.append(c);
  }
  node.classList.add('rv');
}
/* letters run through random glyphs before settling; Chinese characters and spaces stay put */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>';
function scramble(node, text, dur) {
  text = text == null ? node.textContent : text;
  if (RM) { node.textContent = text; return; }
  const chars = [...text], len = chars.length, t0 = performance.now(); dur = dur || 520 + len * 18;
  cancelAnimationFrame(node._sc);
  const step = now => {
    const k = clamp((now - t0) / dur, 0, 1), done = Math.floor(easeOut(k) * len);
    node.textContent = chars.map((ch, i) => i < done || /[\s\/\u2E80-\uFFEF]/.test(ch) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join('');
    if (k < 1) node._sc = requestAnimationFrame(step); else node.textContent = text;
  };
  node._sc = requestAnimationFrame(step);
}
/* paragraphs that fill in, character by character, as they scroll through the screen */
let FILLS = [];
function splitFill(node) {
  const text = node.textContent; node.textContent = '';
  const spans = [...text].map(ch => { const f = el('span', 'f', ch); node.append(f); return f; });
  FILLS = FILLS.filter(f => f.node !== node).concat({ node, spans, n: -1 });
}
function updateFills() {
  const vh = innerHeight;
  for (const f of FILLS) {
    if (!f.node.offsetParent) continue;
    const r = f.node.getBoundingClientRect();
    const k = RM ? 1 : clamp((vh * .82 - r.top) / (r.height + vh * .3), 0, 1);
    const n = Math.round(k * f.spans.length);
    if (n === f.n) continue;
    f.spans.forEach((sp, i) => sp.classList.toggle('on', i < n)); f.n = n;
  }
}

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
let WORKS = [], SITE = {};
const worksIn = num => WORKS.filter(w => w.category === num);

function renderSite() {
  $$('[data-site]').forEach(e => { const v = SITE[e.dataset.site]; if (v) e.textContent = v; });
  document.title = (SITE.name || 'SHINE').toUpperCase() + ' ｜ 張邵瑄 作品集';
  const photo = $('#photo');
  if (SITE.photo) photo.src = src(SITE.photo); else photo.remove();
  $('#homeAbout').textContent = SITE.about || '';
  $('#homeAbout').classList.add('jt'); splitFill($('#homeAbout'));
  $('#aboutText').textContent = SITE.about || '';
  $('#aboutText').classList.add('jt'); splitFill($('#aboutText'));
  $('#edu').textContent = SITE.education || '';
  const groups = Array.isArray(SITE.skillGroups) && SITE.skillGroups.length ? SITE.skillGroups
    : [{ name: '', items: SITE.skills || [] }];
  $('#skills').replaceChildren(...groups.map(g => {
    const d = el('div'), ul = el('ul');
    (g.items || []).forEach(s => ul.append(el('li', null, s)));
    d.append(el('b', null, g.name || ''), ul); return d;
  }));
  $('#exp').replaceChildren(...(SITE.experience || []).map(x => {
    const li = el('li'); li.append(el('span', 'y', x.years || ''));
    li.append(el('b', null, [x.org, x.title].filter(Boolean).join('｜')));
    if (x.desc) { const p = jt('p', x.desc); li.append(p); }
    return li;
  }));
  const mail = $('#mail');
  if (SITE.email) { mail.textContent = SITE.email; mail.href = 'mailto:' + SITE.email; } else mail.remove();
  $('#phone').textContent = SITE.phone || '';
  $('#year').textContent = '© ' + new Date().getFullYear();
}

/* the seven section pages: 01 is About, the rest open a category */
function unitCard(href, image, num, en, zh, k) {
  const a = el('a', 'u'); a.href = href; a.style.setProperty('--k', k);
  const im = el('div', 'im'); im.append(img(image, num + ' ' + zh));
  const t = el('div', 't'); t.append(el('b', null, en), el('span', 'zh', zh), el('span', 'go', '→'));
  t.lastChild.setAttribute('aria-hidden', 'true');
  const b = t.firstChild; a.setAttribute('aria-label', num + ' ' + en + ' ' + zh);
  a.addEventListener('mouseenter', () => scramble(b, en)); a.addEventListener('focus', () => scramble(b, en));
  a.append(im, t); return a;
}
function renderUnits() {
  const cards = [unitCard('#about', SITE.aboutCard || 'uploads/units/01.jpg', '01', 'About Me', '個人簡介', 0)];
  CATS.forEach((c, i) => cards.push(unitCard('#c-' + c.num, c.image, c.num, c.en, c.zh, i + 1)));
  $('#units').replaceChildren(...cards);
  const words = CATS.map(c => c.en).filter(Boolean), mt = $('#marq');
  mt.replaceChildren(...[0, 1].flatMap(() => words.map(w => el('span', null, w))));
}

/* a category page: its section page, a list of works, then every work page by page */
function renderCat(num) {
  const i = CATS.findIndex(c => c.num === num), box = $('#cat');
  if (i < 0) return false;
  const c = CATS[i], list = worksIn(num);
  const back = el('a', 'back', '← 全部分類'); back.href = '#works';
  const out = [back];
  if (c.image) { const b = img(c.image, c.num + ' ' + c.zh, true); b.className = 'banner rimg'; out.push(b); }
  const head = el('div', 'chead'), left = el('div');
  const numLine = el('p', 'num', c.num + ' / ' + String(list.length).padStart(2, '0') + ' Works'), h1 = el('h1', null, c.en);
  splitRise(h1); left.append(numLine, h1, el('p', 'zh', c.zh));
  requestAnimationFrame(() => scramble(numLine));
  const toc = el('ol', 'toc');
  list.forEach(w => {
    const li = el('li'), a = el('a'); a.href = '#w-' + w._slug;
    a.append(el('span', null, w.title || ''), el('small', null, [w.client, w.year].filter(Boolean).join('｜')));
    li.append(a); toc.append(li);
  });
  head.append(left, toc); out.push(head);
  if (!list.length) out.push(el('p', 'empty', '這個分類的作品整理中。'));
  list.forEach((w, k) => {
    const art = el('article', 'work'); art.dataset.slug = w._slug;
    const wh = el('div', 'whead'), h = el('h2');
    h.append(el('span', 'wn', String(k + 1).padStart(2, '0')), document.createTextNode(w.title || ''));
    const right = el('div'), body = el('div', 'body');
    if (w.summary) body.append(jt('p', w.summary));
    String(w.body || '').split(/\n\s*\n/).filter(s => s.trim()).forEach(t => body.append(jt('p', t.trim())));
    if (body.childNodes.length) right.append(body);
    const meta = el('dl', 'meta');
    [['客戶', w.client], ['年份', w.year], ['負責', w.role]].forEach(([kk, v]) => { if (v) meta.append(el('dt', null, kk), el('dd', null, v)); });
    if (meta.childNodes.length) right.append(meta);
    wh.append(h, right);
    const gal = el('div', 'gallery');
    (w.images && w.images.length ? w.images : [w.cover]).filter(Boolean)
      .forEach((p, n) => { const im = img(p, (w.title || '') + ' ' + (n + 1), false); im.classList.add('rimg'); gal.append(im); });
    art.append(wh, gal); out.push(art);
  });
  const pager = el('div', 'pager');
  const link = (j, lab) => { const x = CATS[(j + CATS.length) % CATS.length], a = el('a'); a.href = '#c-' + x.num; a.append(el('small', null, lab), el('span', null, x.num + ' ' + x.en)); return a; };
  if (CATS.length > 1) pager.append(link(i - 1, '← 上一個分類'), link(i + 1, '下一個分類 →'));
  out.push(pager);
  box.replaceChildren(...out);
  return true;
}

/* ---------- views: home, about, c-02 … c-07; works / contact / w-slug are places to scroll to ---------- */
let current = null, busy = false, hero = null;
function route(h) {
  if (/^c-\d+$/.test(h) && catOf(h.slice(2))) return { view: h, to: null };
  if (/^w-[a-z0-9-]+$/.test(h)) { const w = WORKS.find(x => x._slug === h.slice(2)); if (w && catOf(w.category)) return { view: 'c-' + w.category, to: '.work[data-slug="' + w._slug + '"]' }; }
  if (h === 'about') return { view: 'about', to: null };
  if (h === 'works') return { view: 'home', to: '#works' };
  if (h === 'contact') return { view: current || 'home', to: '#contact' };
  return { view: 'home', to: null };
}
function show(v) {
  let section = v;
  if (v.startsWith('c-')) { renderCat(v.slice(2)); section = 'cat'; }
  $$('[data-view]').forEach(s => s.classList.toggle('show', s.dataset.view === section));
  current = v; scrollTo(0, 0);
  if (section === 'home' && hero) hero.build();
  observeReveals(); onScroll();
}
function markNav(h) {
  const on = h === 'about' ? 'about' : h === 'contact' ? 'contact' : (h === 'works' || /^[cw]-/.test(h)) ? 'works' : '';
  $$('nav a').forEach(a => { if (a.dataset.to === on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
function scrollToTarget(sel) {
  const t = sel && $(sel); if (!t) return;
  const y = t.getBoundingClientRect().top + scrollY - ($('header').offsetHeight || 0);
  scrollTo({ top: Math.max(0, y), behavior: RM ? 'auto' : 'smooth' });
}
async function go(h) {
  const r = route(h); markNav(h);
  if (busy) return;
  if (r.view !== current) {
    if (RM || current === null) show(r.view);
    else {
      busy = true;
      wipe.classList.add('on'); await sleep(wipeMax);
      show(r.view); await sleep(80);
      wipe.classList.remove('on'); await sleep(wipeMax);
      busy = false;
      const want = location.hash.slice(1);
      if (route(want).view !== current) return go(want);
    }
  }
  if (r.to) requestAnimationFrame(() => scrollToTarget(r.to));
}
addEventListener('hashchange', () => go(location.hash.slice(1)));

/* ---------- reveals and rolling menu letters ---------- */
$$('.roll').forEach(a => {
  const t = a.textContent; a.setAttribute('aria-label', t); a.textContent = '';
  [...t].forEach((ch, i) => {
    const s = el('span', 'ch'); s.style.setProperty('--i', i); s.setAttribute('aria-hidden', 'true');
    const c = ch === ' ' ? '\u00a0' : ch; s.append(el('i', null, c), el('i', null, c)); a.append(s);
  });
});
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const t = e.target; io.unobserve(t); t.classList.add('in');
  if (t.matches('.flabel')) scramble(t.firstChild, 'Contact');
}), { threshold: .15 });
function observeReveals() { $$('[data-view].show .rv:not(.in), [data-view].show .units:not(.in), [data-view].show .rimg:not(.in), .flabel:not(.in)').forEach(e => io.observe(e)); }
$$('.sec h2, .ahead h1').forEach(splitRise);

/* ---------- scroll: percentage in the corner, paragraph fill, marquee speed ---------- */
let lastY = scrollY, vel = 0, ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#pct').textContent = String(Math.round(max > 0 ? clamp(scrollY / max, 0, 1) * 100 : 0)).padStart(3, '0');
    vel += (scrollY - lastY) * .6; lastY = scrollY;
    updateFills();
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
$('#toTop').addEventListener('click', () => { scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); $('.logo').focus({ preventScroll: true }); });

let mx = 0, dir = 1;
function marquee() {
  const mt = $('#marq');
  if (mt && mt.offsetParent && !RM) {
    if (Math.abs(vel) > .5) dir = vel > 0 ? 1 : -1;
    const half = mt.scrollWidth / 2 || 1;
    mx -= dir * (.6 + Math.min(Math.abs(vel), 60) * .5);
    mx = ((mx % half) - half) % half;
    mt.style.transform = `translate3d(${mx}px,0,0)`;
  }
  vel *= .9;
  requestAnimationFrame(marquee);
}

/* ---------- clock in the footer ---------- */
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
function tick() { $('#clock').textContent = fmt.format(new Date()); }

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
      /* loading counter, bottom left, 000 to 100 */
      ctx.globalAlpha = bg; ctx.fillStyle = '#0a0a0a'; ctx.textAlign = 'left'; ctx.font = '500 11px Archivo, sans-serif';
      try { ctx.letterSpacing = '0.2em'; } catch (e) {}
      ctx.fillText('LOADING ' + String(Math.round(clamp(t / (A + B), 0, 1) * 100)).padStart(3, '0') + '%', Math.min(48, W * .04), H - 26);
      ctx.globalAlpha = 1;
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
function afterIntro() {
  $('#grid').classList.add('on');
  const cap = $('.hero .yr'); if (cap && current === 'home') scramble(cap, cap.textContent, 1100);
}

/* ---------- boot ---------- */
async function load(path) { const r = await fetch(path, { cache: 'no-cache' }); if (!r.ok) throw new Error(path + ' ' + r.status); return r.json(); }
async function boot() {
  buildWipe(); addEventListener('resize', buildWipe);
  tick(); setInterval(tick, 1000); requestAnimationFrame(marquee);
  try {
    const [w, s] = await Promise.all([load('content/works.json'), load('content/site.json')]);
    SITE = s || {};
    if (Array.isArray(SITE.categories) && SITE.categories.length)
      CATS = SITE.categories.filter(c => c && c.num).map(c => ({ num: String(c.num), zh: c.zh || '', en: c.en || '', image: c.image || '' }));
    WORKS = (w && Array.isArray(w.works) ? w.works : []).filter(x => x && (x.cover || (x.images || []).length));
    WORKS = WORKS.map((x, i) => [x, i]).sort((a, b) => {
      const oa = Number.isFinite(+a[0].order) && a[0].order !== '' && a[0].order != null ? +a[0].order : 1e9 + a[1];
      const ob = Number.isFinite(+b[0].order) && b[0].order !== '' && b[0].order != null ? +b[0].order : 1e9 + b[1];
      return oa - ob || a[1] - b[1];
    }).map(p => p[0]);
    const used = new Set();
    WORKS.forEach((x, i) => { let s2 = slugify(x, i); while (used.has(s2)) s2 += '-' + (i + 1); used.add(s2); x._slug = s2; });
  } catch (e) {
    $('#units').replaceChildren(el('p', 'err', '作品資料讀取失敗，請稍後重新整理。'));
  }
  renderSite(); renderUnits();
  await go(location.hash.slice(1));
  const coverImg = SITE.cover ? await Promise.race([loadImg(src(SITE.cover)), sleep(3000).then(() => null)]) : null;
  hero = Halftone($('#heroPic'), $('#hero'), (coverImg && imageField(coverImg)) || rockField);
  await Promise.race([Promise.all([document.fonts.load('600 100px Archivo')]), sleep(1500)]).catch(() => {});
  await intro();
  afterIntro();
}
boot();
}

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
  const cjk = /[\u2E80-\u9FFF\uF900-\uFAFF]/, punct = /[\u3000-\u303F\uFF00-\uFF65]/;
  const words = text.split(' ');
  words.forEach((wd, wi) => {
    if (wi) node.append(' ');
    let grp = el('span', 'w');
    const chars = [...wd];
    chars.forEach((ch, k) => {
      const c = el('span', 'c'), inner = el('i', null, ch);
      c.setAttribute('aria-hidden', 'true'); inner.style.setProperty('--i', i++); c.append(inner);
      grp.append(c);
      /* in Chinese, a line may break after any character, except before punctuation */
      const next = chars[k + 1];
      if (cjk.test(ch) && next && !punct.test(next)) { node.append(grp); grp = el('span', 'w'); }
    });
    if (grp.childNodes.length) node.append(grp);
  });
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
function imageField(img, scale) {
  scale = scale || 1;
  const iw = 420, ih = Math.round(img.naturalHeight / img.naturalWidth * iw);
  const c = document.createElement('canvas'); c.width = iw; c.height = ih;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, iw, ih); x.drawImage(img, 0, 0, iw, ih);
  let px; try { px = x.getImageData(0, 0, iw, ih).data; } catch (e) { return null; }
  return (u, v, W, H) => {
    const sc = Math.min(W / iw, H / ih) * scale, dw = iw * sc, dh = ih * sc;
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
function Halftone(box, canvas, field, color, rf) {
  rf = rf || .58;
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dots = [], mx = -1e4, my = -1e4, raf = 0, t0 = 0, span = 0;
  function build() {
    const dpr = Math.min(devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect();
    if (!r.width) return;
    W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = W < 560 ? 7 : 8; dots = [];
    const cx = W / 2, cy = H / 2, far = Math.hypot(cx, cy);
    for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) {
      const d = field(x / W, y / H, W, H);
      if (d > .05) dots.push({ x, y, r: Math.sqrt(d) * g * rf, ox: 0, oy: 0, s: 1, w: Math.hypot(x - cx, y - cy) / far });
    }
    kick();
  }
  function draw(now) {
    raf = 0; ctx.clearRect(0, 0, W, H); ctx.fillStyle = color || '#0a0a0a'; ctx.beginPath();
    let moving = false; const R = Math.min(140, W * .16);
    const el = span ? (now || performance.now()) - t0 : 1e9;
    for (const p of dots) {
      let tx = 0, ty = 0, ts = 1;
      const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy);
      if (!RM && d < R) { const k = 1 - d / R, f = k * k * 46; tx = dx / (d || 1) * f; ty = dy / (d || 1) * f; ts = 1 + k * 1.1; }
      p.ox += (tx - p.ox) * .14; p.oy += (ty - p.oy) * .14; p.s += (ts - p.s) * .14;
      if (Math.abs(tx - p.ox) > .15 || Math.abs(ty - p.oy) > .15 || Math.abs(ts - p.s) > .01) moving = true;
      /* entrance: dots grow in a ripple that starts at the centre */
      let a = 1;
      if (span) { a = clamp((el - p.w * span * .7) / (span * .3), 0, 1); a = easeOut(a); if (a < 1) moving = true; }
      if (a <= 0) continue;
      const rr = p.r * p.s * a, x = p.x + p.ox, y = p.y + p.oy;
      ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, 6.2832);
    }
    ctx.fill();
    if (span && el > span) span = 0;
    if (moving) raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  box.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; kick(); });
  box.addEventListener('pointerleave', () => { mx = my = -1e4; kick(); });
  const ro = new ResizeObserver(build); ro.observe(canvas);
  build();
  return {
    build,
    hide() { span = 1e9; t0 = performance.now() + 1e9; kick(); },
    appear(ms) { if (RM) { span = 0; kick(); return; } span = ms; t0 = performance.now(); kick(); }
  };
}

/* ---------- hero construction lines: three rows and the logo's four squares, drawn on the grid ---------- */
function buildGeo() {
  const svg = $('#geo'), box = $('#heroBox');
  if (!svg || !box) return;
  const W = box.clientWidth, H = box.clientHeight;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const ps = [];
  [.25, .5, .75].forEach((k, i) => ps.push([`M0 ${H * k}H${W}`, 'row', i * .08]));
  const s = Math.min(H * .3, W * .2), cx = W / 2, cy = H / 2;
  const sq = (x, y) => `M${x} ${y}h${s}v${s}h${-s}Z`;
  ps.push([sq(cx - s * 1.5, cy - s * 1.5) .replace(/h.*Z/, `h${s * 3}v${s * 3}h${-s * 3}Z`), '', .2]);
  ps.push([`M${cx - s * 1.5} ${cy - s * 1.5}L${cx + s * 1.5} ${cy + s * 1.5}M${cx + s * 1.5} ${cy - s * 1.5}L${cx - s * 1.5} ${cy + s * 1.5}`, '', .35]);
  [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([u, v], i) => ps.push([sq(cx + (u - .5) * s, cy + (v - .5) * s), '', .45 + i * .12]));
  svg.innerHTML = ps.map(([d, cls, dl]) => `<path pathLength="1" d="${d}" class="${cls}" style="--d:${dl}s"/>`).join('');
}
addEventListener('resize', buildGeo);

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
  /* education sits on the same two columns as experience: years, then school */
  const edu = el('li'); edu.append(el('span', 'y', SITE.educationYears || ''), el('b', null, SITE.education || ''));
  $('#edu').replaceChildren(edu);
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
  if (c.image) { const b = img(c.image, c.num + ' ' + c.zh, true); b.className = 'banner'; out.push(b); }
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
      .forEach((p, n) => { const im = img(p, (w.title || '') + ' ' + (n + 1), false); gal.append(im); });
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
/* reveal what has scrolled into view. Everything is visible without this; it only adds the animation.
   Measured directly on scroll (no IntersectionObserver), so a clipped element can never get stuck hidden. */
const REVEAL = '[data-view].show .rv:not(.in):not(.hname):not(.hline), .flabel:not(.in)';
function revealCheck() {
  const vh = innerHeight;
  $$(REVEAL).forEach(t => {
    const r = t.getBoundingClientRect();
    if (r.top < vh * .92 && r.bottom > 0) {
      t.classList.add('in');
      if (t.matches('.flabel')) scramble(t.firstChild, 'Contact');
    }
  });
}
function observeReveals() { revealCheck(); }
setInterval(revealCheck, 700);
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
    updateFills(); revealCheck();
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
$('#toTop').addEventListener('click', () => { scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); $('.logo').focus({ preventScroll: true }); });

let mx = 0, dir = 1, mqFrame = 0, mqOn = false, mqHalf = 1;
function marquee() {
  const mt = $('#marq');
  /* layout is read only every 30 frames, so the cursor and the marquee never force a reflow on every frame */
  if (mt && mqFrame++ % 30 === 0) { mqOn = !!mt.offsetParent; mqHalf = mt.scrollWidth / 2 || 1; }
  if (mt && mqOn && !RM) {
    if (Math.abs(vel) > .5) dir = vel > 0 ? 1 : -1;
    const half = mqHalf;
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

/* ---------- entrance ---------- */
let seen = false;
try { seen = sessionStorage.getItem('shine-intro') === '1'; } catch (e) {}
const ldr = $('#loader');
$$('.odo .col').forEach(c => { for (let k = 0; k <= 10; k++) c.append(el('i', null, String(k % 10))); });
function setCount(v) {
  const d = [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10];
  $$('.odo .col').forEach((c, i) => { c.style.transform = `translateY(${-(i === 0 ? d[0] : v === 100 ? 10 : d[i])}em)`; });
}
async function loader() {
  if (RM || seen) { ldr.classList.add('gone'); return; }
  try { sessionStorage.setItem('shine-intro', '1'); } catch (e) {}
  const rect = $('#lrect'), T = 1700, t0 = performance.now();
  let skip = false; const end = () => { skip = true; };
  ldr.addEventListener('click', end); addEventListener('keydown', end, { once: true });
  await new Promise(res => {
    const f = now => {
      const k = skip ? 1 : clamp((now - t0) / T, 0, 1), e = ease(k);
      setCount(Math.round(e * 100)); rect.style.strokeDashoffset = String(1 - e);
      if (k < 1) requestAnimationFrame(f); else res();
    };
    requestAnimationFrame(f);
  });
  ldr.classList.add('done'); await sleep(skip ? 0 : 420);
  ldr.classList.add('out'); await sleep(skip ? 300 : 700);
  ldr.classList.add('gone');
}
async function entrance() {
  const box = $('#heroBox');
  buildGeo();
  if (current !== 'home') { box.classList.add('go'); hero.appear(0); $('#grid').classList.add('on'); $$('.hname, .hline').forEach(e => e.classList.add('in')); return; }
  $('#grid').classList.add('on');
  box.classList.add('go');                               /* lines and squares draw */
  hero.appear(RM ? 0 : 1600);                            /* dots ripple out from the centre */
  await sleep(RM ? 0 : 450);
  $$('.hname, .hline').forEach(e => e.classList.add('in')); /* name and line rise letter by letter */
  await sleep(RM ? 0 : 250);
  const sc = $$('.hero .scr');
  sc.forEach((e, i) => setTimeout(() => scramble(e, e.dataset.t || e.textContent, 700 + i * 60), RM ? 0 : i * 70));
}

/* ---------- custom cursor (desktop with a mouse only; off for touch and reduced motion) ---------- */
function initCursor() {
  if (RM || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const cur = $('#cursor'); if (!cur) return;
  const ring = cur.querySelector('.cur-ring'), dot = cur.querySelector('.cur-dot'), lab = cur.querySelector('.cur-label');
  const LERP = .32, BASE = 52;   /* outer ring follow, per 60fps frame; scaled by real frame time below */
  let x = -200, y = -200, rx = x, ry = y, size = BASE, want = BASE, press = 1, wantPress = 1, mode = '', seenMouse = false;
  /* one listener on the document, so cards made later (and on other pages) are covered */
  function stateAt(t) {
    if (!t || !t.closest) return;
    let label = '', s = BASE;
    if (t.closest('#units .u')) { label = 'VIEW \u2197'; s = 90; }
    else if (t.closest('#mail')) { label = 'MAIL \u2197'; s = 90; }
    else if (t.closest('header nav a')) s = 32;
    want = s;
    cur.classList.toggle('is-dark', !!t.closest('.dark, footer'));
    if (label !== mode) {
      mode = label; cur.classList.toggle('is-label', !!label);
      if (label) scramble(lab, label, 420);
    }
  }
  const recheck = () => { if (seenMouse) stateAt(document.elementFromPoint(x, y)); };
  document.addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    if (!seenMouse) { seenMouse = true; rx = x; ry = y; document.documentElement.classList.add('has-cursor'); }
    cur.classList.add('on');
    stateAt(e.target);
  }, { passive: true });
  document.addEventListener('pointerdown', e => { if (!e.pointerType || e.pointerType === 'mouse') wantPress = .85; });
  addEventListener('pointerup', () => { wantPress = 1; });
  document.documentElement.addEventListener('mouseleave', () => cur.classList.remove('on'));
  addEventListener('blur', () => cur.classList.remove('on'));
  addEventListener('scroll', recheck, { passive: true });
  addEventListener('hashchange', () => { setTimeout(recheck, 50); setTimeout(recheck, wipeMax * 2 + 200); });
  let last = performance.now(), drawn = -1;
  const ease = (k, f) => 1 - Math.pow(1 - k, f);
  (function loop(now) {
    now = now || performance.now();
    const f = Math.min((now - last) / 16.667, 4); last = now;   /* same feel at 60Hz and 120Hz */
    rx += (x - rx) * ease(LERP, f); ry += (y - ry) * ease(LERP, f);
    if (Math.abs(x - rx) < .1 && Math.abs(y - ry) < .1) { rx = x; ry = y; }
    size += (want - size) * ease(.22, f); press += (wantPress - press) * ease(.35, f);
    if (Math.abs(press - .85) < .02 && wantPress === .85 && !document.querySelector(':active')) wantPress = 1;
    if (Math.abs(size - drawn) > .05) { drawn = size; ring.style.width = ring.style.height = size + 'px'; }
    ring.style.transform = `translate3d(${rx - size / 2}px,${ry - size / 2}px,0) scale(${press})`;
    dot.style.transform = `translate3d(${x - 6}px,${y - 6}px,0) scale(${press})`;
    requestAnimationFrame(loop);
  })();
}
initCursor();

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
  $$('.hero .scr').forEach(e => { e.dataset.t = e.textContent; });
  splitRise($('.hname')); splitRise($('.hline'));
  const loading = loader();
  const coverImg = SITE.cover ? await Promise.race([loadImg(src(SITE.cover)), sleep(3000).then(() => null)]) : null;
  hero = Halftone($('#heroBox'), $('#hero'), (coverImg && imageField(coverImg, .84)) || rockField, '#cdcdcd', .46);
  hero.hide();
  await Promise.race([document.fonts.load('500 100px Archivo'), sleep(1500)]).catch(() => {});
  await loading;
  await entrance();
}
boot();
}

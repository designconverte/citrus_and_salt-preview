/* Citrus & Salt: home V1. Motor (polvo WebGL, casa, laco) em engine.js. */
(() => {
'use strict';
const CS = window.CS; if (!CS) return;
const { $, $$, root, RM, COARSE, clamp, lerp, smooth, A, load, onFrame, prog, ptr, fit, houseSubs, setHouse, house } = CS;
const PHONE = '(617) 424-6711', RESERVE = 'https://www.opentable.com/r/citrus-and-salt-boston';
const track = (event, data = {}) => { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event }, data)); };

/* ---------- horario da casa (America/New_York) ---------- */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WK = { bar: [660, 1320], k: [[660, 1320]] };
const HRS = [
  { bar: [630, 1380], k: [[630, 930, 'brunch'], [960, 1320]] }, { bar: [960, 1320], k: [[960, 1320]] }, WK, WK, WK,
  { bar: [660, 1410], k: [[660, 1380]] }, { bar: [630, 1410], k: [[630, 930, 'brunch'], [960, 1380]] },
];
const fmt = (m) => `${((m / 60 | 0) % 12) || 12}${m % 60 ? ':' + String(m % 60).padStart(2, '0') : ''} ${m >= 720 ? 'PM' : 'AM'}`;
function nowET() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const g = (k) => p.find((x) => x.type === k).value;
  return { dow: DAYS.indexOf(g('weekday')), min: +g('hour') * 60 + +g('minute'), date: `${g('year')}-${g('month')}-${g('day')}` };
}
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dowOf = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay();
function status() {
  const { dow, min } = nowET(), h = HRS[dow], k = h.k.find((r) => min >= r[0] && min < r[1]), barOn = min >= h.bar[0] && min < h.bar[1];
  if (k) return k[2] ? { open: true, long: `Brunch till ${fmt(k[1])}. Bar till ${fmt(h.bar[1])}.`, short: `Open now · brunch till ${fmt(k[1])}`, kitchen: `is open till ${fmt(h.k[h.k.length - 1][1])}` } : { open: true, long: `Kitchen open till ${fmt(k[1])}. Bar till ${fmt(h.bar[1])}.`, short: `Open now · kitchen till ${fmt(k[1])}`, kitchen: `is open till ${fmt(k[1])}` };
  if (barOn) { const nx = h.k.find((r) => r[0] > min); return nx ? { open: true, long: `Bar’s open. Dinner starts at ${fmt(nx[0])}.`, short: `Bar’s open · dinner at ${fmt(nx[0])}`, kitchen: `opens for dinner at ${fmt(nx[0])}` } : { open: true, long: `Kitchen’s closed. Bar’s open till ${fmt(h.bar[1])}.`, short: `Bar’s open till ${fmt(h.bar[1])}`, kitchen: 'is closed for tonight' }; }
  let d = dow, when = 'today';
  if (min >= h.bar[0]) { d = (dow + 1) % 7; when = DAYS[d]; }
  const o = HRS[d].bar[0];
  return { open: false, long: `Opens ${when} at ${fmt(o)}.`, short: `Closed · opens ${when} at ${fmt(o)}`, kitchen: `opens ${when} at ${fmt(o)}` };
}
function paintLive() {
  const s = status();
  $$('[data-live]').forEach((el) => { const k = el.dataset.live; el.textContent = k === 'boston-kitchen' ? `The Boston kitchen ${s.kitchen}.` : s[k]; el.classList.toggle('closed', !s.open); });
  const { dow } = nowET(), list = $('#hours');
  const row = (i) => { const h = HRS[i]; return h.k.length > 1 ? `Bar ${fmt(h.bar[0])} to ${fmt(h.bar[1])} · Brunch ${fmt(h.k[0][0])} to ${fmt(h.k[0][1])} · Dinner ${fmt(h.k[1][0])} to ${fmt(h.k[1][1])}` : h.bar[1] !== h.k[0][1] ? `Bar ${fmt(h.bar[0])} to ${fmt(h.bar[1])} · Kitchen till ${fmt(h.k[0][1])}` : `Bar and kitchen ${fmt(h.bar[0])} to ${fmt(h.bar[1])}`; };
  if (list) list.innerHTML = [1, 2, 3, 4, 5, 6, 0].map((i) => `<li class="${i === dow ? 'now' : ''}"><span>${DAYS[i]}</span><span>${row(i)}</span></li>`).join('');
}
paintLive(); setInterval(paintLive, 60000);

/* ---------- rolagem, topo, ancoras ---------- */
let lenis = null;
if (!RM && !COARSE && typeof Lenis !== 'undefined') { try { lenis = new Lenis({ duration: 1.1, smoothWheel: true }); const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); } catch (e) { lenis = null; } }
const goTo = (el, then) => { if (!el) return; if (lenis) lenis.scrollTo(el, { duration: 1.3, onComplete: then }); else { el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); if (then) setTimeout(then, RM ? 0 : 600); } };
const top = $('#top');
const onScroll = () => top.classList.toggle('solid', scrollY > innerHeight * 0.5);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"],[data-go]'); if (!a) return;
  if (a.dataset.reserve !== undefined || a.dataset.party !== undefined || a.dataset.focus) return;
  const t = $(a.dataset.go || a.getAttribute('href')); if (!t) return; e.preventDefault(); goTo(t);
});
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="tel:"]'); if (a) track('click_to_call', { location: a.dataset.ctaLocation || 'body' }); });
houseSubs.push((h) => { track('house_switch', { house: h }); paintLive(); });
$$('[data-focus]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goTo($('#hero'), () => { const f = $(a.dataset.focus); if (f) f.focus({ preventScroll: true }); }); }));

/* ---------- 1. hero: mesa para quantos ---------- */
const LINES = { 1: 'Just you. Eight arms, all yours.', 2: 'Two of you. Get the corn and the empanadas.', 3: 'Three of you. One arm’s already bringing the birria tacos.', 4: 'Four. Half an octopus. Somebody order the fish tacos.', 5: 'Five. Three arms free for the carne asada fries.', 6: 'Six. Two arms left. Both want the churros.', 7: 'Seven. One arm free. It’s holding the guacamole.', 8: 'Eight of you, eight arms. Full octopus.', 9: 'Nine. We’re one arm short. Call us, or send a request and we’ll sort it out.', 10: 'Ten or more? That’s a party. Let’s find your space.' };
const T = { n: 2 };
{
  const form = $('#tbl'), btns = $$('.tbl-n button', form), line = $('#tblLine'), date = $('#tblDate'), time = $('#tblTime'), err = $('#tblErr'), label = $('#tblBtn');
  const slots = (iso) => { const now = nowET(), out = []; HRS[dowOf(iso)].k.forEach(([a, b]) => { for (let m = a; m <= b - 60; m += 30) if (iso > now.date || m > now.min + 20) out.push(m); }); return out; };
  function fillTimes(pref) {
    const s = slots(date.value); time.innerHTML = s.map((m) => `<option value="${m}">${fmt(m)}</option>`).join('');
    if (!s.length) return false; const want = pref || 1140; time.value = String(s.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a))); return true;
  }
  function firstOpen() { let d = nowET().date; for (let i = 0; i < 8; i++, d = addDays(d, 1)) if (slots(d).length) return d; return nowET().date; }
  date.min = nowET().date; date.value = firstOpen(); fillTimes(date.value === nowET().date ? nowET().min + 60 : 1140);
  date.addEventListener('change', () => { err.hidden = true; if (!date.value) return; if (!fillTimes()) { const nx = (() => { let d = date.value; for (let i = 0; i < 8; i++, d = addDays(d, 1)) if (slots(d).length) return d; })(); err.textContent = `We’re closed then. We open again ${DAYS[dowOf(nx)]} at ${fmt(slots(nx)[0])}.`; err.hidden = false; date.value = nx; fillTimes(); } });
  function setN(n, quiet) {
    T.n = n; btns.forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.n === n)));
    line.textContent = LINES[n]; const mode = n <= 8 ? 'table' : n === 9 ? 'nine' : 'party';
    $$('[data-mode]', form).forEach((el) => { el.hidden = el.dataset.mode !== mode; });
    label.textContent = n === 1 ? 'Reserve a table for one' : n <= 8 ? `Reserve a table for ${n}` : 'Reserve a table';
    $$('[data-reserve="brunch"] .t').forEach((t) => { t.textContent = n <= 8 ? `Reserve brunch for ${n}` : 'Reserve brunch'; });
    $$('[data-reserve="dinner"] .t').forEach((t) => { t.textContent = n <= 8 ? `Reserve dinner for ${n}` : 'Reserve dinner'; });
    if (CS.rims) CS.rims();
    if (!quiet) track('party_size_select', { n });
  }
  btns.forEach((b, i) => {
    b.addEventListener('click', () => setN(+b.dataset.n));
    b.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const q = btns[(i + d + btns.length) % btns.length]; q.focus(); q.click(); } });
  });
  setN(2, true);
  /* V2 no celular: passo 1 = quantos, passo 2 = data e hora (o CSS so aplica os passos nesse caso) */
  const next = $('#tblNext'), back = $('#tblBack'), steps = root.dataset.hero === 'v2' && next && back;
  const setStep = (s) => { if (steps) form.dataset.step = s; };
  if (steps) { setStep(1); next.addEventListener('click', () => { setStep(2); back.focus({ preventScroll: true }); track('reserve_step', { step: 2, party_size: T.n }); }); back.addEventListener('click', () => { setStep(1); btns[Math.min(T.n, 10) - 1].focus({ preventScroll: true }); }); }
  form.addEventListener('submit', (e) => {
    e.preventDefault(); if (!date.value) { err.textContent = 'Pick a date.'; err.hidden = false; date.focus(); return; }
    const m = +time.value, hh = String(m / 60 | 0).padStart(2, '0'), mm = String(m % 60).padStart(2, '0');
    track('reserve_click', { party_size: T.n, date: date.value, time: `${hh}:${mm}`, provider: 'opentable', location: 'hero' });
    window.open(`${RESERVE}?covers=${T.n}&dateTime=${date.value}T${hh}%3A${mm}`, '_blank', 'noopener');
  });
  /* atalhos de reserva espalhados pela pagina */
  $$('[data-reserve]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); if (a.dataset.setFirst) setHouse(a.dataset.setFirst); if (house() !== 'boston') setHouse('boston');
    const kind = a.dataset.reserve; let d = nowET().date;
    if (kind === 'brunch') { for (let i = 0; i < 8; i++, d = addDays(d, 1)) if ([0, 6].includes(dowOf(d)) && slots(d).some((m) => m < 930)) break; date.value = d; fillTimes(690); } else if (kind === 'dinner') { for (let i = 0; i < 8; i++, d = addDays(d, 1)) if (slots(d).some((m) => m >= 1020)) break; date.value = d; fillTimes(1140); }
    if (T.n > 8) setN(2, true);
    setStep(kind ? 2 : 1);
    goTo($('#hero'), () => { form.classList.add('ping'); (kind ? time : btns[T.n - 1]).focus({ preventScroll: true }); setTimeout(() => form.classList.remove('ping'), 900); });
  }));
  T.setN = setN;
}
/* lista de abertura e lista de e-mail (simuladas na previa) */
const okMail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
[['#soon', 'waitlist_signup'], ['#join', 'list_signup']].forEach(([sel, ev]) => {
  const f = $(sel); if (!f) return; const inp = $('input[type=email]', f), er = $('.tbl-err', f), ok = $('.soon-ok', f);
  f.addEventListener('submit', (e) => { e.preventDefault(); const good = okMail(inp.value); er.hidden = good; inp.setAttribute('aria-invalid', String(!good)); if (!good) { inp.focus(); return; } ok.hidden = false; track(ev, { house: house() }); inp.value = ''; });
});
$$('.chips').forEach((box) => { const bs = $$('button', box); bs.forEach((b) => b.addEventListener('click', () => { const was = b.getAttribute('aria-pressed') === 'true'; bs.forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', String(box.classList.contains('one') ? true : !was)); })); });
const camo = $('#camo'); if (camo) camo.addEventListener('click', () => (CS.camo ? CS.camo() : setHouse(house() === 'boston' ? 'burlington' : 'boston')));

/* ---------- bracos do polvo: um prato por pessoa ---------- */
function arms() {
  const stage = $('.hero-stage'), cv = $('#arms'), c = cv.getContext('2d'), imgs = [];
  for (let i = 0; i < 8; i++) load(A['plate-' + (i + 1)]).then((im) => { imgs[i] = im; }).catch(() => {});
  let pat = null; load(A.skin).then((im) => { const q = document.createElement('canvas'); q.width = im.width * 2; q.height = im.height * 2; const x = q.getContext('2d'); x.translate(im.width, im.height); [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => { x.save(); x.scale(a, b); x.drawImage(im, 0, 0); x.restore(); }); pat = c.createPattern(q, 'repeat'); if (pat.setTransform) pat.setTransform(new DOMMatrix().scale(0.42)); }).catch(() => {});
  const RAMP = [['#2e081e', '#6d1c45', '#a9386a', '#d4588a', '#ee9bbb', '#f8c7d9', '#e2729d', '#b23a6c', '#7b1f4b', '#3a0a26'], ['#031d25', '#0c4a59', '#1c7f92', '#38adc0', '#8adbe4', '#d2f3f5', '#55bfcf', '#1f8496', '#0e5564', '#03222b']];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const R = RAMP.map((r) => r.map(hex));
  const col = (k, v) => { const p = v * 9, i = Math.min(8, p | 0), f = p - i; return 'rgb(' + [0, 1, 2].map((n) => Math.round(lerp(lerp(R[0][i][n], R[0][i + 1][n], f), lerp(R[1][i][n], R[1][i + 1][n], f), k))).join() + ')'; };
  const S = Array.from({ length: 8 }, (_, i) => ({ g: 0, v: 0, x: 0, pd: 0, ph: i * 1.7 + 0.4, lift: 0, on: false, wait: 0, tilt: 0 }));
  const BANDS = 9; let k = 0, prev = 0, jug = 0;
  function ribbon(P, kk, dir) {
    const N = P.length, NX = new Float32Array(N), NY = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; NX[i] = -dy / L; NY[i] = dx / L; }
    const path = (u0, u1) => { c.beginPath(); for (let i = 0; i < N; i++) { const x = P[i].x + NX[i] * P[i].w * u0, y = P[i].y + NY[i] * P[i].w * u0; if (i) c.lineTo(x, y); else c.moveTo(x, y); } for (let i = N - 1; i >= 0; i--) c.lineTo(P[i].x + NX[i] * P[i].w * u1, P[i].y + NY[i] * P[i].w * u1); c.closePath(); };
    path(-1.12, 1.12); c.fillStyle = kk > 0.5 ? '#021418' : '#1c0513'; c.fill();
    for (let b = 0; b < BANDS; b++) { const u0 = -1 + 2 * b / BANDS; path(u0, Math.min(1, u0 + 2 / BANDS + 0.05)); c.fillStyle = col(kk, (b + 0.5) / BANDS); c.fill(); }
    if (pat) { c.save(); path(-1, 1); c.clip(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.85; c.fillStyle = pat; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x - p.w); y0 = Math.min(y0, p.y - p.w); x1 = Math.max(x1, p.x + p.w); y1 = Math.max(y1, p.y + p.w); } c.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8); c.restore(); }
    /* ventosas no lado de dentro */
    let acc = 0;
    for (let i = 2; i < N - 3; i++) {
      acc += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); const r = P[i].w * 0.3; if (acc < r * 2.5 || r < 1.6) continue; acc = 0;
      const x = P[i].x + NX[i] * P[i].w * 0.62 * dir, y = P[i].y + NY[i] * P[i].w * 0.62 * dir;
      const dot = (rr, f) => { c.beginPath(); c.arc(x, y, rr, 0, 6.2832); c.fillStyle = f; c.fill(); };
      dot(r * 1.16, kk > 0.5 ? '#02161b' : '#2a0620'); dot(r, '#f6f2f3'); dot(r * 0.8, kk > 0.5 ? '#f3a9d0' : '#8fd3e6'); dot(r * 0.52, kk > 0.5 ? '#7a1f5c' : '#322B52'); dot(r * 0.24, kk > 0.5 ? '#2e0a22' : '#C24272');
    }
  }
  function plate(im, x, y, d, rot, s) {
    if (!im || s <= 0.02) return; c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    c.shadowColor = 'rgba(2,12,16,.6)'; c.shadowBlur = d * 0.22; c.shadowOffsetY = d * 0.1; c.drawImage(im, -d / 2, -d / 2, d, d); c.restore();
  }
  onFrame(stage, (t, dt) => {
    const { d, w, h } = fit(cv, 1.5); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); if (!w) return;
    const mob = w < 761, f = 1 - Math.pow(0.004, dt), burl = house() === 'burlington', tt = RM ? 0 : t;
    k = lerp(k, burl ? 1 : 0, 1 - Math.pow(0.02, dt));
    const count = burl ? 0 : Math.min(T.n, 8), x0 = mob ? w * 0.06 : w * (w < 1100 ? 0.62 : count > 5 ? 0.47 : 0.5), x1 = mob ? w * 0.94 : w * 0.98;
    const sp = Math.min((x1 - x0) / Math.max(count, 1), mob ? 92 : 176), pdT = Math.min(sp * 0.84, mob ? 74 : 150), cx = (x0 + x1) / 2;
    const r = cv.getBoundingClientRect(), live = performance.now() / 1000 - ptr.t < 2.5 && !COARSE, px = ptr.x - r.left, py = ptr.y - r.top;
    if (count !== prev) { S.forEach((a, i) => { if (i < count && i >= prev) a.wait = (i - prev) * 0.07; }); prev = count; }
    const tips = [];
    S.forEach((a, i) => {
      const on = i < count, tx = cx + (i - (Math.max(count, 1) - 1) / 2) * sp;
      if (on && !a.on && a.g < 0.05) { a.x = tx; a.pd = pdT; }
      a.on = on; if (on) { a.x = lerp(a.x, tx, f); a.pd = lerp(a.pd, pdT, f); }
      if (a.wait > 0) { a.wait -= dt; } else if (RM) { a.g = on ? 1 : 0; } else { a.v += ((on ? 1 : 0) - a.g) * 90 * dt; a.v *= Math.pow(0.0006, dt); a.g += a.v * dt; }
      if (a.g < 0.01 && !on) return;
      const pd = a.pd, baseY = h + 46, tip0 = h * (mob ? 0.66 : 0.58) - (((i * 53) % 7) / 6) * h * (mob ? 0.1 : 0.13);
      const near = live ? Math.max(0, 1 - Math.hypot(px - a.x, (py - tip0) * 0.6) / (sp * 0.9)) : 0; a.lift = lerp(a.lift, near, 1 - Math.pow(0.01, dt));
      const rise = (1 - a.g) * (baseY - tip0 + pd), tipY = tip0 + rise - a.lift * pd * 0.16 + Math.sin(tt * 1.3 + a.ph) * 5, tipX = a.x + Math.sin(tt * 0.9 + a.ph) * 6;
      const dir = i % 2 ? 1 : -1, L = baseY + rise - tipY, wB = Math.max(pd * 0.235, mob ? 9 : 17), bx = a.x + dir * sp * 0.12 + (mob ? 0 : sp * 0.25);
      const K = [[bx, baseY + rise, wB], [bx + Math.sin(tt * 0.8 + a.ph) * L * 0.05 - dir * L * 0.1, tipY + L * 0.64, wB * 0.9], [tipX + dir * L * 0.07 + Math.sin(tt * 1.1 + a.ph + 1) * L * 0.03, tipY + L * 0.32, wB * 0.68], [tipX - dir * pd * 0.16, tipY + pd * 0.6, wB * 0.46], [tipX + dir * pd * 0.3, tipY + pd * 0.58, wB * 0.34], [tipX + dir * pd * 0.57, tipY + pd * 0.26, wB * 0.24], [tipX + dir * pd * 0.5, tipY - pd * 0.1, wB * 0.13]];
      const P = [];
      for (let s = 0; s < K.length - 1; s++) for (let j = 0; j < 9; j++) { const q = j / 9, p0 = K[Math.max(0, s - 1)], p1 = K[s], p2 = K[s + 1], p3 = K[Math.min(K.length - 1, s + 2)], cr = (n) => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * q + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * q * q + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * q * q * q); P.push({ x: cr(0), y: cr(1), w: Math.max(1, cr(2)) }); }
      ribbon(P, k, -dir);
      a.tilt = lerp(a.tilt, Math.sin(tt * 0.9 + a.ph) * 0.07 + a.v * 0.12, 0.2);
      if (T.n >= 10) plate(imgs[(i + 3) % 8], tipX + dir * pd * 0.1, tipY - pd * 0.3, pd * 0.9, -a.tilt, clamp(a.g));
      plate(imgs[i], tipX, tipY, pd, a.tilt, clamp(a.g * 1.05));
      tips[i] = [tipX, tipY, pd];
    });
    /* nove: um prato a mais do que bracos, passando de mao em mao */
    if (T.n === 9 && !burl && tips.length === 8 && tips.every(Boolean)) { jug += dt * 1.15; const u = jug % 8, i = u | 0, q = u - i, a = tips[i], b = tips[(i + 1) % 8]; plate(imgs[(i + 5) % 8], lerp(a[0], b[0], q), lerp(a[1], b[1], q) - a[2] * 0.75 - Math.sin(q * Math.PI) * a[2] * 0.9, a[2] * 0.8, q * 6.28, 1); }
  });
}

/* ---------- 3. o lugar: trilho preso + tire a foto ---------- */
{
  const sec = $('#place'), tr = $('#placeTrack'), cnt = $('#snapN'); let taken = 0;
  /* vale tambem com Reduzir Movimento: o trilho so anda quando a pessoa rola, 1 para 1 */
  { const size = () => { sec.style.height = innerHeight + Math.max(0, tr.scrollWidth - innerWidth) + 'px'; }; size(); addEventListener('resize', size); addEventListener('load', size); onFrame(sec, () => { tr.style.transform = `translate3d(${-prog(sec) * Math.max(0, tr.scrollWidth - innerWidth)}px,0,0)`; }); }
  /* teclado: a foto em foco entra na tela pela rolagem da pagina; o proprio trilho nunca rola por dentro */
  const stick = tr.parentElement; stick.addEventListener('scroll', () => { if (stick.scrollLeft) stick.scrollLeft = 0; });
  tr.addEventListener('focusin', (e) => {
    const r = e.target.getBoundingClientRect(); if (r.left >= 0 && r.right <= innerWidth && !stick.scrollLeft) return;
    if (!e.target.matches(':focus-visible')) return;
    stick.scrollLeft = 0; const max = Math.max(1, tr.scrollWidth - innerWidth), x = e.target.getBoundingClientRect().left - tr.getBoundingClientRect().left + r.width / 2 - innerWidth / 2;
    const y = sec.getBoundingClientRect().top + scrollY + clamp(x / max) * (sec.offsetHeight - innerHeight);
    if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo({ top: y, behavior: 'instant' });
  });
  const flash = document.createElement('div'); flash.className = 'flash'; document.body.append(flash);
  $$('[data-shot]').forEach((fig, i) => $('button', fig).addEventListener('click', () => {
    if (!RM) flash.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' });
    if (fig.classList.contains('taken')) return; fig.style.setProperty('--tilt', (i % 2 ? 1 : -1) * (1 + (i * 7 % 3) * 0.5) + 'deg'); fig.classList.add('taken'); cnt.textContent = ++taken; track('photo_snap', { n: taken });
  }));
}

/* ---------- 4. um sabado: o relogio anda com a rolagem ---------- */
{
  const day = $('#day'), out = $('#dayTime'), clock = $('.day-clock', day), ms = $$('.moment', day), SUN = ['#FFC91D', '#E65FA8', '#D9F2F6'];
  if (day) onFrame(day, () => {
    const mid = innerHeight * 0.55; let m = 630, si = 0;
    ms.forEach((el, i) => { const r = el.getBoundingClientRect(); if (r.top <= mid) { const p = clamp((mid - r.top) / r.height); m = lerp(+el.dataset.from, +el.dataset.to, p); si = i; } });
    out.textContent = fmt(Math.round(m / 15) * 15); clock.style.setProperty('--sun', SUN[si]);
  });
}

/* ---------- 6. festa ---------- */
{
  const ROOMS = [['Patrón Room', 10, 0, 'Tucked away and mostly private. Birthdays, clients, milestones.'], ['The Jungle Room', 32, 40, 'Semi-private and green all over. Showers, team dinners.'], ['The Runway', 40, 0, 'Group seating in the main dining room, in the middle of it all.'], ['The Bar', 45, 75, 'Neon touches and a reserved area for your group.'], ['The Chandelier Room', 50, 75, 'Under the flower chandeliers. Rehearsal dinners, big birthdays, work parties.'], ['Full buyout', 200, 200, 'The whole place, just your people.']];
  const box = $('#rooms'), g = $('#guests'), num = $('#gNum'), hint = $('#gHint'), tel = `<a href="tel:+16174246711">${PHONE}</a>`;
  ROOMS.forEach(([n, s, st, l]) => { const el = document.createElement('div'); el.className = 'room'; el.innerHTML = `<b>${n}</b><small>${n === 'Full buyout' ? 'up to 200' : [s && `${s} seated`, st && `${st} standing`].filter(Boolean).join(', ')}</small><canvas aria-hidden="true"></canvas><p>${l}</p>`; box.append(el); });
  const els = $$('.room', box);
  function paint() {
    const v = +g.value; num.innerHTML = v > 200 ? '200<sup>+</sup>' : v; g.style.setProperty('--pc', ((v - 9) / 201) * 100 + '%');
    let best = ROOMS.findIndex((r) => r[1] >= v), standing = false; if (v === 9) best = -1;
    if (v > 50 && v <= 75) { best = -2; standing = true; } else if (v > 75 && v <= 200) best = 5; else if (v > 200) best = -1;
    hint.innerHTML = v === 9 ? `Nine is one more than a table online. Request your date and we’ll sort it out, or call ${tel}.` : v > 200 ? `More than 200? Call us: ${tel}.` : v > 75 ? `That’s bigger than any one space. Take the whole place, or call and we’ll work it out: ${tel}.` : standing ? `For ${v}, The Bar or The Chandelier Room works standing. Need seats for everyone? Call us: ${tel}.` : `For ${v} seated, start with ${ROOMS[best][0].replace(/^The /, 'The ').replace('Patrón Room', 'the Patrón Room')}.`;
    els.forEach((el, i) => {
      const cap = Math.max(ROOMS[i][1], ROOMS[i][2]), fits = best === i || (standing && (i === 3 || i === 4)); el.classList.toggle('fit', fits); el.classList.toggle('no', cap < v);
      const cv = $('canvas', el), { d: dd, w, h } = fit(cv, 2), c = cv.getContext('2d'); if (!w) return; c.setTransform(dd, 0, 0, dd, 0, 0); c.clearRect(0, 0, w, h);
      const gap = (w * 0.47) / Math.sqrt(cap), rr = Math.max(1.5, gap * 0.74);
      for (let j = 0; j < cap; j++) { const a = j * 2.39996, q = gap * Math.sqrt(j + 0.5), x = w / 2 + Math.cos(a) * q, y = h / 2 + Math.sin(a) * q, on = j < v && cap >= v, dot = (rad, colr) => { c.beginPath(); c.arc(x, y, rad, 0, 6.2832); c.fillStyle = colr; c.fill(); }; if (on) { dot(rr, '#12344a'); dot(rr * 0.88, '#fff'); dot(rr * 0.72, '#8fd3e6'); dot(rr * 0.48, '#322B52'); dot(rr * 0.26, '#C24272'); } else dot(rr * 0.6, fits ? 'rgba(2,12,16,.26)' : 'rgba(255,255,255,.26)'); }
    });
  }
  g.addEventListener('input', paint); addEventListener('resize', paint); new IntersectionObserver(paint).observe(box); houseSubs.push(() => setTimeout(paint, 60)); paint();
  const setGuests = (v) => { g.value = v; paint(); };
  $$('[data-party]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); setGuests(+a.dataset.party || 10); goTo($('#party'), () => g.focus({ preventScroll: true })); }));

  /* pedido em 3 passos (simulado na previa) */
  const form = $('#req'), steps = $$('[data-step]', form), dots = $$('.req-steps i', form), date = $('#reqDate'), flex = $('#reqFlex'), soon = $('#reqSoon'); let started = false;
  const chip = (name) => { const b = $(`.chips[data-name=${name}] [aria-pressed=true]`, form); return b ? b.textContent : ''; };
  const show = (n) => { steps.forEach((s) => { s.hidden = s.dataset.step !== String(n); }); dots.forEach((d, i) => d.classList.toggle('on', n === 'done' || i < n)); const s = steps.find((x) => !x.hidden), f = n === 'done' ? s : $('input,button', s); if (f) f.focus({ preventScroll: true }); };
  const today = nowET().date; date.min = today;
  date.addEventListener('change', () => { soon.hidden = !(date.value && date.value <= addDays(today, 1)); });
  const errs = (k, on) => { const e = $(`[data-err=${k}]`, form); if (e) e.hidden = !on; return on; };
  form.addEventListener('click', (e) => {
    const nx = e.target.closest('[data-next]'), bk = e.target.closest('[data-back]'); if (!nx && !bk) return; const cur = +e.target.closest('[data-step]').dataset.step;
    if (!started) { started = true; track('party_request_start', { guests: +g.value }); }
    if (bk) return show(cur - 1);
    if (cur === 2 && errs('date', !date.value && !flex.checked)) return; show(cur + 1);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const name = $('#reqName').value.trim(), mail = $('#reqEmail').value.trim(), ph = $('#reqPhone').value.replace(/\D/g, '');
    const bad = [errs('name', name.length < 2), errs('contact', !(okMail(mail) || ph.length >= 10))].some(Boolean); if (bad) { (name.length < 2 ? $('#reqName') : $('#reqEmail')).focus(); return; }
    $('#doneName').textContent = name.split(' ')[0];
    const when = flex.checked || !date.value ? 'flexible date' : new Date(date.value + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
    $('#doneLine').textContent = [`${num.textContent} people`, chip('occasion'), chip('style'), when].filter(Boolean).join(', ') + '.';
    track('party_request_submit', { guests: +g.value, occasion: chip('occasion'), preview: true }); show('done');
  });
}

/* ---------- 7. calendario: o que passou some ---------- */
{ const today = nowET().date, li = $$('.tix li'); li.forEach((el) => { if (el.dataset.date < today) el.remove(); }); if (!$('.tix li')) { const s = $('#calendar'); if (s) s.remove(); $$('a[href="#calendar"]').forEach((a) => a.remove()); } }

/* ---------- 11. boneco: cutuca e ele reage ---------- */
{
  const wrap = $('.doll-wrap'), btn = $('#doll'), say = $('#dollSay'), tip = $('.doll-tip');
  if (wrap && btn) {
    const SAY = ['Hey.', 'That tickles.', 'Easy on the hair.', 'Again? Fine.', 'Okay. Now sign up.'];
    const G = !RM && typeof gsap !== 'undefined' ? gsap : null;
    const settle = { scaleX: 1, scaleY: 1, duration: 0.8, ease: 'elastic.out(1.1,0.35)' };
    let n = 0, hide = 0, down = false;
    const MOVES = G ? [
      () => G.timeline().to(btn, { scaleY: 0.84, scaleX: 1.12, duration: 0.1, ease: 'power2.out' }).to(btn, { y: -64, scaleY: 1.08, scaleX: 0.94, duration: 0.26, ease: 'power2.out' }).to(btn, { y: 0, duration: 0.22, ease: 'power2.in' }).to(btn, { scaleY: 0.88, scaleX: 1.1, duration: 0.07 }).to(btn, settle),
      () => { const tl = G.timeline().to(btn, { scaleX: 1.05, scaleY: 1.05, duration: 0.1 }); [-10, 10, -8, 8, -5, 5, -2, 0].forEach((x) => tl.to(btn, { x, duration: 0.055, ease: 'none' })); return tl.to(btn, settle); },
      () => G.timeline().to(btn, { scaleX: 1, scaleY: 1, duration: 0.2 }).fromTo(btn, { rotation: -17 }, { rotation: 0, duration: 1.6, ease: 'elastic.out(1.3,0.18)' }, 0),
      () => G.timeline().to(btn, { scaleX: 1, scaleY: 1, duration: 0.2 }).to(btn, { y: -48, duration: 0.32, ease: 'power2.out' }, 0).to(btn, { rotationY: 360, duration: 0.8, ease: 'power2.inOut' }, 0).to(btn, { y: 0, duration: 0.5, ease: 'bounce.out' }, 0.42).set(btn, { rotationY: 0 }),
    ] : [];
    const salt = (x, y) => {
      for (let i = 0; i < 18; i++) {
        const s = document.createElement('i'), a = -Math.PI * (0.08 + Math.random() * 0.84), d = 60 + Math.random() * 150, sz = 4 + Math.random() * 6, dy = Math.sin(a) * d;
        s.className = i % 4 ? 'grain' : 'grain c'; s.style.cssText = `left:${x - sz / 2}px;top:${y - sz / 2}px;width:${sz}px;height:${sz}px`; wrap.append(s);
        G.to(s, { x: Math.cos(a) * d, rotation: Math.random() * 540 - 270, duration: 0.95, ease: 'power1.out' });
        G.timeline({ onComplete: () => s.remove() }).to(s, { y: dy, duration: 0.34, ease: 'power2.out' }).to(s, { y: dy + 190, opacity: 0, duration: 0.6, ease: 'power2.in' });
      }
    };
    if (G) {
      G.set(btn, { transformPerspective: 900 });
      const rel = () => { if (down) { down = false; G.to(btn, settle); } };
      btn.addEventListener('pointerdown', () => { down = true; G.to(btn, { scaleY: 0.93, scaleX: 1.05, duration: 0.12, overwrite: 'auto' }); });
      btn.addEventListener('pointerleave', rel); btn.addEventListener('pointercancel', rel);
      if (!COARSE) { const sec = wrap.closest('section'), lean = G.quickTo(wrap, 'rotation', { duration: 0.7, ease: 'power3' }); sec.addEventListener('pointermove', (e) => { const r = wrap.getBoundingClientRect(); lean(clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth * 0.5), -1, 1) * 5); }); sec.addEventListener('pointerleave', () => lean(0)); }
    }
    btn.addEventListener('click', (e) => {
      const r = wrap.getBoundingClientRect(), key = !e.detail, x = key ? r.width * 0.5 : e.clientX - r.left, y = key ? r.height * 0.35 : e.clientY - r.top;
      down = false;
      if (G) { G.killTweensOf(btn); G.set(btn, { x: 0, y: 0, rotation: 0, rotationY: 0 }); MOVES[n % MOVES.length](); salt(x, y); }
      else if (btn.animate) btn.animate([{ transform: 'none' }, { transform: 'scale(1.03,.96)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
      say.textContent = SAY[n % SAY.length]; say.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => say.classList.remove('on'), 2400);
      if (tip) tip.classList.add('off');
      n++; track('doll_poke', { count: n });
    });
  }
}

/* ---------- entradas ---------- */
if (!RM && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
  /* a altura da pagina muda (slider da festa, casa, fontes): recalcula os gatilhos */
  if ('ResizeObserver' in window) { let rt = 0, lastH = document.documentElement.scrollHeight; new ResizeObserver(() => { const hh = document.documentElement.scrollHeight; if (Math.abs(hh - lastH) < 2) return; lastH = hh; clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 220); }).observe(document.body); }
  gsap.registerPlugin(ScrollTrigger); if (lenis) lenis.on('scroll', ScrollTrigger.update);
  gsap.from('.hero-in > *', { y: 34, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out', delay: 0.15, clearProps: 'transform' });
  $$('.h2,.m-h').filter((el) => !el.closest('.place')).forEach((el) => {
    const walk = (n) => [...n.childNodes].forEach((ch) => { if (ch.nodeType === 3) { const fr = document.createDocumentFragment(); ch.textContent.split(/(\s+)/).forEach((wd) => { if (!wd.trim()) { fr.append(wd); return; } const o = document.createElement('span'); o.className = 'wd'; o.style.cssText = 'display:inline-block;will-change:transform'; o.textContent = wd; fr.append(o); }); ch.replaceWith(fr); } else if (ch.nodeType === 1) walk(ch); });
    if (!el.dataset.live) walk(el);
    gsap.from(el.querySelectorAll('.wd').length ? el.querySelectorAll('.wd') : el, { yPercent: 70, rotate: 4, opacity: 0, duration: 0.85, stagger: 0.06, ease: 'back.out(1.5)', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  $$('.lead,.dishes li,.m-when,.party-card,.tix li,.spot,.faq details,.join,.chef-pic,.end-live,.end-tel').filter((el) => !el.closest('.place,.hero')).forEach((el) => gsap.from(el, { y: 44, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
  $$('.m-pic img').forEach((im) => gsap.fromTo(im, { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: im.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('.m-pic').forEach((p) => gsap.from(p, { clipPath: 'inset(18% 18% 18% 18% round 28px)', duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 82%' } }));
  gsap.to('.chef-pic img', { rotate: 50, ease: 'none', scrollTrigger: { trigger: '.chef', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.octo-bg', { scale: 1.16 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.octo', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.octo-tag', { rotate: 24, scale: 0.4, opacity: 0, duration: 0.9, ease: 'back.out(2)', scrollTrigger: { trigger: '.octo', start: 'top 45%' } });
  addEventListener('load', () => ScrollTrigger.refresh());
}

/* Reduzir Movimento: as entradas viram um fade, sem deslocar nada */
if (RM && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
  if ('ResizeObserver' in window) { let rt = 0, lastH = document.documentElement.scrollHeight; new ResizeObserver(() => { const hh = document.documentElement.scrollHeight; if (Math.abs(hh - lastH) < 2) return; lastH = hh; clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 220); }).observe(document.body); }
  $$('.h2,.m-h,.lead,.dishes li,.m-when,.m-pic,.party-card,.tix li,.spot,.faq details,.join,.chef-pic,.end-live,.end-tel').filter((el) => !el.closest('.place,.hero')).forEach((el) => gsap.from(el, { opacity: 0, duration: 0.6, ease: 'none', scrollTrigger: { trigger: el, start: 'top 94%' } }));
  addEventListener('load', () => ScrollTrigger.refresh());
}

if (root.dataset.hero === 'v2' && window.CSHeroV2) window.CSHeroV2({ n: () => T.n }); else { CS.sea().catch((e) => console.warn(e)); arms(); }
})();

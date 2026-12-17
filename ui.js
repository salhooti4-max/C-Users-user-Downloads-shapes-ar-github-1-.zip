// أدوات الواجهة: رسم الأشكال SVG، القصاصات الاحتفالية، الشخصية المرشدة
import { SHAPES } from './data.js';
import { Sound } from './sound.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** رسم شكل ثنائي الأبعاد بإطار سميك وظل خفيف */
export function shapeSVG(type, { size = 120, color, dark, rot = 0, tall = false, dots = false, scale = 1 } = {}) {
  const s = SHAPES[type];
  const fill = color || s.color;
  const stroke = dark || s.dark;
  let inner = '';
  let pts = [];
  if (type === 'circle') {
    const r = 36 * scale;
    inner = `<circle cx="50" cy="50" r="${r}"/>`;
  } else {
    let w, hh;
    if (type === 'square') { w = hh = 62 * scale; }
    else { w = (tall ? 42 : 86) * scale; hh = (tall ? 86 : 42) * scale; }
    const x = 50 - w / 2, y = 50 - hh / 2;
    inner = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="1.5"/>`;
    pts = [[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]];
  }
  const dotsSvg = dots ? pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#FFD400" stroke="${stroke}" stroke-width="2"/>`).join('') : '';
  return `<svg class="shape-svg" viewBox="-6 -6 112 112" width="${size}" height="${size}" aria-hidden="true">
    <g transform="rotate(${rot} 50 50)">
      <g transform="translate(3 5)" fill="${stroke}" opacity=".25">${inner}</g>
      <g fill="${fill}" stroke="${stroke}" stroke-width="5" stroke-linejoin="round">${inner}</g>
      <g fill="none" stroke="#fff" stroke-width="2.5" opacity=".35" transform="translate(50 50) scale(.78) translate(-50 -50)">${inner}</g>
      ${dotsSvg}
    </g></svg>`;
}

// ===== القصاصات الاحتفالية =====
const cv = () => $('#confetti');
let parts = [];
let raf = 0;
export function confetti(amount = 120, origin) {
  const c = cv(); if (!c) return;
  const W = (c.width = innerWidth * devicePixelRatio);
  const H = (c.height = innerHeight * devicePixelRatio);
  const colors = ['#FF6B6B', '#FFC93C', '#4DA3FF', '#4CC76A', '#9B6BFF', '#FF8FD0'];
  const ox = origin ? origin.x * devicePixelRatio : W / 2;
  const oy = origin ? origin.y * devicePixelRatio : H * 0.35;
  for (let i = 0; i < amount; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (4 + Math.random() * 9) * devicePixelRatio;
    parts.push({
      x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6 * devicePixelRatio,
      r: (5 + Math.random() * 7) * devicePixelRatio, c: colors[i % colors.length],
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, k: i % 3, life: 0
    });
  }
  if (!raf) loop();
}
function loop() {
  const c = cv(); const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  parts.forEach((p) => {
    p.life++; p.vy += 0.35 * devicePixelRatio; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c;
    if (p.k === 0) g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
    else if (p.k === 1) { g.beginPath(); g.arc(0, 0, p.r / 2.4, 0, 7); g.fill(); }
    else { g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? p.r / 4 : p.r / 1.8; const a = i * Math.PI / 5; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill(); }
    g.restore();
  });
  parts = parts.filter((p) => p.y < c.height + 40 && p.life < 260);
  if (parts.length) raf = requestAnimationFrame(loop);
  else { raf = 0; g.clearRect(0, 0, c.width, c.height); }
}

/** نجمة تطير من عنصر إلى عدّاد النجوم */
export function flyStar(fromEl) {
  const target = $('#star-count');
  if (!fromEl || !target) return;
  const a = fromEl.getBoundingClientRect(); const b = target.getBoundingClientRect();
  const s = h('<div class="fly-star">⭐</div>');
  s.style.left = a.left + a.width / 2 + 'px'; s.style.top = a.top + a.height / 2 + 'px';
  document.body.appendChild(s);
  requestAnimationFrame(() => {
    s.style.transform = `translate(${b.left - a.left - a.width / 2}px, ${b.top - a.top - a.height / 2}px) scale(.6)`;
    s.style.opacity = '0.3';
  });
  setTimeout(() => s.remove(), 900);
}

export function toast(msg, ms = 2200) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), ms);
}

// ===== الشخصية المرشدة: البومة نور =====
export const MASCOT_SVG = `
<svg viewBox="0 0 120 130" class="owl" aria-hidden="true">
  <ellipse cx="60" cy="124" rx="34" ry="5" fill="#000" opacity=".12"/>
  <g class="owl-body">
    <path d="M28 30 L22 8 L44 22 Z" fill="#7B4FE0"/><path d="M92 30 L98 8 L76 22 Z" fill="#7B4FE0"/>
    <ellipse cx="60" cy="72" rx="42" ry="50" fill="#9B6BFF"/>
    <ellipse cx="60" cy="88" rx="27" ry="30" fill="#E9DDFF"/>
    <path d="M46 80 q4 4 8 0 M58 92 q4 4 8 0 M46 102 q4 4 8 0 M66 80 q4 4 8 0" stroke="#C7B2FF" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path class="wing-l" d="M20 70 q-14 18 2 38 q10 -12 8 -36z" fill="#7B4FE0"/>
    <path class="wing-r" d="M100 70 q14 18 -2 38 q-10 -12 -8 -36z" fill="#7B4FE0"/>
    <circle cx="42" cy="50" r="17" fill="#fff"/><circle cx="78" cy="50" r="17" fill="#fff"/>
    <g class="pupils"><circle cx="44" cy="52" r="8" fill="#2B1B4D"/><circle cx="76" cy="52" r="8" fill="#2B1B4D"/>
      <circle cx="47" cy="48" r="3" fill="#fff"/><circle cx="79" cy="48" r="3" fill="#fff"/></g>
    <g class="lids"><rect x="24" y="32" width="36" height="0" fill="#9B6BFF"/><rect x="60" y="32" width="36" height="0" fill="#9B6BFF"/></g>
    <path class="beak" d="M54 62 L66 62 L60 73 Z" fill="#FFB020" stroke="#E08A00" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="30" cy="66" r="5" fill="#FF8FB8" opacity=".6"/><circle cx="90" cy="66" r="5" fill="#FF8FB8" opacity=".6"/>
    <path d="M38 120 l-4 6 M44 121 l0 6 M76 121 l0 6 M82 120 l4 6" stroke="#FFB020" stroke-width="4" stroke-linecap="round"/>
    <g class="cap"><path d="M34 18 L60 6 L86 18 L60 30 Z" fill="#2B1B4D"/><rect x="50" y="20" width="20" height="9" rx="2" fill="#2B1B4D"/>
      <path d="M86 18 L88 34" stroke="#FFC93C" stroke-width="2.5"/><circle cx="88" cy="36" r="3.5" fill="#FFC93C"/></g>
  </g>
</svg>`;

export const Mascot = {
  el: null, bubble: null, _t: 0,
  init() {
    this.el = $('#mascot');
    this.el.querySelector('.mascot-art').innerHTML = MASCOT_SVG;
    this.bubble = this.el.querySelector('.bubble');
    this.el.querySelector('.mascot-art').addEventListener('click', () => {
      this.jump();
      if (this._last) this.say(this._last.text, this._last.opts);
    });
    // رمش العينين
    setInterval(() => { this.el.classList.add('blink'); setTimeout(() => this.el.classList.remove('blink'), 160); }, 3800);
  },
  /** تقول الشخصية جملة: تُعرض في الفقاعة وتُنطق */
  say(text, { speak = true, mood = 'normal', ms = 5200, speakText } = {}) {
    this._last = { text, opts: { speak, mood, ms, speakText } };
    this.bubble.textContent = text;
    this.el.classList.add('talking', 'show-bubble');
    this.el.dataset.mood = mood;
    clearTimeout(this._t);
    this._t = setTimeout(() => this.el.classList.remove('show-bubble'), ms);
    const done = speak ? Sound.speak(speakText || text) : Promise.resolve();
    done.then(() => this.el.classList.remove('talking'));
    if (!speak) setTimeout(() => this.el.classList.remove('talking'), 1200);
    return done;
  },
  cheer() { this.el.classList.remove('cheer'); void this.el.offsetWidth; this.el.classList.add('cheer'); },
  jump() { this.el.classList.remove('jump'); void this.el.offsetWidth; this.el.classList.add('jump'); },
  hush() { this.el.classList.remove('show-bubble'); }
};

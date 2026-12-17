// صفحة الألعاب: أربعة أنشطة تفاعلية
import { SHAPES, NUM_WORDS, toAr, pick, shuffle, PRAISE, ENCOURAGE } from './data.js';
import { $, $$, h, confetti, shapeSVG, toast, Mascot, sleep } from './ui.js';
import { Sound } from './sound.js';
import { addStar, progress } from './state.js';
import { getViewer } from './viewer.js';
import { applyTap } from './shapes3d.js';

const COLORS = ['#FF6B6B', '#4DA3FF', '#4CC76A', '#FFC93C', '#9B6BFF', '#FF8FD0', '#00C2C7', '#FF9F43'];
export function shade(hex, p = -0.38) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + c * p)));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
/** شكل بلون ودوران وحجم عشوائي — حتى لا يعتمد الطفل على اللون أو الوضع */
export function variantSVG(type, size = 110) {
  const color = pick(COLORS);
  const rot = type === 'circle' ? 0 : pick([0, 0, 12, -15, 25]);
  return shapeSVG(type, { size, color, dark: shade(color), rot, tall: Math.random() < 0.4, scale: 0.8 + Math.random() * 0.2 });
}
const PLURAL = { circle: 'الدوائر', square: 'المربعات', rectangle: 'المستطيلات' };

const GAMES = [
  { id: 'edges', icon: '📏', cls: 'btn-coral', title: 'اضغط على الأضلاع وعُدّها', sub: 'الأضلاع تضيء عند العدّ' },
  { id: 'verts', icon: '🔴', cls: 'btn-sky', title: 'اضغط على الرؤوس وحدّد عددها', sub: 'الرؤوس نقاط ملوّنة' },
  { id: 'choose', icon: '🔍', cls: 'btn-grape', title: 'اختر الشكل الصحيح', sub: 'حسب الأضلاع والرؤوس' },
  { id: 'sort', icon: '🧩', cls: 'btn-grass', title: 'ميّز بين الأشكال', sub: 'دائرة أم مربع أم مستطيل؟' }
];

const CLUES = [
  { answer: 'circle', sides: 0, verts: 0, text: 'شكل ليس له أضلاع مستقيمة ولا رؤوس.' },
  { answer: 'square', sides: 4, verts: 4, text: 'شكل له ٤ أضلاع مستقيمة متساوية في الطول، و٤ رؤوس.' },
  { answer: 'rectangle', sides: 4, verts: 4, text: 'شكل له ٤ أضلاع مستقيمة: ضلعان طويلان وضلعان قصيران، و٤ رؤوس.' },
  { answer: 'circle', sides: 0, verts: 0, text: 'شكل حدّه خطّ منحنٍ، وليس له زوايا.' },
  { answer: 'square', sides: 4, verts: 4, text: 'شكل له ٤ رؤوس، وكل أضلاعه بالطول نفسه.' },
  { answer: 'rectangle', sides: 4, verts: 4, text: 'شكل له ٤ رؤوس، وكل ضلعين متقابلين متساويان، لكن ليست كل أضلاعه متساوية.' }
];

let ctx = { go: null };
let run = null; // حالة النشاط الجاري

export const Games = {
  init(c) { ctx = c; },

  renderMenu() {
    const grid = $('#games-grid');
    grid.innerHTML = '';
    GAMES.forEach((g) => {
      const best = progress.get(g.id);
      const b = h(`<button class="game-card ${g.cls}">
        ${best ? `<span class="done">${'⭐'.repeat(best)}</span>` : ''}
        <span class="gi">${g.icon}</span><span>${g.title}</span><small>${g.sub}</small></button>`);
      b.addEventListener('click', () => { Sound.tap(); this.start(g.id); });
      grid.appendChild(b);
    });
    Mascot.say('اختر نشاطًا لنلعب معًا!');
  },

  start(id) {
    const g = GAMES.find((x) => x.id === id);
    let rounds;
    if (id === 'edges' || id === 'verts') rounds = shuffle(['square', 'rectangle', 'circle']).map((t) => ({ type: t }));
    else if (id === 'choose') rounds = shuffle(CLUES);
    else rounds = shuffle(['circle', 'square', 'rectangle', 'circle', 'square', 'rectangle']).map((t, i) => ({ type: t, kind: i % 2 ? 'find' : 'name' }));
    ctx.go('play');
    run = { id, g, rounds, i: 0, score: 0 };
    document.getElementById('top-title').textContent = g.title;
    this.round();
  },

  leave() {
    getViewer().unmount();
    run = null;
  },

  dots() {
    $('#play-dots').innerHTML = run.rounds.map((_, k) => `<i class="${k < run.i ? 'ok' : k === run.i ? 'now' : ''}"></i>`).join('');
  },

  round() {
    if (!run) return;
    if (run.i >= run.rounds.length) return this.finish();
    this.dots();
    run.firstTry = true; run.solved = false;
    const r = run.rounds[run.i];
    const body = $('#play-body');
    body.innerHTML = '';
    if (run.id === 'edges' || run.id === 'verts') this.countRound(body, r.type, run.id === 'edges' ? 'edges' : 'vertices');
    else if (run.id === 'choose') this.chooseRound(body, r);
    else if (r.kind === 'name') this.nameRound(body, r.type);
    else this.findRound(body, r.type);
  },

  // ---------- النشاطان ١ و٢: العدّ بالضغط ----------
  countRound(body, type, mode) {
    const edges = mode === 'edges';
    const title = edges ? 'اضغط على كل ضلع مستقيم وعُدّه' : 'اضغط على كل رأس وعُدّه';
    const q = edges ? 'كم ضلعًا مستقيمًا لهذا الشكل؟' : 'كم رأسًا لهذا الشكل؟';
    const card = h(`<div class="q-card">
      <div class="q-title">${title}<button class="speak-btn" aria-label="استمع">🔊</button></div>
      <div class="play-stage"><div class="stage-count">${edges ? '📏' : '🔴'} <span>٠</span></div><div class="stage-hint">👆 اضغط للعدّ • اسحب لتدوير الشكل</div></div>
      <div class="q-title" style="margin-top:12px">${q}</div>
      <div class="answers">${[0, 2, 3, 4].map((n) => `<button class="ans" data-n="${n}">${toAr(n)}</button>`).join('')}</div>
      <div class="next-row"></div></div>`);
    body.appendChild(card);
    const v = getViewer();
    v.mount(card.querySelector('.play-stage'));
    v.mode = mode;
    v.setShape(type);
    const countEl = card.querySelector('.stage-count span');
    v.onTap = (hit, pt) => {
      if (!hit) return;
      const res = applyTap(hit, mode);
      if (!res) return;
      if (res.kind === 'edge' || res.kind === 'vert') {
        Sound.count(res.n); Sound.speak(NUM_WORDS[res.n]); countEl.textContent = toAr(res.n);
        if (res.done) setTimeout(() => Mascot.say(`عددتَ ${NUM_WORDS[res.n]}! الآن اختر العدد الصحيح.`), 700);
      } else if (res.kind === 'no-edges') { Sound.pop(); Mascot.say('حدّ هذا الشكل منحنٍ، لا يوجد ضلع مستقيم لنعدّه!'); }
      else if (res.kind === 'no-verts') { Sound.pop(); Mascot.say('لا توجد أضلاع تلتقي هنا، فلا توجد رؤوس!'); }
      else if (res.kind === 'miss-edge') { Sound.tap(); toast('اضغط على الخط المستقيم على حافة الشكل'); }
      else if (res.kind === 'miss-vert') { Sound.tap(); toast('اضغط على الزاوية حيث يلتقي ضلعان'); }
      else if (res.kind === 'again') { Sound.tap(); toast('عددتَه من قبل 😊'); }
    };
    const speakQ = () => Mascot.say(`${title}، ثم أجب: ${q}`);
    card.querySelector('.speak-btn').onclick = speakQ;
    speakQ();
    const s = SHAPES[type];
    const correct = edges ? s.sides : s.verts;
    this.bindAnswers(card, (btn) => +btn.dataset.n === correct, () => {
      const what = edges ? (correct ? 'أربعة أضلاع مستقيمة' : 'صفر أضلاع مستقيمة') : (correct ? 'أربعة رؤوس' : 'صفر رؤوس');
      return `${pick(PRAISE)} ${s.name} له ${what}.`;
    }, () => (edges ? 'عُدّ الأضلاع المستقيمة المضيئة مرة أخرى.' : 'عُدّ النقاط الملوّنة عند الزوايا مرة أخرى.'));
  },

  // ---------- النشاط ٣: اختر الشكل حسب الأضلاع والرؤوس ----------
  chooseRound(body, clue) {
    const card = h(`<div class="q-card">
      <div class="q-title">أيّ شكل له هذه الصفات؟<button class="speak-btn" aria-label="استمع">🔊</button></div>
      <div class="clue-chips"><span>📏 الأضلاع المستقيمة: ${toAr(clue.sides)}</span><span class="v">🔴 الرؤوس: ${toAr(clue.verts)}</span></div>
      <p style="font-size:19px;font-weight:700;margin:8px 0">${clue.text}</p>
      <div class="answers three">${shuffle(['circle', 'square', 'rectangle']).map((t) =>
        `<button class="ans shape-opt" data-t="${t}" aria-label="${SHAPES[t].short}">${variantSVG(t, 92)}</button>`).join('')}</div>
      <div class="next-row"></div></div>`);
    body.appendChild(card);
    const speakQ = () => Mascot.say('أيّ شكل له هذه الصفات؟ ' + clue.text);
    card.querySelector('.speak-btn').onclick = speakQ; speakQ();
    this.bindAnswers(card, (b) => b.dataset.t === clue.answer,
      () => `${pick(PRAISE)} إنه ${SHAPES[clue.answer].name}.`,
      (b) => `هذا ${SHAPES[b.dataset.t].name}. ${b.dataset.t === 'circle' ? 'ليس له أضلاع ولا رؤوس.' : 'اقرأ الصفات مرة أخرى.'}`);
  },

  // ---------- النشاط ٤أ: ما اسم هذا الشكل؟ ----------
  nameRound(body, type) {
    const card = h(`<div class="q-card">
      <div class="q-title">ما اسم هذا الشكل؟<button class="speak-btn" aria-label="استمع">🔊</button></div>
      <div class="big-shape">${variantSVG(type, 190)}</div>
      <div class="answers three">${['circle', 'square', 'rectangle'].map((t) => `<button class="ans" data-t="${t}"><small>${SHAPES[t].emoji}</small>${SHAPES[t].short}</button>`).join('')}</div>
      <div class="next-row"></div></div>`);
    body.appendChild(card);
    card.querySelectorAll('.ans').forEach((b) => (b.style.fontSize = '22px'));
    const speakQ = () => Mascot.say('ما اسم هذا الشكل؟ انظر إلى أضلاعه ورؤوسه.');
    card.querySelector('.speak-btn').onclick = speakQ; speakQ();
    const s = SHAPES[type];
    this.bindAnswers(card, (b) => b.dataset.t === type,
      () => `${pick(PRAISE)} هذا ${s.name}. ${s.fact}`,
      () => type === 'circle' ? 'هل ترى أضلاعًا مستقيمة؟' : type === 'square' ? 'قارن أطوال الأضلاع: هل هي متساوية؟' : 'انظر: ضلعان طويلان وضلعان قصيران.');
  },

  // ---------- النشاط ٤ب: اضغط على كل ... ----------
  findRound(body, type) {
    const others = ['circle', 'square', 'rectangle'].filter((t) => t !== type);
    const nT = 2 + Math.floor(Math.random() * 2);
    const items = shuffle([...Array(nT).fill(type), ...Array.from({ length: 6 - nT }, () => pick(others))]);
    const card = h(`<div class="q-card">
      <div class="q-title">اضغط على كل ${PLURAL[type]}<button class="speak-btn" aria-label="استمع">🔊</button></div>
      <div class="sort-grid">${items.map((t, k) => `<button class="sort-item" data-t="${t}" data-k="${k}" aria-label="${SHAPES[t].short}">${variantSVG(t, 84)}</button>`).join('')}</div>
      <div class="next-row"></div></div>`);
    body.appendChild(card);
    const speakQ = () => Mascot.say(`اضغط على كل ${PLURAL[type]}. كم تجد منها؟`);
    card.querySelector('.speak-btn').onclick = speakQ; speakQ();
    let found = 0;
    card.querySelectorAll('.sort-item').forEach((b) => b.addEventListener('click', () => {
      if (run.solved || b.classList.contains('got')) return;
      if (b.dataset.t === type) {
        found++; b.classList.add('got'); Sound.count(found);
        if (found === nT) this.solved(card, b, `${pick(PRAISE)} وجدتَ ${NUM_WORDS[nT]} من ${PLURAL[type]}.`);
      } else {
        run.firstTry = false; Sound.wrong();
        b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
        Mascot.say(`هذا ${SHAPES[b.dataset.t].name}. ابحث عن ${PLURAL[type]}.`, { mood: 'think' });
      }
    }));
  },

  bindAnswers(card, isRight, praise, hint) {
    card.querySelectorAll('.ans').forEach((b) => b.addEventListener('click', () => {
      if (run.solved || b.classList.contains('wrong')) return;
      if (isRight(b)) {
        b.classList.add('right');
        card.querySelectorAll('.ans').forEach((x) => x !== b && x.classList.add('dim'));
        this.solved(card, b, praise(b));
      } else {
        run.firstTry = false; b.classList.add('wrong'); Sound.wrong();
        Mascot.say(pick(ENCOURAGE) + ' ' + hint(b), { mood: 'think' });
      }
    }));
  },

  solved(card, el, msg) {
    run.solved = true;
    if (run.firstTry) { run.score++; addStar(el); }
    Sound.correct(); Mascot.cheer();
    const r = el.getBoundingClientRect();
    confetti(90, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    Mascot.say(msg, { ms: 6000 });
    const next = h(`<button class="btn btn-grass">${run.i + 1 < run.rounds.length ? 'التالي ⬅' : 'النتيجة 🏁'}</button>`);
    next.onclick = () => { Sound.tap(); run.i++; this.round(); };
    card.querySelector('.next-row').appendChild(next);
  },

  async finish() {
    getViewer().unmount();
    this.dots();
    const n = run.rounds.length;
    const stars = run.score === n ? 3 : run.score >= Math.ceil(n * 0.6) ? 2 : 1;
    progress.set(run.id, stars);
    const id = run.id;
    $('#play-body').innerHTML = '';
    const card = h(`<div class="end-card">
      <h2>${stars === 3 ? 'مذهل! 🎉' : stars === 2 ? 'أحسنت! 👏' : 'محاولة جميلة! 💪'}</h2>
      <div class="end-stars">${[1, 2, 3].map((k) => `<span class="${k <= stars ? '' : 'off'}">⭐</span>`).join('')}</div>
      <p style="font-size:20px;font-weight:700">أجبتَ من المحاولة الأولى عن ${toAr(run.score)} من ${toAr(n)}</p>
      <div class="next-row"><button class="btn btn-coral" data-a="again">🔁 العب مرة أخرى</button><button class="btn btn-sky" data-a="menu">🎮 نشاط آخر</button></div></div>`);
    $('#play-body').appendChild(card);
    card.querySelector('[data-a=again]').onclick = () => { Sound.tap(); this.start(id); };
    card.querySelector('[data-a=menu]').onclick = () => { Sound.tap(); ctx.go('games'); };
    Sound.fanfare(); confetti(180); Mascot.cheer();
    await sleep(300);
    Mascot.say(stars === 3 ? 'رائع جدًا! حصلت على ثلاث نجوم!' : 'أحسنت! يمكنك اللعب مرة أخرى لتجمع نجومًا أكثر.');
  }
};

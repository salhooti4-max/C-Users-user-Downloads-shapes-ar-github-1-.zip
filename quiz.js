// التقييم النهائي: ١٠ أسئلة تقيس المهارتين ٣٫١ و٣٫٢ مع شهادة تفاعلية
import { SHAPES, toAr, pick, shuffle, PRAISE, store } from './data.js';
import { $, h, confetti, shapeSVG, Mascot, sleep } from './ui.js';
import { Sound } from './sound.js';
import { addStar } from './state.js';
import { variantSVG } from './games.js';

const NUMS = (correct) => shuffle([...new Set([correct, 0, 2, 3, 4, 5])].slice(0, 4)).sort((a, b) => a - b);
const shapeOpts = () => shuffle(['circle', 'square', 'rectangle']).map((t) => ({ v: t, html: variantSVG(t, 80), label: SHAPES[t].short }));
const nameOpts = () => ['circle', 'square', 'rectangle'].map((t) => ({ v: t, html: SHAPES[t].short }));

function buildQuestions() {
  const qs = [
    { skill: '3.1', pic: 'square', q: 'كم ضلعًا مستقيمًا لهذا الشكل؟', a: 4, opts: NUMS(4), why: 'للمربع ٤ أضلاع مستقيمة.' },
    { skill: '3.1', pic: 'circle', q: 'كم ضلعًا مستقيمًا لهذا الشكل؟', a: 0, opts: NUMS(0), why: 'الدائرة حدّها منحنٍ، فليس لها أضلاع مستقيمة.' },
    { skill: '3.1', pic: 'rectangle', q: 'كم ضلعًا مستقيمًا لهذا الشكل؟', a: 4, opts: NUMS(4), why: 'للمستطيل ٤ أضلاع: ضلعان طويلان وضلعان قصيران.' },
    { skill: '3.2', pic: 'rectangle', dots: true, q: 'كم رأسًا لهذا الشكل؟', a: 4, opts: NUMS(4), why: 'للمستطيل ٤ رؤوس، عند كل زاوية رأس.' },
    { skill: '3.2', pic: 'circle', q: 'كم رأسًا لهذا الشكل؟', a: 0, opts: NUMS(0), why: 'الدائرة ليس لها رؤوس.' },
    { skill: '3.2', q: 'النقطة التي يلتقي عندها ضلعان تُسمّى:', a: 'vertex', opts: shuffle([{ v: 'vertex', html: 'رأس' }, { v: 'side', html: 'ضلع' }, { v: 'circle', html: 'دائرة' }]), why: 'نقطة التقاء ضلعين اسمها الرأس.' },
    { skill: '3.2', q: 'أيّ هذه الأشكال ليس له رؤوس؟', a: 'circle', opts: shapeOpts(), why: 'الدائرة ليس لها رؤوس.' },
    { skill: '3.2', q: 'أيّ هذه الأشكال له ٤ أضلاع متساوية في الطول؟', a: 'square', opts: shapeOpts(), why: 'المربع أضلاعه الأربعة متساوية.' },
    { skill: '3.2', pic: 'rectangle', q: 'ما اسم هذا الشكل؟', a: 'rectangle', opts: nameOpts(), why: 'هذا مستطيل: ضلعان طويلان وضلعان قصيران.' },
    { skill: '3.2', q: 'للدائرة ٤ رؤوس. هل هذه الجملة صحيحة؟', a: 'no', opts: [{ v: 'yes', html: '✔ صحيحة' }, { v: 'no', html: '✘ خاطئة' }], why: 'الجملة خاطئة: الدائرة ليس لها رؤوس.' }
  ];
  return qs.map((q) => ({ ...q, opts: q.opts.map((o) => (typeof o === 'number' ? { v: o, html: toAr(o) } : o)) }));
}

let ctx = {};
let st = null;

export const Quiz = {
  init(c) { ctx = c; },
  leave() { st = null; },

  enter() {
    const body = $('#quiz-body');
    const name = store.get('name', '');
    body.innerHTML = '';
    const card = h(`<div class="q-card quiz-start">
      <div style="font-size:64px">🏆</div>
      <h2 style="margin:0">التقييم النهائي</h2>
      <p style="font-size:18px;margin:6px 0">١٠ أسئلة عن الأضلاع والرؤوس والأشكال. أجب بهدوء!</p>
      <label for="kid-name" style="font-weight:800;font-size:18px">ما اسمك يا بطل؟</label>
      <input id="kid-name" maxlength="24" placeholder="اكتب اسمك هنا" value="">
      <button class="big-btn btn-grape" style="justify-content:center"><span class="bi">🚀</span><b>ابدأ التقييم</b></button></div>`);
    card.querySelector('input').value = name;
    body.appendChild(card);
    card.querySelector('button').onclick = () => {
      Sound.tap();
      const n = card.querySelector('input').value.trim();
      store.set('name', n);
      st = { qs: buildQuestions(), i: 0, score: 0, skills: { '3.1': [0, 0], '3.2': [0, 0] }, name: n };
      this.show();
    };
    Mascot.say('هذا هو التقييم النهائي. اكتب اسمك ثم اضغط ابدأ!');
  },

  show() {
    if (!st) return;
    if (st.i >= st.qs.length) return this.result();
    const q = st.qs[st.i];
    const body = $('#quiz-body');
    const isShapes = q.opts[0].html.includes('<svg');
    const cols = q.opts.length === 2 ? 'two' : q.opts.length === 3 ? 'three' : '';
    body.innerHTML = '';
    const card = h(`<div>
      <div class="progress"><i style="width:${(st.i / st.qs.length) * 100}%"></i></div>
      <div class="q-card">
        <div class="q-num">السؤال ${toAr(st.i + 1)} من ${toAr(st.qs.length)} • المهارة ${toAr(q.skill).replace('.', '٫')}</div>
        <div class="q-title">${q.q}<button class="speak-btn" aria-label="استمع">🔊</button></div>
        ${q.pic ? `<div class="big-shape" style="min-height:170px">${q.dots ? shapeSVG(q.pic, { size: 170, dots: true }) : variantSVG(q.pic, 170)}</div>` : ''}
        <div class="answers ${cols}">${q.opts.map((o) => `<button class="ans ${isShapes ? 'shape-opt' : ''}" data-v="${o.v}" ${o.label ? `aria-label="${o.label}"` : ''} style="${!isShapes && typeof o.v === 'string' ? 'font-size:22px' : ''}">${o.html}</button>`).join('')}</div>
        <div class="explain-slot"></div><div class="next-row"></div>
      </div></div>`);
    body.appendChild(card);
    const speakQ = () => Mascot.say(q.q.replace(/٤/g, 'أربعة'));
    card.querySelector('.speak-btn').onclick = speakQ; speakQ();
    let answered = false;
    card.querySelectorAll('.ans').forEach((b) => b.addEventListener('click', () => {
      if (answered) return; answered = true;
      const ok = String(b.dataset.v) === String(q.a);
      st.skills[q.skill][1]++;
      card.querySelectorAll('.ans').forEach((x) => {
        if (String(x.dataset.v) === String(q.a)) x.classList.add('right');
        else if (x !== b) x.classList.add('dim');
      });
      if (ok) {
        st.score++; st.skills[q.skill][0]++;
        Sound.correct(); Mascot.cheer();
        const r = b.getBoundingClientRect(); confetti(70, { x: r.left + r.width / 2, y: r.top });
        Mascot.say(pick(PRAISE) + ' ' + q.why);
      } else {
        b.classList.add('wrong'); Sound.wrong();
        Mascot.say('الإجابة الصحيحة باللون الأخضر. ' + q.why, { mood: 'think' });
      }
      card.querySelector('.explain-slot').appendChild(h(`<div class="explain">${ok ? '✅' : '💡'} ${q.why}</div>`));
      const nx = h(`<button class="btn btn-grass">${st.i + 1 < st.qs.length ? 'السؤال التالي ⬅' : 'النتيجة 🏁'}</button>`);
      nx.onclick = () => { Sound.tap(); st.i++; this.show(); };
      card.querySelector('.next-row').appendChild(nx);
    }));
  },

  async result() {
    const n = st.qs.length, s = st.score;
    const stars = s >= 9 ? 3 : s >= 7 ? 2 : s >= 5 ? 1 : 0;
    const msg = stars === 3 ? 'ممتاز! أنت بطل الأشكال 🏅' : stars === 2 ? 'أحسنت! أداء رائع 👏' : stars === 1 ? 'جيد! تدرّب أكثر لتصبح بطلًا 💪' : 'لا بأس! لنتعلّم مرة أخرى 🌱';
    const pct = s / n;
    const C = 2 * Math.PI * 62;
    const sk = (k, label) => {
      const [a, t] = st.skills[k];
      return `<div class="skill">المهارة ${toAr(k).replace('.', '٫')}: ${label} — <b>${toAr(a)} / ${toAr(t)}</b><div class="bar"><i style="width:${t ? (a / t) * 100 : 0}%"></i></div></div>`;
    };
    const body = $('#quiz-body');
    body.innerHTML = '';
    const card = h(`<div class="end-card">
      <h2>${msg}</h2>
      <div class="ring"><svg width="150" height="150" viewBox="0 0 150 150"><circle cx="75" cy="75" r="62" fill="none" stroke="#EEE6FF" stroke-width="16"/>
        <circle class="arc" cx="75" cy="75" r="62" fill="none" stroke="#4CC76A" stroke-width="16" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition:stroke-dashoffset 1.4s ease"/></svg>
        <b>${toAr(s)} من ${toAr(n)}</b></div>
      <div class="end-stars">${[1, 2, 3].map((k) => `<span class="${k <= stars ? '' : 'off'}">⭐</span>`).join('')}</div>
      <div class="skills">${sk('3.1', 'عدّ الأضلاع المستقيمة')}${sk('3.2', 'عدّ الرؤوس والتمييز بين الأشكال')}</div>
      ${stars >= 2 ? `<div class="cert"><div style="font-size:40px">🏅</div><h3>شهادة بطل الأشكال</h3>
        <p style="margin:2px 0">تُمنح هذه الشهادة إلى</p><div class="name">${escapeHtml(st.name) || 'البطل الصغير'}</div>
        <p style="margin:2px 0">لإتقانه التعرّف على الدائرة والمربع والمستطيل<br>وعدّ أضلاعها ورؤوسها</p>
        <div style="display:flex;justify-content:center;gap:6px;margin-top:6px">${shapeSVG('circle', { size: 46 })}${shapeSVG('square', { size: 46 })}${shapeSVG('rectangle', { size: 46 })}</div></div>` : ''}
      <div class="next-row">
        <button class="btn btn-coral" data-a="again">🔁 أعد التقييم</button>
        ${stars < 2 ? '<button class="btn btn-sky" data-a="learn">📷 راجع الدرس</button>' : '<button class="btn btn-sun" style="color:#2B1B4D" data-a="print">🖨️ اطبع الشهادة</button>'}
        <button class="btn btn-grape" data-a="home">🏠 الرئيسية</button></div></div>`);
    body.appendChild(card);
    requestAnimationFrame(() => requestAnimationFrame(() => { card.querySelector('.arc').style.strokeDashoffset = C * (1 - pct); }));
    card.querySelector('[data-a=again]').onclick = () => { Sound.tap(); this.enter(); };
    card.querySelector('[data-a=home]').onclick = () => { Sound.tap(); ctx.go('home'); };
    card.querySelector('[data-a=learn]')?.addEventListener('click', () => ctx.go('learn'));
    card.querySelector('[data-a=print]')?.addEventListener('click', () => window.print());
    if (stars) addStar(card.querySelector('.end-stars'), stars);
    Sound.fanfare(); Mascot.cheer();
    if (stars >= 2) { confetti(220); setTimeout(() => confetti(160), 700); }
    await sleep(400);
    Mascot.say(`حصلت على ${s === 10 ? 'عشر' : s} درجات من عشر. ${msg.replace(/[^\u0600-\u06FF\s!]/g, '')}`, { ms: 7000 });
  }
};

function escapeHtml(s) { return (s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

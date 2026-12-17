// نقطة البداية: التنقل بين الصفحات وصفحة التعليم بالواقع المعزز
import { SHAPES, NUM_WORDS, toAr, pick, PRAISE } from './data.js';
import { $, $$, confetti, shapeSVG, toast, Mascot } from './ui.js';
import { Sound } from './sound.js';
import { renderStars, addStar } from './state.js';
import { applyTap, resetShape } from './shapes3d.js';
import { getViewer } from './viewer.js';
import { ARSession } from './ar.js';
import { Games } from './games.js';
import { Quiz } from './quiz.js';

const TITLES = { home: 'عالم الأشكال', learn: 'تعلّم الأشكال', games: 'الألعاب', play: 'الألعاب', quiz: 'التقييم النهائي' };
const PARENT = { learn: 'home', games: 'home', quiz: 'home', play: 'games' };
let current = 'home';

// ================= التنقل =================
export function go(name, push = true) {
  if (name === current && name !== 'play') return;
  leave(current);
  current = name;
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
  document.body.dataset.screen = name;
  $('#top-title').textContent = TITLES[name] || '';
  if (push && location.hash !== '#' + name) history.pushState({ name }, '', '#' + name);
  scrollTo(0, 0);
  enter(name);
}
function enter(name) {
  if (name === 'home') Mascot.say('مرحبًا! أنا نور البومة. هيّا نتعرّف معًا على الدائرة والمربع والمستطيل!', { speak: Sound._unlocked });
  if (name === 'learn') Learn.enter();
  if (name === 'games') Games.renderMenu();
  if (name === 'quiz') Quiz.enter();
}
function leave(name) {
  if (name === 'learn') Learn.leave();
  if (name === 'play') Games.leave();
  if (name === 'quiz') Quiz.leave();
  Sound.stopSpeech();
}
window.addEventListener('popstate', () => {
  const n = (location.hash || '#home').slice(1);
  go(TITLES[n] ? n : 'home', false);
});

// ================= صفحة التعليم =================
const Learn = {
  mode: 'explore', source: null, ar: null, type: null, root: null, rewarded: new Set(), visible: new Set(),

  enter() {
    this.source = null; this.type = null; this.root = null; this.visible.clear();
    $('#learn-start').classList.remove('hidden');
    ['#learn-ui', '#scan-hint', '#ar-loading', '#info-card', '#shape-tabs', '#counter', '#found-chip'].forEach((s) => $(s).classList.add('hidden'));
    const note = $('#ar-note');
    if (!ARSession.supported()) {
      note.innerHTML = '⚠️ الكاميرا تحتاج إلى فتح الصفحة عبر رابط آمن (https) من متصفح الهاتف. يمكنك التعلّم الآن بدون كاميرا.';
    } else {
      note.innerHTML = 'تحتاج إلى <a href="cards.html" target="_blank" rel="noopener">بطاقات الأشكال المطبوعة</a> أو عرضها على شاشة أخرى.';
    }
    this.setMode('explore', true);
    Mascot.say('كيف تحب أن تتعلّم؟ بالكاميرا أم بدونها؟');
  },

  async leave() {
    document.body.classList.remove('ar-mode');
    getViewer().unmount();
    if (this.ar) { const a = this.ar; this.ar = null; await a.stop(); }
  },

  async startAR() {
    Sound.unlock();
    $('#learn-start').classList.add('hidden');
    $('#ar-loading').classList.remove('hidden');
    document.body.classList.add('ar-mode');
    this.source = 'ar';
    this.ar = new ARSession($('#ar-host'), {
      onFound: (t, r) => this.onFound(t, r),
      onLost: (t) => this.onLost(t),
      onTap: (hit, pt) => this.handleTap(hit, pt)
    });
    this.ar.mode = this.mode;
    try {
      await this.ar.start();
      if (current !== 'learn') { this.ar?.stop(); return; }
      $('#ar-loading').classList.add('hidden');
      $('#scan-hint').classList.remove('hidden');
      $('#learn-ui').classList.remove('hidden');
      Mascot.say('وجّه الكاميرا نحو بطاقة شكل، وانتظر قليلًا حتى يظهر!');
    } catch (e) {
      console.warn('AR error', e);
      const a = this.ar; this.ar = null; await a?.stop();
      document.body.classList.remove('ar-mode');
      $('#ar-loading').classList.add('hidden');
      $('#learn-start').classList.remove('hidden');
      $('#ar-note').innerHTML = '😕 لم نتمكّن من تشغيل الكاميرا. اسمح للمتصفح باستخدام الكاميرا ثم حاول مرة أخرى، أو تعلّم بدون كاميرا.';
      Mascot.say('لم تعمل الكاميرا. اسمح باستخدامها أو جرّب التعلّم بدون كاميرا.');
    }
  },

  start3D(type = 'square') {
    Sound.unlock();
    this.source = '3d';
    $('#learn-start').classList.add('hidden');
    $('#learn-ui').classList.remove('hidden');
    $('#shape-tabs').classList.remove('hidden');
    const v = getViewer();
    v.mount($('#learn-viewer'));
    v.mode = this.mode;
    v.onTap = (hit, pt) => this.handleTap(hit, pt);
    this.show3D(type);
    Mascot.say('اضغط على الشكل لتتعرّف عليه، ويمكنك تدويره بإصبعك!');
  },

  show3D(type) {
    $$('#shape-tabs button').forEach((b) => b.classList.toggle('active', b.dataset.shape === type));
    this.type = type; this.root = getViewer().setShape(type);
    $('#info-card').classList.add('hidden');
    this.updateCounter(false);
  },

  onFound(type, root) {
    this.visible.add(type);
    $('#scan-hint').classList.add('hidden');
    this.type = type; this.root = root;
    Sound.found();
    this.updateCounter(false);
    if (this.mode === 'explore') {
      const chip = $('#found-chip'); chip.classList.remove('hidden');
      clearTimeout(this._chip); this._chip = setTimeout(() => chip.classList.add('hidden'), 3000);
      Mascot.say('ظهر شكل! اضغط عليه لتعرف اسمه.');
    } else this.prompt();
  },
  onLost(type) {
    this.visible.delete(type);
    clearTimeout(this._lost);
    this._lost = setTimeout(() => { if (!this.visible.size && this.source === 'ar') $('#scan-hint').classList.remove('hidden'); }, 900);
  },

  setMode(m, silent = false) {
    this.mode = m;
    $$('.modes .mode').forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
    if (this.ar) { this.ar.mode = m; this.ar.roots.forEach(resetShape); }
    getViewer().mode = m;
    if (this.source === '3d' && this.root) resetShape(this.root);
    $('#counter').classList.toggle('hidden', m === 'explore');
    $('#counter-label').textContent = m === 'vertices' ? 'الرؤوس' : 'الأضلاع';
    if (m !== 'explore') $('#info-card').classList.add('hidden');
    this.updateCounter(false);
    if (!silent) this.prompt();
  },
  prompt() {
    if (this.mode === 'edges') Mascot.say('اضغط على كل ضلع مستقيم لتعدّه، وسيضيء باللون الأصفر!');
    else if (this.mode === 'vertices') Mascot.say('اضغط على كل رأس، وهو النقطة التي يلتقي عندها ضلعان.');
    else Mascot.say('اضغط على الشكل لتعرف اسمه وعدد أضلاعه ورؤوسه.');
  },

  updateCounter(pulse = true) {
    const n = !this.root ? 0 : this.mode === 'vertices' ? this.root.userData.vcounted.size : this.root.userData.counted.size;
    $('#counter-num').textContent = toAr(n);
    if (pulse) { const c = $('#counter'); c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse'); }
  },

  showInfo(type) {
    const s = SHAPES[type];
    $('#ic-icon').innerHTML = shapeSVG(type, { size: 58, dots: true });
    $('#ic-name').textContent = s.name;
    $('#ic-sides').textContent = toAr(s.sides);
    $('#ic-verts').textContent = toAr(s.verts);
    $('#ic-fact').textContent = s.fact;
    const card = $('#info-card');
    card.style.setProperty('--c', s.color);
    card.classList.add('hidden'); void card.offsetWidth; card.classList.remove('hidden');
    $('#found-chip').classList.add('hidden');
  },

  reward(key, el) {
    if (this.rewarded.has(key)) return;
    this.rewarded.add(key); addStar(el || $('#counter'));
  },

  handleTap(hit, pt) {
    Sound.unlock();
    if (!hit) {
      if (this.source === 'ar' && !this.visible.size) toast('وجّه الكاميرا نحو البطاقة أولًا 📷');
      return;
    }
    this.root = hit.root; this.type = hit.root.userData.type;
    const s = SHAPES[this.type];
    const res = applyTap(hit, this.mode);
    if (!res) return;
    switch (res.kind) {
      case 'info':
        Sound.pop(); Mascot.jump(); this.showInfo(res.type);
        Mascot.say(s.speech, { ms: 7000 });
        this.reward('info:' + res.type);
        break;
      case 'edge':
      case 'vert': {
        Sound.count(res.n); this.updateCounter();
        const word = NUM_WORDS[res.n];
        if (!res.done) { Sound.speak(word); Mascot.say(toAr(res.n) + ' …', { speak: false, ms: 1500 }); break; }
        Sound.speak(word);
        setTimeout(() => {
          Sound.correct(); confetti(110, pt); Mascot.cheer();
          const what = res.kind === 'edge' ? 'أربعة أضلاع مستقيمة' : 'أربعة رؤوس';
          Mascot.say(`${pick(PRAISE)} ${s.name} له ${what}.`, { ms: 6000 });
          this.reward(res.kind + ':' + res.type);
        }, 650);
        break;
      }
      case 'no-edges':
      case 'no-verts':
        Sound.pop(); this.updateCounter();
        Mascot.say(res.kind === 'no-edges'
          ? 'انظر! حدّ الدائرة خطّ منحنٍ، فالدائرة ليس لها أضلاع مستقيمة. العدد صفر.'
          : 'الدائرة ليس لها رؤوس، لأنه لا توجد أضلاع تلتقي. العدد صفر.', { ms: 7000 });
        this.reward(res.kind + ':circle');
        break;
      case 'miss-edge': Sound.tap(); Mascot.say('اضغط على الخط المستقيم الموجود على حافة الشكل.', { ms: 3500 }); break;
      case 'miss-vert': Sound.tap(); Mascot.say('اضغط على الزاوية، حيث يلتقي ضلعان.', { ms: 3500 }); break;
      case 'again': Sound.tap(); toast('عددتَ هذا من قبل 😊 ابحث عن غيره'); break;
    }
  }
};

// ================= التهيئة =================
function init() {
  Mascot.init();
  renderStars();

  // تفعيل الصوت عند أول لمسة (مطلوب في iOS)
  addEventListener('pointerdown', () => Sound.unlock(), { once: true, capture: true });

  $$('[data-go]').forEach((b) => b.addEventListener('click', () => { Sound.tap(); go(b.dataset.go); }));
  $('#btn-back').addEventListener('click', () => { Sound.tap(); go(PARENT[current] || 'home'); });
  const mute = $('#btn-mute');
  mute.addEventListener('click', () => { Sound.setMuted(!Sound.muted); mute.textContent = Sound.muted ? '🔇' : '🔊'; });

  $('#btn-start-ar').addEventListener('click', () => Learn.startAR());
  $('#btn-start-3d').addEventListener('click', () => Learn.start3D());
  $$('.modes .mode').forEach((b) => b.addEventListener('click', () => { Sound.tap(); Learn.setMode(b.dataset.mode); }));
  $$('#shape-tabs button').forEach((b) => b.addEventListener('click', () => { Sound.tap(); Learn.show3D(b.dataset.shape); if (Learn.mode !== 'explore') Learn.prompt(); }));
  $('#btn-reset').addEventListener('click', () => {
    Sound.tap();
    if (Learn.ar) Learn.ar.roots.forEach(resetShape); else if (Learn.root) resetShape(Learn.root);
    Learn.updateCounter(); Learn.prompt();
  });
  $('#info-close').addEventListener('click', () => $('#info-card').classList.add('hidden'));
  $('#ic-speak').addEventListener('click', () => { const t = Learn.type; if (t) Mascot.say(SHAPES[t].speech, { ms: 7000 }); });

  // جدول الخصائص
  $('#props-body').innerHTML = Object.values(SHAPES).map((s) =>
    `<tr><td>${shapeSVG(s.id, { size: 40 })}${s.short}</td><td><b>${toAr(s.sides)}</b></td><td><b>${toAr(s.verts)}</b></td></tr>`).join('');
  $('#btn-summary').addEventListener('click', () => {
    $('#summary-modal').classList.remove('hidden');
    Sound.speak('الدائرة: صفر أضلاع وصفر رؤوس. المربع: أربعة أضلاع متساوية وأربعة رؤوس. المستطيل: أربعة أضلاع وأربعة رؤوس.');
  });
  $('#summary-modal').addEventListener('click', (e) => { if (e.target.matches('[data-close], .modal')) { $('#summary-modal').classList.add('hidden'); Sound.stopSpeech(); } });

  Games.init({ go });
  Quiz.init({ go });

  const start = (location.hash || '#home').slice(1);
  history.replaceState({ name: 'home' }, '', '#home');
  if (start === 'ar') {
    // رابط مباشر (من رمز QR): يفتح الكاميرا فورًا مثل منصات WebAR
    go('learn');
    if (ARSession.supported()) Learn.startAR();
  } else if (start !== 'home' && TITLES[start] && start !== 'play') go(start);
  else enter('home');
}

if (document.fonts?.ready) document.fonts.ready.then(init); else init();

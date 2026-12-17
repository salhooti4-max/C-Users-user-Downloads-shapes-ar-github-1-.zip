// الصوت: نطق عربي (Web Speech API) + مؤثرات مولّدة (Web Audio API) — لا تحتاج ملفات صوتية
let ctx = null;
let muted = false;
let arVoice = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices();
  arVoice =
    voices.find((v) => /^ar[-_](SA|AE|BH|KW|QA|EG)/i.test(v.lang) && /google|maged|hamed|zariyah|laila|salma/i.test(v.name)) ||
    voices.find((v) => /^ar/i.test(v.lang)) || null;
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export const Sound = {
  get muted() { return muted; },
  setMuted(m) { muted = m; if (m) this.stopSpeech(); },
  hasArabicVoice() { return !!arVoice; },

  // يُستدعى عند أول لمسة لتفعيل الصوت على iOS
  unlock() {
    ac();
    if ('speechSynthesis' in window && !this._unlocked) {
      this._unlocked = true;
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0; speechSynthesis.speak(u);
    }
  },

  speak(text, { rate = 0.88, pitch = 1.15 } = {}) {
    if (muted || !('speechSynthesis' in window) || !text) return Promise.resolve();
    return new Promise((resolve) => {
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = arVoice ? arVoice.lang : 'ar-SA';
        if (arVoice) u.voice = arVoice;
        u.rate = rate; u.pitch = pitch;
        u.onend = u.onerror = () => resolve();
        speechSynthesis.speak(u);
        setTimeout(resolve, 9000);
      } catch { resolve(); }
    });
  },
  stopSpeech() { try { speechSynthesis.cancel(); } catch { /* */ } },

  tone(freq, dur = 0.15, type = 'sine', vol = 0.18, when = 0, slideTo = null) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const t = c.currentTime + when;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.05);
  },

  tap() { this.tone(660, 0.08, 'triangle', 0.12); },
  pop() { this.tone(420, 0.12, 'sine', 0.2, 0, 900); },
  count(n) { const notes = [523, 587, 659, 784, 880, 988]; this.tone(notes[(n - 1) % notes.length], 0.22, 'triangle', 0.22); this.tone(notes[(n - 1) % notes.length] * 2, 0.18, 'sine', 0.06, 0.02); },
  correct() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.2, i * 0.09)); this.tone(1568, 0.4, 'sine', 0.06, 0.36); },
  wrong() { this.tone(330, 0.18, 'sine', 0.16); this.tone(262, 0.28, 'sine', 0.16, 0.16); },
  sparkle() { for (let i = 0; i < 6; i++) this.tone(1200 + Math.random() * 1400, 0.09, 'sine', 0.06, i * 0.05); },
  fanfare() {
    const seq = [[523, 0], [523, 0.14], [523, 0.28], [698, 0.42], [880, 0.7], [784, 0.86], [1047, 1.0]];
    seq.forEach(([f, w]) => { this.tone(f, 0.28, 'square', 0.07, w); this.tone(f, 0.3, 'triangle', 0.15, w); });
  },
  found() { this.tone(880, 0.12, 'sine', 0.15); this.tone(1320, 0.2, 'sine', 0.15, 0.1); }
};

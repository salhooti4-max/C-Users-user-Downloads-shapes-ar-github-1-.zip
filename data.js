// بيانات الأشكال والنصوص المشتركة
export const SHAPES = {
  circle: {
    id: 'circle', name: 'الدائرة', short: 'دائرة', sides: 0, verts: 0,
    color: '#FF6B6B', dark: '#C21E3A', light: '#FFE1E1', emoji: '🔴',
    fact: 'حدّها خطّ منحنٍ، فليس لها أضلاع مستقيمة ولا رؤوس.',
    speech: 'هذه دائرة. الدائرة ليس لها أضلاع مستقيمة، وليس لها رؤوس.'
  },
  square: {
    id: 'square', name: 'المربع', short: 'مربع', sides: 4, verts: 4,
    color: '#4DA3FF', dark: '#1647A6', light: '#DDEEFF', emoji: '🟦',
    fact: 'أضلاعه الأربعة متساوية في الطول.',
    speech: 'هذا مربع. للمربع أربعة أضلاع مستقيمة متساوية، وأربعة رؤوس.'
  },
  rectangle: {
    id: 'rectangle', name: 'المستطيل', short: 'مستطيل', sides: 4, verts: 4,
    color: '#4CC76A', dark: '#147329', light: '#DDF7E2', emoji: '🟩',
    fact: 'له ضلعان طويلان وضلعان قصيران، وكل ضلعين متقابلين متساويان.',
    speech: 'هذا مستطيل. للمستطيل أربعة أضلاع مستقيمة، ضلعان طويلان وضلعان قصيران، وله أربعة رؤوس.'
  }
};

// ترتيب البطاقات داخل ملف targets.mind
export const AR_ORDER = ['circle', 'square', 'rectangle'];

export const NUM_WORDS = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة'];

export const toAr = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

export const PRAISE = ['أحسنت!', 'رائع!', 'ممتاز يا بطل!', 'عمل جميل!', 'أنت نجم!', 'إجابة صحيحة، برافو!'];
export const ENCOURAGE = ['حاول مرة أخرى، أنت تستطيع!', 'اقتربت! انظر جيدًا وعُدّ مرة أخرى.', 'لا بأس، جرّب مرة ثانية.'];

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// تخزين آمن (قد لا يتوفر في بعض المتصفحات)
export const store = {
  get(k, d) { try { const v = localStorage.getItem('shapesar:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('shapesar:' + k, JSON.stringify(v)); } catch { /* ignore */ } }
};

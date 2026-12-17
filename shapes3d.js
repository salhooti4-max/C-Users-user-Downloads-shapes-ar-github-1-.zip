// بناء الأشكال ثلاثية الأبعاد بأضلاع ورؤوس قابلة للضغط (Three.js)
import * as THREE from 'three';
import { SHAPES, toAr } from './data.js';

const EDGE_HI = 0xffd400;
const VERT_COLORS = [0xff2e63, 0xff8c00, 0x8e44ff, 0x00b4d8];
const T = 0.08; // سماكة الشكل

const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });

export function labelSprite(text, bg = '#FFD400', fg = '#3A2A00') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill();
  g.lineWidth = 9; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = fg; g.font = '800 80px "Baloo Bhaijaan 2", Tahoma, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 74);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(0.15, 0.15, 1); s.renderOrder = 20;
  return s;
}

/** يبني الشكل: root.userData يحمل الأضلاع والرؤوس وحالة العد */
export function buildShape(type) {
  const info = SHAPES[type];
  const root = new THREE.Group();
  const holder = new THREE.Group();
  root.add(holder);
  const ud = (root.userData = { type, holder, edges: [], verts: [], counted: new Set(), vcounted: new Set(), labels: [], pops: [], curve: null, appear: 0 });

  const bodyMat = new THREE.MeshStandardMaterial({ color: info.color, roughness: 0.35, metalness: 0.05 });
  const edgeMat = () => new THREE.MeshStandardMaterial({ color: info.dark, roughness: 0.4 });

  if (type === 'circle') {
    const R = 0.32;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, T, 72), bodyMat);
    body.rotation.x = Math.PI / 2; body.userData.kind = 'body';
    holder.add(body);
    // وجه علوي بخطوط مرحة
    holder.add(faceDecor(R * 2, R * 2, true, info));
    const curve = new THREE.Mesh(new THREE.TorusGeometry(R, 0.032, 16, 120), edgeMat());
    curve.userData.kind = 'curve'; holder.add(curve); ud.curve = curve;
    const hit = new THREE.Mesh(new THREE.TorusGeometry(R, 0.085, 8, 48), hitMat);
    hit.userData = { kind: 'curve' }; holder.add(hit);
  } else {
    const [w, hgt] = type === 'square' ? [0.6, 0.6] : [0.86, 0.42];
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, T), bodyMat);
    body.userData.kind = 'body'; holder.add(body);
    holder.add(faceDecor(w, hgt, false, info));
    const corners = [[-w / 2, hgt / 2], [w / 2, hgt / 2], [w / 2, -hgt / 2], [-w / 2, -hgt / 2]];
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx) - Math.PI / 2;
      const mid = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
      const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len, 18), edgeMat());
      edge.position.copy(mid); edge.rotation.z = ang;
      edge.userData = { kind: 'edge', index: i, mid, normal: new THREE.Vector3(mid.x, mid.y, 0).normalize() };
      holder.add(edge); ud.edges.push(edge);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, len * 0.72, 8), hitMat);
      hit.position.copy(mid); hit.rotation.z = ang;
      hit.userData = { kind: 'edge', index: i };
      holder.add(hit);
    }
    corners.forEach(([x, y], i) => {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 16),
        new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, roughness: 0.3 }));
      dot.position.set(x, y, 0);
      dot.userData = { kind: 'vert', index: i, pos: new THREE.Vector3(x, y, 0) };
      holder.add(dot); ud.verts.push(dot);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), hitMat);
      hit.position.set(x, y, 0); hit.userData = { kind: 'vert', index: i };
      holder.add(hit);
    });
  }
  return root;
}

// زخرفة بسيطة فوق الوجه العلوي (عيون مبتسمة تجعل الشكل ودودًا)
function faceDecor(w, hgt, round, info) {
  const g = new THREE.Group();
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2b1b4d });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const s = Math.min(w, hgt);
  [-1, 1].forEach((side) => {
    const white = new THREE.Mesh(new THREE.CircleGeometry(s * 0.1, 24), whiteMat);
    white.position.set(side * s * 0.17, s * 0.06, T / 2 + 0.002); g.add(white);
    const eye = new THREE.Mesh(new THREE.CircleGeometry(s * 0.055, 20), eyeMat);
    eye.position.set(side * s * 0.17, s * 0.05, T / 2 + 0.004); g.add(eye);
  });
  const smile = new THREE.Mesh(new THREE.RingGeometry(s * 0.1, s * 0.13, 24, 1, Math.PI * 1.15, Math.PI * 0.7), eyeMat);
  smile.position.set(0, -s * 0.02, T / 2 + 0.003); g.add(smile);
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xff8fb8, transparent: true, opacity: 0.55 });
  [-1, 1].forEach((side) => {
    const b = new THREE.Mesh(new THREE.CircleGeometry(s * 0.045, 16), blushMat);
    b.position.set(side * s * 0.3, -s * 0.06, T / 2 + 0.003); g.add(b);
  });
  g.userData.kind = 'body';
  return g;
}

function addPop(root, obj, base = 1, amp = 0.6) {
  root.userData.pops.push({ obj, base, amp, t0: performance.now() });
}

function addLabel(root, text, pos, bg, fg) {
  const s = labelSprite(text, bg, fg);
  s.position.copy(pos);
  root.userData.holder.add(s); root.userData.labels.push(s);
  addPop(root, s, 0.15, 0.8);
}

export function markEdge(root, i, n) {
  const e = root.userData.edges[i];
  e.material.color.set(EDGE_HI);
  e.material.emissive = new THREE.Color(0xffb000); e.material.emissiveIntensity = 0.7;
  e.scale.set(1.6, 1, 1.6);
  addPop(root, e, 1, 0.5);
  const p = e.userData.mid.clone().add(e.userData.normal.clone().multiplyScalar(0.14)); p.z = 0.09;
  addLabel(root, toAr(n), p, '#FFD400', '#3A2A00');
}

export function markVert(root, i, n) {
  const d = root.userData.verts[i];
  const col = VERT_COLORS[i % VERT_COLORS.length];
  d.material.color.set(col); d.material.opacity = 1;
  d.material.emissive = new THREE.Color(col); d.material.emissiveIntensity = 0.45;
  d.scale.setScalar(1.5);
  addPop(root, d, 1.5, 0.7);
  const p = d.userData.pos.clone().multiplyScalar(1.28); p.z = 0.1;
  addLabel(root, toAr(n), p, '#' + col.toString(16).padStart(6, '0'), '#ffffff');
}

export function glowCurve(root) {
  const c = root.userData.curve; if (!c) return;
  c.material.color.set(0xff8c00);
  c.material.emissive = new THREE.Color(0xff6a00); c.material.emissiveIntensity = 0.6;
  addPop(root, c, 1, 0.12);
}

export function resetShape(root) {
  const ud = root.userData; const info = SHAPES[ud.type];
  ud.counted.clear(); ud.vcounted.clear();
  ud.labels.forEach((l) => { l.parent?.remove(l); l.material.map.dispose(); l.material.dispose(); });
  ud.labels = []; ud.pops = [];
  ud.edges.forEach((e) => { e.material.color.set(info.dark); e.material.emissive?.set(0x000000); e.scale.set(1, 1, 1); });
  ud.verts.forEach((d) => { d.material.color.set(0xffffff); d.material.opacity = 0.45; d.material.emissive?.set(0x000000); d.scale.setScalar(1); });
  if (ud.curve) { ud.curve.material.color.set(info.dark); ud.curve.material.emissive?.set(0x000000); ud.curve.scale.setScalar(1); }
}

/** تحديث الحركة: الطفو، الظهور التدريجي، ونبضات العناصر المضيئة */
export function animateShape(root, t, { float = true } = {}) {
  const ud = root.userData;
  ud.appear = Math.min(1, ud.appear + 0.06);
  const k = ud.appear; const ease = 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); // easeOutBack
  ud.holder.scale.setScalar(Math.max(0.001, ease));
  if (float) ud.holder.position.z = 0.14 + Math.sin(t * 2.2) * 0.02;
  const now = performance.now();
  ud.pops = ud.pops.filter((p) => {
    const x = (now - p.t0) / 450;
    if (x >= 1) { setScale(p.obj, p.base); return false; }
    setScale(p.obj, p.base * (1 + p.amp * Math.sin(x * Math.PI)));
    return true;
  });
  // نبض خفيف مستمر للأضلاع المضيئة
  ud.counted.forEach((i) => { const e = ud.edges[i]; e.material.emissiveIntensity = 0.5 + 0.3 * Math.sin(t * 6 + i); });
}
function setScale(o, s) {
  if (o.isSprite) o.scale.set(s, s, 1);
  else if (o.userData.kind === 'edge') o.scale.set(1.6 * s, 1, 1.6 * s);
  else o.scale.setScalar(s);
}

/** اختيار أفضل عنصر أصابه الإصبع حسب النشاط الحالي */
export function pickHit(raycaster, roots, mode) {
  const hits = raycaster.intersectObjects(roots, true).filter((h) => h.object.userData.kind || h.object.parent?.userData.kind);
  if (!hits.length) return null;
  const kindOf = (h) => h.object.userData.kind || h.object.parent.userData.kind;
  const rootOf = (o) => { while (o && !o.userData.holder) o = o.parent; return o; };
  const pref = mode === 'vertices' ? ['vert'] : mode === 'edges' ? ['edge', 'curve'] : [];
  const best = hits.find((h) => pref.includes(kindOf(h))) || hits[0];
  return { root: rootOf(best.object), kind: kindOf(best), index: best.object.userData.index, point: best.point };
}

/** منطق العدّ: يعيد وصفًا لما حدث ليتصرف معه التطبيق */
export function applyTap(hit, mode) {
  const root = hit.root; const ud = root.userData; const type = ud.type;
  if (mode === 'explore') return { kind: 'info', type };
  if (mode === 'edges') {
    if (type === 'circle') { glowCurve(root); return { kind: 'no-edges', type }; }
    if (hit.kind !== 'edge') return { kind: 'miss-edge', type };
    if (ud.counted.has(hit.index)) return { kind: 'again', type, n: ud.counted.size };
    ud.counted.add(hit.index); markEdge(root, hit.index, ud.counted.size);
    return { kind: 'edge', type, n: ud.counted.size, done: ud.counted.size === 4 };
  }
  if (mode === 'vertices') {
    if (type === 'circle') { glowCurve(root); return { kind: 'no-verts', type }; }
    if (hit.kind !== 'vert') return { kind: 'miss-vert', type };
    if (ud.vcounted.has(hit.index)) return { kind: 'again', type, n: ud.vcounted.size };
    ud.vcounted.add(hit.index); markVert(root, hit.index, ud.vcounted.size);
    return { kind: 'vert', type, n: ud.vcounted.size, done: ud.vcounted.size === 4 };
  }
  return null;
}

export function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8888aa, 1.6));
  const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(0.5, 1, 2); scene.add(d);
}

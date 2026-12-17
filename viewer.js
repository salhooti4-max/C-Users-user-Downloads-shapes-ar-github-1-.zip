// عارض ثلاثي الأبعاد بدون كاميرا (للأنشطة وللأجهزة التي لا تدعم الكاميرا)
import * as THREE from 'three';
import { buildShape, animateShape, pickHit, addLights } from './shapes3d.js';

export class Viewer {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.canvas = this.renderer.domElement;
    this.canvas.className = 'viewer-canvas';
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 20);
    this.camera.position.set(0, 0, 2.3);
    addLights(this.scene);
    this.pivot = new THREE.Group();
    this.pivot.rotation.x = -0.5;
    this.scene.add(this.pivot);
    this.raycaster = new THREE.Raycaster();
    this.raycaster.camera = this.camera;
    this.root = null; this.onTap = null; this.mode = 'explore';
    this.targetRot = { x: -0.5, y: 0 };
    this._bindPointer();
    this.ro = new ResizeObserver(() => this.resize());
  }

  mount(container) {
    this.container = container;
    container.appendChild(this.canvas);
    this.ro.disconnect(); this.ro.observe(container);
    this.resize();
    this.renderer.setAnimationLoop((t) => this._frame(t / 1000));
  }
  unmount() {
    this.renderer.setAnimationLoop(null);
    this.ro.disconnect();
    this.canvas.remove();
  }
  resize() {
    if (!this.container) return;
    const w = this.container.clientWidth || 300, h = this.container.clientHeight || 300;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // ابعد الكاميرا قليلًا في الشاشات الطولية الضيقة كي يظهر المستطيل كاملًا
    this.camera.position.z = w / h < 1 ? 1.95 / Math.max(0.42, w / h) : 2.3;
    this.camera.updateProjectionMatrix();
  }
  setShape(type) {
    if (this.root) this.pivot.remove(this.root);
    this.root = buildShape(type);
    this.pivot.add(this.root);
    this.targetRot = { x: -0.55, y: 0.25 };
    this.pivot.rotation.set(-0.55, 1.2, 0);
    return this.root;
  }
  _frame(t) {
    if (this.root) animateShape(this.root, t, { float: false });
    if (this.root) this.root.userData.holder.position.z = Math.sin(t * 2) * 0.02;
    this.pivot.rotation.x += (this.targetRot.x - this.pivot.rotation.x) * 0.12;
    this.pivot.rotation.y += (this.targetRot.y - this.pivot.rotation.y) * 0.12;
    this.renderer.render(this.scene, this.camera);
  }
  _bindPointer() {
    let down = null;
    const c = this.canvas;
    c.style.touchAction = 'none';
    c.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, rx: this.targetRot.x, ry: this.targetRot.y, moved: 0 }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      down.moved = Math.max(down.moved, Math.hypot(dx, dy));
      if (down.moved > 8) {
        this.targetRot.y = down.ry + dx * 0.01;
        this.targetRot.x = Math.max(-1.3, Math.min(0.4, down.rx + dy * 0.01));
      }
    });
    c.addEventListener('pointerup', (e) => {
      if (down && down.moved <= 8) this._tap(e.clientX, e.clientY);
      down = null;
    });
    c.addEventListener('pointercancel', () => { down = null; });
  }
  _tap(x, y) {
    if (!this.root || !this.onTap) return;
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = pickHit(this.raycaster, [this.root], this.mode);
    this.onTap(hit, { x, y });
  }
}

let shared = null;
export const getViewer = () => (shared ||= new Viewer());

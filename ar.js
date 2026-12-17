// جلسة الواقع المعزز: تتبّع البطاقات المطبوعة بـ MindAR وعرض الأشكال فوقها
import * as THREE from 'three';
import { MindARThree } from './mindar-image-three.prod.js';
import { AR_ORDER } from './data.js';
import { buildShape, animateShape, pickHit, addLights } from './shapes3d.js';

export class ARSession {
  constructor(container, { onFound, onLost, onTap } = {}) {
    this.container = container;
    this.onFound = onFound; this.onLost = onLost; this.onTap = onTap;
    this.mode = 'explore';
    this.roots = []; this.anchors = [];
    this.running = false;
  }

  static supported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext;
  }

  async start() {
    this.mindar = new MindARThree({
      container: this.container,
      imageTargetSrc: './targets.mind',
      maxTrack: 1,
      uiLoading: 'no', uiScanning: 'no', uiError: 'no',
      filterMinCF: 0.0001, filterBeta: 0.001,
      warmupTolerance: 3, missTolerance: 8
    });
    const { renderer, scene, camera } = this.mindar;
    addLights(scene);
    this.raycaster = new THREE.Raycaster();
    this.raycaster.camera = camera;

    AR_ORDER.forEach((type, i) => {
      const anchor = this.mindar.addAnchor(i);
      const root = buildShape(type);
      anchor.group.add(root);
      anchor.onTargetFound = () => {
        root.userData.appear = 0; // حركة ظهور منبثقة في كل مرة
        this.current = type;
        this.onFound?.(type, root);
      };
      anchor.onTargetLost = () => this.onLost?.(type, root);
      this.anchors.push(anchor); this.roots.push(root);
    });

    await this.mindar.start();
    this.running = true;
    renderer.setAnimationLoop((t) => {
      const s = t / 1000;
      this.roots.forEach((r, i) => { if (this.anchors[i].group.visible) animateShape(r, s); });
      renderer.render(scene, camera);
    });

    // الضغط على الشكل داخل مشهد الواقع المعزز
    this._onUp = (e) => {
      if (!this._down) return;
      const moved = Math.hypot(e.clientX - this._down.x, e.clientY - this._down.y);
      this._down = null;
      if (moved > 12) return;
      const visible = this.roots.filter((r, i) => this.anchors[i].group.visible);
      if (!visible.length) { this.onTap?.(null); return; }
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      this.raycaster.setFromCamera(ndc, camera);
      this.onTap?.(pickHit(this.raycaster, visible, this.mode), { x: e.clientX, y: e.clientY });
    };
    this._onDown = (e) => { this._down = { x: e.clientX, y: e.clientY }; };
    this.container.addEventListener('pointerdown', this._onDown);
    this.container.addEventListener('pointerup', this._onUp);
  }

  visibleRoot(type) {
    const i = AR_ORDER.indexOf(type);
    return this.roots[i];
  }

  async stop() {
    if (!this.mindar) return;
    try {
      this.mindar.renderer.setAnimationLoop(null);
      if (this.running) await this.mindar.stop();
      this.mindar.renderer.dispose();
    } catch (e) { console.warn(e); }
    // إيقاف أي مسار كاميرا متبقٍ
    this.container.querySelectorAll('video').forEach((v) => v.srcObject?.getTracks?.().forEach((t) => t.stop()));
    this.container.removeEventListener('pointerdown', this._onDown);
    this.container.removeEventListener('pointerup', this._onUp);
    this.container.innerHTML = '';
    this.running = false; this.mindar = null;
  }
}

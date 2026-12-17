// النجوم والتقدّم المحفوظ
import { store, toAr } from './data.js';
import { $, flyStar } from './ui.js';
import { Sound } from './sound.js';

let stars = store.get('stars', 0);

export function renderStars() {
  const el = $('#star-count b');
  if (el) el.textContent = toAr(stars);
}
export function addStar(fromEl, n = 1) {
  stars += n; store.set('stars', stars);
  if (fromEl) flyStar(fromEl);
  setTimeout(() => {
    renderStars(); Sound.sparkle();
    const p = $('#star-count'); p.classList.add('bump'); setTimeout(() => p.classList.remove('bump'), 250);
  }, fromEl ? 750 : 0);
}
export const progress = {
  get(id) { return store.get('game:' + id, 0); },
  set(id, v) { if (v > this.get(id)) store.set('game:' + id, v); }
};

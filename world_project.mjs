// مشروع «مدينة الأشكال» بصيغة MyWebAR — نفس بنية مشروع الصحراء (أرضية + جدران + مجسمات متحركة + روابط)
// base = رابط التطبيق (للأزرار)، assets = مكان ملفات الصور والمجسمات
export function buildWorld(base, assets) {
  const now = '2026-12-17T14:00:00.000000Z';
  const PI = Math.PI;
  let id = -630000000, bid = 3760000;
  const obj = (list, ver, caption, vars, { p = [0, 0, 0], r = [0, PI, 0], s = 1, sxyz, anim = false, link } = {}) => {
    const oid = (id -= 100);
    const beh = [];
    if (anim) beh.push({ list: 7, vars: { Index: '0', Loop: '1', Stop_animation_on_last_frame: '1', Delay: '0' } });
    if (link) beh.push({ list: 1, vars: { url: link, target: '_blank' } });
    const [sx, sy, sz] = sxyz || [s, s, s];
    return {
      id: oid, object_list_id: list, caption_tooltip: caption,
      transform_pos_x: +p[0].toFixed(3), transform_pos_y: +p[1].toFixed(3), transform_pos_z: +p[2].toFixed(3),
      transform_rot_x: +r[0].toFixed(3), transform_rot_y: +r[1].toFixed(3), transform_rot_z: +r[2].toFixed(3), transform_rot_w: 0,
      transform_scale: 1, scene_template_transform: '', vars, created_at: now, updated_at: now,
      transform_scale_x: sx, transform_scale_y: sy, transform_scale_z: sz, visible: true, object_list_version_id: ver,
      behaviours: beh.map((b) => ({ id: bid++, behaviour_list_id: b.list, page_object_id: oid, source_page_object_id: oid, vars: b.vars, created_at: now, updated_at: now }))
    };
  };
  const img = (file, o) => obj(1, 521, file, { url: assets + file, Alpha_Transparency: '1' }, o);
  const glb = (file, o) => obj(2, 524, file, { url: assets + file }, { anim: true, ...o });
  // نماذج من مكتبة MyWebAR نفسها (نفس روابط مشروع الصحراء)
  const lib = (name, url, o) => obj(2, 524, name, { url }, { anim: true, ...o });
  const LIB = {
    bird: 'https://user.cdn.mywebar.com/examples2022/Models/Animals&Pets/Bird_yellow.glb?hash=85898dc9138726210edcb87f6c0d887b&_=1794154758876',
    cloud: 'https://user.cdn.mywebar.com/examples2022/Models/Plants&Nature/Cloud.glb?hash=e53712a72d3d97c45e839fa7ca2d0185&_=1794154758879',
    bush: 'https://user.cdn.mywebar.com/examples2022/Models/Plants&Nature/Bush_little.glb?hash=9e4d15cd4925632bc7a62c800dbea642&_=1794154758879',
    dino: 'https://user.cdn.mywebar.com/examples2022/Models/Animals&Pets/Kids/Dino_kids_Triceratops.glb?hash=5c0f50bcab0fa6fb8793b0fa2f84c82c&_=1794154758877'
  };
  const light = (list, ver, p) => obj(list, ver, 'Color 0xffffff, Intensity 1', { Color: '0xffffff', Intensity: '1' }, { p, r: [0, 0, 0] });
  const L = base + 'index.html#learn', G = base + 'index.html#games', Q = base + 'index.html#quiz';
  const SX = 1.6; // المسافة بين المنصات

  const objects = [
    light(8, 529, [3, 3, 0]),
    light(12, 533, [0, 0, 0]),
    // ===== البيئة: أرضية + جدار خلفي + جداران جانبيان =====
    img('floor.jpg', { p: [0, 0.02, -1.85], r: [-PI / 2, 0, 0], s: 7.65 }),
    img('back.jpg', { p: [0, 1.9, 0.3], s: 7.6 }),
    img('side.jpg', { p: [3.8, 1.9, -1.85], r: [0, -PI / 2, 0], s: 7.6 }),
    img('side.jpg', { p: [-3.8, 1.9, -1.85], r: [0, PI / 2, 0], s: 7.6 }),
    // ===== معالم المدينة =====
    glb('sun.glb', { p: [2.0, 3.05, -0.1], s: 0.75 }),
    glb('house.glb', { p: [-2.35, 0, -0.75], r: [0, PI + 0.35, 0], s: 1.05, link: L }),
    img('sign_house.png', { p: [-1.55, 0.5, -0.55], r: [0, PI + 0.3, 0], s: 0.6 }),
    glb('ferris.glb', { p: [2.35, 0, -0.7], r: [0, PI - 0.3, 0], s: 1.1, link: G }),
    img('sign_ferris.png', { p: [1.3, 0.5, -0.55], r: [0, PI - 0.3, 0], s: 0.6 }),
    glb('tree.glb', { p: [-3.25, 0, -1.6], s: 1.15 }),
    glb('tree.glb', { p: [3.3, 0, -1.9], s: 1.05 }),
    glb('tree.glb', { p: [-3.2, 0, -3.6], s: 0.95 }),
    glb('tree.glb', { p: [3.25, 0, -3.9], s: 1.1 }),
    glb('tree.glb', { p: [0, 0, -0.15], s: 0.9 }),
    glb('balloons.glb', { p: [2.85, 0, -3.0], s: 1.05, link: Q }),
    // ===== الدرس: الأشكال الثلاثة على منصات =====
    glb('pedestal.glb', { p: [SX, 0, -2.1] }),
    glb('pedestal.glb', { p: [0, 0, -2.1] }),
    glb('pedestal.glb', { p: [-SX, 0, -2.1] }),
    glb('circle.glb', { p: [-SX, 1.25, -2.1], s: 0.85, link: L }),
    glb('square.glb', { p: [0, 1.25, -2.1], s: 0.85, link: L }),
    glb('rectangle.glb', { p: [SX, 1.22, -2.1], s: 0.85, link: L }),
    img('info_circle.png', { p: [-SX, 2.3, -2.1], s: 0.78 }),
    img('info_square.png', { p: [0, 2.3, -2.1], s: 0.78 }),
    img('info_rectangle.png', { p: [SX, 2.3, -2.1], s: 0.78 }),
    img('title.png', { p: [0, 3.25, -1.2], s: 2.1 }),
    // ===== المقدمة: السيارة واللوحات والبومة والأزرار =====
    glb('car.glb', { p: [0, 0, -3.55], s: 0.95, link: G }),
    img('sign_car.png', { p: [1.35, 0.45, -3.6], r: [0, PI - 0.25, 0], s: 0.55 }),
    img('sign_welcome.png', { p: [2.2, 0.55, -4.35], r: [0, PI - 0.35, 0], s: 0.85 }),
    img('owl.png', { p: [-2.0, 0.85, -4.35], r: [0, PI + 0.35, 0], s: 1.3, link: L }),
    img('btn_learn.png', { p: [1.3, 0.38, -4.7], s: 0.6, link: L }),
    img('btn_games.png', { p: [0, 0.38, -4.7], s: 0.6, link: G }),
    img('btn_quiz.png', { p: [-1.3, 0.38, -4.7], s: 0.6, link: Q }),
    // ===== أصدقاء من مكتبة MyWebAR =====
    lib('Bird_yellow.glb', LIB.bird, { p: [0.9, 2.75, -1.5], r: [0, PI / 2, 0] }),
    lib('Cloud.glb', LIB.cloud, { p: [-1.7, 3.3, -0.7], r: [0, 0, 0] }),
    lib('Cloud.glb', LIB.cloud, { p: [2.9, 3.4, -2.0], r: [0, 0, 0] }),
    lib('Dino_kids_Triceratops.glb', LIB.dino, { p: [-1.9, 0, -2.9], r: [0, PI + 0.7, 0], link: Q }),
    lib('Bush_little.glb', LIB.bush, { p: [0.8, 0, -1.6], r: [0, 0, 0] }),
    lib('Bush_little.glb', LIB.bush, { p: [-0.8, 0, -1.6], r: [0, 0, 0] }),
    lib('Bush_little.glb', LIB.bush, { p: [-3.0, 0, -0.4], r: [0, 0, 0] })
  ];
  return { objects, isMywebarProject: true };
}

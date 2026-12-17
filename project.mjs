// يبني ملف مشروع بصيغة MyWebAR (نفس بنية الملف المُصدَّر من المنصة)
// base = رابط موقعك المستضاف، مثل https://shapes-ar.netlify.app/
export function buildProject(base, assetBase = base) {
  if (!base.endsWith('/')) base += '/';
  if (!assetBase.endsWith('/')) assetBase += '/';
  const A = assetBase;
  const now = new Date().toISOString().replace(/\.\d+Z$/, '.000000Z');
  let id = -620000000, bid = 3740000;
  const obj = (list, ver, caption, pos, scale, vars, behaviours = [], rot = [0, 0, 0]) => {
    const oid = (id -= 100);
    return {
      id: oid, object_list_id: list, caption_tooltip: caption,
      transform_pos_x: pos[0], transform_pos_y: pos[1], transform_pos_z: pos[2],
      transform_rot_x: rot[0], transform_rot_y: rot[1], transform_rot_z: rot[2], transform_rot_w: 0,
      transform_scale: 1, scene_template_transform: '', vars,
      created_at: now, updated_at: now,
      transform_scale_x: scale, transform_scale_y: scale, transform_scale_z: scale,
      visible: true, object_list_version_id: ver,
      behaviours: behaviours.map((b) => ({ id: bid++, behaviour_list_id: b.list, page_object_id: oid, source_page_object_id: oid, vars: b.vars, created_at: now, updated_at: now }))
    };
  };
  const img = (file, pos, scale, link, rot) => obj(1, 521, file, pos, scale, { url: A + file, Alpha_Transparency: '1' },
    link ? [{ list: 1, vars: { url: link, target: '_blank' } }] : [], rot);
  const glb = (file, pos, scale, link) => obj(2, 524, file, pos, scale, { url: A + file }, [
    { list: 7, vars: { Index: '0', Loop: '1', Stop_animation_on_last_frame: '1', Delay: '0' } }, // تشغيل حركة التمايل
    ...(link ? [{ list: 1, vars: { url: link, target: '_blank' } }] : [])
  ]);
  const light = (list, ver, pos) => obj(list, ver, 'Color 0xffffff, Intensity 1', pos, 1, { Color: '0xffffff', Intensity: '1' });

  const objects = [
    light(8, 529, [3, 3, 0]),
    light(12, 533, [0, 0, 0]),
    img('title.png', [0, 2.75, -3.3], 2.2),
    glb('circle.glb', [-1.6, 1.6, -3.2], 1, base + 'index.html#learn'),
    glb('square.glb', [0, 1.6, -3.2], 1, base + 'index.html#learn'),
    glb('rectangle.glb', [1.75, 1.6, -3.2], 1, base + 'index.html#learn'),
    img('info_circle.png', [-1.6, 0.55, -3.2], 1.1),
    img('info_square.png', [0, 0.55, -3.2], 1.1),
    img('info_rectangle.png', [1.75, 0.55, -3.2], 1.1),
    img('owl.png', [-3.05, 1.1, -2.5], 1.1, base + 'index.html#learn', [0, 0.55, 0]),
    img('btn_learn.png', [3.2, 1.75, -2.5], 0.8, base + 'index.html#learn', [0, -0.55, 0]),
    img('btn_games.png', [3.2, 1.2, -2.5], 0.8, base + 'index.html#games', [0, -0.55, 0]),
    img('btn_quiz.png', [3.2, 0.65, -2.5], 0.8, base + 'index.html#quiz', [0, -0.55, 0])
  ];
  return { objects, isMywebarProject: true };
}

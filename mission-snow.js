const TAU = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;

function seeded(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function finishGeometry(T, positions, indices, colors) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  if (colors) geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function patch(T, stage, x, z, width, length, height, material, seed) {
  const rows = 16, columns = 10, vertices = [], indices = [], profile = [];
  const random = seeded(seed);
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const wave = .93 + .07 * Math.sin(t * TAU + seed);
    for (let col = 0; col <= columns; col++) {
      const u = col / columns;
      const shape = Math.sin(Math.PI * u) ** .59 * Math.sin(Math.PI * t) ** .45;
      const y = shape * height * (.82 + .25 * random());
      profile.push(y);
      vertices.push((u - .5) * width * wave, y, (t - .5) * length);
      if (row && col) {
        const d = row * (columns + 1) + col, c = d - 1, b = d - columns - 1, a = b - 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  const geo = finishGeometry(T, vertices, indices);
  const mesh = new T.Mesh(geo, material);
  mesh.position.set(x, .014, z);
  mesh.castShadow = mesh.receiveShadow = true;
  stage.add(mesh);
  return {
    mesh,
    clearTo(front) {
      const start = z - length / 2, end = z + length / 2;
      if (front <= start) return;
      mesh.visible = front < end - .007;
      if (!mesh.visible) return;
      // Preserve the outer drift surface. Move only the geometry behind the cutting edge.
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const original = vertices[i * 3 + 2];
        const distance = z + original - front;
        pos.setY(i, profile[i] * smooth((distance + .028) / .20));
        pos.setZ(i, Math.max(original, front - z));
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

function landscape(T, stage, half, gateZ, palette) {
  const random = seeded(3086);
  const { snow, snowbank, road, bark, needle, wood, roof, trim, glass } = palette;
  function put(geometry, material, x, y, z, cast = true) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    stage.add(mesh);
    return mesh;
  }
  const box = (w, h, d, material, x, y, z) => put(new T.BoxGeometry(w, h, d), material, x, y, z);

  const field = new T.PlaneGeometry(118, 120, 45, 44);
  const fieldPos = field.attributes.position;
  const shades = [];
  for (let i = 0; i < fieldPos.count; i++) {
    const x = fieldPos.getX(i), z = fieldPos.getY(i);
    const rough = smooth((Math.abs(x) - half - .36) / 5);
    fieldPos.setZ(i, rough * (.16 * Math.sin(x * .70 + z * .5) + .09 * Math.cos(z * 1.1 + x * .87)));
    const shadow = .89 + .08 * Math.cos(x * .51 + z * .22) + random() * .07;
    shades.push(shadow * .95, shadow * .985, shadow);
  }
  field.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
  field.computeVertexNormals();
  put(field, snow, 0, -.025, 0, false).rotation.x = -Math.PI / 2;

  // Rutted road under the drift, dark at the wheel tracks and frosty at both shoulders.
  const positions = [], indices = [], colors = [], lanes = [-1, -.92, -.72, -.52, -.33, 0, .33, .52, .72, .92, 1];
  const tones = [.99, .87, .70, .52, .72, .81, .73, .55, .70, .87, .99];
  for (let i = 0; i <= 126; i++) {
    const z = i * .30 - 17;
    const center = .21 * Math.sin(z * .56) * smooth((z - gateZ - .7) / 3);
    for (let j = 0; j < lanes.length; j++) {
      const u = lanes[j];
      const q = tones[j] * (.88 + random() * .19);
      positions.push(center + u * (half + .32 + .100 * Math.sin(z * 2.7 + j * 2)), .004, z);
      colors.push(q, q, q + .016);
      if (i && j) {
        const d = i * lanes.length + j, c = d - 1, b = d - lanes.length, a = b - 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  put(finishGeometry(T, positions, indices, colors), road, 0, 0, 0, false);

  for (const sign of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const height = (sign < 0 ? .13 : .26) + random() * .23;
      patch(T, stage, sign * (half + .86 + random() * .49), -14 + i * 4.7,
        1.7 + random() * .65, 5.2 + random() * 1.4, height, snowbank, i + 37 * sign + 68);
    }
  }

  // Batches keep near and distant spruces in a few draw calls.
  const trees = [
    [-5.5, -12, 4.0], [5.1, -8.7, 4.5], [6.9, -.2, 4.0], [5.1, 7.7, 4.7],
    [-6.6, 8.6, 4.3], [4.1, 11.6, 3.2], [-4.3, -15.0, 3.9], [6.5, 15, 5.2],
    [3.8, -15.8, 3.2], [-7.4, 17.5, 4.5], [6.6, -13.1, 5.7],
  ];
  for (let i = 0; i < 70; i++) {
    trees.push([7.5 + random() * 38, (random() - .5) * 90, 2.9 + random() * 4.8]);
  }
  for (let i = 0; i < 36; i++) {
    trees.push([-8 - random() * 14, random() * 50 - 36, 2.7 + random() * 3.8]);
  }
  const stem = new T.InstancedMesh(new T.CylinderGeometry(.065, .13, 1, 6), bark, trees.length);
  const sprays = new T.InstancedMesh(new T.ConeGeometry(1, 1, 9), needle, trees.length * 3);
  const coats = new T.InstancedMesh(new T.ConeGeometry(1, 1, 9), snowbank, trees.length * 3);
  const o = new T.Object3D(), tint = new T.Color();
  function write(batch, i, x, y, z, sx, sy, sz, angle = 0) {
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.rotation.y = angle;
    o.updateMatrix();
    batch.setMatrixAt(i, o.matrix);
  }
  trees.forEach(([x, z, h], i) => {
    write(stem, i, x, h * .21, z, h * .28, h * .48, h * .28);
    for (let tier = 0; tier < 3; tier++) {
      const at = i * 3 + tier, r = h * (.255 - tier * .046), cy = h * (.36 + tier * .187);
      const turn = random() * TAU;
      write(sprays, at, x, cy, z, r, h * .47, r, turn);
      write(coats, at, x, cy + h * .061, z, r * .86, h * .408, r * .86, turn);
      const q = .64 + .35 * random();
      sprays.setColorAt(at, tint.setRGB(q * .83, q, q * .98));
    }
  });
  stage.add(stem, sprays, coats);

  const stones = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), snowbank, 43);
  for (let i = 0; i < stones.count; i++) {
    const x = (random() > .5 ? 1 : -1) * (half + 1 + random() * 9);
    const z = -16 + random() * 34, s = .17 + random() * .52;
    write(stones, i, x, -.07, z, s, s * .47, s * (.7 + random()), random() * TAU);
  }
  stage.add(stones);

  // The roof eaves and warm windows read clearly as a trail shelter in the forest.
  const x = half + 4.1, z = 3.18;
  box(3.55, .30, 2.75, bark, x, .14, z);
  box(3.3, 1.88, 2.5, wood, x, 1.15, z);
  for (let i = 0; i < 7; i++) {
    box(3.34, .028, .023, bark, x, .44 + i * .245, z + 1.259);
    box(.023, .028, 2.52, bark, x - 1.663, .44 + i * .245, z);
  }
  const gable = new T.ExtrudeGeometry(new T.Shape([
    new T.Vector2(-1.65, 0), new T.Vector2(1.65, 0), new T.Vector2(0, .90),
  ]), { depth: 2.5, bevelEnabled: false });
  put(gable, wood, x, 2.08, z - 1.25);
  for (const sign of [-1, 1]) {
    box(2.07, .16, 2.99, roof, x + sign * .92, 2.55, z).rotation.z = -sign * .493;
    box(2.08, .135, 2.99, snowbank, x + sign * .94, 2.69, z).rotation.z = -sign * .493;
  }
  box(.34, 1.05, .37, bark, x + .59, 2.88, z - .56);
  box(.44, .12, .46, snowbank, x + .59, 3.46, z - .56);
  box(.67, 1.43, .06, bark, x + .76, .93, z + 1.254);
  box(.16, .055, .061, trim, x + .57, .92, z + 1.295);
  box(.85, .91, .062, trim, x - .63, 1.25, z + 1.261);
  box(.69, .72, .071, glass, x - .63, 1.25, z + 1.291);
  box(.073, .79, .085, trim, x - .63, 1.25, z + 1.298);
  box(.76, .069, .084, trim, x - .63, 1.25, z + 1.297);
  box(.061, .91, .94, trim, x - 1.662, 1.22, z + .22);
  box(.071, .71, .76, glass, x - 1.692, 1.22, z + .22);
  box(.09, .78, .074, trim, x - 1.703, 1.22, z + .22);
  box(.09, .067, .85, trim, x - 1.701, 1.22, z + .22);
  for (const zz of [2.4, 6.4]) {
    const pole = half + .52;
    box(.11, .96, .105, trim, pole, .48, zz);
    box(.12, .24, .12, roof, pole, .85, zz);
  }
}

function makeGate(T, stage, half, z, palette) {
  const { trim, roof, bark } = palette;
  const gate = new T.Group();
  gate.name = 'Barrier arm';
  const base = new T.Group();
  base.position.set(0, 0, z);
  stage.add(base);
  base.add(gate);
  const postX = half + .44, armWidth = 2 * postX, pivot = .99;
  gate.position.set(-postX, pivot, 0);
  function box(parent, mat, w, h, d, x, y, z) {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
  }
  for (const side of [-1, 1]) {
    box(base, bark, .33, .94, .33, side * postX, .47, 0);
    box(base, trim, .48, .13, .47, side * postX, .065, 0);
  }
  box(gate, roof, armWidth, .19, .14, armWidth * .5, 0, 0);
  for (let i = 0; i < 7; i++) {
    box(gate, trim, armWidth * .060, .19, .147, (i + .5) * armWidth / 7, 0, 0);
  }
  box(base, bark, .28, .29, .38, -postX, .96, 0);
  return gate;
}

function snowStream(T, stage, material, half) {
  const random = seeded(11014), count = 180, templates = [];
  const flakes = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), material, count);
  flakes.name = 'Snow from discharge chute';
  flakes.visible = false;
  flakes.frustumCulled = false;
  stage.add(flakes);
  const o = new T.Object3D(), color = new T.Color();
  for (let i = 0; i < count; i++) {
    templates.push({
      phase: (i + random()) / count,
      duration: .73 + .20 * random(),
      fan: (random() - .5) * 1.7,
      size: .022 + random() ** 2 * .096,
      throw: half + 1.05 + (random() - .5) * 1.3,
    });
    const bluish = .69 + .31 * random();
    flakes.setColorAt(i, color.setRGB(bluish * .92, bluish * .985, 1));
  }
  function show(time, feedStart, feedEnd, mouth, azimuth, at) {
    flakes.visible = true;
    const dx = Math.sin(azimuth), dz = Math.cos(azimuth), current = at(time);
    for (let i = 0; i < count; i++) {
      const { phase, duration, fan, size, throw: reach } = templates[i];
      const age = (phase + time) % 1;
      const t = age / duration, born = time - age;
      const zOffset = at(born) - current;
      const distance = t * reach;
      o.position.set(mouth.x + distance * dx + fan * t * dz,
        lerp(mouth.y, .26, t) + 1.6 * Math.sin(Math.PI * t),
        mouth.z + zOffset + distance * dz - fan * t * dx);
      o.scale.setScalar(t < 1 && born >= feedStart && born <= feedEnd ? size * (.60 + .55 * t) : 0);
      o.rotation.set(t * 3, i, t * 5);
      o.updateMatrix();
      flakes.setMatrixAt(i, o.matrix);
    }
    flakes.instanceMatrix.needsUpdate = true;
  }
  return { show, hide: () => { flakes.visible = false; } };
}

export async function createSnowMission(T, ctx, rig) {
  const { gear, m, drive } = rig;
  const stage = new T.Group();
  stage.name = 'Winter trail and shelter';
  ctx.stage.add(stage);
  ctx.scene.background = new T.Color(0xc3deed);
  ctx.scene.fog = new T.Fog(0xc3deed, 25, 78);
  const mat = (color, options) => new T.MeshStandardMaterial({ color, roughness: .88, envMapIntensity: .22, ...options });
  const palette = {
    snow: mat(0xe4f2ff, { vertexColors: true }),
    snowbank: mat(0xe8f5ff),
    road: mat(0xb5b5b1, { vertexColors: true }),
    bark: mat(0x483a39),
    needle: mat(0x2e5d60),
    wood: mat(0x967351),
    roof: mat(0xb34733),
    trim: mat(0xe7d2aa),
    glass: mat(0xfac978, { emissive: 0xffaf52, emissiveIntensity: .43 }),
  };
  const half = m.width * .61, blade = m.front[1] + 1.405;
  const start = -6.55, gateZ = 8.28;
  const passes = [
    { from: start, to: .01, near: -6.0, far: -.26, height: .58 },
    { from: .01, to: 6.88, near: .58, far: 6.61, height: .68 },
  ];
  landscape(T, stage, half, gateZ, palette);
  for (const pass of passes) {
    pass.drift = patch(T, stage, 0, (pass.near + pass.far) / 2, half * 1.99,
      pass.far - pass.near, pass.height, palette.snowbank, Math.round(100 + pass.to));
    pass.drift.mesh.name = 'Snowdrift blocking trail';
    const banks = [];
    for (let i = 0; i < 3; i++) {
      const z = lerp(pass.near, pass.far, (i + .5) / 3) + .31;
      const pile = patch(T, stage, -half - 1.27, z, 1.1 + i * .10, 2.30,
        .49 + i * .055, palette.snowbank, 812 + i + Math.round(pass.to));
      pile.mesh.visible = false;
      banks.push({ pile: pile.mesh, z });
    }
    pass.banks = banks;
  }
  const gate = makeGate(T, stage, half, gateZ, palette);
  const stream = snowStream(T, stage, new T.MeshBasicMaterial({ color: 0xe7f5ff }), half);
  const chute = gear.getObjectByName('Swivel chute');
  const outlet = gear.getObjectByName('Chute outlet');
  const mouth = new T.Vector3(), azimuth = -1.35;
  const total = 4;
  drive(start - blade);

  const focus = (center, size, angle, elevation, portraitSize, portraitAngle, portraitElevation, duration = 520) =>
    ctx.view({ center, size, angle, elevation, portraitSize, portraitAngle, portraitElevation, padding: 1.07, duration });

  function waitFor(index, object, onTap, label, alternatives = []) {
    if (!ctx.alive) return;
    ctx.step(index, total);
    ctx.busy = false;
    async function run() {
      try {
        await onTap();
      } catch (error) {
        if (ctx.alive || error?.name !== 'AbortError') throw error;
      }
    }
    ctx.targets([object, ...alternatives].map(item => ({ object: item, onTap: run, radius: 48 })));
    ctx.announce(label);
    ctx.cue({ object });
  }

  function begin() {
    ctx.busy = true;
    ctx.targets([]);
    ctx.sound?.('start');
  }

  function framePass(index) {
    const pass = passes[index];
    const mid = (pass.from + pass.to) / 2, length = pass.to - pass.from;
    const rear = -m.rear[1] + blade, h = Math.max(m.roof, 1.7);
    return focus([-.62, h * .54, mid - rear * .31 + .59], [2 * half + 2.0, h + .85, length + rear * .64],
      .53, .42, [2 * half + 1.45, h + .78, length + rear * .64], 1.23, .62);
  }

  async function aim() {
    begin();
    await ctx.anim(830, p => gear.userData.setWorkingPose(0, azimuth * smooth(p)));
    if (!ctx.alive) return;
    await framePass(0);
    waitFor(1, passes[0].drift.mesh, () => clearPass(0), 'Коснись первого сугроба', [gear]);
  }

  async function clearPass(index) {
    begin();
    const pass = passes[index], duration = 3.35, travelTime = 2.67;
    const at = seconds => lerp(pass.from, pass.to, smooth(seconds / travelTime)) - blade;
    // The sample times are derived from p so a skipped frame still resolves the full pass.
    await ctx.anim(duration * 1000, p => {
      const time = p * duration;
      const z = at(time);
      drive(z);
      const front = z + blade;
      pass.drift.clearTo(front);
      gear.userData.setWorkingPose(Math.min(time, travelTime) * 2.40, azimuth);
      for (const { pile, z: position } of pass.banks) {
        const deposit = smooth((front - position + 1.0) / 1.55);
        pile.visible = deposit > .015;
        pile.scale.y = deposit;
      }
      if (p < 1) {
        outlet.getWorldPosition(mouth);
        stream.show(time, .38, 2.49, mouth, azimuth, at);
      } else {
        stream.hide();
      }
    });
    if (!ctx.alive) return;
    if (index === 0) {
      await framePass(1);
      waitFor(2, passes[1].drift.mesh, () => clearPass(1), 'Коснись второго сугроба', [gear]);
    } else {
      await focus([-.12, 1.12, gateZ - 2.0], [2 * half + 1.5, Math.max(m.roof, 2.0), 5.5],
        .20, .39, [2 * half + 1.3, Math.max(m.roof, 2.0), 5.0], .79, .51);
      waitFor(3, gate, openTrail, 'Подними шлагбаум');
    }
  }

  async function openTrail() {
    begin();
    const cameraMove = focus([-.47, 1.3, 1.88], [2 * half + 2.1, Math.max(m.roof, 3), 15.7],
      .35, .50, [2 * half + 1.50, Math.max(m.roof, 3), 15.0], 1.21, .64, 900);
    await Promise.all([cameraMove, ctx.anim(1060, p => { gate.rotation.z = 1.51 * smooth(p); })]);
    if (!ctx.alive) return;
    await ctx.anim(1270, p => drive(lerp(passes[1].to - blade, gateZ + .63 - blade, smooth(p))));
    if (!ctx.alive) return;
    ctx.announce('Дорога расчищена');
    ctx.complete();
  }

  const h = Math.max(m.roof, 1.65);
  await focus([0, h * .50, start - blade * .65], [m.width + .65, h + .40, m.front[1] - m.rear[1] + 1.8],
    .78, .32, [m.width + .50, h + .58, m.front[1] - m.rear[1] + 1.6], 1.13, .46, 0);
  waitFor(0, chute, aim, 'Поверни жёлоб снегоуборщика', [gear]);
  return {
    dispose() {
      stage.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
    },
  };
}

// Front-mounted two-stage blower. Dimensions are in metres, relative to the receiver.
export function makeSnowblower(T, m) {
  const g = new T.Group();
  g.name = 'Snowblower';
  const housing = new T.Group();
  const auger = new T.Group();
  const impeller = new T.Group();
  const chute = new T.Group();
  housing.name = 'Blower housing and carrier';
  auger.name = 'Counter-wound auger';
  impeller.name = 'Discharge impeller';
  chute.name = 'Swivel chute';
  g.add(housing, auger, impeller, chute);

  const half = m.width * .61;
  const ground = -m.front[0];
  const axleY = ground + .5;
  const axleZ = .96;
  auger.position.set(0, axleY, axleZ);
  impeller.position.set(0, axleY + .025, .58);
  chute.position.set(0, ground + 1.02, .63);

  const enamel = (color, metalness, roughness) => new T.MeshStandardMaterial({color, metalness, roughness});
  const yellow = enamel(0xe5a51c, .28, .32);
  const gold = enamel(0x9b6610, .35, .43);
  const steel = enamel(0x9facaf, .76, .35);
  const edge = enamel(0xc3cdd0, .8, .27);
  const black = enamel(0x263036, .43, .47);
  const rubber = enamel(0x14191c, .03, .76);
  const reflector = enamel(0xaa1b0e, .18, .24);
  const batches = new Map();
  const identity = new T.Matrix4();
  const toSide = new T.Matrix4().makeBasis(
    new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0)
  );

  function add(parent, mat, geometry, matrix = identity) {
    geometry.applyMatrix4(matrix);
    if (!batches.has(parent)) batches.set(parent, new Map());
    const materials = batches.get(parent);
    if (!materials.has(mat)) materials.set(mat, []);
    materials.get(mat).push(geometry);
  }
  function box(parent, mat, x, y, z, w, h, d, angle = 0) {
    const matrix = new T.Matrix4().makeRotationZ(angle).setPosition(x, y, z);
    add(parent, mat, new T.BoxGeometry(w, h, d), matrix);
  }
  function rod(parent, mat, radius, from, to, sides = 12) {
    const a = new T.Vector3(...from);
    const b = new T.Vector3(...to);
    const axis = b.clone().sub(a);
    const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize());
    const matrix = new T.Matrix4().makeRotationFromQuaternion(turn).setPosition(a.lerp(b, .5));
    add(parent, mat, new T.CylinderGeometry(radius, radius, axis.length(), sides), matrix);
  }
  function hose(radius, points) {
    const curve = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)));
    add(housing, rubber, new T.TubeGeometry(curve, 14, radius, 6, false));
  }
  function profile(mat, outline, startX, width, bevel = 0) {
    const shape = new T.Shape(outline.map(([y, z]) => new T.Vector2(ground + y, z)));
    const geometry = new T.ExtrudeGeometry(shape, {
      depth: width, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1
    });
    add(housing, mat, geometry, toSide.clone().setPosition(startX, 0, 0));
  }
  function ring(parent, mat, x, y, z, radius, tube, rotationX = 0) {
    const matrix = new T.Matrix4().makeRotationX(rotationX).setPosition(x, y, z);
    add(parent, mat, new T.TorusGeometry(radius, tube, 7, 24), matrix);
  }

  // The tapered quick hitch keys into the factory center receiver.
  box(housing, black, 0, .005, -.047, .342, .048, .17);
  box(housing, black, 0, -.009, .059, 1.025, .146, .096);
  box(housing, steel, 0, -.009, .112, .507, .168, .034);
  for (const sign of [-1, 1]) {
    const x = sign * .411;
    profile(black, [
      [m.front[0] + .065, .038], [m.front[0] - .083, .038], [.40, .455], [.50, .54]
    ], x - .047, .094, .007);
    rod(housing, black, .053, [x, -.014, .123], [x, ground + .7, .342]);
    rod(housing, edge, .024, [x, ground + .7, .342], [x, ground + .55, .50]);
    rod(housing, edge, .031, [x - .066, -.009, .124], [x + .066, -.009, .124], 8);
    rod(housing, steel, .024, [x - .064, ground + .55, .50], [x + .064, ground + .55, .50], 8);
    hose(.014, [[x * .66, .072, .077], [x * .69, .145, .17], [x * 1.09, -.04, .23], [x, ground + .72, .35]]);
    rod(housing, steel, .023, [x * .66, .072, .053], [x * .66, .072, .103], 8);
  }

  // Rolled shell, open mouth, side cheeks and replaceable cutting edge.
  profile(gold, [
    [.105, 1.365], [.126, .747], [.229, .533], [.381, .448], [.616, .448],
    [.797, .506], [.938, .633], [1.01, .802], [1.01, 1.062], [.977, 1.07],
    [.977, .807], [.91, .654], [.78, .537], [.613, .48], [.39, .48],
    [.252, .562], [.16, .759], [.135, 1.365]
  ], -half, 2 * half);
  profile(yellow, [
    [.941, .67], [1.015, .8], [1.015, 1.065], [.963, 1.065], [.978, .815], [.921, .689]
  ], -half, 2 * half, .006);
  box(housing, black, 0, ground + .113, 1.366, 2 * half + .05, .081, .085);
  box(housing, steel, 0, ground + .094, 1.407, 2 * half + .02, .037, .017);
  for (const sign of [-1, 1]) {
    const x = sign * (half + .004);
    profile(yellow, [
      [.102, .755], [.106, 1.397], [.286, 1.382], [.493, 1.327],
      [.737, 1.244], [.984, 1.075], [1.016, .798], [.938, .625],
      [.801, .495], [.611, .435], [.374, .453], [.214, .552]
    ], x - .035, .07, .012);
    const sx = x + sign * .033;
    profile(black, [[.111, .709], [.073, .74], [.073, 1.138], [.126, 1.238], [.142, .741]],
      sx - .038, .076, .006);
    rod(housing, black, .124, [x, axleY, axleZ], [x + sign * .067, axleY, axleZ], 14);
    rod(housing, steel, .084, [x + sign * .064, axleY, axleZ], [x + sign * .087, axleY, axleZ], 14);
    for (let i = 0; i < 4; i++) {
      const angle = Math.PI * (.125 + .5 * i);
      const y = axleY + .096 * Math.sin(angle);
      const z = axleZ + .096 * Math.cos(angle);
      rod(housing, edge, .014, [x + sign * .049, y, z], [x + sign * .073, y, z], 6);
    }
    const markerX = sign * (half - .137);
    box(housing, black, markerX, ground + .959, 1.079, .192, .062, .021);
    for (let i = -1; i <= 1; i++) {
      box(housing, yellow, markerX + .048 * i, ground + .959, 1.092, .019, .064, .009, -.51);
    }
    box(housing, reflector, x + sign * .046, ground + .804, .876, .017, .05, .16);
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * half / 5.5;
    rod(housing, edge, .012, [x, ground + .124, 1.398], [x, ground + .124, 1.414], 6);
  }

  // Ribbon flighting with solid material thickness and mirrored pitch.
  rod(auger, steel, .053, [-half, 0, 0], [half, 0, 0], 16);
  for (const sign of [-1, 1]) {
    const vertices = [];
    const indices = [];
    const steps = 56;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const theta = sign * .73 + t * Math.PI * 3.1;
      const x = sign * (.19 + (half - .28) * t);
      const taper = Math.min(1, .52 + 6 * Math.min(t, 1 - t));
      const outerRadius = .348 * taper;
      for (const [radius, thickness] of [[.068, -.009], [outerRadius, -.009],
        [outerRadius, .009], [.068, .009]]) {
        vertices.push(x + thickness, radius * Math.cos(theta), radius * Math.sin(theta));
      }
      if (!i) continue;
      for (let side = 0; side < 4; side++) {
        const a = (i - 1) * 4 + side;
        const b = (i - 1) * 4 + (side + 1) % 4;
        indices.push(a, b + 4, b, a, a + 4, b + 4);
      }
    }
    const last = steps * 4;
    indices.push(0, 1, 2, 0, 2, 3, last, last + 2, last + 1, last, last + 3, last + 2);
    const ribbon = new T.BufferGeometry();
    ribbon.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    ribbon.setIndex(indices);
    const flight = ribbon.toNonIndexed();
    ribbon.dispose();
    flight.computeVertexNormals();
    add(auger, edge, flight);
    box(auger, steel, sign * .115, -.105, 0, .095, .227, .027, sign * .22);
    rod(auger, black, .068, [sign * .06, 0, 0], [sign * .18, 0, 0]);
  }

  rod(housing, black, .292, [0, axleY + .025, .496], [0, axleY + .025, .552], 28);
  ring(housing, steel, 0, axleY + .025, .586, .288, .021);
  rod(impeller, gold, .255, [0, 0, -.025], [0, 0, -.002], 24);
  rod(impeller, edge, .077, [0, 0, .0], [0, 0, .088], 14);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    box(impeller, steel, .144 * Math.cos(a), .144 * Math.sin(a), .024, .226, .048, .07, a + .17);
  }

  // The chute is a hollow bent duct with a separate dark outlet rim.
  rod(housing, black, .199, [0, ground + 1.004, .63], [0, ground + 1.054, .63], 28);
  ring(housing, steel, 0, ground + 1.044, .63, .188, .017, Math.PI / 2);
  rod(chute, gold, .172, [0, .028, 0], [0, .133, 0], 24);
  const section = (y, z, w, d) => [[-w, y, z - d], [w, y, z - d], [w, y, z + d], [-w, y, z + d]];
  const sections = [
    section(.095, 0, .135, .12),
    section(.329, .027, .135, .123),
    section(.505, .111, .145, .113),
    [[-.161, .6, .109], [.161, .6, .109], [.161, .495, .354], [-.161, .495, .354]]
  ];
  function duct(mat, loops) {
    const vertices = [];
    const tri = (a, b, c) => vertices.push(...a, ...b, ...c);
    function wall(a, b) {
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        tri(a[i], b[i], b[j]);
        tri(a[i], b[j], a[j]);
      }
    }
    const inside = loops.map(loop => {
      const cy = (loop[0][1] + loop[2][1]) / 2;
      const cz = (loop[0][2] + loop[2][2]) / 2;
      return loop.map(([x, y, z]) => [x * .89, cy + (y - cy) * .86, cz + (z - cz) * .86]);
    });
    for (let i = 1; i < loops.length; i++) {
      wall(loops[i - 1], loops[i]);
      wall(inside[i], inside[i - 1]);
    }
    wall(loops.at(-1), inside.at(-1));
    wall(inside[0], loops[0]);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    add(chute, mat, geo);
  }
  duct(yellow, sections);
  duct(black, [
    [[-.169, .571, .082], [.169, .571, .082], [.169, .46, .334], [-.169, .46, .334]],
    [[-.169, .62, .118], [.169, .62, .118], [.169, .512, .378], [-.169, .512, .378]]
  ]);
  for (const sign of [-1, 1]) {
    rod(chute, edge, .024, [sign * .145, .446, .112], [sign * .163, .446, .112], 8);
  }

  // Merge opaque parts per material and per moving group, keeping the hit meshes simple.
  for (const [parent, materials] of batches) {
    for (const [mat, geometries] of materials) {
      const positions = [];
      const normals = [];
      const indices = [];
      for (const geo of geometries) {
        const base = positions.length / 3;
        for (const value of geo.attributes.position.array) positions.push(value);
        for (const value of geo.attributes.normal.array) normals.push(value);
        if (geo.index) {
          for (const index of geo.index.array) indices.push(base + index);
        } else {
          for (let i = 0; i < geo.attributes.position.count; i++) indices.push(base + i);
        }
        geo.dispose();
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      geo.setIndex(indices);
      const mesh = new T.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }

  const outlet = new T.Object3D();
  outlet.name = 'Chute outlet';
  outlet.position.set(0, .566, .248);
  chute.add(outlet);

  g.userData.setWorkingPose = (turns, azimuth) => {
    auger.rotation.x = turns * Math.PI * 2;
    impeller.rotation.z = -turns * Math.PI * 16 / 3;
    chute.rotation.y = azimuth;
  };
  g.userData.pose = p => {
    const cycle = .5 - .5 * Math.cos(Math.PI * p);
    g.userData.setWorkingPose(p >= 1 ? 0 : cycle * 3, p >= 1 ? 0 : Math.sin(p * Math.PI * 2) * .84);
  };
  g.userData.pose(0);
  return g;
}

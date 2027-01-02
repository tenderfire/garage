const TABLE_HEIGHT = .948;
const BEAD_LIFT = .240; // Over the rim, under the swing arm.
const TYRE_OPTIONS = [
  { type: 'pajero-road', label: 'Дорожная шина', radius: .38815, prefix: 'W1' },
  { type: 'pajero-mt', label: 'Грязевая шина M/T', radius: .4014, prefix: 'W0' },
];
const RIM_OPTIONS = [
  { rim: 'road', label: 'Серебристый диск', prefix: 'W1' },
  { rim: 'mt', label: 'Бронзовый диск', prefix: 'W0' },
];
const partsByWheel = new WeakMap();

function takeParts(ctx, prefix, suffixes) {
  const model = ctx.model(prefix + '0');
  const parts = suffixes.map(suffix => model.getObjectByName(prefix + suffix));
  const retained = new Set();
  for (const part of parts) {
    part.removeFromParent();
    part.traverse(mesh => {
      if (!mesh.isMesh) return;
      for (const material of [mesh.material].flat()) retained.add(material);
    });
  }
  // The GLB clone shares its palette across parts. Keep the entries needed
  // by the extracted parts when disposing the unused remainder.
  model.traverse(mesh => {
    if (!mesh.isMesh) return;
    for (const material of [mesh.material].flat()) {
      if (!retained.has(material)) material.dispose();
    }
  });
  return parts;
}

export function makeWheel(ctx, type, rim = type === 'pajero-mt' ? 'mt' : 'road', side = 1) {
  const { T } = ctx;
  const tyrePrefix = TYRE_OPTIONS.find(option => option.type === type).prefix;
  const rimPrefix = RIM_OPTIONS.find(option => option.rim === rim).prefix;
  const rimParts = ['2', '3', '4', '5', '6', '7', '8', '9'];
  const [tyre, disc, cap, ...nuts] = tyrePrefix === rimPrefix
    ? takeParts(ctx, tyrePrefix, ['1', ...rimParts])
    : [...takeParts(ctx, tyrePrefix, ['1']), ...takeParts(ctx, rimPrefix, rimParts)];

  // Extend the small valve in the rim mesh with a connector target. Its axis
  // follows the last authored segment, from r = 191 to r = 185 mm at 60°.
  const valve = new T.Mesh(
    new T.CylinderGeometry(.004, .004, .006, 12),
    new T.MeshStandardMaterial({ color: 0xb29162, metalness: .7, roughness: .38 }),
  );
  valve.name = 'TyreValve';
  const axis = new T.Vector3(.004, -.006 * Math.sin(Math.PI / 3), .003).normalize();
  const tip = new T.Vector3(.098, .185 * Math.sin(Math.PI / 3), -.185 / 2);
  valve.position.copy(tip).addScaledVector(axis, .002);
  valve.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis);
  disc.add(valve);

  const hub = new T.Group();
  hub.name = 'PajeroWheel';
  const shell = new T.Group();
  shell.scale.x = side < 0 ? -1 : 1;
  hub.add(shell);
  shell.add(tyre, disc, cap, ...nuts);
  partsByWheel.set(hub, { tyre, rim: disc, cap, nuts, valve });
  return hub;
}

export function wheelParts(wheel) {
  return partsByWheel.get(wheel);
}

// Only the free bead moves. Keep the tread blocks and outer profile on their
// nominal radius. The mutable attribute is local to this station operation.
function flexBead(T, tyre) {
  const beads = [];
  tyre.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox;
    if (box.max.y < .21 || box.min.y > -.21) return;
    const source = mesh.geometry;
    const position = source.attributes.position;
    const weights = [];
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i), z = position.getZ(i);
      const radius = Math.hypot(y, z);
      const weight = 1 - T.MathUtils.smoothstep(radius, .218, .289);
      if (weight) weights.push({ i, radius, angle: Math.atan2(z, y), weight });
    }
    if (!weights.length) return;
    mesh.geometry = source.clone();
    const target = mesh.geometry.attributes.position;
    target.setUsage(T.DynamicDrawUsage);
    beads.push({ mesh, source, position, target, weights });
  });
  return {
    pose(open, contact, angle) {
      for (const { position, target, weights } of beads) {
        for (const { i, radius, angle: vertexAngle, weight } of weights) {
          const x = position.getX(i);
          const influence = Math.exp(-13 * (1 - Math.cos(vertexAngle - angle))) * contact;
          const local = x > 0 ? influence * weight : 0;
          const push = (.022 * open * weight + .019 * local) / radius;
          target.setXYZ(i, x + .036 * local,
            position.getY(i) * (1 + push), position.getZ(i) * (1 + push));
        }
        target.needsUpdate = true;
      }
    },
    restore() {
      for (const { mesh, source } of beads) {
        mesh.geometry.dispose();
        mesh.geometry = source;
      }
    },
  };
}

function addGauge(T, gun) {
  const dial = new T.Group();
  dial.name = 'PressureDial';
  dial.position.set(-.077, -.060, .0034);
  gun.add(dial);
  const plate = new T.Mesh(new T.CircleGeometry(.052, 48), new T.MeshBasicMaterial({ color: 0xf0f0dc }));
  dial.add(plate);
  const sector = new T.Mesh(new T.RingGeometry(.035, .047, 18, 1, .52, .66),
    new T.MeshBasicMaterial({ color: 0x379456 }));
  sector.position.z = .0005;
  dial.add(sector);

  const dark = new T.MeshBasicMaterial({ color: 0x27323b });
  for (let i = 0; i <= 12; i++) {
    const angle = 3.92 - i * .3927;
    const tick = new T.Mesh(new T.PlaneGeometry(i % 3 === 0 ? .010 : .006, .002), dark);
    tick.position.set(.046 * Math.cos(angle), .046 * Math.sin(angle), .001);
    tick.rotation.z = angle;
    dial.add(tick);
  }
  const needle = new T.Group();
  needle.name = 'PressureNeedle';
  needle.position.z = .002;
  const pointer = new T.Mesh(new T.PlaneGeometry(.046, .0035), new T.MeshBasicMaterial({ color: 0xb02524 }));
  pointer.position.x = .015;
  needle.add(pointer);
  const cap = new T.Mesh(new T.CircleGeometry(.005, 16), dark);
  cap.position.z = .001;
  needle.add(cap);
  dial.add(needle);
  return needle;
}

function hoseCurve(T, end, progress, rotation) {
  // Keep the coil outside the back wall. Only the free end swings over
  // the wheel, through the gap between the tread and the parked arm.
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const reach = T.MathUtils.smoothstep(progress, .17, .50);
  const points = [v(.280,.331,-.430),v(.280,.350,-.452),v(.280,.465,-.505)];
  const top = .755 + .398 * reach;
  for (let i=0; i<=108; i++) {
    const t=i/108, angle=t*18*Math.PI;
    const r=.043-.016*reach;
    points.push(v(.237+r*Math.cos(angle), .515+t*(top-.515), -.514+r*Math.sin(angle)));
  }
  const along = v(0,-1,0).applyQuaternion(rotation);
  const socket = end.clone().addScaledVector(along,.045);
  const elbow = v(.248,top+.036,-.474).lerp(v(.215,1.193,-.320),reach);
  points.push(v(.275,top+.028,-.470),elbow);
  const over = T.MathUtils.smoothstep(progress,.38,.72);
  points.push(elbow.clone().lerp(socket,.55).add(v(-.14*over,.046*over,-.040*over)));
  points.push(socket,end);
  return new T.CatmullRomCurve3(points);
}

export default function createTyreStation(ctx) {
  const { T } = ctx;
  const model = ctx.model('T00');
  ctx.root.add(model);
  const get = id => model.getObjectByName('T' + id);
  const pedals = ['02', '03', '04'].map(get);
  const table = get('05');
  const jaws = ['06', '07', '08', '09'].map(id => {
    const part = get(id);
    const radial = new T.Vector3(part.position.x, 0, part.position.z).normalize();
    table.attach(part);
    return { part, radial, start: part.position.clone() };
  });
  const console = get('10');
  const head = get('11');
  console.attach(head);
  const headRaised = head.position.y;
  // Turn the stop just outside the rim lip, then lower to the rubber.
  const workAngle = .055;
  const parkedAngle = 1.04;
  console.rotation.y = parkedAngle;

  const gun = get('12');
  const gunRest = gun.position.clone();
  const authoredHose = get('13');
  const needle = addGauge(T, gun);
  const noPressure = 3.92;
  const workingPressure = .84;
  needle.rotation.z = noPressure;
  const hoseMat = new T.MeshStandardMaterial({ color: 0xe87529, roughness: .47 });
  const hose = new T.Mesh(new T.BufferGeometry(), hoseMat);
  hose.name = 'ActiveAirHose';
  hose.visible = false;
  model.add(hose);

  // The bare rim's base is y = .843. Four steel saddles support it with the
  // jaws open. The clamps grip its inner flange, clear of the unsupported tyre.
  const saddleMaterial = new T.MeshStandardMaterial({ color: 0x677780, metalness: .68, roughness: .48 });
  const saddle = new T.BoxGeometry(.033, .035, .046);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2;
    const support = new T.Mesh(saddle, saddleMaterial);
    support.name = 'RimSaddle';
    support.position.set(.224 * Math.cos(angle), .8255 - table.position.y, -.224 * Math.sin(angle));
    support.rotation.y = angle;
    table.add(support);
  }
  const mid = new T.Vector3(0, TABLE_HEIGHT, 0);
  const up = new T.Vector3(0, 1, 0);
  const z = new T.Vector3(0, 0, 1);
  const storedTyre = radius => new T.Vector3(-.86, radius, .52);
  let wheel, shell, type, rim, side, onRelease, looseTyre, bead, phase = 'empty', busy = false;
  let gunProgress = 0;
  const icons = new Map();

  function faceUp(side) {
    // Match the W assets on both sides. Park the valve in front of the operator.
    const facing = new T.Quaternion().setFromAxisAngle(z, side * Math.PI / 2);
    const yaw = new T.Quaternion().setFromAxisAngle(up, side > 0 ? Math.PI / 2 : -5 * Math.PI / 6);
    return yaw.multiply(facing);
  }

  function poseJaws(amount) {
    for (const { part, radial, start } of jaws) {
      part.position.copy(start).addScaledVector(radial, -.039 + .0395 * amount);
    }
  }
  poseJaws(0);

  function mount(item, selection) {
    if (phase !== 'empty') throw new Error('Tyre station is occupied');
    const parts = wheelParts(item);
    if (!parts) throw new Error('Tyre station requires a W00/W10 wheel');
    ({ type, rim, side, onRelease } = selection);
    wheel = item;
    shell = parts.tyre.parent;
    table.add(wheel);
    wheel.position.copy(mid).sub(table.position);
    wheel.quaternion.copy(faceUp(side));
    parts.cap.visible = false;
    parts.nuts.forEach(nut => { nut.visible = false; });
    phase = 'clamp';
  }

  function updateHose() {
    const end = new T.Vector3(.003, -.232, -.039).applyQuaternion(gun.quaternion).add(gun.position);
    const geometry = new T.TubeGeometry(hoseCurve(T, end, gunProgress, gun.quaternion), 224, .0075, 6, false);
    hose.geometry.dispose();
    hose.geometry = geometry;
  }

  async function clamp() {
    await ctx.anim(360, p => {
      pedals[0].rotation.x = .25 * Math.sin(Math.PI * p);
      poseJaws(p);
    });
    ctx.sound('click');
    phase = 'dismount';
  }

  async function moveHead(working) {
    if (working) {
      await ctx.anim(320, p => {
        console.rotation.y = T.MathUtils.lerp(parkedAngle, workAngle, p);
      });
      await ctx.anim(245, p => { head.position.y = headRaised - .039 * p; });
    } else {
      await ctx.anim(220, p => { head.position.y = headRaised - .039 * (1 - p); });
      await ctx.anim(300, p => {
        console.rotation.y = T.MathUtils.lerp(workAngle, parkedAngle, p);
      });
    }
  }

  async function spin(direction) {
    const headAt = head.getWorldPosition(new T.Vector3());
    // Each wheel vertex passes the fixed tool once per revolution.
    await ctx.anim(1000, p => {
      const engagement = Math.min(1, p * 12, (1 - p) * 12);
      table.rotation.y = direction * Math.PI * 2 * p;
      pedals[1].rotation.x = .24 * engagement;
      const contact = shell.worldToLocal(headAt.clone());
      bead.pose(0, engagement, Math.atan2(contact.z, contact.y));
    });
    table.rotation.y = 0;
    pedals[1].rotation.x = 0;
  }

  async function parkTyre() {
    const tyre = wheelParts(wheel).tyre;
    const radius = TYRE_OPTIONS.find(option => option.type === type).radius;
    const base = tyre.position.clone();
    await ctx.anim(330, p => {
      bead.pose(Math.min(1, p * 5), 0, 0);
      tyre.position.x = base.x + BEAD_LIFT * p;
    });
    bead.restore();
    bead = null;
    model.attach(tyre);
    looseTyre = tyre;
    const from = tyre.position.clone();
    const facing = tyre.quaternion.clone();
    const to = storedTyre(radius);
    const above = to.clone();
    above.y = from.y;
    await ctx.anim(420, p => { tyre.position.lerpVectors(from, above, p); });
    const upright = new T.Quaternion();
    await ctx.anim(360, p => {
      tyre.position.lerpVectors(above, to, p);
      tyre.quaternion.copy(facing).slerp(upright, p);
    });
  }

  async function dismount() {
    const tyre = wheelParts(wheel).tyre;
    bead = flexBead(T, tyre);
    await moveHead(true);
    await spin(1);
    ctx.sound('click');
    await moveHead(false);
    await parkTyre();
    phase = 'rim';
  }

  function choiceIcon(prefix, suffix) {
    const id = prefix + suffix;
    if (!icons.has(id)) icons.set(id, takeParts(ctx, prefix, [suffix])[0]);
    return icons.get(id);
  }

  async function carryRim(part, from, to) {
    const clearance = TABLE_HEIGHT + .24;
    const start = from.clone().setY(clearance);
    const end = to.clone().setY(clearance);
    await ctx.anim(320, p => { part.position.lerpVectors(from, start, p); });
    await ctx.anim(390, p => { part.position.lerpVectors(start, end, p); });
    await ctx.anim(320, p => { part.position.lerpVectors(end, to, p); });
  }

  async function chooseRim(option) {
    if (option.rim !== rim) {
      const parts = wheelParts(wheel);
      await ctx.anim(170, p => { poseJaws(1 - p); });
      const old = [parts.rim, parts.cap, ...parts.nuts];
      const next = makeWheel(ctx, type, option.rim, side);
      const replacement = wheelParts(next);
      const originalRim = parts.rim;
      const incomingRim = replacement.rim;
      model.attach(originalRim);
      incomingRim.quaternion.copy(wheel.quaternion);
      incomingRim.scale.copy(shell.scale);
      model.add(incomingRim);
      const oldSlot = new T.Vector3(-.66, .105, -.22);
      const newSlot = new T.Vector3(.66, .105, .36);
      incomingRim.position.copy(newSlot);
      await carryRim(originalRim, mid, oldSlot);
      await carryRim(incomingRim, newSlot, mid);
      shell.add(incomingRim);
      incomingRim.position.set(0, 0, 0);
      incomingRim.quaternion.identity();
      incomingRim.scale.set(1, 1, 1);
      for (const part of old.slice(1)) ctx.dispose(part);
      shell.add(replacement.cap, ...replacement.nuts);
      replacement.cap.visible = false;
      replacement.nuts.forEach(nut => { nut.visible = false; });
      const { tyre } = parts;
      partsByWheel.set(wheel, { ...replacement, tyre });
      ctx.dispose(next);
      rim = option.rim;
      await ctx.anim(190, p => { poseJaws(p); });
      ctx.sound('click');
    }
    phase = 'tyre';
  }

  function chooseTyre(option) {
    if (type !== option.type) {
      const [replacement] = takeParts(ctx, option.prefix, ['1']);
      replacement.position.copy(storedTyre(option.radius));
      replacement.quaternion.copy(looseTyre.quaternion);
      replacement.scale.copy(looseTyre.scale);
      ctx.dispose(looseTyre);
      looseTyre = replacement;
      wheelParts(wheel).tyre = replacement;
      model.add(replacement);
      type = option.type;
      ctx.sound('click');
    }
    phase = 'fit';
  }

  async function fit() {
    const tyre = looseTyre;
    const from = tyre.position.clone();
    const facing = tyre.quaternion.clone();
    const flip = wheel.quaternion.clone();
    const above = mid.clone().addScaledVector(up, BEAD_LIFT);
    const lift = from.clone().setY(above.y);
    await ctx.anim(360, p => {
      tyre.position.lerpVectors(from, lift, p);
      tyre.quaternion.copy(facing).slerp(flip, p);
    });
    await ctx.anim(420, p => { tyre.position.lerpVectors(lift, above, p); });
    shell.add(tyre);
    tyre.position.set(BEAD_LIFT, 0, 0);
    tyre.quaternion.identity();
    tyre.scale.set(1, 1, 1);
    looseTyre = null;
    bead = flexBead(T, tyre);
    await ctx.anim(330, p => {
      bead.pose(Math.min(1, (1 - p) * 5), 0, 0);
      tyre.position.x = BEAD_LIFT * (1 - p);
    });
    await moveHead(true);
    await spin(-1);
    ctx.sound('click');
    await moveHead(false);
    bead.restore();
    bead = null;
    phase = 'air';
  }

  function gunConnection() {
    const valve = wheelParts(wheel).valve;
    model.updateWorldMatrix(true, true);
    const localTip = p => model.worldToLocal(valve.localToWorld(p));
    const at = localTip(new T.Vector3(0, .003, 0));
    const axis = localTip(new T.Vector3(0, .004, 0)).sub(at).normalize();
    // Both rims are indexed to the same valve position. Pivot the handle
    // up over the dish, with the dial facing the operator.
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(-.27, .32, -2.72));
    return { at, axis, rotation };
  }

  function poseGun(p) {
    gunProgress = p;
    const { at, axis, rotation } = gunConnection();
    const approach = at.clone().addScaledVector(axis, .08);
    if (p < .78) {
      const travel = p / .78;
      const swing = T.MathUtils.smoothstep(travel,.28,1);
      gun.position.lerpVectors(gunRest, approach, swing);
      gun.position.x += .17 * Math.sin(Math.PI * travel);
      gun.position.y += .26 * Math.sin(Math.PI * travel) + .057 * Math.sin(Math.PI * swing);
      gun.quaternion.identity().slerp(rotation, swing);
    } else {
      gun.position.lerpVectors(approach, at, (p - .78) / .22);
      gun.quaternion.copy(rotation);
    }
    updateHose();
  }

  function showHose(active) {
    authoredHose.visible = !active;
    hose.visible = active;
  }

  function previewAir(fraction) {
    poseGun(Math.min(.92, fraction));
    showHose(true);
  }

  function parkGun() {
    gunProgress = 0;
    gun.position.copy(gunRest);
    gun.quaternion.identity();
    showHose(false);
  }

  async function inflate() {
    const start = gunProgress;
    showHose(true);
    await ctx.anim(470, p => poseGun(T.MathUtils.lerp(start, 1, p)));
    ctx.sound('click');
    await ctx.anim(670, p => {
      needle.rotation.z = T.MathUtils.lerp(noPressure, workingPressure, p);
    });
    ctx.sound('done');
    phase = 'release';
  }

  async function release() {
    await ctx.anim(470, p => poseGun(1 - p));
    parkGun();
    await ctx.anim(310, p => {
      poseJaws(1 - p);
      pedals[0].rotation.x = .25 * Math.sin(Math.PI * p);
    });
    ctx.sound('click');
    const item = wheel;
    ctx.root.attach(item);
    wheel = null;
    phase = 'released';
    await onRelease({ wheel: item, type, rim });
  }

  function action(id, label, icon, target, run, options = {}) {
    const current = phase;
    return {
      id: 'tyre-' + id, label, icon, target, ...options,
      run: async () => {
        if (busy || phase !== current) return;
        busy = true;
        try {
          await run();
        } finally {
          busy = false;
        }
      },
    };
  }

  function actions() {
    switch (phase) {
      case 'clamp':
        return [action('clamp', 'Зажать диск', jaws[0].part, [pedals[0], ...jaws.map(j => j.part)], clamp)];
      case 'dismount':
        return [action('dismount', 'Снять шину', head, [pedals[1], wheelParts(wheel).tyre], dismount)];
      case 'rim':
        return RIM_OPTIONS.map(option => action('rim-' + option.rim, option.label, choiceIcon(option.prefix, '2'),
          option.rim === rim ? wheelParts(wheel).rim : null, () => chooseRim(option), { selected: option.rim === rim }));
      case 'tyre':
        return TYRE_OPTIONS.map(option => action(option.type, option.label, choiceIcon(option.prefix, '1'),
          option.type === type ? looseTyre : null, () => chooseTyre(option), { selected: option.type === type }));
      case 'fit':
        return [action('fit', 'Надеть шину', looseTyre, [pedals[1], wheelParts(wheel).rim], fit, { source: looseTyre })];
      case 'air':
        return [action('inflate', 'Накачать шину', gun, wheelParts(wheel).valve, inflate,
          { source: gun, drag: previewAir, cancelDrag: parkGun, requiresTarget: true })];
      case 'release':
        return [action('release', 'Освободить колесо', wheel, [pedals[0], wheelParts(wheel).rim], release)];
      default:
        return [];
    }
  }

  function dispose() {
    phase = 'disposed';
    bead?.restore();
    bead = null;
    icons.forEach(icon => ctx.dispose(icon));
    icons.clear();
    ctx.dispose(model);
    wheel = null;
  }

  return {
    model, mount, actions, dispose,
    mountPosition: () => model.localToWorld(mid.clone()),
    mountQuaternion: side => model.getWorldQuaternion(new T.Quaternion()).multiply(faceUp(side)),
  };
}

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require('playwright');

const [source, output] = process.argv.slice(2);
assert(source && output, 'Usage: node qa/pajero-measure.cjs <site tree> <output dir>');
const site = path.resolve(source);
const out = path.resolve(output);
assert(site !== out && !out.startsWith(site + path.sep), 'Put output outside the tested tree');
const origin = 'http://localhost:8765';
const target = 'pajero-iv-adapted';
const controls = ['boxy-off-roader', 'pajero-iv-studio', 'pajero-iv-2011-original', 'pajero-iv-2011-remastered', 'toros-4x4'];
const sizes = process.env.QA_SIZE ? [process.env.QA_SIZE.split('x').map(Number)] : [[390,844],[844,390]];
const repetitions = Number(process.env.QA_REPEATS ?? 10);
const args = ['--no-sandbox', '--enable-unsafe-swiftshader'];
if (process.env.QA_ANGLE) args.push('--use-angle='+process.env.QA_ANGLE);
if (process.env.QA_ANGLE === 'metal') args.push('--enable-gpu');
const mime = {
  '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml',
  '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp',
  '.avif':'image/avif', '.glb':'model/gltf-binary', '.webmanifest':'application/manifest+json',
  '.json':'application/json', '.wasm':'application/wasm'
};

function installProbe() {
  const rendererFrames = [];
  if (!renderer) throw new Error('WebGL renderer unavailable');
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  const render = renderer.render.bind(renderer);
  let collect = false;
  let lastMainFrame = null;
  renderer.render = (scene, view) => {
    const start = collect ? performance.now() : 0;
    render(scene, view);
    if (scene !== world || view !== camera) return;
    lastMainFrame = { ...renderer.info.render };
    if (collect) rendererFrames.push(performance.now() - start);
  };

  function summarize(scene) {
    const geometries = new Map(), textures = new Set(), materials = new Set();
    let objects = 0, meshes = 0, triangles = 0, visibleTriangles = 0;
    scene.traverse(() => objects++);
    function inventory(o, visible) {
      visible = visible && o.visible;
      if (o.isMesh && o.geometry) {
        meshes++;
        const geometry = o.geometry;
        const count = (geometry.index?.count ?? geometry.attributes.position.count) / 3;
        geometries.set(geometry, count);
        triangles += count * (o.isInstancedMesh ? o.count : 1);
        for (const material of [].concat(o.material)) {
          materials.add(material);
          for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
        }
        if (visible) visibleTriangles += count * (o.isInstancedMesh ? o.count : 1);
      }
      o.children.forEach(child => inventory(child, visible));
    }
    inventory(scene, true);
    for (const texture of [scene.background, scene.environment]) {
      if (texture?.isTexture) textures.add(texture);
    }
    let estimatedRGBA8Bytes = 0;
    for (const texture of textures) {
      for (const image of [].concat(texture.image ?? [])) {
        const pixels = (image.width ?? image.videoWidth ?? 0) * (image.height ?? image.videoHeight ?? 0);
        estimatedRGBA8Bytes += Math.round(pixels * 4 * (texture.generateMipmaps ? 4/3 : 1));
      }
    }
    return {
      objects, meshes, triangles, visibleTriangles, geometries: geometries.size,
      uniqueTriangles: [...geometries.values()].reduce((a,b) => a+b, 0), materials: materials.size,
      textures: textures.size, estimatedRGBA8Bytes
    };
  }

  function snapshot() {
    world.updateMatrixWorld(true);
    const floorY = workshop?.floor?.getWorldPosition(new THREE.Vector3()).y ?? null;
    function measureWheel(wheel, meta) {
      const bounds = new THREE.Box3();
      const p = new THREE.Vector3(), instance = new THREE.Matrix4(), matrix = new THREE.Matrix4();
      wheel.traverseVisible(mesh => {
        if (!mesh.isMesh) return;
        const vertices = mesh.geometry.attributes.position;
        for (let i=0; i<(mesh.isInstancedMesh ? mesh.count : 1); i++) {
          matrix.copy(mesh.matrixWorld);
          if (mesh.isInstancedMesh) {
            mesh.getMatrixAt(i, instance);
            matrix.multiply(instance);
          }
          for (let j=0; j<vertices.count; j++) bounds.expandByPoint(p.fromBufferAttribute(vertices,j).applyMatrix4(matrix));
        }
      });
      return {
        source: meta.original.name, type: meta.type, visible: wheel.visible,
        worldPivot: wheel.getWorldPosition(p).toArray(), localPivot: car.worldToLocal(p).toArray(),
        floorClearance: bounds.isEmpty() || floorY === null ? null : bounds.min.y-floorY,
        worldBounds: bounds.isEmpty() ? null : {min:bounds.min.toArray(), max:bounds.max.toArray()}
      };
    }
    return {
      floorY, loaded, preset: JSON.parse(JSON.stringify(state)), mode, lift, rideHeight, gpu,
      camera: {position:camera.position.toArray(), quaternion:camera.quaternion.toArray(), fov:camera.fov, zoom:camera.zoom, near:camera.near, far:camera.far, aspect:camera.aspect},
      canvas: {width:canvas.width,height:canvas.height},
      renderer: {render:lastMainFrame, ...renderer.info.memory, programs:renderer.info.programs.length},
      scene: summarize(world), vehicle: summarize(car),
      wheels: Object.fromEntries(['front','rear'].map(axle =>
        [axle, wheelGroups[axle].map((wheel,i) => measureWheel(wheel,wheelMeta[axle][i]))]))
    };
  }

  async function frames(action) {
    const raf = [];
    let request, last;
    const observe = now => {
      if (last !== undefined) raf.push(now-last);
      last = now;
      request = requestAnimationFrame(observe);
    };
    rendererFrames.length = 0;
    collect = true;
    request = requestAnimationFrame(observe);
    try { await action(); }
    finally { cancelAnimationFrame(request); collect = false; }
    return { raf, render:rendererFrames.slice() };
  }

  window.__pajeroMeasure = {
    snapshot,
    async load(id, overrides = {}) {
      const start = performance.now();
      await loadCar(id, {...makeState(id), ...overrides});
      if (loaded !== id) throw new Error('Vehicle did not load: ' + id);
      return performance.now() - start;
    },
    view: (name, instant=true) => setView(name, instant),
    fixedCamera(pose) {
      camera.position.fromArray(pose.position);
      camera.quaternion.fromArray(pose.quaternion);
      for (const key of ['fov','zoom','near','far','aspect']) if (pose[key] !== undefined) camera[key] = pose[key];
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); draw();
    },
    async openHood() {
      const firstAsset = performance.now();
      const timings = await frames(() => serviceToggleHood());
      return {hood:serviceRig?.amount('hood'), ms:performance.now()-firstAsset, ...timings};
    },
    closeHood: () => typeof pajero !== 'undefined' && pajero?.active ? leavePajero() : serviceToggleHood(),
    orbit() { return frames(async () => {
      for (const view of ['side','rear','roof','front','home']) await setView(view);
    }); },
    status: () => ({loaded,loading,name:state.name}),
    ready: id => loaded === id && !loading
  };
}

function resourceCounts(snapshot, dom) {
  return {
    objects:snapshot.scene.objects,
    geometries:snapshot.renderer.geometries,
    textures:snapshot.renderer.textures,
    listeners:dom.jsEventListeners
  };
}

function repeatedResourceCounts(cycles) {
  const compared = [];
  for (const later of cycles) {
    const earlier = cycles.find(item => item.cycle < later.cycle && item.other === later.other);
    if (!earlier) continue;
    for (const phase of ['stock','tuned']) {
      const first = resourceCounts(earlier[phase],phase === 'stock' ? earlier.dom : earlier.tunedDom);
      const repeat = resourceCounts(later[phase],phase === 'stock' ? later.dom : later.tunedDom);
      compared.push({other:later.other, phase, firstCycle:earlier.cycle, repeatCycle:later.cycle, first, repeat});
    }
  }
  return compared;
}

function percentiles(sample) {
  const sorted = sample.toSorted((a,b) => a-b);
  const at = p => sorted[Math.ceil(p*sorted.length)-1] ?? null;
  return {count:sorted.length,p50:at(.5),p95:at(.95)};
}

async function newFixture(browser, width, height, initial) {
  const context = await browser.newContext({
    viewport:{width,height}, deviceScaleFactor:1, hasTouch:true, reducedMotion:'no-preference', serviceWorkers:'block'
  });
  const errors = [], external = [], missing = [], requests = [];
  await context.addInitScript(({name,origin}) => {
    if (location.origin === origin && !localStorage.getItem('garage-v1')) {
      localStorage.setItem('garage-v1', JSON.stringify({current:{name}}));
    }
  }, {name:initial,origin});
  const page = await context.newPage();
  page.setDefaultTimeout(Number(process.env.QA_TIMEOUT ?? 45000));
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || route.request().method() !== 'GET') {
      external.push(url.origin+url.pathname);
      return route.abort();
    }
    const pathname = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const file = path.resolve(site, '.'+pathname);
    if (!file.startsWith(site+path.sep)) return route.abort();
    let safePath, stats;
    try {
      safePath = await fs.realpath(file);
      if (!safePath.startsWith(site+path.sep)) return route.abort();
      stats = await fs.stat(safePath);
      if (!stats.isFile()) throw new Error('Not a file');
    } catch {
      missing.push(pathname);
      return route.fulfill({status:404, body:'Not found'});
    }
    requests.push({path:pathname, bytes:stats.size});
    const contentType = mime[path.extname(file)] ?? 'application/octet-stream';
    if (pathname === '/game.js') {
      const body = await fs.readFile(safePath,'utf8');
      return route.fulfill({body:body+'\n;('+installProbe.toString()+')();\n',contentType});
    }
    return route.fulfill({path:safePath,contentType});
  });
  const start = performance.now();
  try {
    await page.goto(origin+'/', {waitUntil:'domcontentloaded'});
    await page.waitForFunction(id => window.__pajeroMeasure?.ready(id), initial);
  } catch (error) {
    const status = await page.evaluate(() => ({
      url: location.href,
      title: document.title,
      probe: window.__pajeroMeasure?.status(),
      saved: localStorage.getItem('garage-v1')
    })).catch(() => null);
    console.error({initial,status,errors,external,missing,requests});
    await context.close();
    throw error;
  }
  const bootMs = performance.now()-start;
  await page.waitForLoadState('networkidle');
  const cdp = await context.newCDPSession(page);
  return {context,page,cdp,errors,external,missing,requests,bootMs};
}

const glbs = requests => requests.filter(r => r.path.endsWith('.glb'));
const measure = page => page.evaluate(() => window.__pajeroMeasure.snapshot());
const load = (page,id,overrides) => page.evaluate(([id,overrides]) => window.__pajeroMeasure.load(id,overrides),[id,overrides]);
async function counters(fixture) {
  await fixture.cdp.send('HeapProfiler.collectGarbage');
  return fixture.cdp.send('Memory.getDOMCounters');
}

async function run(browser,width,height) {
  const fixture = await newFixture(browser,width,height,target);
  const {context,page,errors,external,missing,requests,bootMs} = fixture;
  console.log(width+'x'+height,'cold boot',Math.round(bootMs)+'ms');
  const report = {viewport:{width,height,deviceScaleFactor:1},bootMs,coldGLB:glbs(requests),errors,external,missing};
  const reportPath = path.join(out,width+'x'+height+'.json');
  const save = () => fs.writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
  const shot = label => page.screenshot({path:path.join(out,width+'x'+height+'-'+label+'.png')});
  try {
    const baseline = process.env.QA_COMPARE
      ? JSON.parse(await fs.readFile(path.join(process.env.QA_COMPARE,width+'x'+height+'.json'),'utf8'))
      : null;
    async function matchedShot(label, measurement) {
      if (!measurement) return;
      await page.evaluate(pose => window.__pajeroMeasure.fixedCamera(pose),measurement.camera);
      await shot(label+'-matched');
    }
    report.stock = await measure(page);
    await save();
    console.log(width+'x'+height,report.stock.gpu);
    if (process.env.QA_ANGLE === 'metal') assert(!/swiftshader|software/i.test(report.stock.gpu), 'Metal run got a software renderer');

    assert.equal(report.stock.wheels.front.length+report.stock.wheels.rear.length,4);
    await shot('stock-home');
    await matchedShot('stock-home',baseline?.stock);
    for (const view of ['front','side','roof','rear']) {
      await page.evaluate(view => window.__pajeroMeasure.view(view),view);
      await shot('stock-'+view);
    }
    await page.evaluate(() => window.__pajeroMeasure.view('home'));
    const orbit = await page.evaluate(() => window.__pajeroMeasure.orbit());
    report.orbit = {raf:percentiles(orbit.raf), renderCpu:percentiles(orbit.render), raw:orbit};
    async function enterHood() {
      const start = requests.length;
      const sample = await page.evaluate(() => window.__pajeroMeasure.openHood());
      return {
        open:sample.hood, ms:sample.ms, glb:glbs(requests.slice(start)),
        raf:percentiles(sample.raf), renderCpu:percentiles(sample.render), raw:{raf:sample.raf,render:sample.render}
      };
    }
    report.openHood = await enterHood();
    if (report.openHood.open) {
      report.hood = await measure(page);
      await shot('stock-hood');
      await matchedShot('stock-hood',baseline?.hood);
      await page.evaluate(() => window.__pajeroMeasure.closeHood());
      report.warmHood = await enterHood();
      assert.equal(report.warmHood.open,1,'Engine service must reopen after release');
      await page.evaluate(() => window.__pajeroMeasure.closeHood());
    }
    const startTuned = requests.length;
    report.tunedLoadMs = await load(page,target,{wheels:{front:'pajero-mt',rear:'pajero-mt'},extra:['steelbumper','winch','recovery','sleeper','aurora560']});
    report.tuned = await measure(page);
    report.tunedGLB = glbs(requests.slice(startTuned));
    await shot('tuned-home');
    await matchedShot('tuned-home',baseline?.tuned);
    await page.evaluate(() => window.__pajeroMeasure.view('rear'));
    await shot('tuned-rear');
    await save();
    report.cycles = [];
    for (let i=0; i<repetitions; i++) {
      const other = controls[i%controls.length];
      console.log(width+'x'+height,'starting cycle',i+1,other);
      const otherStart = requests.length;
      const otherMs = await load(page,other);
      const otherGLB = glbs(requests.slice(otherStart));
      const otherState = await measure(page);
      console.log(width+'x'+height,other,'loaded',Math.round(otherMs)+'ms');
      const returnStart = requests.length;
      const preset = {wheels:{front:'pajero-mt',rear:'pajero-mt'},extra:['steelbumper','winch','recovery','sleeper','aurora560']};
      const tunedMs = await load(page,target,preset);
      const tuned = await measure(page);
      const tunedDom = await counters(fixture);
      const stockMs = await load(page,target);
      const stock = await measure(page);
      console.log(width+'x'+height,'cycle',i+1,other,'loaded',Math.round(otherMs+tunedMs+stockMs)+'ms');
      const entry = {cycle:i+1,other,otherMs,otherGLB,otherState,tunedMs,stockMs,
        returnGLB:glbs(requests.slice(returnStart)),tuned,tunedDom,stock,dom:await counters(fixture)};
      report.cycles.push(entry);
      await save();
      assert(!otherGLB.some(r => r.path.includes('/pajero-workshop/')), 'Pajero workshop asset requested by '+other);
      console.log(width+'x'+height,'cycle',i+1,other,entry.dom,stock.renderer.textures);
    }
  } finally {
    report.stability = repeatedResourceCounts(report.cycles ?? []);
    await save();
    await context.close();
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  assert.deepEqual(external,[]);
  console.log(width+'x'+height,'p95 orbit',report.orbit.raf.p95,'ms, p95 hood',report.openHood.raf.p95,'ms');
}

function checkedState(measurement) {
  const { preset, renderer, scene, vehicle, wheels } = measurement;
  return {preset, scene, vehicle, wheels, render:{
    calls:renderer.render.calls, triangles:renderer.render.triangles
  }};
}

async function compare(before) {
  async function read(directory, filename) {
    return JSON.parse(await fs.readFile(path.join(directory,filename),'utf8'));
  }
  const beforeControls = await read(before,'controls.json');
  const afterControls = await read(out,'controls.json');
  const compareControls = afterControls.map(control => {
    const baseline = beforeControls.find(item => item.name === control.name);
    assert(baseline, 'No baseline for '+control.name);
    const match = JSON.stringify(checkedState(baseline.scene)) === JSON.stringify(checkedState(control.scene));
    assert.deepEqual(control.glb,baseline.glb,'Control GLB inventory changed for '+control.name);
    return {name:control.name, match, coldMs:{before:baseline.bootMs,after:control.bootMs}};
  });
  const byViewport = [];
  for (const [width,height] of sizes) {
    const filename = width+'x'+height+'.json';
    const a = await read(before,filename), b = await read(out,filename);
    const summarize = r => ({
      coldMs:r.bootMs,
      returnStockMs:percentiles(r.cycles.map(c=>c.stockMs)),
      returnTunedMs:percentiles(r.cycles.map(c=>c.tunedMs)),
      coldGLB:r.coldGLB,
      tunedGLB:r.tunedGLB,
      orbit:{raf:r.orbit.raf,renderCpu:r.orbit.renderCpu},
      hood:{first:r.openHood,repeat:r.warmHood},
      commonView:[r.stock,r.tuned].map(s=>({
        calls:s.renderer.render.calls, renderedTriangles:s.renderer.render.triangles,
        vehicle:s.vehicle, gpuTextures:s.renderer.textures
      })),
      stockCycles:r.cycles.map(c=>({
        cycle:c.cycle, other:c.other, objects:c.stock.scene.objects, geometries:c.stock.renderer.geometries,
        textures:c.stock.renderer.textures, programs:c.stock.renderer.programs, ...c.dom
      })),
      tunedCycles:r.cycles.map(c=>({
        cycle:c.cycle, objects:c.tuned.scene.objects, geometries:c.tuned.renderer.geometries,
        textures:c.tuned.renderer.textures, ...c.tunedDom
      }))
    });
    byViewport.push({width,height,before:summarize(a),after:summarize(b)});
  }
  await fs.writeFile(path.join(out,'comparison.json'),JSON.stringify({compareControls,byViewport},null,2)+'\n');
  for (const control of compareControls) {
    assert(control.match,'Control recipe, geometry, wheel placement or draw statistics changed for '+control.name);
  }
}

async function main() {
  await fs.mkdir(out,{recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args});
  try {
    await fs.writeFile(path.join(out,'environment.json'),JSON.stringify({
      site, revision:process.env.QA_REVISION ?? null, browser:browser.version(),
      playwright:require('playwright/package.json').version, node:process.version,
      os:os.type()+' '+os.release()+' '+os.arch(), cpu:os.cpus()[0].model, args, repetitions, sizes
    },null,2)+'\n');
    for (const [width,height] of sizes) await run(browser,width,height);
    // Cold boot for non-target profiles must not request target assets.
    const controlsReport = [];
    for (const name of controls) {
      const f = await newFixture(browser,...sizes[0],name);
      try {
        controlsReport.push({name,bootMs:f.bootMs,glb:glbs(f.requests),scene:await measure(f.page)});
        assert(!glbs(f.requests).some(r => r.path.includes('/pajero-workshop/')), 'Unexpected Pajero assets on cold boot '+name);
        assert.deepEqual(f.errors,[]);
        assert.deepEqual(f.missing,[]);
        assert.deepEqual(f.external,[]);
      } finally { await f.context.close(); }
    }
    await fs.writeFile(path.join(out,'controls.json'),JSON.stringify(controlsReport,null,2)+'\n');
  } finally { await browser.close(); }
  if (process.env.QA_COMPARE) await compare(path.resolve(process.env.QA_COMPARE));
  for (const [width,height] of sizes) {
    const report = JSON.parse(await fs.readFile(path.join(out,width+'x'+height+'.json'),'utf8'));
    for (const sample of report.stability) {
      for (const [resource,count] of Object.entries(sample.repeat)) {
        assert(count <= sample.first[resource],
          width+'x'+height+' '+sample.phase+' after '+sample.other+': '+resource+' grew from '+sample.first[resource]+' to '+count);
      }
    }
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

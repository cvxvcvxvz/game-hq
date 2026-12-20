import { Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, PointLight, Box3, Vector3, Group, Mesh, AnimationMixer, TextureLoader, CanvasTexture, Color, NearestFilter, SRGBColorSpace, AdditiveBlending, DoubleSide, PCFShadowMap, MeshStandardMaterial, MeshBasicMaterial, CylinderGeometry, TorusGeometry, RingGeometry, PlaneGeometry, InstancedMesh, Object3D, Points, PointsMaterial, BufferGeometry, BufferAttribute, LoopOnce, LoopRepeat, GLTFLoader, OrbitControls } from "../lib/three.js";
import { el } from "./text.js";
import { color, moving, onLook } from "./look.js";

const PAD = 4.1;
const ANGLES = { Front: [0, 0.06, 1], Side: [1, 0.06, 0.001], Back: [0, 0.06, -1], Top: [0, 1, 0.001], Corner: [-0.62, 0.3, 0.86] };
async function read(bytes) {
  const loader = new GLTFLoader();
  loader.register((parser) => {
    parser.textureLoader = new TextureLoader(parser.options.manager);
    return {
      name: "plain-textures",
      beforeRoot: () => Promise.all((parser.json.images || []).filter((i) => i.bufferView !== undefined).map(async (i) => {
        const part = new Uint8Array(await parser.getDependency("bufferView", i.bufferView));
        let text = "";
        for (let n = 0; n < part.length; n += 32768) text += String.fromCharCode(...part.subarray(n, n + 32768));
        i.uri = `data:${i.mimeType || "image/png"};base64,${btoa(text)}`;
        delete i.bufferView;
      }))
    };
  });
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
}
const dot = () => shade(32, 32, (x) => {
  x.fillStyle = "#fff";
  x.arc(16, 16, 14, 0, 7);
  x.fill();
});
const shade = (w, h, paint) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"));
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
};
function pad(scene) {
  const group = new Group();
  const glow = [];
  scene.add(group);
  const top = new MeshStandardMaterial({ color: "#1c1b25", roughness: 0.8, metalness: 0.1 });
  const side = new MeshStandardMaterial({ color: "#121118", roughness: 0.75, metalness: 0.15 });
  const add = (shape, skin, y, flat) => {
    const m = new Mesh(shape, skin);
    m.position.y = y;
    if (flat) m.rotation.x = -Math.PI / 2;
    group.add(m);
    return m;
  };
  const neon = (shape, y, flat, opacity = 1, more = {}) => {
    const skin = new MeshBasicMaterial({ transparent: true, opacity, side: DoubleSide, depthWrite: false, toneMapped: false, ...more });
    glow.push(skin);
    return add(shape, skin, y, flat);
  };
  add(new CylinderGeometry(PAD, PAD + 0.12, 0.34, 96), [side, top, side], -0.17).receiveShadow = true;
  add(new CylinderGeometry(PAD + 0.55, PAD + 0.7, 0.26, 96), side, -0.6).receiveShadow = true;
  add(new CylinderGeometry(PAD + 0.05, PAD + 0.05, 0.16, 96), side, -0.41);
  neon(new TorusGeometry(PAD + 0.1, 0.045, 12, 128), -0.41, true);
  neon(new RingGeometry(PAD - 0.42, PAD - 0.36, 128), 0.012, true, 0.95);
  neon(new RingGeometry(PAD - 0.62, PAD - 0.6, 128), 0.012, true, 0.5);
  neon(new TorusGeometry(PAD + 0.62, 0.03, 10, 128), -0.48, true, 0.8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const mark = neon(new PlaneGeometry(0.06, 0.28), 0.013, true, 0.8);
    mark.position.x = Math.cos(a) * (PAD - 0.9);
    mark.position.z = Math.sin(a) * (PAD - 0.9);
    mark.rotation.z = Math.PI / 2 - a;
  }
  const halo = shade(256, 256, (x) => {
    const g = x.createRadialGradient(128, 128, 60, 128, 128, 128);
    g.addColorStop(0, "rgba(255,255,255,.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
  });
  const beam = shade(4, 128, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(255,255,255,.15)");
    x.fillStyle = g;
    x.fillRect(0, 0, 4, 128);
  });
  neon(new PlaneGeometry(24, 24), -0.735, true, 0.3, { blending: AdditiveBlending, map: halo });
  neon(new CylinderGeometry(PAD - 0.39, PAD - 0.39, 1.7, 96, 1, true), 0.86, false, 0.8, { blending: AdditiveBlending, map: beam });
  return glow;
}
const named = (o) => o.userData.name || o.name;
function partsOf(meshes) {
  const count = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  if (meshes.length !== 1 || !meshes[0].isSkinnedMesh) return meshes.map((mesh) => ({ name: named(mesh) || named(mesh.parent) || "Part", triangles: count(mesh), mesh, geometry: mesh.geometry }));
  const [mesh] = meshes;
  const { index, attributes: { skinIndex, skinWeight } } = mesh.geometry;
  const own = new Map();
  for (let i = 0; i < count(mesh) * 3; i += 3) {
    const corners = [0, 1, 2].map((n) => (index ? index.getX(i + n) : i + n));
    const pull = new Map();
    for (const c of corners) for (let n = 0; n < 4; n++) {
      const bone = skinIndex.getComponent(c, n);
      pull.set(bone, (pull.get(bone) || 0) + skinWeight.getComponent(c, n));
    }
    const bone = [...pull].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    if (!own.has(bone)) own.set(bone, []);
    own.get(bone).push(...corners);
  }
  return [...own].map(([bone, corners]) => {
    const geometry = new BufferGeometry();
    for (const [k, v] of Object.entries(mesh.geometry.attributes)) geometry.setAttribute(k, v);
    geometry.setIndex(new BufferAttribute(new Uint32Array(corners), 1));
    return { name: named(mesh.skeleton.bones[bone]), triangles: corners.length / 3, mesh, geometry };
  });
}

export async function view3d(bytes, { home = false, label = "3D model" } = {}) {
  const gltf = await read(bytes);
  const canvas = el("canvas", { class: "stage", tabindex: "0", "aria-label": `${label}. Drag to turn it${home ? "" : ", scroll to zoom"}.` });
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 300);
  scene.add(new HemisphereLight("#ffffff", "#6f64a0", 1.7));
  const sun = new DirectionalLight("#ffffff", 2.1);
  sun.position.set(-5, 10, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  const rim = new DirectionalLight("#ffffff", 2.6);
  rim.position.set(6, 4, -8);
  const lamp = new PointLight("#ffffff", 5, 14, 1.5);
  lamp.position.set(0, 1.1, 0);
  scene.add(sun, rim, lamp);
  const glow = pad(scene);
  const model = new Group();
  gltf.scene.rotation.y = Math.PI;
  model.add(gltf.scene);
  let triangles = 0;
  const meshes = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    meshes.push(o);
    o.frustumCulled = false;
    o.castShadow = true;
    triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    for (const m of [o.material].flat()) if (m.map) {
      m.map.magFilter = NearestFilter;
      m.map.needsUpdate = true;
    }
  });
  scene.add(model);
  model.updateMatrixWorld(true);
  const size = new Box3().setFromObject(model).getSize(new Vector3());
  const fit = Math.min(5 / (size.y || 1), (PAD - 0.8) * 2 / (Math.hypot(size.x, size.z) || 1));
  model.scale.setScalar(fit);
  model.updateMatrixWorld(true);
  const box = new Box3().setFromObject(model);
  const middle = box.getCenter(new Vector3());
  model.position.set(-middle.x, -box.min.y, -middle.z);
  const tall = box.max.y - box.min.y;
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 6, maxDistance: 40, maxPolarAngle: Math.PI * 0.53, enableZoom: !home, autoRotateSpeed: 1.1 });
  const turn = (name) => {
    const y = tall * 0.47 - (home ? 1.15 : 0.5);
    const v = new Vector3(...ANGLES[name]).normalize().multiplyScalar(home ? 15.6 : 18.5);
    controls.target.set(0, y, 0);
    camera.position.set(v.x, y + v.y, v.z);
    controls.update();
  };
  const bones = [];
  model.traverse((o) => o.isBone && bones.push(o));
  let parts = null;
  const extra = { bones: null, wire: null, part: null };
  const onTop = (mesh, geometry, skin) => {
    const copy = mesh.clone(false);
    Object.assign(copy, { name: "", geometry, material: skin, castShadow: false, frustumCulled: false, renderOrder: 2, morphTargetInfluences: mesh.morphTargetInfluences });
    copy.position.set(0, 0, 0);
    copy.quaternion.identity();
    copy.scale.setScalar(1);
    mesh.add(copy);
    return copy;
  };
  const clear = (kind) => {
    if (!extra[kind]) return;
    for (const o of extra[kind]) {
      o.removeFromParent();
      if (o.material.map) o.material.map.dispose();
      o.material.dispose();
      if (o.isPoints || o.isInstancedMesh) o.geometry.dispose();
    }
    extra[kind] = null;
  };
  const links = bones.filter((b) => b.parent && b.parent.isBone);
  const from = new Vector3();
  const to = new Vector3();
  const place = new Object3D();
  const follow = () => {
    if (!extra.bones) return;
    const [edge, fill, ...dots] = extra.bones;
    scene.updateMatrixWorld();
    links.forEach((b, i) => {
      from.setFromMatrixPosition(b.parent.matrixWorld);
      to.setFromMatrixPosition(b.matrixWorld);
      const long = from.distanceTo(to);
      place.position.copy(from);
      place.lookAt(to);
      for (const [o, wide, more] of [[edge, 0.095, 0.03], [fill, 0.06, 0]]) {
        const w = Math.min(wide, long * 0.2 + more);
        place.scale.set(w, w, long || 0.0001);
        place.updateMatrix();
        o.setMatrixAt(i, place.matrix);
      }
    });
    edge.instanceMatrix.needsUpdate = fill.instanceMatrix.needsUpdate = true;
    for (const o of dots) {
      bones.forEach((b, i) => o.geometry.attributes.position.setXYZ(i, ...from.setFromMatrixPosition(b.matrixWorld)));
      o.geometry.attributes.position.needsUpdate = true;
    }
  };
  const showBones = (on) => {
    clear("bones");
    if (on && bones.length) {
      const skin = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false };
      const shape = new CylinderGeometry(0.3, 1, 1, 8).translate(0, 0.5, 0).rotateX(Math.PI / 2);
      extra.bones = [...["#0b0b11", "#ffffff"].map((c) => new InstancedMesh(shape, new MeshBasicMaterial({ ...skin, color: c }), links.length)), ...[["#0b0b11", 17], ["#ffffff", 12]].map(([c, size]) => new Points(new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(bones.length * 3), 3)), new PointsMaterial({ ...skin, color: c, size, sizeAttenuation: false, map: dot() })))];
      extra.bones.forEach((o, i) => Object.assign(o, { frustumCulled: false, renderOrder: 4 + i }));
      scene.add(...extra.bones);
    }
    tint();
  };
  const showWire = (on) => {
    clear("wire");
    if (on) extra.wire = meshes.map((m) => onTop(m, m.geometry, new MeshBasicMaterial({ wireframe: true, color: "#ffffff", transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false })));
    for (const m of meshes.flatMap((o) => o.material)) Object.assign(m, { polygonOffset: on, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    draw();
  };
  const light = (at) => {
    clear("part");
    const p = at >= 0 && parts[at];
    if (p) extra.part = [onTop(p.mesh, p.geometry, new MeshBasicMaterial({ transparent: true, opacity: 0.72, depthTest: false, depthWrite: false, toneMapped: false }))];
    tint();
  };
  const mixer = new AnimationMixer(gltf.scene);
  let action = null;
  let playing = true;
  let rate = 1;
  let again = true;
  let told = null;
  const frameOf = (clip) => {
    let gap = 1;
    for (const { times } of clip.tracks) for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] > 0.004) gap = Math.min(gap, times[i] - times[i - 1]);
    return gap < 0.11 ? gap : 1 / 30;
  };
  const frames = new Map(gltf.animations.map((c) => [c, frameOf(c)]));
  const looped = (a) => {
    const on = again && a.getClip().duration > 0;
    return a.setLoop(on ? LoopRepeat : LoopOnce, on ? Infinity : 1).setEffectiveTimeScale(rate);
  };
  const seek = (time) => {
    if (!action) return;
    const long = action.getClip().duration;
    playing = false;
    mixer.stopAllAction();
    looped(action.reset()).setEffectiveWeight(1).play();
    action.time = Math.max(0, Math.min(long, time));
    mixer.update(0);
    draw();
  };
  mixer.addEventListener("finished", (e) => e.action === action && (playing = false));
  const play = (name) => {
    const clip = gltf.animations.find((c) => c.name === name);
    if (!clip) return;
    const next = mixer.clipAction(clip);
    if (action && action !== next) action.fadeOut(0.18);
    next.clampWhenFinished = true;
    looped(next.reset()).fadeIn(action && action !== next ? 0.18 : 0).play();
    action = next;
    playing = true;
    draw();
  };
  const tint = () => {
    const [n] = color();
    for (const m of glow) m.color.set(n);
    if (extra.part) extra.part[0].material.color.set(n);
    if (extra.bones) extra.bones[3].material.color.set(n);
    rim.color.set(n);
    lamp.color.set(n);
    controls.autoRotate = home && moving();
    if (home) playing = moving();
    draw();
  };
  let frame = 0;
  let over = false;
  let last = 0;
  let touched = performance.now();
  let wide = 0;
  let high = 0;
  const render = (step) => {
    if (playing) mixer.update(step);
    controls.update(step);
    if (told) told();
    follow();
    renderer.render(scene, camera);
  };
  const loop = (now) => {
    frame = 0;
    if (over || document.hidden || !canvas.isConnected) return;
    const step = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    const b = canvas.getBoundingClientRect();
    if (b.width && (b.width !== wide || b.height !== high)) {
      wide = b.width;
      high = b.height;
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.setSize(wide, high, false);
      camera.aspect = wide / high;
      camera.updateProjectionMatrix();
    }
    if (wide) render(step);
    if (home && !moving() && now - touched > 1500) return;
    if (home && !document.hasFocus()) setTimeout(draw, 60);
    else frame = requestAnimationFrame(loop);
  };
  function draw() {
    if (over || frame) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }
  const touch = () => {
    touched = performance.now();
    draw();
  };
  document.addEventListener("visibilitychange", draw);
  canvas.addEventListener("pointermove", touch);
  const quit = onLook(tint);
  turn("Corner");
  tint();
  touched = performance.now();
  const names = gltf.animations.map((c) => c.name);
  play(names.find((n) => /idle/i.test(n)) || names[0]);
  if (home) playing = moving();
  return {
    node: canvas,
    angles: Object.keys(ANGLES),
    clips: gltf.animations.map((c) => ({ name: c.name, long: c.duration })),
    facts: `${Math.round(triangles).toLocaleString()} triangles, ${size.x.toFixed(1)} wide, ${size.y.toFixed(1)} tall, ${size.z.toFixed(1)} long`,
    now: () => ({ clip: action ? action.getClip().name : "", playing, time: action ? action.time : 0, long: action ? action.getClip().duration : 0, rate, again }),
    play,
    pause() {
      if (!playing && action && (action.paused || (!again && action.time >= action.getClip().duration))) looped(action.reset()).play();
      playing = !playing;
      draw();
    },
    seek,
    nudge(way) {
      const one = action && frames.get(action.getClip());
      if (one) seek((Math.round(action.time / one) + way) * one);
    },
    speed(v) {
      rate = v;
      if (action) action.setEffectiveTimeScale(rate);
    },
    loops(on) {
      again = on;
      if (action) looped(action);
    },
    tell: (f) => (told = f),
    bones: bones.length,
    showBones,
    showWire,
    light,
    get parts() {
      return (parts ||= partsOf(meshes).sort((a, b) => b.triangles - a.triangles));
    },
    turn,
    start: draw,
    shot() {
      render(0);
      const c = document.createElement("canvas");
      c.width = canvas.width;
      c.height = canvas.height;
      const g = c.getContext("2d");
      g.fillStyle = "#0b0b11";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(canvas, 0, 0);
      return c.toDataURL("image/png");
    },
    end() {
      over = true;
      told = null;
      cancelAnimationFrame(frame);
      for (const kind of Object.keys(extra)) clear(kind);
      quit();
      document.removeEventListener("visibilitychange", draw);
      controls.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}

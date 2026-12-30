import * as THREE from 'three';

const canvas = document.querySelector('#scene');
const gameEl = document.querySelector('#game');
const startScreen = document.querySelector('#startScreen');
const finishScreen = document.querySelector('#finishScreen');
const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x748b91);
scene.fog = new THREE.FogExp2(0x91a0a0, 0.00135);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 2000);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight(0xcfe3e2, 0x38483a, 2.0));
const sun = new THREE.DirectionalLight(0xffdfb1, 3.2);
sun.position.set(-120, 190, -100);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -180; sun.shadow.camera.right = 180; sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
sun.shadow.bias = -0.0002;
scene.add(sun);
const fill = new THREE.DirectionalLight(0x88b6d2, 1.15); fill.position.set(100, 50, 90); scene.add(fill);

const rand = (() => { let s = 918273; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
const mat = (color, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const groundMat = mat(0x435345);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), groundMat);
ground.rotation.x = -Math.PI / 2; ground.position.y = -4; ground.receiveShadow = true; scene.add(ground);

// A hand-shaped Hakone-inspired mountain pass, sampled as one continuous loop.
const routePoints = [
  [0,0,0],[34,2,-52],[88,5,-91],[145,10,-112],[186,16,-87],[175,22,-34],[132,27,3],[128,31,53],
  [162,35,102],[153,39,154],[104,42,178],[52,38,151],[20,33,117],[-30,28,133],[-84,22,157],[-137,17,137],
  [-155,13,91],[-130,10,49],[-149,8,2],[-190,5,-43],[-170,3,-90],[-117,1,-120],[-62,0,-94],[-26,-1,-47]
].map(([x,y,z]) => new THREE.Vector3(x,y,z));
const track = new THREE.CatmullRomCurve3(routePoints, true, 'catmullrom', 0.38);
track.arcLengthDivisions = 2800;
const trackLength = track.getLength();
const samples = 1000;
const frameAt = (t) => {
  const p = track.getPointAt(((t % 1) + 1) % 1);
  const tangent = track.getTangentAt(((t % 1) + 1) % 1).normalize();
  const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  return { p, tangent, right };
};

function ribbon(width, yLift, color, count = samples) {
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count, { p, right } = frameAt(t);
    for (const side of [-1, 1]) {
      positions.push(p.x + right.x * width * side / 2, p.y + yLift, p.z + right.z * width * side / 2);
      uvs.push(side === -1 ? 0 : 1, t * 80);
    }
    if (i < count) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(indices); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, mat(color, 0.96)); mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
ribbon(15.6, -0.5, 0x555b58);
// Broken center line.
const dashMat = new THREE.MeshBasicMaterial({ color: 0xe6d9bb });
for (let i = 0; i < 160; i++) {
  if (i % 2) continue;
  const t = i / 160, { p, tangent } = frameAt(t);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, trackLength / 160 * 0.47), dashMat);
  dash.position.set(p.x, p.y - 0.31, p.z); dash.rotation.y = Math.atan2(-tangent.x, -tangent.z); scene.add(dash);
}
// Dark road shoulders and bright edge lines.
const edgeMat = mat(0xc7b99b, 0.76);
for (const side of [-1, 1]) {
  const points = [];
  for (let i = 0; i <= 500; i++) { const { p, right } = frameAt(i / 500); points.push(new THREE.Vector3(p.x + right.x * side * 7.25, p.y - 0.24, p.z + right.z * side * 7.25)); }
  const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 1200, 0.12, 5, true), edgeMat); scene.add(line);
}

// Scenic slopes: layered Japanese cedar mountains around the pass.
const mountainMats = [mat(0x46584d), mat(0x596654), mat(0x6a705d), mat(0x7b7966)];
function mountain(x, z, radius, height, colorIndex) {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x0 = pos.getX(i), y0 = pos.getY(i), z0 = pos.getZ(i);
    const noise = 1 + (rand() - 0.5) * 0.12;
    pos.setXYZ(i, x0 * radius * noise, y0 * height * 0.5 * noise, z0 * radius * noise);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mountainMats[colorIndex % mountainMats.length]); m.position.set(x, height * 0.5 - 4, z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
}
for (let i = 0; i < 24; i++) {
  const a = i / 24 * Math.PI * 2;
  const r = 270 + rand() * 155;
  mountain(Math.sin(a) * r, Math.cos(a) * r, 70 + rand() * 85, 100 + rand() * 155, i % 4);
}
for (let i = 0; i < 34; i++) {
  const a = (i / 34) * Math.PI * 2 + 0.08;
  const r = 440 + rand() * 170;
  mountain(Math.sin(a) * r, Math.cos(a) * r, 100 + rand() * 130, 170 + rand() * 210, (i + 1) % 4);
}

// Cedar clusters are low-poly but individually varied; the pass remains readable.
const treeTrunkMat = mat(0x483a2d);
const treeMats = [mat(0x193a32), mat(0x25473a), mat(0x31543f)];
const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.3, 5);
const crownGeos = [new THREE.ConeGeometry(2.4, 5.3, 6), new THREE.ConeGeometry(1.8, 4.4, 6)];
function cedar(x, z, scale = 1) {
  const group = new THREE.Group(); group.position.set(x, -2, z); group.scale.setScalar(scale);
  const trunk = new THREE.Mesh(trunkGeo, treeTrunkMat); trunk.position.y = 1.65; trunk.castShadow = true; group.add(trunk);
  const a = new THREE.Mesh(crownGeos[0], treeMats[Math.floor(rand() * treeMats.length)]); a.position.y = 4.2; a.castShadow = true; group.add(a);
  const b = new THREE.Mesh(crownGeos[1], treeMats[Math.floor(rand() * treeMats.length)]); b.position.y = 6.2; b.castShadow = true; group.add(b); scene.add(group);
}
for (let i = 0; i < 520; i++) {
  const t = rand(), { p, right } = frameAt(t), side = rand() < 0.5 ? -1 : 1, distance = 14 + rand() * 54;
  const offset = p.clone().addScaledVector(right, side * distance);
  if (Math.hypot(offset.x, offset.z) < 225 && rand() < 0.68) continue;
  cedar(offset.x, offset.z, 0.65 + rand() * 1.05);
}
// Guard posts on the outside of selected bends.
const postMat = mat(0xd8d4c2, 0.48), reflectorMat = new THREE.MeshStandardMaterial({ color: 0xff694c, emissive: 0x711b0d, emissiveIntensity: 1.4 });
for (let i = 0; i < 155; i++) {
  const t = i / 155, { p, right } = frameAt(t), side = (i % 4 === 0 || i % 4 === 1) ? 1 : -1;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.1, 6), postMat);
  post.position.set(p.x + right.x * side * 9.2, p.y + 0.1, p.z + right.z * side * 9.2); post.castShadow = true; scene.add(post);
  const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.12), reflectorMat); reflector.position.copy(post.position).add(new THREE.Vector3(0, 0.33, 0)); scene.add(reflector);
}
// Scenic torii and a roadside lantern for a distinct Japanese pass identity.
function torii(t) {
  const { p, tangent, right } = frameAt(t), g = new THREE.Group();
  g.position.set(p.x + right.x * 17, p.y, p.z + right.z * 17); g.rotation.y = Math.atan2(-tangent.x, -tangent.z);
  const red = mat(0x9d3e2e, 0.58), beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 7.6), red); beam.position.y = 5.4; g.add(beam);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.38, 9.1), red); upper.position.y = 6.1; g.add(upper);
  for (const z of [-3.1, 3.1]) { const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.43, 5.8, 0.43), red); pillar.position.set(0, 2.8, z); g.add(pillar); }
  scene.add(g);
}
torii(0.13);
const lantern = new THREE.Group();
const stone = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 1.1), mat(0x6a695d)); stone.position.y = 0.9; lantern.add(stone);
const glow = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xffb76b })); glow.position.y = 2.25; lantern.add(glow);
const { p: lp, right: lr } = frameAt(0.65); lantern.position.set(lp.x + lr.x * 18, lp.y, lp.z + lr.z * 18); scene.add(lantern);

// Player car: tuned street coupe with proper proportions, lit lamps and spinning wheels.
const car = new THREE.Group();
const carPaint = new THREE.MeshPhysicalMaterial({ color: 0xd92f26, metalness: 0.76, roughness: 0.19, clearcoat: 1, clearcoatRoughness: 0.08, ior: 1.8 });
const black = mat(0x11191a, 0.38, 0.25), glass = new THREE.MeshPhysicalMaterial({ color: 0x172b32, metalness: 0.42, roughness: 0.15, transparent: true, opacity: 0.78, clearcoat: 1 });
const rubber = mat(0x101212, 0.84), rimMat = new THREE.MeshStandardMaterial({ color: 0xb7b9ad, metalness: 0.8, roughness: 0.25 });
function addBox(parent, w, h, d, material, x, y, z, bevel = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
addBox(car, 2.38, 0.58, 4.85, carPaint, 0, 0.78, 0);
addBox(car, 2.28, 0.38, 3.72, carPaint, 0, 1.14, -0.12);
const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.88, 2.28), glass); cabin.position.set(0, 1.62, -0.12); cabin.castShadow = true; car.add(cabin);
addBox(car, 1.88, 0.16, 2.42, carPaint, 0, 1.24, -0.05);
addBox(car, 2.18, 0.18, 0.36, black, 0, 0.63, -2.24);
addBox(car, 2.14, 0.20, 0.40, black, 0, 0.62, 2.24);
addBox(car, 2.14, 0.14, 0.14, carPaint, 0, 1.48, 1.22);
// Low diffuser and side skirts give the coupe a planted wide-body stance.
addBox(car, 2.08, 0.16, 0.75, black, 0, 0.38, 2.22);
for (const x of [-1.12, 1.12]) {
  addBox(car, 0.18, 0.20, 3.5, black, x, 0.52, 0);
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.28), carPaint); mirror.position.set(x * 0.9, 1.38, -0.78); mirror.castShadow = true; car.add(mirror);
}
const ventMat = mat(0x252b2b, 0.42, 0.32);
for (const x of [-0.62, 0.62]) addBox(car, 0.12, 0.025, 0.72, ventMat, x, 1.35, -1.62);
// Rear spoiler and supports.
addBox(car, 1.85, 0.12, 0.45, black, 0, 1.72, 2.05);
for (const x of [-0.62, 0.62]) addBox(car, 0.09, 0.35, 0.1, rimMat, x, 1.52, 1.98);
// Headlights and signature tail lamps.
const headMat = new THREE.MeshBasicMaterial({ color: 0xffebc3 });
const tailMat = new THREE.MeshBasicMaterial({ color: 0xff3429 });
for (const x of [-1, 1]) {
  addBox(car, 0.58, 0.16, 0.16, headMat, x * 0.78, 0.99, -2.43);
  addBox(car, 0.62, 0.18, 0.14, tailMat, x * 0.78, 0.98, 2.43);
}
car.userData.wheels = [];
for (const x of [-1.17, 1.17]) for (const z of [-1.58, 1.62]) {
  const wheel = new THREE.Group(); wheel.position.set(x, 0.5, z);
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.38, 20), rubber); tire.rotation.z = Math.PI / 2; tire.castShadow = true; wheel.add(tire);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.405, 12), rimMat); hub.rotation.z = Math.PI / 2; wheel.add(hub);
  const center = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 10), black); center.rotation.z = Math.PI / 2; wheel.add(center);
  car.add(wheel); wheel.userData.front = z < 0; car.userData.wheels.push(wheel);
}
car.position.y = 0; scene.add(car);
const carLight = new THREE.SpotLight(0xffe6c1, 0, 75, Math.PI / 7, 0.6, 1.2); carLight.position.set(0, 1.2, -1.4); carLight.target.position.set(0, 0, -25); car.add(carLight); car.add(carLight.target);

// Puffs for handbrake tire smoke.
const smokeCanvas = document.createElement('canvas'); smokeCanvas.width = smokeCanvas.height = 64;
const ctx = smokeCanvas.getContext('2d'); const grd = ctx.createRadialGradient(32,32,1,32,32,31); grd.addColorStop(0,'rgba(225,229,218,.55)'); grd.addColorStop(.35,'rgba(196,207,197,.25)'); grd.addColorStop(1,'rgba(180,195,186,0)'); ctx.fillStyle=grd; ctx.fillRect(0,0,64,64);
const smokeTexture = new THREE.CanvasTexture(smokeCanvas), smokeMat = new THREE.SpriteMaterial({ map: smokeTexture, transparent: true, depthWrite: false, opacity: 0.7 });
const smokePuffs = [];
function puff() {
  const sprite = new THREE.Sprite(smokeMat.clone()); sprite.scale.set(2.5, 2.5, 1); sprite.userData.life = 1; scene.add(sprite); smokePuffs.push(sprite);
}

const input = { left: false, right: false, gas: false, brake: false };
let running = false, speed = 0, offset = 0, lateralVelocity = 0, steer = 0, yawDrift = 0;
let progress = 0, score = 0, driftTime = 0, lastToast = 0, time = 0, audioCtx, engineOsc, engineGain, soundOn = false;
const keyMap = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', Space: 'brake', ArrowDown: 'brake', KeyS: 'brake' };
addEventListener('keydown', (event) => { const key = keyMap[event.code]; if (key) { input[key] = true; event.preventDefault(); } if (event.code === 'Enter' && !running) startRun(); });
addEventListener('keyup', (event) => { const key = keyMap[event.code]; if (key) input[key] = false; });
for (const button of document.querySelectorAll('[data-control]')) {
  const key = button.dataset.control;
  const set = (value, event) => { input[key] = value; button.classList.toggle('active', value); event.preventDefault(); };
  button.addEventListener('pointerdown', e => { try { button.setPointerCapture(e.pointerId); } catch (_) {} set(true, e); });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(name, e => set(false, e));
  button.addEventListener('contextmenu', e => e.preventDefault());
}
function startAudio() {
  if (!soundOn) return;
  try { audioCtx ??= new AudioContext(); if (!engineOsc) { engineOsc = audioCtx.createOscillator(); engineGain = audioCtx.createGain(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 42; engineGain.gain.value = 0.018; engineOsc.connect(engineGain); engineGain.connect(audioCtx.destination); engineOsc.start(); } audioCtx.resume(); } catch (_) {}
}
$('soundBtn').addEventListener('click', () => { soundOn = !soundOn; $('soundState').textContent = soundOn ? 'ON' : 'OFF'; startAudio(); });
$('startBtn').addEventListener('click', startRun);
$('restartBtn').addEventListener('click', startRun);
function startRun() {
  if (audioCtx && soundOn) audioCtx.resume();
  running = true; speed = 48; offset = 0; lateralVelocity = 0; steer = 0; yawDrift = 0; progress = 0; score = 0; driftTime = 0; lastToast = 0;
  for (const key of Object.keys(input)) input[key] = false;
  for (const button of document.querySelectorAll('[data-control]')) button.classList.remove('active');
  finishScreen.classList.add('hidden'); startScreen.classList.add('hidden'); gameEl.classList.add('playing');
  $('score').textContent = '000000'; $('distance').innerHTML = '00.0 <small>KM</small>'; $('combo').textContent = 'FIND YOUR LINE';
  updateCar(0);
}
function updateCar(dt) {
  const { p, tangent, right } = frameAt(progress);
  const worldOffset = Math.max(-13, Math.min(13, offset));
  car.position.set(p.x + right.x * worldOffset, p.y + 0.08, p.z + right.z * worldOffset);
  const heading = Math.atan2(-tangent.x, -tangent.z) + yawDrift;
  car.rotation.set(0, heading, -steer * (0.025 + Math.min(speed / 260, 1) * 0.045));
  car.rotation.order = 'YXZ';
  for (const wheel of car.userData.wheels) { wheel.rotation.x -= speed * dt * 0.09; if (wheel.userData.front) wheel.rotation.y = -steer * 0.42; }
  const speedZoom = THREE.MathUtils.clamp(speed / 260, 0, 1);
  const cameraBack = new THREE.Vector3(-tangent.x, 0, -tangent.z).multiplyScalar(12.2 + speedZoom * 2.8);
  const cameraSide = right.clone().multiplyScalar(worldOffset * 0.34 - steer * 0.5);
  const desired = car.position.clone().add(cameraBack).add(cameraSide).add(new THREE.Vector3(0, 5.35 + speedZoom * 0.35, 0));
  camera.position.lerp(desired, 1 - Math.exp(-dt * (5.2 - speedZoom * 1.1)));
  const lookDistance = 11.5 + speedZoom * 5;
  const look = car.position.clone().add(new THREE.Vector3(tangent.x * lookDistance, 2.25, tangent.z * lookDistance));
  camera.lookAt(look);
  if (carLight) carLight.intensity = time > 52 || time < 5 ? 2.2 : 0.35;
}
function toast(text, value = '') {
  const el = $('toast'); el.innerHTML = `${text} <span>${value}</span>`; el.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 950);
}
function updateHUD() {
  $('speed').textContent = String(Math.round(speed)).padStart(3, '0');
  $('speedMeter').style.width = `${Math.min(speed / 280 * 100, 100)}%`;
  $('score').textContent = Math.floor(score).toString().padStart(6, '0');
  $('distance').innerHTML = `${(progress * 8.4).toFixed(1)} <small>KM</small>`;
  $('progress').style.width = `${progress * 100}%`;
  $('gear').innerHTML = `${Math.min(6, Math.floor(speed / 45) + 1)}<span>GEAR</span>`;
  const dot = $('mapDot'), a = progress * Math.PI * 2;
  dot.setAttribute('cx', (60 + Math.cos(a - 1.1) * 39).toFixed(1)); dot.setAttribute('cy', (45 + Math.sin(a - 1.1) * 29).toFixed(1));
  if (soundOn && engineOsc) { engineOsc.frequency.setTargetAtTime(38 + speed * 0.72, audioCtx.currentTime, 0.08); engineGain.gain.setTargetAtTime(0.012 + speed / 18000 + (input.brake ? 0.01 : 0), audioCtx.currentTime, 0.1); }
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.04); time += dt;
  if (running) {
    const throttle = input.gas;
    if (throttle) {
      const engineForce = 34 * (1 - speed / 330);
      speed += engineForce * dt;
    } else {
      speed -= 8.5 * dt;
    }
    if (input.brake) {
      if (!throttle && speed > 42) speed -= 58 * dt;
      else if (speed > 12) speed -= 34 * dt;
    }
    const aeroDrag = 0.012 * speed * speed;
    speed -= aeroDrag * dt;
    speed = THREE.MathUtils.clamp(speed, 0, 268);

    const steeringTarget = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const speedSteerScale = THREE.MathUtils.clamp(1.05 - speed / 380, 0.38, 1.05);
    steer = THREE.MathUtils.damp(steer, steeringTarget * speedSteerScale, 8.2 - speed * 0.012, dt);

    const handbrake = input.brake && speed > 38;
    const grip = handbrake ? 3.2 : 7.8;
    const tireSlip = steer * (speed / 48) * (handbrake ? 11.5 : 4.2);
    lateralVelocity += tireSlip * dt;
    lateralVelocity *= Math.exp(-grip * dt);
    offset += lateralVelocity * dt;
    offset *= Math.exp(-(Math.abs(offset) > 10.5 ? 2.2 : 0.28) * dt);
    yawDrift = THREE.MathUtils.damp(yawDrift, -lateralVelocity * 0.065 - steer * (handbrake ? 0.16 : 0.038), 5.2, dt);
    const isDrifting = handbrake && Math.abs(steer) > 0.16 && speed > 48 || Math.abs(lateralVelocity) > 1.4 && speed > 75;
    if (isDrifting) {
      driftTime += dt;
      const points = (Math.abs(lateralVelocity) * 13 + speed * 0.26) * dt;
      score += points;
      $('combo').textContent = `${(1 + Math.floor(driftTime / 1.2))}× STYLE CHAIN`;
      if (Math.abs(offset) > 11.6) { score *= 0.985; $('combo').textContent = 'EDGE OF THE ROAD'; }
      if (time - lastToast > 2.8 && driftTime > 1.2) { toast('NICE SLIDE', `+${Math.floor(points * 12)}`); lastToast = time; }
      if (Math.random() < 0.45) puff();
    } else { driftTime = Math.max(0, driftTime - dt * 1.3); if (driftTime < 0.1) $('combo').textContent = speed < 35 ? 'FIND YOUR LINE' : 'CLEAN RUN'; }
    // Follow the winding pass. A little forward progress is independent from lateral drift.
    progress += (speed / 3.6) * dt / (trackLength * 0.82);
    if (progress >= 1) {
      progress = 1; running = false; $('finalScore').textContent = Math.floor(score).toString().padStart(6, '0');
      setTimeout(() => finishScreen.classList.remove('hidden'), 500);
    }
    updateCar(dt); updateHUD();
  } else {
    updateCar(dt);
  }
  for (let i = smokePuffs.length - 1; i >= 0; i--) {
    const puff = smokePuffs[i]; puff.userData.life -= dt * 0.72; puff.position.y += dt * 1.6; puff.scale.multiplyScalar(1 + dt * 0.65); puff.material.opacity = Math.max(0, puff.userData.life * 0.58);
    if (puff.userData.life <= 0) { scene.remove(puff); puff.material.dispose(); smokePuffs.splice(i, 1); }
  }
  renderer.render(scene, camera);
}
function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.setSize(innerWidth, innerHeight); }
addEventListener('resize', resize);
// Intro view is a cinematic overhead-ish view of the first bend; start driving immediately on button.
const intro = frameAt(0.006); car.position.set(intro.p.x - intro.tangent.x * 12, 2.8, intro.p.z - intro.tangent.z * 12); car.rotation.y = Math.atan2(-intro.tangent.x, -intro.tangent.z);
camera.position.set(-28, 20, 33); camera.lookAt(0, 2, 0);
animate();

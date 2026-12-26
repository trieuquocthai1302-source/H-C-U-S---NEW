import './style.css';
import * as THREE from 'three';
import { ensureAudio, toggleMute, tone, splash, vibrate } from './audio.js';
import { loadOptionalGLB, createFallbackRodRest, createFallbackBaitTray, createFallbackKeepnet } from './models.js';

// Register PWA Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

const $ = (id) => document.getElementById(id);

const TIMES = [
  { clock: '06:30', weather: '☀ Nắng', sky: 0x7ab4d8, fog: 0xbad9ea, sun: 0xffe8b8, water: 0x1d6a7a },
  { clock: '17:25', weather: '⛅ Chiều', sky: 0xd9896c, fog: 0xc98874, sun: 0xffb36b, water: 0x1c5163 },
  { clock: '20:40', weather: '🌙 Đêm',   sky: 0x0b1a2e, fog: 0x0f2238, sun: 0xbbe1ff, water: 0x0c2436 }
];

const FISH = [
  { name: 'Cá rô phi', min: 0.5, max: 1.8, ppk: 40, color: 0x7ea39d, power: 0.75 },
  { name: 'Cá chép ta', min: 1.2, max: 4.0, ppk: 55, color: 0xd48d3a, power: 1.05 },
  { name: 'Cá trắm cỏ', min: 3.0, max: 9.5, ppk: 95, color: 0x587846, power: 1.55 },
  { name: 'Cá trắm đen khủng', min: 8.0, max: 18.0, ppk: 185, color: 0x2b3440, power: 2.1 }
];

const save = { money: 500, keepnet: [], timeIdx: 0 };

// THREE.JS SCENE
const glWrap = $('glWrap');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 2.95, 5.4);
camera.lookAt(-0.15, 0.85, -6.5);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
// Khóa pixelRatio <= 1.5 để tối ưu pin & FPS trên điện thoại
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
glWrap.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xdff2ff, 0x3b4d3e, 0.8);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe8b8, 1.0);
sun.position.set(15, 22, -24);
scene.add(sun);

// Water
const waterGeo = new THREE.PlaneGeometry(76, 60, 28, 22);
waterGeo.rotateX(-Math.PI / 2);
const waterMat = new THREE.MeshStandardMaterial({ color: 0x1d6a7a, roughness: 0.25, metalness: 0.3 });
const waterMesh = new THREE.Mesh(waterGeo, waterMat);
waterMesh.position.set(0, 0, -24);
scene.add(waterMesh);

// Deck & Banks
const deck = new THREE.Mesh(
  new THREE.BoxGeometry(6.4, 0.2, 3.4),
  new THREE.MeshStandardMaterial({ color: 0x67452d, roughness: 0.9 })
);
deck.position.set(0, 0.68, 2.3);
scene.add(deck);

const farBank = new THREE.Mesh(
  new THREE.BoxGeometry(72, 1.4, 3),
  new THREE.MeshStandardMaterial({ color: 0x8d9599 })
);
farBank.position.set(0, 0.4, -44);
scene.add(farBank);

// Seat box
const seatBox = new THREE.Mesh(
  new THREE.BoxGeometry(1.15, 0.56, 0.72),
  new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.45 })
);
seatBox.position.set(0, 1.04, 1.85);
scene.add(seatBox);

// Tự động nạp file .glb nếu có, hoặc dùng mô hình fallback dựng sẵn
loadOptionalGLB('./models/rod_rest.glb', scene, { position: [0.64, 1.18, 1.48] }, createFallbackRodRest);
loadOptionalGLB('./models/bait_tray.glb', scene, { position: [-1.18, 1.44, 0.95] }, createFallbackBaitTray);
loadOptionalGLB('./models/keepnet.glb', scene, { position: [-1.72, 0.16, 0.2] }, createFallbackKeepnet);

// Flexible Rod (16 segments for mobile performance)
const ROD_SEGS = 16;
const rodMat = new THREE.MeshStandardMaterial({ color: 0xd4a259, roughness: 0.28, metalness: 0.5 });
const rodMeshes = Array.from({ length: ROD_SEGS }, (_, i) => {
  const t = i / ROD_SEGS;
  const seg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05 * (1 - ((i + 1) / ROD_SEGS) * 0.76), 0.05 * (1 - t * 0.76), 1, 7),
    rodMat
  );
  scene.add(seg);
  return seg;
});

// Fishing Line & Float
const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const fishingLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xeef8ff }));
scene.add(fishingLine);

const floatGroup = new THREE.Group();
const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
fBody.scale.set(1, 2.1, 1); fBody.position.y = -0.22; floatGroup.add(fBody);
[0xef4444, 0xfde047, 0x22c55e, 0xef4444].forEach((c, i) => {
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8), new THREE.MeshBasicMaterial({ color: c }));
  s.position.y = 0.04 + i * 0.14; floatGroup.add(s);
});
floatGroup.visible = false;
scene.add(floatGroup);

// Billboard
const signCanvas = document.createElement('canvas');
signCanvas.width = 512; signCanvas.height = 128;
const sg = signCanvas.getContext('2d');
sg.fillStyle = '#991b1b'; sg.fillRect(0, 0, 512, 128);
sg.strokeStyle = '#facc15'; sg.lineWidth = 10; sg.strokeRect(8, 8, 496, 112);
sg.fillStyle = '#fde047'; sg.font = '900 50px sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
sg.fillText('HỒ CÂU PHI HỔ', 256, 64);
const sign = new THREE.Mesh(
  new THREE.BoxGeometry(11, 2.8, 0.3),
  new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signCanvas) })
);
sign.position.set(0, 3.6, -45.2);
scene.add(sign);

// Theme
function applyTheme() {
  const tm = TIMES[save.timeIdx];
  scene.background = new THREE.Color(tm.sky);
  scene.fog = new THREE.Fog(tm.fog, 20, 82);
  sun.color.setHex(tm.sun);
  waterMat.color.setHex(tm.water);
  $('clockText').textContent = tm.clock;
  $('weatherText').textContent = tm.weather;
}
applyTheme();

// STATE
let state = 'idle'; // idle | waiting | bite | fighting | ready_net
let isHolding = false, lookMode = false, yaw = 0, pitch = 0, camMode = 'fp';
let dragging = false, lx = 0, ly = 0;
let waitTimer = 0, biteTimer = 0, floatOff = 0, floatTarget = 0, chum = 0;
let currentFish = null, rodStress = 0, rodAngle = 26;
let rhythmHist = Array(56).fill(0), rAcc = 0, tSec = 0, lastTs = 0;

function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2100);
}

function updateUI() {
  $('moneyText').textContent = `${save.money}k`;
  const kg = save.keepnet.reduce((s, x) => s + x.kg, 0);
  $('keepnetText').textContent = `${save.keepnet.length} con · ${kg.toFixed(2)} kg`;
  $('liveDot').className = 'dot' + (state === 'bite' ? ' bite' : '');
  $('floatReadout').textContent = state === 'bite' ? 'TỤT!' : `${Math.max(0, 6 + floatOff).toFixed(1)} nấc`;
  $('biteBadge').classList.toggle('show', state === 'bite');
  $('fightHud').classList.toggle('show', state === 'fighting' || state === 'ready_net');
  $('scoopBtn').classList.toggle('show', state === 'ready_net');
  $('lookBtn').classList.toggle('active', lookMode);
  $('camLabel').textContent = camMode === 'fp' ? '3D' : camMode === 'rig' ? 'Đồ câu' : 'Toàn hồ';

  const mb = $('mainBtn'); mb.className = 'main-btn';
  if (state === 'idle') { $('mainTxt').textContent = '🎣 Ra cần'; $('mainSub').textContent = 'Chạm để thả phao'; }
  else if (state === 'waiting') { mb.classList.add('wait'); $('mainTxt').textContent = '⏳ Canh phao'; $('mainSub').textContent = 'Chạm sớm để nhấc'; }
  else if (state === 'bite') { mb.classList.add('bite'); $('mainTxt').textContent = '❗ ĐÓNG CÁ!'; $('mainSub').textContent = 'Chạm ngay!'; }
  else if (state === 'fighting') { mb.classList.add('fight'); $('mainTxt').textContent = isHolding ? '💪 Đang giữ' : '✋ Dịu dây'; $('mainSub').textContent = 'Giữ kéo · Thả đỏ'; }
  else if (state === 'ready_net') { mb.classList.add('wait'); $('mainTxt').textContent = '🐟 Cá đã nổi'; $('mainSub').textContent = 'Bấm Vớt cá!'; }

  if (currentFish) {
    const pct = Math.max(0, Math.round((currentFish.stam / currentFish.max) * 100));
    $('fishPct').textContent = `${pct}%`; $('fishBar').style.width = `${pct}%`;
    $('rodPct').textContent = `${Math.round(rodStress)}%`; $('rodBar').style.width = `${rodStress}%`;
    $('rodCall').textContent = rodStress > 75 ? 'Cần kêu!' : 'Dòng cá';
    $('teleLine').textContent = `${currentFish.kg.toFixed(2)} kg · cần ${Math.round(rodAngle)}°`;
  }
}

function down() {
  ensureAudio();
  if (isHolding) return;
  isHolding = true;
  if (state === 'idle') {
    state = 'waiting'; waitTimer = Math.max(1.4, 2.8 + Math.random() * 2.2 - chum * 0.015);
    tone(320, 0.2, 'triangle', 0.08, 680); splash(0.75);
  } else if (state === 'waiting') {
    state = 'idle'; toast('Đã nhấc cần');
  } else if (state === 'bite') {
    const sp = FISH[Math.floor(Math.random() * FISH.length)];
    const kg = Math.round((sp.min + Math.random() * (sp.max - sp.min)) * 100) / 100;
    const max = (42 + kg * 12) * sp.power;
    currentFish = { sp, kg, stam: max, max, dart: false, dt: 0.9 };
    state = 'fighting'; rodStress = 32; vibrate([40, 30, 50]); splash(1.2);
  } else if (state === 'ready_net') {
    scoopFish();
  }
  updateUI();
}
function up() { isHolding = false; updateUI(); }

function scoopFish() {
  if (!currentFish) return;
  const price = Math.round(currentFish.kg * currentFish.sp.ppk);
  save.keepnet.push({ name: currentFish.sp.name, kg: currentFish.kg, price });
  toast(`Lên ${currentFish.sp.name} ${currentFish.kg.toFixed(2)} kg (~${price}k)!`);
  vibrate(70); tone(660, 0.2, 'triangle', 0.1, 1040);
  currentFish = null; state = 'idle'; rodStress = 0;
  updateUI();
}

// Events
$('mainBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); down(); });
$('scoopBtn').addEventListener('click', () => { ensureAudio(); scoopFish(); });
window.addEventListener('pointerup', () => { dragging = false; up(); });
window.addEventListener('pointercancel', () => { dragging = false; up(); });

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (lookMode) { dragging = true; lx = e.clientX; ly = e.clientY; }
  else down();
});
window.addEventListener('pointermove', (e) => {
  if (!dragging || !lookMode) return;
  yaw = Math.max(-1.2, Math.min(1.2, yaw - (e.clientX - lx) * 0.005));
  pitch = Math.max(-0.35, Math.min(0.4, pitch - (e.clientY - ly) * 0.003));
  lx = e.clientX; ly = e.clientY;
});

$('chumBtn').addEventListener('click', () => {
  ensureAudio();
  if (save.money < 15) return toast('Không đủ 15k');
  save.money -= 15; chum = Math.min(100, chum + 35);
  splash(1.1); vibrate(30); toast('Đã xả ổ mồi (-15k)!'); updateUI();
});
$('lookBtn').addEventListener('click', () => { lookMode = !lookMode; updateUI(); toast(lookMode ? 'Kéo màn hình để xoay nhìn' : 'Tắt xoay nhìn'); });
$('camBtn').addEventListener('click', () => {
  const order = ['fp', 'rig', 'wide'];
  camMode = order[(order.indexOf(camMode) + 1) % order.length];
  yaw = 0; pitch = 0; updateUI();
});
$('weatherBtn').addEventListener('click', () => { save.timeIdx = (save.timeIdx + 1) % TIMES.length; applyTheme(); });
$('soundBtn').addEventListener('click', () => { $('soundBtn').textContent = toggleMute() ? '🔇' : '🔊'; });
$('sellBtn').addEventListener('click', () => {
  if (!save.keepnet.length) return toast('Rọng đang trống');
  const val = save.keepnet.reduce((s, x) => s + x.price, 0);
  save.money += val; save.keepnet = [];
  toast(`Đã bán rọng cá: +${val}k!`); updateUI();
});
$('fsBtn').addEventListener('click', async () => {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      if (screen.orientation?.lock) await screen.orientation.lock('landscape').catch(() => {});
    } else {
      await document.exitFullscreen();
    }
  } catch {}
});

function update(dt) {
  tSec += dt;
  chum = Math.max(0, chum - dt * 0.3);

  // Water waves
  const pos = waterGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, Math.sin(x * 0.3 + tSec * 1.8) * 0.05 + Math.cos(z * 0.4 + tSec * 1.4) * 0.05);
  }
  pos.needsUpdate = true;

  if (state === 'waiting') {
    waitTimer -= dt; floatTarget = Math.sin(tSec * 2.5) * 0.14;
    if (waitTimer <= 0) { state = 'bite'; biteTimer = 1.75; floatTarget = -4.6; vibrate([50, 40, 50]); tone(880, 0.18, 'sine', 0.1, 1280); updateUI(); }
  } else if (state === 'bite') {
    biteTimer -= dt; floatTarget = -4.6 + Math.sin(tSec * 24) * 0.5;
    if (biteTimer <= 0) { state = 'waiting'; waitTimer = 1.8; toast('Cá nhả mồi rồi!'); updateUI(); }
  } else if (state === 'fighting' && currentFish) {
    currentFish.dt -= dt;
    if (currentFish.dt <= 0) { currentFish.dart = !currentFish.dart; currentFish.dt = 0.7 + Math.random() * 0.8; }
    if (isHolding) {
      rodStress += (currentFish.dart ? 46 : 20) * currentFish.sp.power * dt;
      currentFish.stam -= 20 * dt;
      rodAngle = Math.min(75, rodAngle + 40 * dt);
    } else {
      rodStress -= 38 * dt;
      rodAngle = Math.max(24, rodAngle - 34 * dt);
    }
    rodStress = Math.max(0, Math.min(100, rodStress));
    if (rodStress >= 100) { toast('Đứt thẻo rồi!'); vibrate(120); currentFish = null; state = 'idle'; rodStress = 0; }
    else if (currentFish.stam <= 0) { state = 'ready_net'; toast('Cá đã nổi! Bấm 🥅 Vớt cá!'); vibrate(40); }
    updateUI();
  } else {
    floatTarget = 0;
  }

  floatOff += (floatTarget - floatOff) * Math.min(1, dt * 11);
  rAcc += dt;
  if (rAcc >= 0.06) { rAcc = 0; rhythmHist.push(floatOff); if (rhythmHist.length > 56) rhythmHist.shift(); }

  // Update rod curve
  const bend = state === 'fighting' ? (0.8 + rodStress * 0.028) : state === 'bite' ? 0.65 : 0.12;
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.64, 1.24, 1.52),
    new THREE.Vector3(0.64, 2.08 + bend * 0.2, -1.55),
    new THREE.Vector3(0.42, 2.75 - bend * 0.65, -7.8)
  );
  const pts = curve.getPoints(ROD_SEGS);
  for (let i = 0; i < ROD_SEGS; i++) {
    const a = pts[i], b = pts[i + 1], dir = b.clone().sub(a);
    rodMeshes[i].position.copy(a.clone().add(b).multiplyScalar(0.5));
    rodMeshes[i].scale.set(1, dir.length(), 1);
    rodMeshes[i].quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }

  floatGroup.visible = state !== 'idle';
  floatGroup.position.set(0.2, floatOff * 0.11, -10.2);
  fishingLine.visible = floatGroup.visible;
  if (fishingLine.visible) lineGeo.setFromPoints([pts[pts.length - 1], floatGroup.position.clone().add(new THREE.Vector3(0, 0.1, 0))]);

  // Camera
  let cx = 0, cy = 2.95, cz = 5.4, lx0 = -0.15, ly0 = 0.85, lz0 = -6.5;
  if (camMode === 'rig') { cx = -2.45; cy = 2.95; cz = 4.8; lx0 = -0.35; ly0 = 1.15; lz0 = -0.1; }
  if (camMode === 'wide') { cx = -6.8; cy = 7.4; cz = 12; lx0 = 0.2; ly0 = 0.8; lz0 = -14; }
  camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 6));
  const look = new THREE.Vector3(lx0, ly0, lz0);
  if (yaw || pitch) {
    const off = look.clone().sub(camera.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    off.y += pitch * 8;
    look.copy(camera.position).add(off);
  }
  camera.lookAt(look);
}

const pip = $('floatPip'), pipCtx = pip.getContext('2d');
const rc = $('rhythmChart'), rCtx = rc.getContext('2d');
function drawPip() {
  const pw = pip.clientWidth || 116, ph = pip.clientHeight || 82;
  if (pip.width !== pw) { pip.width = pw; pip.height = ph; }
  pipCtx.clearRect(0, 0, pw, ph);
  const wl = ph * 0.56;
  pipCtx.fillStyle = 'rgba(14,72,92,0.58)'; pipCtx.fillRect(0, wl, pw, ph - wl);
  pipCtx.strokeStyle = 'rgba(186,230,253,0.75)'; pipCtx.beginPath(); pipCtx.moveTo(0, wl); pipCtx.lineTo(pw, wl); pipCtx.stroke();
  const topY = wl - (6 + floatOff) * 5.2;
  ['#ef4444', '#fde047', '#22c55e', '#f97316'].forEach((c, i) => {
    pipCtx.fillStyle = c; pipCtx.fillRect(pw / 2 - 3.5, topY + i * 5.2, 7, 4.4);
  });
  pipCtx.fillStyle = '#f8fafc'; pipCtx.beginPath(); pipCtx.ellipse(pw / 2, topY + 34, 6, 14, 0, 0, Math.PI * 2); pipCtx.fill();

  const rw = rc.clientWidth || 116, rh = rc.clientHeight || 32;
  if (rc.width !== rw) { rc.width = rw; rc.height = rh; }
  rCtx.clearRect(0, 0, rw, rh);
  rCtx.strokeStyle = state === 'bite' ? '#f87171' : '#34d399'; rCtx.lineWidth = 1.8;
  rCtx.beginPath();
  rhythmHist.forEach((v, i) => {
    const x = (i / (rhythmHist.length - 1)) * rw;
    const y = rh / 2 - Math.max(-4.5, Math.min(4, v)) * 2.8;
    if (i === 0) rCtx.moveTo(x, y); else rCtx.lineTo(x, y);
  });
  rCtx.stroke();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

updateUI();
function loop(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  renderer.render(scene, camera);
  drawPip();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

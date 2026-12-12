import * as THREE from 'three';
import * as S from './supa.js';
import { BRAWLERS, SKINS, PERKS, LEAGUES, MAXLEVEL } from './data.js';

const $ = id => document.getElementById(id);
const BR = Object.fromEntries(BRAWLERS.map(b => [b.id, { ...b }]));
const SK = Object.fromEntries(SKINS.map(s => [s.id, { ...s }]));

// ================= Renderer / scene =================
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1e55);
scene.fog = new THREE.Fog(0x1b1e55, 32, 70);
const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
const CAM_OFF = new THREE.Vector3(0, 17, 12);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(10, 25, 8); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 });
sun.shadow.mapSize.set(2048, 2048); scene.add(sun);
function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const ARENA = 20;
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o });
function box(w, h, d, c) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.castShadow = true; m.receiveShadow = true; return m; }
{ const n = 400, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - .5) * 160; a[i * 3 + 1] = 10 + Math.random() * 40; a[i * 3 + 2] = (Math.random() - .5) * 160 - 20; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .35, transparent: true, opacity: .8 }))); }

// ================= Audio =================
let ac = null, soundOn = true;
const actx = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
function sfx(type) {
  if (!soundOn) return;
  try {
    const a = actx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    const P = { shoot: [520, 180, .08, 'square', .04], hit: [220, 80, .1, 'sawtooth', .05], kill: [400, 800, .18, 'triangle', .07], hurt: [150, 60, .25, 'sawtooth', .09], pick: [600, 1200, .2, 'sine', .08], boss: [90, 40, .6, 'sawtooth', .1], win: [500, 1000, .6, 'triangle', .09], sup: [200, 900, .5, 'sawtooth', .1], boom: [120, 30, .35, 'sawtooth', .12], ui: [700, 900, .07, 'square', .04], turret: [300, 500, .15, 'triangle', .07] }[type];
    o.type = P[3]; o.frequency.setValueAtTime(P[0], t); o.frequency.exponentialRampToValueAtTime(P[1], t + P[2]);
    g.gain.setValueAtTime(P[4], t); g.gain.exponentialRampToValueAtTime(.001, t + P[2]);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + P[2]);
  } catch { }
}
let musicTimer = null, mstep = 0;
function startMusic() {
  if (musicTimer || !soundOn) return;
  const notes = [110, 131, 147, 165, 196, 165, 147, 131];
  musicTimer = setInterval(() => {
    if (!soundOn) return;
    try { const a = actx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime, f = notes[mstep++ % 8] * (state === 'play' ? 2 : 1);
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.025, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .22); } catch { }
  }, 240);
}
function setSound(v) { soundOn = v; profile.sound = v; if (!v && musicTimer) { clearInterval(musicTimer); musicTimer = null; } else startMusic(); }

// ================= Characters =================
const HATS = {
  none: () => null,
  cone: () => { const m = new THREE.Mesh(new THREE.ConeGeometry(.35, .7, 8), mat(0xff5e7e)); m.position.y = 2.5; return m; },
  crown: () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.35, .3, .3, 6), mat(0xffcc33, { metalness: .6, emissive: 0x553300 })); m.position.y = 2.3; return m; },
  horns: () => { const g = new THREE.Group(); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(.12, .5, 6), mat(0xeeeeee)); h.position.set(s * .33, 2.35, 0); h.rotation.z = -s * .4; g.add(h); } return g; },
  halo: () => { const m = new THREE.Mesh(new THREE.TorusGeometry(.35, .06, 8, 20), mat(0xfff2a0, { emissive: 0xffee66 })); m.position.y = 2.5; m.rotation.x = Math.PI / 2; return m; },
  helmet: () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.46, 12, 8, 0, 6.3, 0, 1.6), mat(0x555a77, { metalness: .7 })); m.position.y = 2.0; return m; },
  antenna: () => { const g = new THREE.Group(); const r = box(.06, .5, .06, 0x999999); r.position.y = 2.4; const b = new THREE.Mesh(new THREE.SphereGeometry(.12), mat(0x33ff99, { emissive: 0x33ff99 })); b.position.y = 2.7; g.add(r, b); return g; }
};
const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
function weaponMesh(kind) {
  const w = new THREE.Group();
  if (kind === 'sword') { const bl = box(.12, .12, 1.4, 0xdddddd); bl.position.z = .8; const hl = box(.4, .1, .1, 0x884400); hl.position.z = .1; w.add(bl, hl); }
  else if (kind === 'dagger') { const bl = box(.08, .08, .8, 0xccccff); bl.position.z = .5; w.add(bl); }
  else if (kind === 'staff') { const st = box(.1, .1, 1.5, 0x774400); st.position.z = .6; const o = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 12), mat(0x66ffff, { emissive: 0x2299ff })); o.position.z = 1.4; w.add(st, o); }
  else if (kind === 'shotgun') { const b1 = box(.18, .18, 1.2, 0x444444); b1.position.z = .7; const st = box(.2, .25, .5, 0x774400); st.position.z = .1; w.add(b1, st); }
  else if (kind === 'launcher') { const t = new THREE.Mesh(new THREE.CylinderGeometry(.22, .28, 1.2, 10), mat(0x556655)); t.rotation.x = Math.PI / 2; t.position.z = .7; w.add(t); }
  else { const bw = new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 6, 16, Math.PI), mat(0x8a5a12)); bw.rotation.set(0, Math.PI / 2, Math.PI / 2); bw.position.z = .3; w.add(bw); }
  return w;
}
function makeCharacter(o) {
  const g = new THREE.Group(), col = new THREE.Color(o.color);
  const bm = mat(col, o.glow ? { emissive: col, emissiveIntensity: .3 } : {});
  const body = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.0, .6), bm); body.castShadow = true; body.position.y = .95; g.add(body);
  const head = box(.75, .7, .7, o.skin ?? 0xf2c9a0); head.position.y = 1.8; g.add(head);
  g.userData.legs = [];
  for (const s of [-1, 1]) {
    const leg = box(.3, .6, .3, 0x333355); leg.position.set(s * .22, .3, 0); g.add(leg); g.userData.legs.push(leg);
    const eye = box(.1, .1, .05, 0x111111); eye.position.set(s * .17, 1.85, .36); g.add(eye);
  }
  if (o.cape) { const c = box(.85, 1.1, .08, col.clone().multiplyScalar(.55)); c.position.set(0, .95, -.36); g.add(c); }
  const hat = HATS[o.hat || 'none'](); if (hat) g.add(hat);
  if (o.avatar_url) loader.load(o.avatar_url, t => { const b = new THREE.Mesh(new THREE.PlaneGeometry(.6, .6), new THREE.MeshBasicMaterial({ map: t, transparent: true })); b.position.set(0, .95, .31); g.add(b); });
  const w = weaponMesh(o.weapon || 'sword'); w.position.set(.6, 1.1, .2); g.add(w); g.userData.weapon = w;
  if (o.scale) g.scale.setScalar(o.scale);
  return g;
}
const aimAt = (g, dx, dz) => { g.rotation.y = Math.atan2(dx, dz); };

// ================= Arena =================
const arena = new THREE.Group(); scene.add(arena);
const obstacles = [];
function buildArena(level) {
  while (arena.children.length) arena.remove(arena.children[0]); obstacles.length = 0;
  const hue = (level * 37) % 360;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA * 2 + 4, ARENA * 2 + 4), mat(new THREE.Color().setHSL(hue / 360, .45, .35)));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; arena.add(floor);
  const grid = new THREE.GridHelper(ARENA * 2, ARENA, 0xffffff, 0xffffff); grid.material.opacity = .08; grid.material.transparent = true; grid.position.y = .01; arena.add(grid);
  const wc = new THREE.Color().setHSL(hue / 360, .4, .55);
  for (const [x, z, w, d] of [[0, -ARENA - 1, ARENA * 2 + 4, 2], [0, ARENA + 1, ARENA * 2 + 4, 2], [-ARENA - 1, 0, 2, ARENA * 2], [ARENA + 1, 0, 2, ARENA * 2]]) { const m = box(w, 2.5, d, wc); m.position.set(x, 1.25, z); arena.add(m); }
  // glowing crystals on the wall corners
  const cc = new THREE.Color().setHSL(((hue + 150) % 360) / 360, .9, .6);
  for (const [x, z] of [[-ARENA, -ARENA], [ARENA, -ARENA], [-ARENA, ARENA], [ARENA, ARENA], [0, -ARENA], [0, ARENA], [-ARENA, 0], [ARENA, 0]]) {
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), mat(cc, { emissive: cc, emissiveIntensity: .9 })); c.position.set(x, 3.2, z); c.scale.y = 1.7; arena.add(c);
  }
  let seed = level * 9973; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = 6 + Math.min(level, 10);
  for (let i = 0; i < n; i++) {
    const x = (rnd() - .5) * (ARENA * 1.6), z = (rnd() - .5) * (ARENA * 1.6);
    if (Math.hypot(x, z) < 5) continue;
    const s = 1.5 + rnd() * 2, m = box(s, 1.8, s, new THREE.Color().setHSL(((hue + 180) % 360) / 360, .5, .5));
    m.position.set(x, .9, z); arena.add(m); obstacles.push({ x, z, r: s * .62 });
    const top = box(s * .7, .3, s * .7, cc); top.position.set(x, 1.95, z); arena.add(top);
  }
}
function collide(pos, r) {
  pos.x = Math.max(-ARENA + r, Math.min(ARENA - r, pos.x)); pos.z = Math.max(-ARENA + r, Math.min(ARENA - r, pos.z));
  for (const o of obstacles) { const dx = pos.x - o.x, dz = pos.z - o.z, d = Math.hypot(dx, dz), m = o.r + r; if (d < m && d > 0) { pos.x = o.x + dx / d * m; pos.z = o.z + dz / d * m; } }
}

// ================= Profile / catalog =================
const todayKey = () => new Date().toISOString().slice(0, 10);
const defaultProfile = () => ({ name: 'Hero', coins: 100, sel: 'rex', skin: 'classic', customColor: '#4aa8ff', owned: ['rex', 'brutus'], skins: ['classic', 'custom'], trophies: {}, power: {}, stars: {}, bestWave: 0, sound: true, avatar_url: null, quests: null });
let profile = { ...defaultProfile(), ...(JSON.parse(localStorage.getItem('ab_profile') || 'null') || {}) };
let user = null, saveT = null;
function saveProfile() {
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    const p = { ...profile, avatar_url: profile.avatar_url?.startsWith('blob:') ? null : profile.avatar_url };
    localStorage.setItem('ab_profile', JSON.stringify(p));
    if (user && S.online) { try { await S.saveProfile(user, p); setStatus('Saved to cloud ☁️'); } catch (e) { setStatus('Cloud save failed: ' + e.message); } }
  }, 400);
}
const totalTrophies = () => Object.values(profile.trophies).reduce((a, b) => a + b, 0);
const league = () => { let n = LEAGUES[0][1]; for (const [t, name] of LEAGUES) if (totalTrophies() >= t) n = name; return n; };
function questsFresh() {
  if (!profile.quests || profile.quests.date !== todayKey()) profile.quests = { date: todayKey(), kills: 0, clears: 0, supers: 0, claimed: [] };
  return profile.quests;
}
const QUESTS = [{ k: 'kills', n: 'Defeat 60 enemies', goal: 60, r: 40 }, { k: 'clears', n: 'Clear 3 levels / waves', goal: 3, r: 60 }, { k: 'supers', n: 'Use your Super 5 times', goal: 5, r: 40 }];
function questAdd(k, n = 1) {
  const q = questsFresh(); q[k] += n;
  QUESTS.forEach((d, i) => { if (q[k] >= d.goal && d.k === k && !q.claimed.includes(i)) { q.claimed.push(i); profile.coins += d.r; banner(`✅ Quest done! +${d.r} coins`); } });
}
const skinOf = () => { const s = SK[profile.skin] || SK.classic; return s.id === 'custom' ? { ...s, color: profile.customColor } : s; };
const heroLook = () => { const s = skinOf(), b = BR[profile.sel]; return { color: s.color, hat: s.hat, glow: s.glow, cape: s.cape, weapon: b.weapon, avatar_url: profile.avatar_url }; };

// ================= Game state =================
const CLS_SPEC = {};
const M0 = () => ({ hp: 1, dmg: 1, spd: 1, rate: 1, vamp: 0, pierce: 0, sup: 1, dash: 1, magnet: 0, elix: 1 });
let M = M0(), mode = 'campaign', state = 'menu', level = 1, score = 0, player = null, enemies = [], bullets = [], parts = [], pickups = [], turrets = [], timers = [], flashes = [], dnums = [];
let toSpawn = 0, waveLeft = 0, spawnT = 0, boss = null, lastDash = 0, fireT = 0, rapidT = 0, combo = 0, comboT = 0, shake = 0, levelTime = 0, runCoins = 0, runKills = 0, cubes = 0, stormR = ARENA * 1.5, stormOn = false;
const keys = {}, mouse = { x: 0, y: 0, down: false }, stick = { mx: 0, mz: 0, ax: 0, az: 0, aiming: false };
const tmp = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function computeC() {
  const b = BR[profile.sel], k = 1 + ((profile.power[b.id] || 1) - 1) * .07;
  return { ...b, hp: b.hp * k * M.hp, speed: b.speed * M.spd, rate: b.rate / M.rate, dmg: b.dmg * k * M.dmg * (1 + cubes * .1), pierce: (b.pierce || 0) + M.pierce };
}
function startRun(m, l) {
  mode = m; M = M0(); score = 0; runCoins = 0; runKills = 0; cubes = 0; player = null;
  $('menu').classList.add('hidden'); $('overlay').classList.add('hidden');
  $('hud').classList.remove('hidden'); $('spells').classList.remove('hidden');
  if ('ontouchstart' in window) ['stickL', 'stickR', 'tb'].forEach(i => $(i).classList.remove('hidden'));
  if (menuHero) { scene.remove(menuHero); menuHero = null; }
  startLevel(l); startMusic();
}
function clearField() {
  for (const e of enemies) { scene.remove(e.mesh); scene.remove(e.bar); } for (const b of bullets) scene.remove(b.mesh);
  for (const k of pickups) scene.remove(k.m); for (const t of turrets) scene.remove(t.m); for (const f of flashes) scene.remove(f.m);
  enemies = []; bullets = []; pickups = []; turrets = []; timers = []; flashes = [];
}
function startLevel(l) {
  level = l; buildArena(l); clearField();
  const c = computeC(), keep = player ? player.super : 0;
  if (player) scene.remove(player.mesh);
  player = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), c, max: c.hp, hp: c.hp, aim: new THREE.Vector3(0, 0, 1), aimDist: 8, super: keep, elixir: 5, spells: { rage: 1, freeze: 1, heal: 1 }, rageT: 0, dash: 0, inv: 0, dashV: new THREE.Vector3() };
  player.mesh = makeCharacter(heroLook()); scene.add(player.mesh);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1.1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .05; player.mesh.add(ring);
  const al = new THREE.Mesh(new THREE.PlaneGeometry(.12, 7), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .22, depthWrite: false })); al.rotation.x = -Math.PI / 2; al.position.set(0, .06, 3.8); player.mesh.add(al);
  levelTime = 0; stormOn = mode === 'survival'; stormR = ARENA * 1.15;
  const n = mode === 'survival' ? 8 + l * 3 : 8 + l * 4;
  toSpawn = n; waveLeft = n; spawnT = 1; boss = null;
  if (l % 5 === 0) { spawnBoss(); waveLeft++; sfx('boss'); }
  banner(mode === 'survival' ? `Wave ${l}${l % 5 === 0 ? ' – BOSS!' : ''}` : `Level ${l}${l % 5 === 0 ? ' – BOSS!' : ''}`);
  state = 'play'; renderSpells(); hud();
}
const banner = t => { $('msg').textContent = t; const el = $('msg'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; setTimeout(() => { if ($('msg').textContent === t) $('msg').textContent = ''; }, 1800); };

// ================= Enemies =================
function enemyBar() {
  const g = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .16), new THREE.MeshBasicMaterial({ color: 0x550011, transparent: true, opacity: .85, depthTest: false }));
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .16), new THREE.MeshBasicMaterial({ color: 0x66ff55, depthTest: false })); fg.position.z = .01;
  bg.renderOrder = 10; fg.renderOrder = 11; g.add(bg, fg); g.userData.fg = fg; return g;
}
function spawnEnemy() {
  const a = Math.random() * 6.28, d = ARENA - 2, roll = Math.random(), L = mode === 'survival' ? level : level;
  let kind = 'grunt'; if (L >= 2 && roll < .2) kind = 'runner'; else if (L >= 3 && roll < .38) kind = 'shooter'; else if (L >= 2 && roll < .5) kind = 'tank';
  const K = {
    grunt: { color: '#cc3333', hat: 'none', sc: 1, hp: 30, sp: 4, dmg: 8, pts: 10, w: 'sword' },
    runner: { color: '#ffd23f', hat: 'cone', sc: .75, hp: 18, sp: 7.5, dmg: 6, pts: 15, w: 'dagger' },
    shooter: { color: '#2bd9c9', hat: 'antenna', sc: 1, hp: 28, sp: 3, dmg: 6, pts: 25, w: 'staff' },
    tank: { color: '#8a2be2', hat: 'horns', sc: 1.4, hp: 85, sp: 2.8, dmg: 16, pts: 35, w: 'sword' }
  }[kind];
  const m = makeCharacter({ color: K.color, hat: K.hat, skin: 0x88bb77, weapon: K.w, scale: K.sc });
  const hp = K.hp + L * 6, bar = enemyBar(); scene.add(m, bar);
  enemies.push({ mesh: m, bar, kind, pos: new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d), hp, max: hp, speed: K.sp + L * .2, dmg: K.dmg, cd: 0, score: K.pts, r: .6 * K.sc, shootT: 1 + Math.random(), freeze: 0, stun: 0, h: 2.6 * K.sc });
}
function spawnBoss() {
  const m = makeCharacter({ color: '#222233', hat: 'crown', skin: 0xbb4444, weapon: 'sword', scale: 3 }), bar = enemyBar(); bar.scale.setScalar(3); scene.add(m, bar);
  const hp = 650 * (level / 5);
  const e = { mesh: m, bar, kind: 'boss', pos: new THREE.Vector3(0, 0, -ARENA + 4), hp, max: hp, speed: 3.5, dmg: 22, cd: 0, score: 500, r: 1.8, boss: true, shootT: 2, summonT: 8, freeze: 0, stun: 0, h: 7.5 };
  enemies.push(e); boss = e;
}

// ================= Combat =================
function dmgNum(pos, val, cls = '') {
  const v = pos.clone(); v.y = 2.6; v.project(cam); if (v.z > 1) return;
  const d = document.createElement('div'); d.className = 'dn ' + cls; d.textContent = val;
  d.style.left = (v.x * .5 + .5) * innerWidth + (Math.random() - .5) * 20 + 'px'; d.style.top = (-v.y * .5 + .5) * innerHeight + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 800);
}
function fx(pos, color, n = 8) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .2), mat(color, { emissive: color }));
    m.position.copy(pos).setY(1); scene.add(m);
    parts.push({ m, v: new THREE.Vector3((Math.random() - .5) * 8, Math.random() * 6, (Math.random() - .5) * 8), t: .6 });
  }
}
function flash(geo, color, pos, life, grow = 0) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(pos).setY(.2); scene.add(m); flashes.push({ m, t: life, life, grow }); }
function expl(pos, r, dmg, color = 0xff8833, stun = 0) {
  sfx('boom'); shake = Math.max(shake, .25); flash(new THREE.RingGeometry(.2, r, 32), color, pos, .35, 1.1); fx(pos, color, 14);
  for (const e of enemies.slice()) if (e.pos.distanceTo(pos) < r + e.r) { hurt(e, dmg); if (stun) e.stun = stun; }
}
function shoot(from, dir, o) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(o.size || .22, 8, 8), mat(o.color, { emissive: o.color }));
  m.position.copy(from).setY(1.2); scene.add(m);
  bullets.push({ mesh: m, vel: dir.clone().multiplyScalar(o.speed), dmg: o.dmg, life: o.life || 1.4, hostile: !!o.hostile, pierce: o.pierce || 0, hit: new Set(), blast: o.blast || 0, lob: o.lob ? { y0: 1.2, total: o.life } : null, color: o.color });
}
const dirFromAngle = a => new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
const aimAngle = () => Math.atan2(player.aim.x, player.aim.z);
function curDmg() { return player.c.dmg * (player.rageT > 0 ? 2 : 1); }
function playerAttack() {
  const p = player, c = p.c, b = BR[profile.sel], dmg = curDmg();
  if (b.cls === 'melee') {
    const arc = b.arc || 6.3, full = arc > 6;
    const th = Math.atan2(-p.aim.z, p.aim.x);
    flash(new THREE.RingGeometry(b.range * .55, b.range, 20, 1, full ? 0 : th - arc / 2, full ? 6.283 : arc), b.bcolor, p.pos, .16);
    p.mesh.userData.weapon.rotation.y += 3; fx(p.pos, b.bcolor, 5);
    for (const e of enemies.slice()) { const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > b.range + e.r) continue; if (!full && (dx * p.aim.x + dz * p.aim.z) / (d || 1) < Math.cos(arc / 2)) continue; hurt(e, dmg); }
  } else if (b.cls === 'spread') {
    for (let i = 0; i < b.pellets; i++) { const a = aimAngle() + (i - (b.pellets - 1) / 2) * (b.spread / (b.pellets - 1)); shoot(p.pos, dirFromAngle(a), { speed: b.pspeed, dmg, color: b.bcolor, life: b.life, size: .16, pierce: c.pierce }); }
  } else if (b.cls === 'lob') {
    const dist = Math.min(Math.max(p.aimDist, 3), 14), life = dist / b.pspeed;
    shoot(p.pos, p.aim, { speed: b.pspeed, dmg, color: b.bcolor, life, size: .3, blast: b.blast, lob: true });
  } else shoot(p.pos, p.aim, { speed: b.pspeed, dmg, color: b.bcolor, pierce: c.pierce });
}
function hurt(e, d0) {
  const crit = Math.random() < .1, d = Math.round(d0 * (crit ? 1.6 : 1));
  e.hp -= d; sfx('hit'); shake = Math.max(shake, e.boss ? .12 : .04); fx(e.pos, e.boss ? 0xffaa00 : 0xff5555, 3);
  dmgNum(e.pos, d, crit ? 'crit' : '');
  const p = player; p.super = Math.min(100, p.super + d * .55 * M.sup); if (M.vamp) { const h = d * M.vamp; p.hp = Math.min(p.max, p.hp + h); }
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  const i = enemies.indexOf(e); if (i < 0) return;
  enemies.splice(i, 1); scene.remove(e.mesh); scene.remove(e.bar); waveLeft--; sfx('kill'); combo++; comboT = 2.5; runKills++; questAdd('kills');
  score += Math.round(e.score * (1 + Math.min(combo, 10) * .1)); fx(e.pos, 0xffcc33, 14);
  dropPickup(e.pos, e.boss); if (e.boss) boss = null;
  hud(); if (waveLeft <= 0 && state === 'play') levelCleared();
}
function dropPickup(pos, big) {
  const drops = big ? ['cube', 'cube', 'heal', 'coin', 'coin', 'coin'] : [Math.random() < .35 ? 'coin' : null, Math.random() < .12 ? 'cube' : null, Math.random() < .09 ? 'heal' : null, Math.random() < .06 ? 'rapid' : null].filter(Boolean);
  drops.forEach((type, i) => {
    const col = { heal: 0x44ff77, rapid: 0xffaa22, coin: 0xffd23f, cube: 0xb04cff }[type];
    const m = new THREE.Mesh(type === 'coin' ? new THREE.CylinderGeometry(.3, .3, .1, 12) : type === 'cube' ? new THREE.BoxGeometry(.6, .6, .6) : new THREE.OctahedronGeometry(.45), mat(col, { emissive: col, emissiveIntensity: .8 }));
    m.position.set(pos.x + (i ? (Math.random() - .5) * 2 : 0), 1, pos.z + (i ? (Math.random() - .5) * 2 : 0)); if (type === 'coin') m.rotation.x = Math.PI / 2; scene.add(m); pickups.push({ m, type, t: 14 });
  });
}
function damagePlayer(d) {
  const p = player; if (p.dash > 0 || p.inv > 0 || state !== 'play') return;
  p.hp -= d; fx(p.pos, 0xff3333, 5); sfx('hurt'); shake = .3; dmgNum(p.pos, Math.round(d), 'me');
  document.body.animate([{ boxShadow: 'inset 0 0 120px #f00' }, { boxShadow: 'inset 0 0 0 #f00' }], 300);
  if (p.hp <= 0) { fx(p.pos, 0xffffff, 20); gameOver(); }
}
// ---- Supers
function useSuper() {
  const p = player; if (state !== 'play' || p.super < 100) return; p.super = 0; sfx('sup'); questAdd('supers'); banner('⭐ ' + BR[profile.sel].sup + '!');
  const b = BR[profile.sel], dmg = curDmg(), a0 = aimAngle(), col = b.bcolor;
  switch (b.id) {
    case 'rex': for (let i = 0; i < 14; i++) shoot(p.pos, dirFromAngle(i / 14 * 6.283), { speed: 24, dmg: dmg * 1.3, color: col, pierce: 2, life: 1.2 }); break;
    case 'brutus': flash(new THREE.RingGeometry(.5, 7.5, 40), 0xffaa33, p.pos, .5, 1); shake = .5; for (const e of enemies.slice()) if (e.pos.distanceTo(p.pos) < 7.5) { hurt(e, dmg * 3); e.stun = 2; } break;
    case 'luna': for (let i = 0; i < 10; i++) shoot(p.pos, dirFromAngle(i / 10 * 6.283), { speed: 17, dmg: dmg * 2.2, color: col, pierce: 99, size: .55, life: 1.6 }); break;
    case 'blaze': for (let i = 0; i < 24; i++) shoot(p.pos, dirFromAngle(a0 + (i / 23 - .5) * 1.4), { speed: 20 + Math.random() * 6, dmg: dmg * 1.3, color: col, pierce: 2, life: .8, size: .2 }); break;
    case 'boomer': for (let i = 1; i <= 7; i++) timers.push({ t: i * .12, fn: () => expl(p.pos.clone().addScaledVector(p.aim, i * 2.6), 3, dmg * 2.2, 0xff5533) }); break;
    case 'shade': p.dash = .35; p.inv = .5; p.dashV.copy(p.aim).multiplyScalar(36); for (const e of enemies.slice()) { const rel = e.pos.clone().sub(p.pos), along = rel.dot(p.aim); if (along > 0 && along < 13 && Math.abs(rel.x * p.aim.z - rel.z * p.aim.x) < 2) { hurt(e, dmg * 4); flash(new THREE.RingGeometry(.3, 1.4, 16), col, e.pos, .3); } } break;
    default: for (let i = 0; i < 12; i++) shoot(p.pos, dirFromAngle(i / 12 * 6.283), { speed: 22, dmg: dmg * 1.2, color: col, life: 1.2 });
  }
  hud();
}
function useDash() { const p = player, now = performance.now() / 1000; if (state !== 'play' || now - lastDash < 1.2 * M.dash) return; lastDash = now; p.dash = .15; const d = (p.mvx || p.mvz) ? new THREE.Vector3(p.mvx, 0, p.mvz).normalize() : p.aim.clone(); p.dashV.copy(d).multiplyScalar(30); }
function placeTurret() {
  const p = player; if (state !== 'play' || p.elixir < 4 || turrets.length >= 3) return; p.elixir -= 4; sfx('turret');
  const g = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(.6, .8, .5, 8), mat(0x556677)); base.position.y = .25;
  const head = box(.5, .4, .9, 0x33ffcc); head.position.y = .85; g.add(base, head); g.position.copy(p.pos).addScaledVector(p.aim, 1.5); collide(g.position, .6); scene.add(g);
  turrets.push({ m: g, head, t: 15, cd: 0 }); fx(g.position, 0x33ffcc, 8);
}
function castSpell(k) {
  const p = player; if (state !== 'play' || !p.spells[k]) return; p.spells[k]--; sfx('pick');
  if (k === 'rage') { p.rageT = 8; banner('😡 RAGE! x2 damage'); }
  if (k === 'freeze') { for (const e of enemies) e.freeze = 4; banner('❄️ Freeze!'); flash(new THREE.RingGeometry(.5, 20, 40), 0x66ddff, p.pos, .6, .5); }
  if (k === 'heal') { p.hp = Math.min(p.max, p.hp + p.max * .4); banner('💚 Healed'); dmgNum(p.pos, '+' + Math.round(p.max * .4), 'heal'); }
  renderSpells();
}
function renderSpells() { const s = player.spells; $('spells').innerHTML = `<span class="${s.rage ? 'rdy' : ''}">1 😡 ${s.rage}</span><span class="${s.freeze ? 'rdy' : ''}">2 ❄️ ${s.freeze}</span><span class="${s.heal ? 'rdy' : ''}">3 💚 ${s.heal}</span>`; }

// ================= Level end =================
function secs(t) { return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); }
function levelCleared() {
  state = 'between'; sfx('win'); questAdd('clears');
  const hpPct = player.hp / player.max, par = 45 + level * 6;
  let stars = 1 + (hpPct >= .5 ? 1 : 0) + (levelTime <= par ? 1 : 0);
  const coins = 20 + stars * 15; runCoins += coins;
  if (mode === 'campaign') {
    profile.stars[level] = Math.max(profile.stars[level] || 0, stars);
    profile.trophies[profile.sel] = (profile.trophies[profile.sel] || 0) + 8 + stars * 2;
  } else { profile.bestWave = Math.max(profile.bestWave, level); profile.trophies[profile.sel] = (profile.trophies[profile.sel] || 0) + Math.ceil(level / 2); }
  profile.coins += runCoins; const earned = runCoins; runCoins = 0; saveProfile();
  const last = mode === 'campaign' && level >= MAXLEVEL;
  if (last) submit(true);
  $('overlay').classList.remove('hidden');
  $('ocard').innerHTML = `<h1>${last ? '🏆 Campaign complete!' : mode === 'survival' ? 'Wave cleared!' : 'Level complete!'}</h1>
   <div class="stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
   <p>Time ${secs(levelTime)} (par ${secs(par)}) · HP ${Math.round(hpPct * 100)}%<br>Score ${score} · 🪙 +${earned} · 🏆 ${league()} (${totalTrophies()})</p>
   ${last ? '<button id="obtn" data-act="menu" class="good">Back to menu</button>' : '<h3>Choose an upgrade</h3><div id="perks"></div>'}`;
  if (!last) {
    const picks = [...PERKS].sort(() => Math.random() - .5).slice(0, 3);
    $('perks').innerHTML = picks.map(k => `<button class="perk alt" data-perk="${k.id}">${k.n}<small>${k.d}</small></button>`).join('');
    $('perks').onclick = e => { const id = e.target.closest('[data-perk]')?.dataset.perk; if (!id) return; PERKS.find(x => x.id === id).f(M); sfx('pick'); $('overlay').classList.add('hidden'); const hp = player.hp / player.max; const keep = player.super; startLevel(level + 1); player.hp = Math.min(player.max, player.max * hp + player.max * .3); player.super = keep; hud(); };
  }
}
async function submit(win) {
  const name = profile.name, lvl = win && mode === 'campaign' ? MAXLEVEL : level;
  if (user && S.online) { try { await S.submitScore(user, name, lvl, score, mode); } catch (e) { console.warn(e); } }
  else { const l = JSON.parse(localStorage.getItem('ab_scores_' + mode) || '[]'); l.push({ name, level: lvl, score }); l.sort((a, b) => b.score - a.score); localStorage.setItem('ab_scores_' + mode, JSON.stringify(l.slice(0, 10))); }
}
function gameOver() {
  state = 'over'; sfx('hurt');
  profile.trophies[profile.sel] = Math.max(0, (profile.trophies[profile.sel] || 0) - (mode === 'campaign' ? 3 : 0));
  if (mode === 'survival') { profile.bestWave = Math.max(profile.bestWave, level); profile.trophies[profile.sel] = (profile.trophies[profile.sel] || 0) + Math.floor(level / 3); }
  const earn = Math.floor(runCoins / 2) + Math.floor(runKills / 3); profile.coins += earn; saveProfile(); submit(false);
  $('overlay').classList.remove('hidden');
  $('ocard').innerHTML = `<h1>💀 Defeated</h1><p>${mode === 'survival' ? 'Reached wave ' : 'Level '}${level} · Score ${score} · ${runKills} kills<br>🪙 +${earn} coins · 🏆 ${league()} (${totalTrophies()})</p>
   <button data-act="retry" class="good">Retry</button><button data-act="menu" class="alt">Menu</button>`;
}
function hud() {
  if (!player) return; $('hp').style.width = Math.max(0, player.hp / player.max * 100) + '%';
  $('sup').style.width = player.super + '%'; $('sup').classList.toggle('full', player.super >= 100);
  $('elx').style.width = player.elixir * 10 + '%';
  $('lvl').textContent = mode === 'survival' ? `Wave ${level}` : `Level ${level}/${MAXLEVEL}`;
  $('score').textContent = 'Score ' + score + (combo > 1 ? '  🔥x' + combo : ''); $('coins').textContent = '🪙 ' + (profile.coins + runCoins) + (cubes ? ' · 🟪' + cubes : '');
}

// ================= Update =================
const clock = new THREE.Clock();
let stormRing = null;
function update(dt) {
  if (state !== 'play') return;
  const p = player, now = performance.now() / 1000; levelTime += dt;
  let mx = 0, mz = 0;
  if (keys.w || keys.arrowup) mz--; if (keys.s || keys.arrowdown) mz++; if (keys.a || keys.arrowleft) mx--; if (keys.d || keys.arrowright) mx++;
  mx += stick.mx; mz += stick.mz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; } p.mvx = mx; p.mvz = mz;
  if (p.dash > 0) { p.dash -= dt; p.pos.addScaledVector(p.dashV, dt); } else { p.pos.x += mx * p.c.speed * dt; p.pos.z += mz * p.c.speed * dt; }
  p.inv -= dt; p.rageT -= dt; rapidT -= dt; comboT -= dt; if (comboT <= 0) combo = 0;
  p.elixir = Math.min(10, p.elixir + dt * .6 * M.elix);
  collide(p.pos, .5);
  if (stick.aiming) p.aim.set(stick.ax, 0, stick.az).normalize();
  else { ray.setFromCamera(new THREE.Vector2(mouse.x, mouse.y), cam); if (ray.ray.intersectPlane(plane, tmp)) { const ax = tmp.x - p.pos.x, az = tmp.z - p.pos.z; p.aimDist = Math.hypot(ax, az); if (p.aimDist > .1) p.aim.set(ax / p.aimDist, 0, az / p.aimDist); } }
  aimAt(p.mesh, p.aim.x, p.aim.z); p.mesh.position.copy(p.pos);
  p.mesh.userData.legs.forEach((l, i) => l.rotation.x = Math.sin(now * 14 + i * 3.14) * (ml ? .7 : 0));
  fireT -= dt * (rapidT > 0 ? 2 : 1); if ((mouse.down || stick.aiming) && fireT <= 0) { fireT = p.c.rate; playerAttack(); sfx('shoot'); }
  // spawn
  spawnT -= dt; if (toSpawn > 0 && spawnT <= 0) { spawnEnemy(); toSpawn--; spawnT = Math.max(.3, 1.4 - level * .08); }
  // storm (survival)
  if (stormOn) {
    if (levelTime > 8) stormR = Math.max(8, stormR - dt * .8);
    if (!stormRing) { stormRing = new THREE.Mesh(new THREE.TorusGeometry(1, .02, 8, 96), new THREE.MeshBasicMaterial({ color: 0xff3366 })); stormRing.rotation.x = Math.PI / 2; stormRing.position.y = .4; scene.add(stormRing); }
    stormRing.visible = true; stormRing.scale.setScalar(stormR); stormRing.scale.z = 1; stormRing.material.color.setHSL(0, 1, .5 + Math.sin(now * 6) * .15);
    if (Math.hypot(p.pos.x, p.pos.z) > stormR) { p.hp -= 6 * dt; if (Math.random() < dt * 3) fx(p.pos, 0xff3366, 2); if (p.hp <= 0) { gameOver(); return; } }
  } else if (stormRing) stormRing.visible = false;
  // enemies
  const camQ = cam.quaternion;
  for (const e of enemies) {
    tmp.subVectors(p.pos, e.pos); tmp.y = 0; const d = tmp.length(); tmp.normalize();
    e.freeze -= dt; e.stun -= dt; const frozen = e.freeze > 0 || e.stun > 0;
    e.mesh.traverse(o => { if (o.material && o.material.emissive && frozen) o.material.emissive.setHex(e.freeze > 0 ? 0x2266aa : 0x886600); });
    if (!frozen) {
      if (e.kind === 'shooter') { if (d > 11) e.pos.addScaledVector(tmp, e.speed * dt); else if (d < 7) e.pos.addScaledVector(tmp, -e.speed * dt); e.shootT -= dt; if (e.shootT <= 0) { e.shootT = 2 - Math.min(level * .08, .8); shoot(e.pos, tmp, { speed: 13, dmg: e.dmg, color: 0x33ffee, size: .28, hostile: true }); } }
      else if (!e.boss || d > 6) e.pos.addScaledVector(tmp, e.speed * dt);
      for (const o of enemies) if (o !== e) { const dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z, dd = Math.hypot(dx, dz), m = e.r + o.r; if (dd < m && dd > 0) { e.pos.x += dx / dd * (m - dd) * .5; e.pos.z += dz / dd * (m - dd) * .5; } }
      collide(e.pos, e.r);
      e.cd -= dt; if (d < e.r + .8 && e.cd <= 0) { e.cd = .8; damagePlayer(e.dmg); }
      if (e.boss) {
        const phase2 = e.hp < e.max * .5; e.shootT -= dt; e.summonT -= dt;
        if (e.shootT <= 0) { e.shootT = phase2 ? 1.0 : 1.6; const n = phase2 ? 5 : 3; for (let i = -n; i <= n; i++) { const a = Math.atan2(tmp.x, tmp.z) + i * .25; shoot(e.pos, dirFromAngle(a), { speed: 11, dmg: 10, color: 0xff3366, size: .35, hostile: true }); } }
        if (level >= 10 && e.summonT <= 0 && enemies.length < 14) { e.summonT = 9; toSpawn += 2; waveLeft += 2; }
      }
    }
    e.mesh.position.copy(e.pos); aimAt(e.mesh, tmp.x, tmp.z);
    e.mesh.userData.legs.forEach((l, i) => l.rotation.x = Math.sin(now * 10 + i * 3.14) * (frozen ? 0 : .6));
    e.bar.position.set(e.pos.x, e.h, e.pos.z); e.bar.quaternion.copy(camQ); const r = Math.max(0, e.hp / e.max); const fg = e.bar.userData.fg; fg.scale.x = r || .001; fg.position.x = -(1 - r) * .65;
  }
  // turrets
  for (let i = turrets.length - 1; i >= 0; i--) {
    const t = turrets[i]; t.t -= dt; t.cd -= dt;
    let best = null, bd = 13; for (const e of enemies) { const d = e.pos.distanceTo(t.m.position); if (d < bd) { bd = d; best = e; } }
    if (best) { const dx = best.pos.x - t.m.position.x, dz = best.pos.z - t.m.position.z; t.m.rotation.y = Math.atan2(dx, dz); if (t.cd <= 0) { t.cd = .45; shoot(t.m.position, new THREE.Vector3(dx, 0, dz).normalize(), { speed: 24, dmg: 9 + level * 1.5, color: 0x33ffcc, size: .15 }); } }
    if (t.t <= 0) { scene.remove(t.m); turrets.splice(i, 1); fx(t.m.position, 0x33ffcc, 6); }
  }
  // timers
  for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); } }
  // pickups
  for (let i = pickups.length - 1; i >= 0; i--) {
    const k = pickups[i]; k.t -= dt; k.m.rotation.y += dt * 3; k.m.position.y = 1 + Math.sin(now * 4 + i) * .2;
    const dx = p.pos.x - k.m.position.x, dz = p.pos.z - k.m.position.z, d = Math.hypot(dx, dz);
    if (M.magnet && d < 3 + M.magnet * 2) { k.m.position.x += dx / d * 12 * dt; k.m.position.z += dz / d * 12 * dt; }
    if (d < 1.2) {
      sfx('pick'); fx(k.m.position, 0xffffff, 6);
      if (k.type === 'heal') { p.hp = Math.min(p.max, p.hp + p.max * .3); dmgNum(p.pos, '+HP', 'heal'); }
      else if (k.type === 'rapid') { rapidT = 8; banner('⚡ Rapid fire!'); }
      else if (k.type === 'coin') runCoins += 2 + (Math.random() * 3 | 0);
      else if (k.type === 'cube') { cubes++; const h = p.max; p.c = computeC(); p.max = p.c.hp; p.hp += p.max - h + 15; p.hp = Math.min(p.hp, p.max); banner('🟪 Power cube! +10% dmg/HP'); }
      k.t = 0; hud();
    }
    if (k.t <= 0) { scene.remove(k.m); pickups.splice(i, 1); }
  }
  // bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i]; b.mesh.position.x += b.vel.x * dt; b.mesh.position.z += b.vel.z * dt; b.life -= dt; let dead = b.life <= 0; const bp = b.mesh.position;
    if (b.lob) { const pr = 1 - Math.max(b.life, 0) / b.lob.total; bp.y = b.lob.y0 + Math.sin(pr * Math.PI) * 3.5; }
    if (b.lob) { if (dead) expl(bp, b.blast, b.dmg, 0xff6633); }
    else {
      if (Math.abs(bp.x) > ARENA || Math.abs(bp.z) > ARENA) dead = true;
      for (const o of obstacles) if (Math.hypot(bp.x - o.x, bp.z - o.z) < o.r) dead = true;
      if (b.hostile) { if (Math.hypot(bp.x - p.pos.x, bp.z - p.pos.z) < .8) { damagePlayer(b.dmg); dead = true; } }
      else for (const e of enemies.slice()) if (!b.hit.has(e) && Math.hypot(bp.x - e.pos.x, bp.z - e.pos.z) < e.r + .3) { b.hit.add(e); hurt(e, b.dmg); if (b.pierce-- <= 0) { dead = true; break; } }
    }
    if (dead) { scene.remove(b.mesh); bullets.splice(i, 1); }
  }
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t -= dt; q.v.y -= 20 * dt; q.m.position.addScaledVector(q.v, dt); q.m.scale.setScalar(Math.max(q.t, 0) * 1.6); if (q.t <= 0) { scene.remove(q.m); parts.splice(i, 1); } }
  for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; f.t -= dt; f.m.material.opacity = Math.max(0, f.t / f.life) * .6; if (f.grow) f.m.scale.setScalar(1 + (1 - f.t / f.life) * f.grow); if (f.t <= 0) { scene.remove(f.m); flashes.splice(i, 1); } }
  hud(); $('tm').textContent = secs(levelTime);
}
function loop() {
  const dt = Math.min(clock.getDelta(), .05); update(dt);
  const tgt = player && player.mesh && state !== 'menu' ? player.pos : new THREE.Vector3();
  if (state === 'menu') { const t = performance.now() / 4000; cam.position.set(Math.sin(t) * 16, 9, Math.cos(t) * 16); cam.lookAt(0, 1.5, 0); if (menuHero) menuHero.rotation.y += dt; }
  else {
    cam.position.lerp(tgt.clone().add(CAM_OFF), 1 - Math.pow(.001, dt)); cam.lookAt(cam.position.x - CAM_OFF.x, 0, cam.position.z - CAM_OFF.z + 1);
    if (shake > 0) { cam.position.x += (Math.random() - .5) * shake * 3; cam.position.z += (Math.random() - .5) * shake * 3; shake -= dt * 1.2; }
  }
  renderer.render(scene, cam); requestAnimationFrame(loop);
}

// ================= Input =================
const ACT = { q: () => useSuper(), ' ': () => useDash(), e: () => placeTurret(), 1: () => castSpell('rage'), 2: () => castSpell('freeze'), 3: () => castSpell('heal') };
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true; if (k === ' ') e.preventDefault();
  if (k === 'escape') return togglePause();
  if (!e.repeat && ACT[k]) ACT[k]();
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
canvas.addEventListener('mousemove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = -(e.clientY / innerHeight) * 2 + 1; });
canvas.addEventListener('mousedown', () => mouse.down = true); addEventListener('mouseup', () => mouse.down = false);
$('tb').addEventListener('touchstart', e => { const k = e.target.closest('button')?.dataset.k; if (k && ACT[k]) { ACT[k](); e.preventDefault(); } }, { passive: false });
function setupStick(el, onMove, onEnd) {
  const knob = el.querySelector('i'); let id = null;
  const set = t => { const r = el.getBoundingClientRect(), dx = t.clientX - (r.left + 65), dy = t.clientY - (r.top + 65), d = Math.min(Math.hypot(dx, dy), 50), a = Math.atan2(dy, dx); const x = Math.cos(a) * d, y = Math.sin(a) * d; knob.style.transform = `translate(${x}px,${y}px)`; onMove(x / 50, y / 50); };
  el.addEventListener('touchstart', e => { id = e.changedTouches[0].identifier; set(e.changedTouches[0]); e.preventDefault(); }, { passive: false });
  el.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === id) set(t); e.preventDefault(); }, { passive: false });
  el.addEventListener('touchend', () => { knob.style.transform = ''; onEnd(); });
}
setupStick($('stickL'), (x, y) => { stick.mx = x; stick.mz = y; }, () => { stick.mx = stick.mz = 0; });
setupStick($('stickR'), (x, y) => { if (Math.hypot(x, y) > .2) { stick.aiming = true; stick.ax = x; stick.az = y; p_aimDist(Math.hypot(x, y) * 14); } }, () => stick.aiming = false);
function p_aimDist(d) { if (player) player.aimDist = d; }
function togglePause() {
  if (state === 'play') { state = 'paused'; $('overlay').classList.remove('hidden'); $('ocard').innerHTML = `<h1>⏸ Paused</h1><button data-act="resume" class="good">Resume</button><button data-act="sound" class="alt">Sound: ${soundOn ? 'ON' : 'OFF'}</button><button data-act="menu" class="alt">Quit to menu</button>
   <div class="note">Move WASD · Aim mouse · Shoot hold click · Super Q · Dash Space · Turret E (4 elixir) · Spells 1/2/3 · Pause Esc</div>`; }
  else if (state === 'paused') { state = 'play'; $('overlay').classList.add('hidden'); }
}

// ================= Menu UI =================
let tab = 'play', menuHero = null;
const setStatus = t => { const s = $('status'); if (s) s.textContent = t; };
function showMenuHero() {
  if (state !== 'menu') return; if (menuHero) scene.remove(menuHero);
  menuHero = makeCharacter({ ...heroLook(), scale: 1.6 }); scene.add(menuHero);
}
function toMenu() {
  clearField(); if (player) { scene.remove(player.mesh); player = null; } if (stormRing) stormRing.visible = false; stormOn = false;
  state = 'menu'; $('overlay').classList.add('hidden'); $('menu').classList.remove('hidden'); ['hud', 'spells', 'stickL', 'stickR', 'tb'].forEach(i => $(i).classList.add('hidden')); $('msg').textContent = '';
  buildArena(3); showMenuHero(); renderMenu();
}
const bar = (v, max) => `<div class="bar"><i style="width:${Math.min(100, v / max * 100)}%"></i></div>`;
async function renderMenu() {
  const c = $('mcard'); questsFresh();
  const head = `<img class="logo-img" src="./art/logo.jpg" alt="Arena Brawlers">
  <div class="topbar"><span>🪙 ${profile.coins}</span><span>🏆 ${league()} · ${totalTrophies()}</span><button class="alt" data-act="sound" style="margin:0">${soundOn ? '🔊' : '🔇'}</button></div>
  <div class="tabs">${[['play', '▶ Play'], ['brawlers', '🦸 Brawlers'], ['locker', '👕 Locker'], ['profile', '👤 Profile']].map(([k, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  let body = '';
  if (tab === 'play') {
    const sel = BR[profile.sel];
    body = `<div class="item sel"><img class="portrait" src="./art/${sel.id}.jpg" alt="${sel.name}" onerror="this.style.display='none'"><div class="meta"><b>${sel.name}</b> · ${sel.role}<br>Super: ${sel.sup}</div></div>
    <h3>Campaign</h3><div class="grid">${Array.from({ length: MAXLEVEL }, (_, i) => { const n = i + 1, ok = n === 1 || profile.stars[n - 1] > 0, s = profile.stars[n] || 0; return `<button class="lv ${ok ? '' : 'alt'}" ${ok ? '' : 'disabled'} data-lvl="${n}">${ok ? n : '🔒'}<small>${'⭐'.repeat(s) || '&nbsp;'}</small></button>`; }).join('')}</div>
    <h3>Survival</h3><div class="note">Endless waves with a shrinking storm. Best wave: ${profile.bestWave}</div><button data-act="survival" class="good">▶ Start Survival</button>
    <div class="note">Earn ⭐ stars (clear · HP ≥ 50% · beat par time), coins, and trophies. Pick an upgrade after every level.</div>`;
  } else if (tab === 'brawlers') {
    body = BRAWLERS.map(b0 => { const b = BR[b0.id], own = profile.owned.includes(b.id), pw = profile.power[b.id] || 1, up = 60 * pw;
      return `<div class="item ${profile.sel === b.id ? 'sel' : ''}"><img class="portrait" src="./art/${b.id}.jpg" alt="${b.name}" onerror="this.style.display='none'"><div class="meta"><b>${b.name}</b> · ${b.role} · Power ${pw}/10 · 🏆 ${profile.trophies[b.id] || 0}<br>${b.desc}<br>⭐ ${b.sup}: ${b.supd}${bar(b.hp, 180)}${bar(b.dmg * (b.pellets || 1), 40)}${bar(b.speed, 11)}</div>
      <div>${own ? `<button data-sel="${b.id}" class="good">${profile.sel === b.id ? 'Selected' : 'Select'}</button><button data-up="${b.id}" class="alt" ${pw >= 10 || profile.coins < up ? 'disabled' : ''}>⬆ ${pw >= 10 ? 'MAX' : up + '🪙'}</button>` : `<button data-buy="${b.id}" ${profile.coins < b.cost ? 'disabled' : ''}>Buy ${b.cost}🪙</button>`}</div></div>`; }).join('');
  } else if (tab === 'locker') {
    body = SKINS.map(s0 => { const s = SK[s0.id], own = profile.skins.includes(s.id);
      return `<div class="item ${profile.skin === s.id ? 'sel' : ''}"><div class="sw" style="background:${s.id === 'custom' ? profile.customColor : s.color}"></div><div class="meta"><b>${s.name}</b> <span class="${s.rarity}">${s.rarity}</span><br>Hat: ${s.hat}${s.cape ? ' · cape' : ''}${s.glow ? ' · glow' : ''}</div>
      ${own ? `<button data-skin="${s.id}" class="good">${profile.skin === s.id ? 'Worn' : 'Wear'}</button>` : `<button data-buyskin="${s.id}" ${profile.coins < s.cost ? 'disabled' : ''}>${s.cost}🪙</button>`}</div>`; }).join('') +
      `<label>Custom color</label><input type="color" id="ccolor" value="${profile.customColor}"><label>Avatar badge (image from your computer, e.g. made in Canva)</label><input type="file" id="cfile" accept="image/*"><div class="note" id="status"></div>`;
  } else {
    const q = questsFresh();
    body = `<label>Hero name</label><input id="cname" value="${profile.name.replace(/"/g, '&quot;')}" maxlength="12">
    <h3>Account</h3>${!S.online ? '<div class="note">Offline mode: progress saves on this device. (Supabase not configured.)</div>' : user ? `<div>Signed in: ${user.email}</div><button class="alt" data-act="signout">Sign out</button>` : `<input id="email" type="email" placeholder="email"><input id="pw" type="password" placeholder="password" style="margin-top:6px"><button class="alt" data-act="signin">Sign in</button><button class="alt" data-act="signup">Sign up</button>`}
    <div class="note" id="status"></div>
    <h3>Daily quests</h3>${QUESTS.map((d, i) => `<div class="q"><span>${q.claimed.includes(i) ? '✅' : '🎯'} ${d.n}</span><span>${Math.min(q[d.k], d.goal)}/${d.goal} · +${d.r}🪙</span></div>`).join('')}
    <h3>🏆 Campaign leaderboard</h3><ol id="b1"></ol><h3>🏆 Survival leaderboard</h3><ol id="b2"></ol>`;
  }
  c.innerHTML = head + body;
  if (tab === 'profile') { for (const [m, id] of [['campaign', 'b1'], ['survival', 'b2']]) { let rows; if (S.online) { try { rows = await S.topScores(m); } catch { rows = []; } } else rows = JSON.parse(localStorage.getItem('ab_scores_' + m) || '[]'); const el = $(id); if (el) el.innerHTML = rows.map(r => `<li>${String(r.name).replace(/</g, '&lt;')} – ${r.score} (${m === 'survival' ? 'wave' : 'Lv'} ${r.level})</li>`).join('') || '<li>No scores yet</li>'; } }
}
$('menu').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return; sfx('ui'); const d = t.dataset;
  if (d.tab) { tab = d.tab; renderMenu(); }
  else if (d.lvl) startRun('campaign', +d.lvl);
  else if (d.sel) { profile.sel = d.sel; saveProfile(); showMenuHero(); renderMenu(); }
  else if (d.up) { const pw = profile.power[d.up] || 1, cost = 60 * pw; if (profile.coins >= cost && pw < 10) { profile.coins -= cost; profile.power[d.up] = pw + 1; saveProfile(); renderMenu(); } }
  else if (d.buy) { const b = BR[d.buy]; if (profile.coins >= b.cost) { profile.coins -= b.cost; profile.owned.push(b.id); profile.sel = b.id; saveProfile(); showMenuHero(); renderMenu(); } }
  else if (d.skin) { profile.skin = d.skin; saveProfile(); showMenuHero(); renderMenu(); }
  else if (d.buyskin) { const s = SK[d.buyskin]; if (profile.coins >= s.cost) { profile.coins -= s.cost; profile.skins.push(s.id); profile.skin = s.id; saveProfile(); showMenuHero(); renderMenu(); } }
  else if (d.act === 'survival') startRun('survival', 1);
  else if (d.act === 'sound') { setSound(!soundOn); saveProfile(); renderMenu(); }
  else if (d.act === 'signout') { await S.signOut(); user = null; renderMenu(); }
  else if (d.act === 'signin' || d.act === 'signup') {
    const { error, data } = await (d.act === 'signin' ? S.signIn : S.signUp)($('email').value, $('pw').value);
    if (error) return setStatus(error.message); user = (await S.getUser()); if (user) await syncProfile(); else setStatus('Check your email to confirm.'); renderMenu();
  }
});
$('menu').addEventListener('input', e => {
  if (e.target.id === 'cname') { profile.name = e.target.value.trim() || 'Hero'; saveProfile(); }
  if (e.target.id === 'ccolor') { profile.customColor = e.target.value; profile.skin = 'custom'; saveProfile(); showMenuHero(); }
});
$('menu').addEventListener('change', async e => {
  if (e.target.id !== 'cfile') return; const f = e.target.files[0]; if (!f) return;
  if (user && S.online) { try { profile.avatar_url = await S.uploadAvatar(user, f); setStatus('Avatar uploaded to cloud ✔'); } catch (er) { setStatus(er.message); } }
  else { profile.avatar_url = URL.createObjectURL(f); setStatus('Loaded locally (sign in to save to cloud).'); }
  saveProfile(); showMenuHero();
});
$('overlay').addEventListener('click', e => {
  const d = e.target.closest('button')?.dataset; if (!d || !d.act) return; sfx('ui');
  if (d.act === 'resume') togglePause(); else if (d.act === 'menu') toMenu(); else if (d.act === 'sound') { setSound(!soundOn); togglePause(); togglePause(); }
  else if (d.act === 'retry') startRun(mode, mode === 'campaign' ? level : 1);
});
async function syncProfile() {
  const remote = await S.loadProfile(user);
  if (remote) profile = { ...defaultProfile(), ...remote }; else await S.saveProfile(user, profile);
  setSound(profile.sound !== false); showMenuHero(); setStatus('Cloud profile loaded ☁️');
}
async function init() {
  soundOn = profile.sound !== false;
  if (S.online) {
    try { // merge catalog from Supabase (lets you add characters/costumes without redeploying)
      const cat = await S.loadCatalog();
      for (const r of cat.brawlers) { const base = BR[r.id] || {}; BR[r.id] = { ...base, id: r.id, name: r.name, role: r.role, cls: r.cls, weapon: r.weapon, hp: r.hp, speed: r.speed, rate: r.rate, dmg: r.dmg, cost: r.cost, desc: r.descr, sup: r.sup, supd: r.supd, bcolor: base.bcolor ?? 0xffffff, pspeed: base.pspeed ?? 20, ...(r.extra || {}) }; if (!BRAWLERS.find(b => b.id === r.id)) BRAWLERS.push(BR[r.id]); }
      for (const r of cat.skins) { SK[r.id] = { ...r }; if (!SKINS.find(s => s.id === r.id)) SKINS.push(SK[r.id]); }
      user = await S.getUser(); if (user) await syncProfile();
    } catch (e) { console.warn('Supabase init', e); }
  }
  toMenu(); loop();
}
init();

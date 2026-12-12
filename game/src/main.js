import * as THREE from 'three';
import * as S from './supa.js';

const $ = id => document.getElementById(id);
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1e55);
scene.fog = new THREE.Fog(0x1b1e55, 30, 60);
// 2.5D camera: tilted top-down like Brawl Stars
const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
const CAM_OFF = new THREE.Vector3(0, 17, 12);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(10, 25, 8); sun.castShadow = true;
sun.shadow.camera.left = -25; sun.shadow.camera.right = 25; sun.shadow.camera.top = 25; sun.shadow.camera.bottom = -25;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);
function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const ARENA = 20; // half-size
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o });
function box(w, h, d, c) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.castShadow = true; m.receiveShadow = true; return m; }

// ---------- Sound (WebAudio, no files needed) ----------
let ac = null;
function sfx(type) {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    const P = { shoot: [520, 180, .08, 'square', .05], hit: [220, 80, .1, 'sawtooth', .06], kill: [400, 800, .18, 'triangle', .08], hurt: [150, 60, .25, 'sawtooth', .1], pick: [600, 1200, .2, 'sine', .1], boss: [90, 40, .6, 'sawtooth', .12], win: [500, 1000, .6, 'triangle', .1] }[type];
    o.type = P[3]; o.frequency.setValueAtTime(P[0], t); o.frequency.exponentialRampToValueAtTime(P[1], t + P[2]);
    g.gain.setValueAtTime(P[4], t); g.gain.exponentialRampToValueAtTime(.001, t + P[2]);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + P[2]);
  } catch { }
}
let shake = 0;

// ---------- Starfield + glow decor ----------
{ const n = 400, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - .5) * 160; a[i * 3 + 1] = 10 + Math.random() * 40; a[i * 3 + 2] = (Math.random() - .5) * 160 - 20; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .35, transparent: true, opacity: .8 }))); }

// ---------- Characters (procedural 3D) ----------
const HATS = {
  none: () => null,
  cone: () => { const m = new THREE.Mesh(new THREE.ConeGeometry(.35, .7, 8), mat(0xff5e7e)); m.position.y = 2.5; return m; },
  crown: () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.35, .3, .3, 6), mat(0xffcc33, { metalness: .6 })); m.position.y = 2.3; return m; },
  horns: () => { const g = new THREE.Group(); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(.12, .5, 6), mat(0xeeeeee)); h.position.set(s * .33, 2.35, 0); h.rotation.z = -s * .4; g.add(h); } return g; }
};
const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
function makeCharacter(opt) {
  const g = new THREE.Group();
  const body = box(.9, 1.0, .6, opt.color); body.position.y = .95; g.add(body);
  const head = box(.75, .7, .7, opt.skin || 0xf2c9a0); head.position.y = 1.8; g.add(head);
  for (const s of [-1, 1]) {
    const leg = box(.3, .6, .3, 0x333355); leg.position.set(s * .22, .3, 0); g.add(leg); (g.userData.legs ||= []).push(leg);
    const eye = box(.1, .1, .05, 0x111111); eye.position.set(s * .17, 1.85, .36); g.add(eye);
  }
  const hat = HATS[opt.hat || 'none'](); if (hat) g.add(hat);
  if (opt.avatar_url) { // Canva-made avatar badge on the chest
    loader.load(opt.avatar_url, t => { const b = new THREE.Mesh(new THREE.PlaneGeometry(.6, .6), new THREE.MeshBasicMaterial({ map: t, transparent: true })); b.position.set(0, .95, .31); g.add(b); });
  }
  // weapon
  const w = new THREE.Group();
  if (opt.cls === 'knight') { const bl = box(.12, .12, 1.4, 0xdddddd); bl.position.z = .8; w.add(bl); const hl = box(.4, .1, .1, 0x884400); hl.position.z = .1; w.add(hl); }
  else if (opt.cls === 'mage') { const st = box(.1, .1, 1.5, 0x774400); st.position.z = .6; w.add(st); const o = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 12), mat(0x66ffff, { emissive: 0x2299ff })); o.position.z = 1.4; w.add(o); }
  else { const bw = new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 6, 16, Math.PI), mat(0x8a5a12)); bw.rotation.set(0, Math.PI / 2, Math.PI / 2); bw.position.z = .3; w.add(bw); }
  w.position.set(.6, 1.1, .2); g.add(w); g.userData.weapon = w;
  return g;
}
function aimAt(g, dx, dz) { g.rotation.y = Math.atan2(dx, dz); }

// ---------- Arena ----------
const arena = new THREE.Group(); scene.add(arena);
const obstacles = [];
function buildArena(level) {
  while (arena.children.length) arena.remove(arena.children[0]); obstacles.length = 0;
  const hue = (level * 37) % 360;
  const floorC = new THREE.Color().setHSL(hue / 360, .45, .35);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA * 2 + 4, ARENA * 2 + 4), mat(floorC));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; arena.add(floor);
  const grid = new THREE.GridHelper(ARENA * 2, ARENA, 0xffffff, 0xffffff); grid.material.opacity = .08; grid.material.transparent = true; grid.position.y = .01; arena.add(grid);
  const wc = new THREE.Color().setHSL(hue / 360, .4, .55);
  for (const [x, z, w, d] of [[0, -ARENA - 1, ARENA * 2 + 4, 2], [0, ARENA + 1, ARENA * 2 + 4, 2], [-ARENA - 1, 0, 2, ARENA * 2], [ARENA + 1, 0, 2, ARENA * 2]]) {
    const m = box(w, 2.5, d, wc); m.position.set(x, 1.25, z); arena.add(m);
  }
  // obstacle crates / pillars, seeded by level
  let seed = level * 9973; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = 6 + Math.min(level, 10);
  for (let i = 0; i < n; i++) {
    const x = (rnd() - .5) * (ARENA * 1.6), z = (rnd() - .5) * (ARENA * 1.6);
    if (Math.hypot(x, z) < 5) continue;
    const s = 1.5 + rnd() * 2, m = box(s, 1.8, s, new THREE.Color().setHSL(((hue + 180) % 360) / 360, .5, .5));
    m.position.set(x, .9, z); arena.add(m); obstacles.push({ x, z, r: s * .62 });
  }
}
function collide(pos, r) {
  pos.x = Math.max(-ARENA + r, Math.min(ARENA - r, pos.x)); pos.z = Math.max(-ARENA + r, Math.min(ARENA - r, pos.z));
  for (const o of obstacles) { const dx = pos.x - o.x, dz = pos.z - o.z, d = Math.hypot(dx, dz), m = o.r + r; if (d < m && d > 0) { pos.x = o.x + dx / d * m; pos.z = o.z + dz / d * m; } }
}

// ---------- Game state ----------
const CLASSES = {
  ranger: { hp: 100, speed: 9, rate: .28, dmg: 14, pspeed: 26, pierce: 0, melee: false },
  knight: { hp: 160, speed: 7.5, rate: .55, dmg: 34, pspeed: 0, pierce: 0, melee: true },
  mage: { hp: 90, speed: 8, rate: .42, dmg: 20, pspeed: 18, pierce: 3, melee: false }
};
const pickups = [];
let user = null, hero = { name: 'Hero', cls: 'ranger', color: '#4aa8ff', hat: 'none', avatar_url: null };
let state = 'menu', level = 1, score = 0, player, enemies = [], bullets = [], parts = [], waveLeft = 0, spawnT = 0, toSpawn = 0, boss = null, lastDash = 0, fireT = 0;
const keys = {}, mouse = { x: 0, y: 0, down: false }, stick = { mx: 0, mz: 0, ax: 0, az: 0, aiming: false };
const MAXLEVEL = 10;

function startLevel(l) {
  level = l; buildArena(l);
  for (const e of enemies) scene.remove(e.mesh); for (const b of bullets) scene.remove(b.mesh);
  enemies = []; bullets = []; for (const k of pickups) scene.remove(k.m); pickups.length = 0; combo = 0; rapidT = 0;
  if (!player) { const c = CLASSES[hero.cls]; player = { mesh: null, pos: new THREE.Vector3(), hp: c.hp, max: c.hp, c }; }
  scene.remove(player.mesh);
  const c = CLASSES[hero.cls]; player.c = c; player.max = c.hp; player.hp = c.hp; player.pos.set(0, 0, 0); player.vel = new THREE.Vector3();
  player.mesh = makeCharacter(hero); scene.add(player.mesh); player.aim = new THREE.Vector3(0, 0, 1);
  toSpawn = 8 + l * 4; waveLeft = toSpawn; spawnT = 1; boss = null;
  if (l % 5 === 0) { spawnBoss(); waveLeft++; }
  banner(`Level ${l}${l % 5 === 0 ? ' – BOSS!' : ''}`); if (l % 5 === 0) sfx('boss');
  $('lvl').textContent = `Level ${l}/${MAXLEVEL}`; $('score').textContent = 'Score ' + score; state = 'play';
}
function spawnEnemy() {
  const a = Math.random() * 6.28, d = ARENA - 2, roll = Math.random();
  let kind = 'grunt'; if (level >= 2 && roll < .2) kind = 'runner'; else if (level >= 3 && roll < .38) kind = 'shooter'; else if (level >= 2 && roll < .5) kind = 'tank';
  const K = {
    grunt: { color: 0xcc3333, hat: 'none', sc: 1, hp: 30, sp: 4, dmg: 8, pts: 10 },
    runner: { color: 0xffd23f, hat: 'cone', sc: .75, hp: 18, sp: 7.5, dmg: 6, pts: 15 },
    shooter: { color: 0x2bd9c9, hat: 'none', sc: 1, hp: 28, sp: 3, dmg: 6, pts: 25 },
    tank: { color: 0x8a2be2, hat: 'horns', sc: 1.4, hp: 85, sp: 2.8, dmg: 16, pts: 35 }
  }[kind];
  const m = makeCharacter({ color: K.color, skin: 0x88bb77, hat: K.hat, cls: kind === 'shooter' ? 'mage' : 'knight' }); m.scale.setScalar(K.sc);
  const e = { mesh: m, kind, pos: new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d), hp: K.hp + level * 6, speed: K.sp + level * .2, dmg: K.dmg, cd: 0, score: K.pts, r: .6 * K.sc, shootT: 1 + Math.random() };
  scene.add(m); enemies.push(e);
}
function spawnBoss() {
  const m = makeCharacter({ color: 0x222233, skin: 0xbb4444, hat: 'crown', cls: 'knight' }); m.scale.setScalar(3);
  const e = { mesh: m, pos: new THREE.Vector3(0, 0, -ARENA + 4), hp: 600 * (level / 5), max: 600 * (level / 5), speed: 3.5, dmg: 22, cd: 0, score: 500, r: 1.8, boss: true, shootT: 2 };
  scene.add(m); enemies.push(e); boss = e;
}
function banner(t) { $('msg').textContent = t; setTimeout(() => { if ($('msg').textContent === t) $('msg').textContent = ''; }, 1800); }
function fx(pos, color, n = 8) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .2), mat(color, { emissive: color }));
    m.position.copy(pos).setY(1); scene.add(m);
    parts.push({ m, v: new THREE.Vector3((Math.random() - .5) * 8, Math.random() * 6, (Math.random() - .5) * 8), t: .6 });
  }
}
function shoot(from, dir, o) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(o.size || .22, 8, 8), mat(o.color, { emissive: o.color }));
  m.position.copy(from).setY(1.2); scene.add(m);
  bullets.push({ mesh: m, vel: dir.clone().multiplyScalar(o.speed), dmg: o.dmg, life: 1.4, hostile: !!o.hostile, pierce: o.pierce || 0, hit: new Set() });
}
function playerAttack() {
  const c = player.c;
  if (c.melee) { // sword spin: damages everything nearby
    fx(player.pos, 0xffffff, 10); player.mesh.userData.weapon.rotation.y += 3;
    for (const e of enemies) if (e.pos.distanceTo(player.pos) < 3.2 + e.r) hurt(e, c.dmg);
  } else shoot(player.pos, player.aim, { speed: c.pspeed, dmg: c.dmg, color: hero.cls === 'mage' ? 0x66ffff : 0xffee88, pierce: c.pierce });
}
function dropPickup(pos) {
  const r = Math.random(); if (r > .22) return;
  const type = r < .13 ? 'heal' : 'rapid', col = type === 'heal' ? 0x44ff77 : 0xffaa22;
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(.45), mat(col, { emissive: col, emissiveIntensity: .8 }));
  m.position.set(pos.x, 1, pos.z); scene.add(m); pickups.push({ m, type, t: 12 });
}
let rapidT = 0, combo = 0, comboT = 0;
function hurt(e, d) {
  sfx('hit'); shake = Math.max(shake, e.boss ? .15 : .05);
  e.hp -= d; fx(e.pos, e.boss ? 0xffaa00 : 0xff5555, 4);
  if (e.hp <= 0) {
    scene.remove(e.mesh); enemies.splice(enemies.indexOf(e), 1); waveLeft--; sfx('kill'); dropPickup(e.pos); combo++; comboT = 2.5; score += e.score * (1 + Math.min(combo, 10) * .1) | 0; fx(e.pos, 0xffcc33, 14);
    $('score').textContent = 'Score ' + score + (combo > 1 ? '  🔥x' + combo : ''); if (e.boss) boss = null;
    if (waveLeft <= 0) endLevel();
  }
}
function endLevel() {
  state = 'between';
  if (level >= MAXLEVEL) { banner('🏆 YOU WIN!'); return finish(true); }
  banner('Level complete!'); sfx('win'); player.hp = Math.min(player.max, player.hp + player.max * .4);
  setTimeout(() => startLevel(level + 1), 2200);
}
async function finish(win) {
  state = 'over'; if (!win) banner('💀 Defeated');
  if (user && S.online) { try { await S.submitScore(user, hero.name, level, score); } catch (e) { console.warn(e); } }
  else { const l = JSON.parse(localStorage.getItem('ab_scores') || '[]'); l.push({ name: hero.name, level, score }); l.sort((a, b) => b.score - a.score); localStorage.setItem('ab_scores', JSON.stringify(l.slice(0, 10))); }
  setTimeout(() => { $('menu').classList.remove('hidden'); $('hud').classList.add('hidden'); $('stickL').classList.add('hidden'); $('stickR').classList.add('hidden'); $('msg').textContent = ''; state = 'menu'; for (const e of enemies) scene.remove(e.mesh); enemies = []; for (const b of bullets) scene.remove(b.mesh); bullets = []; for (const k of pickups) scene.remove(k.m); pickups.length = 0; if (player && player.mesh) scene.remove(player.mesh); buildArena(3); showMenuHero(); refreshBoard(); }, 2500);
}

// ---------- Update loop ----------
const clock = new THREE.Clock(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp = new THREE.Vector3();
function update(dt) {
  if (state !== 'play') return;
  const p = player; let mx = 0, mz = 0;
  if (keys.w || keys.arrowup) mz--; if (keys.s || keys.arrowdown) mz++; if (keys.a || keys.arrowleft) mx--; if (keys.d || keys.arrowright) mx++;
  mx += stick.mx; mz += stick.mz;
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const now = performance.now() / 1000;
  if (keys[' '] && now - lastDash > 1.2) { lastDash = now; p.dash = .15; if (!ml) { mx = p.aim.x; mz = p.aim.z; } p.dashV = new THREE.Vector3(mx, 0, mz).normalize().multiplyScalar(30); }
  if (p.dash > 0) { p.dash -= dt; p.pos.addScaledVector(p.dashV, dt); } else p.pos.x += mx * p.c.speed * dt, p.pos.z += mz * p.c.speed * dt;
  collide(p.pos, .5);
  // aim
  if (stick.aiming) p.aim.set(stick.ax, 0, stick.az).normalize();
  else { ray.setFromCamera(new THREE.Vector2(mouse.x, mouse.y), cam); if (ray.ray.intersectPlane(plane, tmp)) { p.aim.set(tmp.x - p.pos.x, 0, tmp.z - p.pos.z); if (p.aim.lengthSq() > .01) p.aim.normalize(); } }
  aimAt(p.mesh, p.aim.x, p.aim.z); p.mesh.position.copy(p.pos);
  p.mesh.userData.legs.forEach((l, i) => l.rotation.x = Math.sin(now * 14 + i * 3.14) * (ml ? .7 : 0));
  fireT -= dt * (rapidT > 0 ? 2 : 1); rapidT -= dt; comboT -= dt; if (comboT <= 0) combo = 0; if ((mouse.down || stick.aiming) && fireT <= 0) { fireT = p.c.rate; playerAttack(); sfx('shoot'); }
  // spawning
  spawnT -= dt; if (toSpawn > 0 && spawnT <= 0) { spawnEnemy(); toSpawn--; spawnT = Math.max(.35, 1.4 - level * .1); }
  // enemies
  for (const e of enemies) {
    tmp.subVectors(p.pos, e.pos); tmp.y = 0; const d = tmp.length(); tmp.normalize();
    if (e.kind === 'shooter') { if (d > 11) e.pos.addScaledVector(tmp, e.speed * dt); else if (d < 7) e.pos.addScaledVector(tmp, -e.speed * dt); e.shootT -= dt; if (e.shootT <= 0) { e.shootT = 2 - Math.min(level * .08, .8); shoot(e.pos, tmp, { speed: 13, dmg: e.dmg, color: 0x33ffee, size: .28, hostile: true }); } }
    else if (!e.boss || d > 6) e.pos.addScaledVector(tmp, e.speed * dt);
    for (const o of enemies) if (o !== e) { const dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z, dd = Math.hypot(dx, dz), m = e.r + o.r; if (dd < m && dd > 0) { e.pos.x += dx / dd * (m - dd) * .5; e.pos.z += dz / dd * (m - dd) * .5; } }
    collide(e.pos, e.r); e.mesh.position.copy(e.pos); aimAt(e.mesh, tmp.x, tmp.z);
    e.mesh.userData.legs.forEach((l, i) => l.rotation.x = Math.sin(now * 10 + i * 3.14) * .6);
    e.cd -= dt; if (d < e.r + .8 && e.cd <= 0) { e.cd = .8; damagePlayer(e.dmg); }
    if (e.boss) { e.shootT -= dt; if (e.shootT <= 0) { e.shootT = 1.6; for (let i = -3; i <= 3; i++) { const a = Math.atan2(tmp.x, tmp.z) + i * .25; shoot(e.pos, new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), { speed: 11, dmg: 10, color: 0xff3366, size: .35, hostile: true }); } } }
  }
  for (let i = pickups.length - 1; i >= 0; i--) {
    const k = pickups[i]; k.t -= dt; k.m.rotation.y += dt * 3; k.m.position.y = 1 + Math.sin(now * 4) * .2;
    if (Math.hypot(k.m.position.x - p.pos.x, k.m.position.z - p.pos.z) < 1.2) { sfx('pick'); if (k.type === 'heal') p.hp = Math.min(p.max, p.hp + p.max * .3); else rapidT = 8; banner(k.type === 'heal' ? '❤️ +Health' : '⚡ Rapid fire!'); fx(k.m.position, 0xffffff, 8); k.t = 0; }
    if (k.t <= 0) { scene.remove(k.m); pickups.splice(i, 1); }
  }
  // bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i]; b.mesh.position.addScaledVector(b.vel, dt); b.life -= dt; let dead = b.life <= 0;
    const bp = b.mesh.position;
    if (Math.abs(bp.x) > ARENA || Math.abs(bp.z) > ARENA) dead = true;
    for (const o of obstacles) if (Math.hypot(bp.x - o.x, bp.z - o.z) < o.r) dead = true;
    if (b.hostile) { if (Math.hypot(bp.x - p.pos.x, bp.z - p.pos.z) < .8) { damagePlayer(b.dmg); dead = true; } }
    else for (const e of enemies) if (!b.hit.has(e) && Math.hypot(bp.x - e.pos.x, bp.z - e.pos.z) < e.r + .3) { b.hit.add(e); hurt(e, b.dmg); if (b.pierce-- <= 0) { dead = true; break; } }
    if (dead) { scene.remove(b.mesh); bullets.splice(i, 1); }
  }
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t -= dt; q.v.y -= 20 * dt; q.m.position.addScaledVector(q.v, dt); q.m.scale.setScalar(Math.max(q.t, 0) * 1.6); if (q.t <= 0) { scene.remove(q.m); parts.splice(i, 1); } }
  $('hp').style.width = Math.max(0, p.hp / p.max * 100) + '%';
}
function damagePlayer(d) {
  if (player.dash > 0 || state !== 'play') return;
  player.hp -= d; fx(player.pos, 0xff3333, 5); sfx('hurt'); shake = .3; document.body.animate([{boxShadow:'inset 0 0 120px #f00'},{boxShadow:'inset 0 0 0 #f00'}],300);
  if (player.hp <= 0) { fx(player.pos, 0xffffff, 20); finish(false); }
}
function loop() {
  const dt = Math.min(clock.getDelta(), .05); update(dt);
  const tgt = player && player.mesh ? player.pos : new THREE.Vector3();
  cam.position.lerp(tgt.clone().add(CAM_OFF), 1 - Math.pow(.001, dt)); cam.lookAt(cam.position.x - CAM_OFF.x, 0, cam.position.z - CAM_OFF.z + 1);
  if (shake > 0) { cam.position.x += (Math.random() - .5) * shake * 3; cam.position.z += (Math.random() - .5) * shake * 3; shake -= dt * 1.2; }
  if (state === 'menu') { const t = performance.now() / 4000; cam.position.set(Math.sin(t) * 16, 9, Math.cos(t) * 16); cam.lookAt(0, 1.5, 0); if (menuHero) menuHero.rotation.y += dt; }
  renderer.render(scene, cam); requestAnimationFrame(loop);
}

// ---------- Input ----------
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (e.key === ' ') e.preventDefault(); });
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
canvas.addEventListener('mousemove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = -(e.clientY / innerHeight) * 2 + 1; });
canvas.addEventListener('mousedown', () => mouse.down = true); addEventListener('mouseup', () => mouse.down = false);
function setupStick(el, onMove, onEnd) {
  const knob = el.querySelector('i'); let id = null;
  const set = t => { const r = el.getBoundingClientRect(), dx = t.clientX - (r.left + 65), dy = t.clientY - (r.top + 65), d = Math.min(Math.hypot(dx, dy), 50), a = Math.atan2(dy, dx);
    const x = Math.cos(a) * d, y = Math.sin(a) * d; knob.style.transform = `translate(${x}px,${y}px)`; onMove(x / 50, y / 50); };
  el.addEventListener('touchstart', e => { id = e.changedTouches[0].identifier; set(e.changedTouches[0]); e.preventDefault(); }, { passive: false });
  el.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === id) set(t); e.preventDefault(); }, { passive: false });
  el.addEventListener('touchend', () => { knob.style.transform = ''; onEnd(); });
}
setupStick($('stickL'), (x, y) => { stick.mx = x; stick.mz = y; }, () => { stick.mx = stick.mz = 0; });
setupStick($('stickR'), (x, y) => { if (Math.hypot(x, y) > .2) { stick.aiming = true; const a = new THREE.Vector3(x, 0, y); stick.ax = a.x; stick.az = a.z; } }, () => stick.aiming = false);

// ---------- Menu showcase hero ----------
let menuHero = null;
function showMenuHero() { if (state !== 'menu') return; if (menuHero) scene.remove(menuHero); menuHero = makeCharacter(hero); menuHero.scale.setScalar(1.6); scene.add(menuHero); }
buildArena(3); showMenuHero();
// ---------- Menu / Supabase ----------
function readHero() { setTimeout(showMenuHero, 0); hero = { ...hero, name: $('cname').value.trim() || 'Hero', cls: $('ccls').value, color: $('ccolor').value, hat: $('chat').value }; }
function applyHero(c) { hero = { ...hero, ...c }; $('cname').value = c.name; $('ccls').value = c.cls; $('ccolor').value = c.color; $('chat').value = c.hat; }
async function refreshBoard() {
  let rows; if (S.online) { try { rows = await S.topScores(); } catch { rows = []; } } else rows = JSON.parse(localStorage.getItem('ab_scores') || '[]');
  $('board').innerHTML = rows.map(r => `<li>${r.name.replace(/</g, '&lt;')} – ${r.score} (Lv ${r.level})</li>`).join('') || '<li>No scores yet</li>';
}
async function afterAuth(u) {
  user = u; $('signin').classList.toggle('hidden', !!u); $('signup').classList.toggle('hidden', !!u); $('signout').classList.toggle('hidden', !u);
  $('email').classList.toggle('hidden', !!u); $('pw').classList.toggle('hidden', !!u);
  $('authmsg').textContent = u ? 'Signed in as ' + u.email : '';
  if (u) { const c = await S.loadCharacter(u); if (c) applyHero(c); }
}
if (!S.online) { $('auth').innerHTML = '<div style="opacity:.8;font-size:.85rem">Offline mode: progress saved on this device. (Supabase not configured.)</div>'; }
else { S.getUser().then(afterAuth); }
const authDo = fn => async () => { const { error } = await fn($('email').value, $('pw').value); $('authmsg').textContent = error ? error.message : 'OK'; if (!error) afterAuth(await S.getUser()); };
if (S.online) { $('signin').onclick = authDo(S.signIn); $('signup').onclick = authDo((e, p) => S.signUp(e, p)); $('signout').onclick = async () => { await S.signOut(); afterAuth(null); }; }
$('cfile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  if (user && S.online) { try { hero.avatar_url = await S.uploadAvatar(user, f); $('status').textContent = 'Avatar uploaded to cloud ✔'; } catch (er) { $('status').textContent = er.message; } }
  else { hero.avatar_url = URL.createObjectURL(f); $('status').textContent = 'Avatar loaded locally (sign in to save to cloud).'; }
};
$('save').onclick = async () => {
  readHero(); localStorage.setItem('ab_hero', JSON.stringify({ ...hero, avatar_url: hero.avatar_url?.startsWith('blob:') ? null : hero.avatar_url }));
  if (user && S.online) { const { error } = await S.saveCharacter(user, hero); $('status').textContent = error ? error.message : 'Saved to cloud ✔'; } else $('status').textContent = 'Saved on this device ✔';
};
$('play').onclick = () => {
  readHero(); if (menuHero) { scene.remove(menuHero); menuHero = null; } $('menu').classList.add('hidden'); $('hud').classList.remove('hidden');
  if ('ontouchstart' in window) { $('stickL').classList.remove('hidden'); $('stickR').classList.remove('hidden'); }
  score = 0; startLevel(1);
};
try { const h = JSON.parse(localStorage.getItem('ab_hero')); if (h) applyHero(h); } catch { }
for (const id of ['cname', 'ccls', 'ccolor', 'chat']) $(id).addEventListener('input', () => { readHero(); });
showMenuHero(); refreshBoard(); loop();

'use strict';
// ================= EMPAT BOS =================
// Tiap bos punya badan sendiri (lembar r-b-*.webp). Ukuran dalam satuan lokal robot, kaki di y = 0.
// hip: tinggi pinggul, sh: pinggul ke bahu, sx: letak bahu, hx: letak pinggul (depan, belakang), neck: leher dari bahu,
// top: tinggi total untuk bar HP, wk: pembesaran senjata, thick: tebal kaki, reach: jarak ekstra saat serangan jarak dekat, pod: letak peluncur dari bahu, glow: [x, y dari bahu, jari-jari, warna].
// gear: gambar pengganti tiap senjata; mz = moncong atau ujung dari pegangan, k = pembesaran. far: letak bahu jauh dari bahu dekat. hold: letak tangan kedua pada senjata.
const BOSS = {
  tyrant: { boss: 'tyrant', hip: 57.6, sh: 40.9, sx: 0, hx: [3, -3], thigh: 26, shin: 25.6, foot: 8.1, upper: 24.7, fore: 34.4, neck: [26, -4], top: 126, pod: [4, -36], far: [8, 11], thick: 1.28, reach: 20,
    eye: [19.7, -10.9, 9, '#ff3a1a'], glow: [[18, 15, 26, '#ff7a1a'], [16, 28, 14, '#ffb02a']],
    gear: { hornet: { n: 'tyrantGun', mz: [66, -8], k: 1.2 }, pile: { n: 'tyrantSpike', mz: [72, 0], k: 1.15 }, harpoon: { n: 'tyrantRack', k: 1.1 } } },
  quad: { boss: 'cerberus', hip: 52.3, sh: 43, sx: 16, hx: [12, 3], thigh: 19, shin: 33.6, foot: 0, upper: 20.7, fore: 33, neck: [17, -10], top: 118, pod: [-36, 8], reach: 44,
    eye: [17.7, -10.8, 9, '#ff8a1a'], glow: [[14, 7, 12, '#ff9a2a']],
    gear: { tempest: { n: 'cerberusGun', mz: [68, -9], k: 1.2 }, blade: { n: 'cerberusBlade', mz: [98, 0] }, hydra: { n: 'cerberusRack', k: 1.15 } } },
  specter: { boss: 'specter', hip: 71.5, sh: 31, sx: -4, hx: [2, -2], thigh: 28.5, shin: 36, foot: 12, upper: 23.2, fore: 30.5, neck: [12.5, -9], top: 132, pod: [-12, -24], reach: 12,
    eye: [8.1, -14.4, 10, '#c060ff'], glow: [[18, 5, 20, '#b04aff']], hold: [28, -5.6],
    gear: { railspike: { n: 'specterGun', mz: [81.5, -10.4], k: 1.12 }, quake: { n: 'specterMortar', k: 1.1 } } },
  leviathan: { boss: 'leviathan', hip: 56.8, sh: 38.5, sx: -2, hx: [3, -3], thigh: 23.2, shin: 26.7, foot: 8.9, upper: 20.9, fore: 28.7, neck: [17, -7], top: 136, pod: [-12, -33], reach: 28,
    eye: [33.9, -18.1, 9, '#3affe8'], glow: [[25, 13, 15, '#3affe8'], [9, 12, 12, '#3affe8']],
    gear: { tempest: { n: 'leviathanGun', mz: [66, -10.7], k: 1.2 }, hammer: { n: 'leviathanAnchor', mz: [84, 0], k: 1.1 }, hydra: { n: 'leviathanRack', k: 1.1 } } },
};
for (const k in BOSS) {
  const b = BOSS[k];
  Object.assign(b, { scale: 1.1, wk: 1.4, thick: b.thick || 1, tw: 40, head: 1, pad: 1, armW: 12, legs: 'boss', th: b.top - 16 - b.hip });
}
function bossBuild(u) { return hasArt() && u.boss && u.design ? BOSS[u.design.bossStyle] : null; }

function _bossGlow(R, x, y, r, col, k) {
  const c = R.c, g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, U.rgba(col, 0.75 * k)); g.addColorStop(0.35, U.rgba(col, 0.3 * k)); g.addColorStop(1, U.rgba(col, 0));
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
// kaki dua ruas bertelapak (Tyrant, Specter, Leviathan)
function _bossLeg(R, sw, back) {
  const B = R.B, n = B.boss, v = _variant(R, 'legs', back), lift = Math.max(0, sw) * 6, hx = B.hx[back ? 1 : 0], hy = R.g.hipY;
  const ax = hx + (back ? 6 : -4) + sw * 9, ay = -B.foot - lift - (back ? 2 : 0), k = _ik(-hx, hy, -ax, ay, B.thigh, B.shin); // dicerminkan supaya lutut ke depan
  _put(R, n + 'Foot', v, -k.hx, k.hy, lift * 0.03, (B.thick + 1) / 2);
  _bone(R, n + 'Shin', v, -k.ex, k.ey, -k.hx, k.hy, null, B.thick);
  _bone(R, n + 'Thigh', v, hx, hy, -k.ex, k.ey, null, B.thick);
}
// kaki serigala Cerberus: paha lalu cakar yang menapak
function _wolfLeg(R, hind, dx, sw, back) {
  const B = R.B, v = _variant(R, 'legs', back), a = hind ? 'B' : 'F', hx = B.hx[0] + (hind ? -47.3 : 0) + dx, hy = R.g.hipY - (hind ? 1 : 0) - (back ? 2 : 0), r = -sw * 0.2, lift = Math.max(0, sw);
  const [vx, vy] = hind ? [14.1, 16.8] : [-3.8, 18.7], co = Math.cos(r), si = Math.sin(r), kx = hx + vx * co - vy * si, ky = hy + vx * si + vy * co - lift * 3 - (R.P.legs <= 0 ? 6 : 0); // kaki rusak: badan turun, cakar tetap di tanah
  _put(R, 'cerberusPaw' + a, v, kx, ky, r * 0.4 + lift * 0.18);
  _put(R, 'cerberusLeg' + a, v, hx, hy, r);
}
function _bossArm(R, side) {
  if (R.P[side] <= 0) { _arm(R, side); return; }
  const a = R.g[side], B = R.B, n = B.boss, back = side === 'larm', v = _variant(R, side, back), id = back ? R.u.l : R.u.r;
  const w = WEAPONS[id] || WEAPONS.none, G = B.gear[id], over = !G && (w.type === 'SHIELD' || MELEE_KIND[id] === 'thrust');
  const gun = () => { if (G) _put(R, G.n, back ? 'back' : 'base', a.hx, a.hy, a.wa, G.k); else if (ATLAS[id]) _put(R, id, back ? 'back' : 'base', a.hx, a.hy, a.wa, B.wk); };
  _bone(R, n + 'Upper', v, a.sx, a.sy, a.ex, a.ey);
  if (!over) gun();
  _bone(R, n + 'Fore', v, a.ex, a.ey, a.hx, a.hy);
  if (over) gun();
  _put(R, n + 'Pad', v, a.sx, a.sy);
}

function drawBossArt(R) {
  const { c, u, g, B, A, P } = R, n = B.boss, walk = A.walk || 0, { sx, sy } = g.rarm, t = R.t, hy = g.hipY;
  const body = _variant(R, 'body', false), bodyB = _variant(R, 'body', true), wolf = n === 'cerberus';
  const swS = A.swing && MELEE_KIND[A.swing.side === 'rarm' ? u.r : u.l] ? A.swing.side : null, alive = P.body > 0, lit = alive && body === 'base';
  // aura berdenyut di belakang badan
  if (alive) _bossGlow(R, sx, sy + 12, 78, B.glow[0][3], 0.42 + 0.1 * Math.sin(t * 3));
  if (n === 'specter') _put(R, 'specterWing', bodyB, sx + 6, sy - 6, 0.34 + Math.sin(t * 1.3 + 0.6) * 0.05, 0.92);
  if (n === 'leviathan') _put(R, 'leviathanTail', bodyB, -4, hy - 8, Math.sin(t * 1.2) * 0.06, 0.95);
  if (wolf) _put(R, 'cerberusTail', body, B.hx[0] - 58, hy - 11, 0.35 + Math.sin(t * 1.7) * 0.12);
  if (swS !== 'larm') _bossArm(R, 'larm');
  if (wolf) { _wolfLeg(R, true, 9, -walk, true); _wolfLeg(R, false, 11, walk, true); } else _bossLeg(R, -walk, true);
  if (n === 'specter') _put(R, 'specterWing', body, sx - 3, sy - 3, Math.sin(t * 1.3) * 0.05);
  if (alive && B.gear[u.sh]) _put(R, B.gear[u.sh].n, body, g.pod.x, g.pod.y, -0.16, B.gear[u.sh].k);
  else if (ATLAS[u.sh] && alive) _put(R, u.sh, bodyB, g.pod.x, g.pod.y, -0.16, 1.12);
  if (wolf) {
    _put(R, 'cerberusBody', body, B.hx[0], hy);
    _wolfLeg(R, true, 0, walk, false); _wolfLeg(R, false, 0, -walk, false);
  }
  if (n === 'specter') _put(R, 'specterHip', body, B.hx[0] - 1, hy);
  _put(R, n + 'Torso', body, sx, sy);
  if (!wolf) _bossLeg(R, walk, false);
  if (P.body / u.max.body < 0.5 && body === 'base') {
    c.fillStyle = 'rgba(14,12,20,0.55)'; c.beginPath(); c.arc(sx + 4, sy + 17, 6, 0, 7); c.fill();
    if (P.body / u.max.body < 0.25) { c.beginPath(); c.arc(sx - 9, sy + 9, 5, 0, 7); c.fill(); }
  }
  if (lit) for (const [x, y, r, col] of B.glow) _bossGlow(R, sx + x, sy + y, r, col, 0.6 + 0.25 * Math.sin(t * 5 + x) + 0.1 * Math.sin(t * 17));
  const head = () => {
    const nx = sx + B.neck[0], ny = sy + B.neck[1];
    _put(R, n + 'Head', body, nx, ny, Math.sin(t * 0.9) * 0.04);
    if (lit) _bossGlow(R, nx + B.eye[0], ny + B.eye[1], B.eye[2], B.eye[3], 0.8 + 0.2 * Math.sin(t * 4));
  };
  head(); _bossArm(R, 'rarm'); if (swS === 'larm') _bossArm(R, 'larm');
  _swingFX(R);
}

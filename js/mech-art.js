'use strict';
// ================= ROBOT BERGAMBAR =================
// Bagian tubuh, kepala, dan senjata berupa gambar (letaknya di mech-atlas.js).
// Sendi, ayunan, dan bidikan tetap dihitung mechGeom(). Di ukuran peta dipakai lembar kecil bergaris tebal.
const ART = {
  ready: false, big: [], small: new Image(), tiles: new Map(),
  tint: { back: 'rgba(14,20,34,0.36)', flash: 'rgba(255,255,255,0.85)', dead: 'rgba(16,18,24,0.72)' },
  key: '#ece8dc#2f62d0#d83a30#ffcf33', // warna asli lembar: utama, kedua, aksen, visor
  swap: new Set(['aegis', 'buckler', 'bulwark', 'sparrow', 'harpoon', 'hydra', 'knuckle']), // perlengkapan yang ikut warna pilot
};
ART.small.onload = () => { ART.ready = true; };
ART.small.src = 'img/r-kecil.webp';
// Vanguard dan Bastion memakai ukuran sendi sesuai gambarnya; rangka lain memakai BUILDS biasa.
BUILDS.vanguardArt = { ...BUILDS.vanguard, art: true, thigh: 15, shin: 18.5, upper: 14, fore: 22, th: 30, head: 0.85 };
BUILDS.bastionArt = { ...BUILDS.vanguardArt, scale: 1.08 };

function hasArt() { return ART.ready; }
function _sheet(i) {
  let m = ART.big[i];
  if (!m) { m = ART.big[i] = new Image(); m.src = `img/r-${ATLAS_SHEETS[i]}.webp`; }
  return m.complete && m.naturalWidth ? m : null;
}
// muat lembar besar yang akan dipakai unit ini (hangar, duel) sebelum dibutuhkan
function artPreload(u) {
  for (const n of [u.frameId + '_torso', 'h_' + (u.design.head || 'visor'), 'pad_slim', u.r, u.l, u.sh]) if (ATLAS[n]) _sheet(ATLAS[n].s);
  if (bossBuild(u)) _sheet(ATLAS[bossBuild(u).boss + 'Torso'].s);
}

// ---------- warna ----------
function _look(C) {
  if (!C.look) {
    const id = C.base + C.sec + C.accent + C.visor, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
    C.look = { id, swap: id !== ART.key, m: rgb(C.base), s: rgb(C.sec), a: rgb(C.accent), v: rgb(C.visor) };
  }
  return C.look;
}
// ganti putih/biru/merah/kuning lembar dengan warna pilot, terang-gelapnya dipertahankan
function _swap(c, w, h, K) {
  let im;
  try { im = c.getImageData(0, 0, w, h); } catch (e) { return; } // dibuka langsung dari berkas: warna asli saja
  const d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2], L = r * 0.3 + g * 0.59 + b * 0.11;
    let t, ref, k = 1;
    if (b - r > 45 && b - g > 28) { t = K.s; ref = 88; k = Math.min(1, (b - r - 45) / 30); }
    else if (r - g > 70 && r - b > 60) { t = K.a; ref = 100; k = Math.min(1, (r - g - 70) / 30); }
    else if (r - b > 80 && g - b > 45) { t = K.v; ref = 195; }
    else if (L > 105 && Math.max(r, g, b) - Math.min(r, g, b) < 42) { t = K.m; ref = 232; k = Math.min(1, (L - 105) / 30); }
    else continue;
    const f = Math.min(1, L / ref), hi = L > ref ? (L - ref) / (255 - ref) * 0.55 : 0;
    for (let j = 0; j < 3; j++) { const o = t[j] * f; d[i + j] += (o + (255 - o) * hi - d[i + j]) * k; }
  }
  c.putImageData(im, 0, 0);
}
// angka pilot atau lambang musuh di pelindung bahu
function _padMark(R, c, w, h) {
  const D = R.D;
  c.save(); c.translate(w * 0.53, h * 0.54); if (R.face < 0) c.scale(-1, 1);
  const [r, g, b] = R.K.a, ink = r * 0.3 + g * 0.59 + b * 0.11 > 165 ? '#12224f' : '#fff';
  if (D.num) {
    c.fillStyle = ink; c.font = `700 ${h * 0.46}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('0' + D.num, 0, 0);
  } else _mark({ c, D, C: { accent: ink }, F: {}, det: true, face: 1 }, 'pad', 0, 0, h * 0.24);
  c.restore();
}
// satu bagian dalam satu warna dan satu keadaan (base/back/flash/dead), dibuat sekali
function _tile(R, n, v, big) {
  const pad = n.includes('pad'), swap = R.K.swap && (n.includes('_') || ART.swap.has(n));
  const key = (swap ? R.K.id : '') + n + v + (big ? 1 : 0) + (pad ? R.face + R.D.mark + R.D.num : '');
  let t = ART.tiles.get(key);
  if (t) return t;
  const A = ATLAS[n], [x, y, w, h] = big ? A.r : A.k, img = big || ART.small;
  if (v === 'base' && !swap && !pad) t = { img, x, y, w, h };
  else {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = w; cv.height = h; c.drawImage(img, x, y, w, h, 0, 0, w, h);
    if (swap) _swap(c, w, h, R.K);
    if (pad) _padMark(R, c, w, h);
    if (v !== 'base') { c.globalCompositeOperation = 'source-atop'; c.fillStyle = ART.tint[v]; c.fillRect(0, 0, w, h); }
    t = { img: cv, x: 0, y: 0, w, h };
  }
  ART.tiles.set(key, t);
  return t;
}

// ---------- penempatan ----------
function _blit(R, n, v) {
  const A = ATLAS[n], t = _tile(R, n, v, R.big ? _sheet(A.s) : null);
  R.c.drawImage(t.img, t.x, t.y, t.w, t.h, -A.p[0][0] / A.q, -A.p[0][1] / A.q, A.r[2] / A.q, A.r[3] / A.q);
}
// tempelkan titik sendi pertama sebuah bagian pada (x, y)
function _put(R, n, v, x, y, rot = 0, k = 1) {
  const c = R.c;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (k !== 1) c.scale(k, k);
  _blit(R, n, v);
  c.restore();
}
// bagian dua sendi: diputar dan diulur agar pas dari (x0, y0) ke (x1, y1). vec: arah sendi kedua pada gambar, thick: tebal
function _bone(R, n, v, x0, y0, x1, y1, vec, thick = 1) {
  const c = R.c, A = ATLAS[n], q = A.p[1], [a, b] = vec || [(q[0] - A.p[0][0]) / A.q, (q[1] - A.p[0][1]) / A.q];
  c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); c.scale(Math.hypot(x1 - x0, y1 - y0) / Math.hypot(a, b), thick);
  c.rotate(-Math.atan2(b, a));
  _blit(R, n, v);
  c.restore();
}
function _variant(R, part, back) { return R.F[part] > 0 ? 'flash' : part === 'legs' && R.P.legs <= 0 ? 'dead' : back ? 'back' : 'base'; }

// ---------- kaki ----------
function _artLeg(R, sw, back) {
  const B = R.B, f = R.u.frameId + '_', v = _variant(R, 'legs', back), lift = Math.max(0, sw) * 5, hy = R.g.hipY;
  if (B.art) {
    const hx = back ? 1 : 3.5, ax = back ? 7 : 2, ay = -6.8 - lift - (back ? 1.6 : 0);
    const k = _ik(-hx, hy, -(ax + sw * 7), ay, 15.9, 18.7); // dicerminkan supaya lutut menekuk ke depan
    _bone(R, f + 'shin', v, -k.ex, k.ey, -k.hx, k.hy);
    _put(R, f + 'foot', v, -k.hx, k.hy, lift * 0.03, 0.9);
    _bone(R, f + 'thigh', v, hx, hy, -k.ex, k.ey);
    return;
  }
  const hx = B.tw * (back ? -0.16 : 0.14);
  if (B.legs === 'digi') {
    const kx = hx + 9 + sw * 3, ky = hy + B.thigh * 0.8 - lift * 0.3, jx = hx - 5 + sw * 5, jy = -B.shin * 0.55 - lift, ax = hx + 1 + sw * 7, ay = -5 - lift;
    _put(R, f + 'foot', v, ax, ay, lift * 0.04);
    _bone(R, f + 'jamb', v, jx, jy, ax, ay, [6, B.shin * 0.55 - 5]);
    _bone(R, f + 'thigh', v, hx, hy, kx, ky, [9, B.thigh * 0.8]);
    _bone(R, f + 'shin', v, kx, ky, jx, jy, [-14, B.shin * 0.45 + 6 + B.thigh * 0.2]);
  } else {
    const kx = hx + 6 + sw * 4, ky = hy + B.thigh - lift * 0.4, ax = hx + sw * 7 - 1, ay = -7 - lift;
    _put(R, f + 'foot', v, ax, ay, lift * 0.03);
    _bone(R, f + 'thigh', v, hx, hy, kx, ky, [6, B.thigh]);
    _bone(R, f + 'shin', v, kx, ky, ax, ay, [-7, B.shin - 1]);
  }
}
// ---------- lengan ----------
function _artArm(R, side) {
  if (R.P[side] <= 0) { _arm(R, side); return; }
  const a = R.g[side], B = R.B, f = R.u.frameId + '_', back = side === 'larm', v = _variant(R, side, back), id = back ? R.u.l : R.u.r;
  const w = WEAPONS[id] || WEAPONS.none, over = w.type === 'SHIELD' || MELEE_KIND[id] === 'thrust'; // menutupi kepalan
  const gun = () => { if (ATLAS[id]) _put(R, id, back ? 'back' : 'base', a.hx + (id === 'aegis' ? 3 : 0), a.hy, a.wa); };
  _bone(R, f + 'upper', v, a.sx, a.sy, a.ex, a.ey, B.art ? null : [0, B.upper]);
  if (!over) gun();
  _bone(R, f + 'fore', v, a.ex, a.ey, a.hx, a.hy, B.art ? null : [B.fore, 0]);
  if (over) gun();
  if (B.art) _put(R, f + 'pad', v, a.sx, a.sy); else _put(R, 'pad_' + (R.D.pad || 'round'), v, a.sx, a.sy, 0, B.armW * B.pad / 11.76);
}

// ---------- utama ----------
function artView(R) {
  const c = R.c, m = c.getTransform();
  R.big = Math.hypot(m.a, m.b) >= 2.1; // piksel layar per satuan
  R.K = _look(R.u.colors);
  c.imageSmoothingQuality = 'high';
}
function drawMechArt(R) {
  const { c, u, g, B, A, P, D } = R, f = u.frameId + '_', walk = A.walk || 0;
  artView(R);
  const body = _variant(R, 'body', false), bodyB = _variant(R, 'body', true);
  const swS = A.swing && MELEE_KIND[A.swing.side === 'rarm' ? u.r : u.l] ? A.swing.side : null, { sx, sy } = g.rarm;
  if (swS !== 'larm') _artArm(R, 'larm');
  _artLeg(R, -walk, true);
  if (B.art) _put(R, f + 'back', bodyB, sx - 9, sy + 2); else _put(R, f + 'back', bodyB, 0, g.top);
  const bp = (BACKPACKS[u.bp] || BACKPACKS.none).kind;
  if (ATLAS[bp]) _put(R, bp, bodyB, (30 - B.tw) * 0.8, g.top);
  if (ATLAS[u.sh] && P.body > 0) _put(R, u.sh, body, g.pod.x, g.pod.y - (u.sh === 'sparrow' ? 6 : 0));
  if (B.art) _put(R, f + 'pelvis', body, 3, g.hipY);
  _artLeg(R, walk, false);
  if (!B.art) _put(R, f + 'pelvis', body, 0, g.hipY);
  if (B.art) _put(R, f + 'torso', body, sx, sy); else _put(R, f + 'torso', body, 0, g.top);
  if (P.body / u.max.body < 0.5 && body === 'base') {
    c.fillStyle = 'rgba(14,12,20,0.55)';
    c.beginPath(); c.arc(9, sy + 5, 4.5, 0, 7); c.fill();
    if (P.body / u.max.body < 0.25) { c.beginPath(); c.arc(-4, sy + 9, 3.6, 0, 7); c.fill(); }
  }
  const hd = D.head || 'visor', look = A.look || 0;
  const head = () => {
    if (hd === 'crest') _put(R, 'h_crest', body, B.art ? sx + 3.3 : g.head.x + 1, g.top + (B.art ? 1 : g.head.y - g.top - 1), look, B.art ? B.head : 0.85 * B.head);
    else _put(R, 'h_' + hd, body, B.art ? 3 : g.head.x, g.head.y - (B.art ? 4 : 3.5), look, B.art ? 1.02 : B.head);
  };
  // kepala Raka di depan bahu; kepala lain berleher, jadi lehernya tertutup bahu
  if (swS || hd !== 'crest') { head(); _artArm(R, 'rarm'); if (swS === 'larm') _artArm(R, 'larm'); } else { _artArm(R, 'rarm'); head(); }
  _swingFX(R);
}

/* ===== Growing plants (22 Dec) =====
   Trees for savings goals and plants for the focus timer, painted on a small canvas
   in the storybook style. g runs from 0 (a seed) to 1 (fully grown). The same seed
   always gives the same plant, so a tree keeps its shape while it grows. */
const plClamp = (x, a, b) => Math.max(a, Math.min(b, x));
const plStep = (g, from, dur) => { const t = plClamp((g - from) / dur, 0, 1); return t * t * (3 - 2 * t); };
const plMix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const plRgb = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a == null ? 1 : a})`;
function plSeed(str){ let n = 2166136261; for (const c of String(str)) n = Math.imul(n ^ c.charCodeAt(0), 16777619); n >>>= 0;
  return () => { n = (n + 0x6D2B79F5) >>> 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function plGlow(c, x, y, r, col, a){ const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, plRgb(col, a)); g.addColorStop(1, plRgb(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
const BLOSSOMS = [[[255,170,205],[255,226,240]], [[255,214,130],[255,244,205]], [[236,232,255],[255,255,255]], [[255,176,140],[255,226,205]]];

// Everything is drawn in a 100 x 100 box with the ground at y = 86.
function plGround(c, r){
  const m = c.createRadialGradient(50, 82, 4, 50, 98, 44); m.addColorStop(0, "#6f9a3c"); m.addColorStop(.35, "#3f6e30"); m.addColorStop(.75, "#1b3f27"); m.addColorStop(1, "#0a2219");
  c.fillStyle = m; c.beginPath(); c.moveTo(-2, 102); c.bezierCurveTo(4, 88, 30, 84.5, 50, 84.5); c.bezierCurveTo(70, 84.5, 96, 88, 102, 102); c.fill();
  for (let i = 0; i < 150; i++){ const x = r() * 100, top = 84.8 + Math.pow(Math.abs(x - 50) / 50, 2) * 8, y = top + Math.pow(r(), 1.6) * 14, lit = 1 - Math.abs(x - 58) / 60;
    c.strokeStyle = plRgb(plMix([22,58,34], [158,190,82], plClamp(lit * r() * 1.2, 0, 1)), .75); c.lineWidth = .35; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 1.4, y - 1 - r() * 1.6); c.stroke(); }
}
const plTrees = new Map();
function plTreeShape(seed){
  if (plTrees.has(seed)) return plTrees.get(seed);
  const r = plSeed(seed), segs = [], leaves = [];
  const grow = (x, y, ang, len, w, depth, born) => {
    const bend = (r() - .5) * .5, x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len;
    const s = {x, y, cx:x + Math.cos(ang + bend) * len * .55, cy:y + Math.sin(ang + bend) * len * .55, x1, y1, w, w1:w * .66, born, depth}; segs.push(s);
    if (depth >= 2) for (let i = 0; i < (depth >= 4 ? 13 : 7); i++){ const a = r() * 6.28, d = Math.sqrt(r()) * (depth >= 4 ? 8.6 : 6.4), t = .4 + r() * .6;
      leaves.push({x:x + (x1 - x) * t + Math.cos(a) * d, y:y + (y1 - y) * t + Math.sin(a) * d * .8, s:1.25 + r() * 1.15, rot:r() * 3.14, n:r(), born:Math.min(.88, born + .05 + r() * .55), bloom:r()}); }
    if (depth >= 4) return;
    const kids = depth === 0 ? 4 : r() < .45 ? 3 : 2;
    for (let i = 0; i < kids; i++){ const off = (i - (kids - 1) / 2) * (depth === 0 ? .56 : .62) + (r() - .5) * .3;
      const a = ang + off, up = -1.57 + (a + 1.57) * .94;
      const at = depth === 0 ? 1 - (i % 2) * .18 : 1;
      grow(x + (x1 - x) * at, y + (y1 - y) * at, up, len * (depth === 0 ? .62 : .74 + r() * .12), w * (depth === 0 ? .58 : .64), depth + 1, born + .065 + r() * .025); }
  };
  grow(50, 86, -1.57 + (r() - .5) * .12, 25, 7.2, 0, .02);
  const cx = leaves.reduce((s, l) => s + l.x, 0) / leaves.length, cy = leaves.reduce((s, l) => s + l.y, 0) / leaves.length;
  // light comes from the upper right, like the lanterns in the forest pictures
  leaves.forEach(l => { l.t = plClamp(.42 + ((l.x - cx) * .55 - (l.y - cy) * .85) / 46 + (l.n - .5) * .5, 0, 1); });
  leaves.sort((a, b) => a.t - b.t);
  const shape = {segs, leaves, cx, cy, bloom:BLOSSOMS[Math.floor(r() * BLOSSOMS.length)]};
  plTrees.set(seed, shape); return shape;
}
function plLeaf(c, x, y, s, rot, col, a){ c.fillStyle = plRgb(col, a); c.beginPath(); c.ellipse(x, y, s, s * .56, rot, 0, 7); c.fill(); }
function plSprout(c, k){
  // a seed that opens into two leaves
  const hgt = 2 + k * 12, top = 86 - hgt;
  if (k < .5){ c.save(); c.globalAlpha = 1 - k * 2; const a = c.createRadialGradient(51, 82, .5, 50, 84, 5); a.addColorStop(0, "#e8b06a"); a.addColorStop(1, "#6d3d1a"); c.fillStyle = a; c.beginPath(); c.ellipse(50, 84, 3.4, 4.2, .25, 0, 7); c.fill();
    c.fillStyle = "#8a6a3a"; c.beginPath(); c.ellipse(50.6, 80.8, 3.6, 1.9, .25, 0, 7); c.fill(); c.restore(); }
  if (k <= .02) return;
  c.strokeStyle = "#8cc152"; c.lineWidth = 1 + k * .5; c.lineCap = "round"; c.beginPath(); c.moveTo(50, 86); c.quadraticCurveTo(48.6, 86 - hgt * .5, 50, top); c.stroke();
  for (const sd of [-1, 1]){ const L = 2 + k * 7; c.save(); c.translate(50, top); c.rotate(sd * .5 - (sd < 0 ? 0 : 0)); const lg = c.createLinearGradient(0, 0, sd * L, -L * .4); lg.addColorStop(0, "#4f8f3a"); lg.addColorStop(1, sd > 0 ? "#d6ee86" : "#a5d463");
    c.fillStyle = lg; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sd * L * .4, -L * .8, sd * L, -L * .35); c.quadraticCurveTo(sd * L * .6, L * .25, 0, 0); c.fill(); c.restore(); }
}
function plTree(c, g, seed){
  if (g < .1){ plSprout(c, g / .1); return; }
  const {segs, leaves, cx, cy, bloom} = plTreeShape(seed), k = .4 + .6 * Math.pow(g, .8), tuft = 1 - plStep(g, .3, .45);
  c.save(); c.translate(50, 86); c.scale(k, k); c.translate(-50, -86);
  if (g > .35) plGlow(c, cx + 6, cy - 4, 44, [255,222,140], .2 * plStep(g, .35, .5));
  // dark leaves behind the branches give the crown some depth
  for (let i = 0; i < leaves.length; i += 2){ const l = leaves[i], a = plStep(g, l.born, .12); if (a > 0) plLeaf(c, cx + (l.x - cx) * .93, cy + (l.y - cy) * .93 + 1.5, l.s * 1.9 * a, l.rot, plMix([8,42,32], [22,82,48], l.n), .85); }
  c.lineCap = "round";
  for (const s of segs){ const a = plStep(g, s.born, .13); if (a <= 0) continue;
    const ex = s.x + (s.x1 - s.x) * a, ey = s.y + (s.y1 - s.y) * a, mx = s.x + (s.cx - s.x) * a, my = s.y + (s.cy - s.y) * a, w = s.w * (.45 + .55 * plStep(g, s.born, .6));
    if (s.depth === 0){ const b = c.createLinearGradient(50 - w, 0, 50 + w, 0); b.addColorStop(0, "#1d110b"); b.addColorStop(.45, "#5b3a22"); b.addColorStop(.8, "#b07a45"); b.addColorStop(1, "#5e3a20"); c.fillStyle = b;
      c.beginPath(); c.moveTo(s.x - w * 1.25, s.y + 1.4); c.quadraticCurveTo(s.x - w * .5, s.y - 3, ex - w * .42, ey); c.lineTo(ex + w * .42, ey); c.quadraticCurveTo(s.x + w * .5, s.y - 3, s.x + w * 1.3, s.y + 1.4); c.fill();
      c.strokeStyle = "rgba(20,10,5,.4)"; c.lineWidth = .35; for (let i = -2; i <= 2; i++){ c.beginPath(); c.moveTo(s.x + i * w * .26, s.y); c.quadraticCurveTo(s.x + i * w * .14, (s.y + ey) / 2, ex + i * w * .15, ey); c.stroke(); } continue; }
    c.strokeStyle = "#2a190f"; c.lineWidth = w; c.beginPath(); c.moveTo(s.x, s.y); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    c.strokeStyle = "rgba(176,122,70,.75)"; c.lineWidth = w * .35; c.beginPath(); c.moveTo(s.x + w * .2, s.y - w * .1); c.quadraticCurveTo(mx + w * .2, my - w * .1, ex + w * .15, ey - w * .1); c.stroke(); }
  // a young tree carries leaves on the tips of its branches from the very start
  if (tuft > 0) segs.forEach((s, n) => { const a = plStep(g, s.born, .13); if (a <= .1) return; const ex = s.x + (s.x1 - s.x) * a, ey = s.y + (s.y1 - s.y) * a, S = (s.depth < 2 ? 3.6 : 2.5) * tuft * Math.min(1, a * 1.6);
    for (let i = 0; i < 6; i++){ const q = i * 1.05 + n, d = S * (.5 + (i % 3) * .55); plLeaf(c, ex + Math.cos(q) * d, ey - S * .3 + Math.sin(q) * d * .8, S * .95, q * .8, plMix([38,104,54], [206,226,112], plClamp(.35 + Math.cos(q + .8) * .4, 0, 1)), .96); } });
  for (const l of leaves){ const a = plStep(g, l.born, .12); if (a <= 0) continue;
    const col = l.t < .55 ? plMix([18,74,46], [70,142,62], l.t / .55) : plMix([70,142,62], [226,232,122], (l.t - .55) / .45);
    plLeaf(c, l.x, l.y, l.s * 1.35 * a, l.rot, col, .95); }
  const f = plStep(g, .86, .14);
  if (f > 0) for (const l of leaves){ if (l.bloom > .2 || l.t < .3) continue; const s = (.75 + l.n * .55) * f; c.fillStyle = plRgb(l.n > .4 ? bloom[0] : bloom[1]);
    for (let i = 0; i < 5; i++){ c.beginPath(); c.arc(l.x + Math.cos(i * 1.257 + l.rot) * s * .8, l.y + Math.sin(i * 1.257 + l.rot) * s * .8, s * .62, 0, 7); c.fill(); }
    c.fillStyle = "#fff3b8"; c.beginPath(); c.arc(l.x, l.y, s * .4, 0, 7); c.fill(); }
  c.restore();
}
function plFlower(c, g, seed){
  if (g < .1){ plSprout(c, g / .1); return; }
  const r = plSeed(seed), pal = [[[196,60,130],[255,176,214]], [[122,82,214],[214,190,255]], [[226,120,60],[255,214,150]], [[70,120,210],[186,220,255]]][Math.floor(r() * 4)], lean = (r() - .5) * 10;
  const hgt = 12 + 42 * plStep(g, .05, .65), top = 86 - hgt, tx = 50 + lean * plStep(g, .05, .65);
  const at = t => { const u = 1 - t, mx = 50 - lean * .7; return [u*u*50 + 2*u*t*mx + t*t*tx, u*u*86 + 2*u*t*(86 - hgt*.55) + t*t*top]; };
  c.lineCap = "round"; c.strokeStyle = "#1f5130"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(50, 86); c.quadraticCurveTo(50 - lean * .7, 86 - hgt * .55, tx, top); c.stroke();
  c.strokeStyle = "#8fc257"; c.lineWidth = .9; c.beginPath(); c.moveTo(50.6, 86); c.quadraticCurveTo(50.6 - lean * .7, 86 - hgt * .55, tx + .5, top); c.stroke();
  for (let i = 0; i < 5; i++){ const a = plStep(g, .1 + i * .1, .22); if (a <= 0) continue; const [x, y] = at(.1 + i * .15), sd = i % 2 ? 1 : -1, L = (17 - i * 1.8) * a;
    c.save(); c.translate(x, y); c.rotate(sd * (-.32 - i * .05)); const lg = c.createLinearGradient(0, 0, sd * L, 0); lg.addColorStop(0, "#1c5a34"); lg.addColorStop(.6, sd > 0 ? "#6fb04a" : "#3b8445"); lg.addColorStop(1, sd > 0 ? "#c8e27a" : "#6aa84f");
    c.fillStyle = lg; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(sd * L * .3, -L * .38, sd * L * .8, -L * .3, sd * L, 0); c.bezierCurveTo(sd * L * .7, L * .16, sd * L * .3, L * .14, 0, 0); c.fill();
    c.strokeStyle = "rgba(230,255,190,.4)"; c.lineWidth = .35; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sd * L * .5, -L * .08, sd * L * .92, -.2); c.stroke(); c.restore(); }
  const bud = plStep(g, .45, .2), open = plStep(g, .62, .36); if (bud <= 0) return;
  if (open > 0) plGlow(c, tx, top, 26, pal[1], .28 * open);
  for (let layer = 0; layer < 3; layer++){ const n = [11, 9, 7][layer], L = [15, 11.5, 7.8][layer] * (.35 + .65 * open) * bud;
    for (let i = 0; i < n; i++){ const a = i / n * 6.283 + layer * .33 + r() * .12, fan = -1.57 + Math.atan2(Math.sin(a + 1.57), Math.cos(a + 1.57)) * (.16 + .84 * open);
      c.save(); c.translate(tx, top); c.rotate(fan); const lit = plClamp(.5 + Math.cos(fan + .8) * .4, 0, 1), pg = c.createLinearGradient(0, 0, L, 0); pg.addColorStop(0, plRgb(plMix(pal[0], [40,10,50], .35))); pg.addColorStop(.5, plRgb(plMix(pal[0], pal[1], .3 + lit * .3))); pg.addColorStop(1, plRgb(plMix(pal[0], pal[1], .55 + lit * .45)));
      c.fillStyle = pg; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * .3, -L * .3, L * .85, -L * .3, L, 0); c.bezierCurveTo(L * .85, L * .3, L * .3, L * .3, 0, 0); c.fill(); c.strokeStyle = "rgba(60,10,50,.18)"; c.lineWidth = .3; c.stroke(); c.restore(); } }
  if (open > .15){ const R = 3.2 * open, h = c.createRadialGradient(tx + .8, top - .8, .2, tx, top, R); h.addColorStop(0, "#fff6c4"); h.addColorStop(.6, "#ffc94f"); h.addColorStop(1, "#b8741d"); c.fillStyle = h; c.beginPath(); c.arc(tx, top, R, 0, 7); c.fill(); }
}
function plShrooms(c, g, seed){
  const r = plSeed(seed), pal = [[[150,34,30],[255,128,84]], [[176,92,24],[255,206,120]], [[84,66,170],[196,180,255]]][Math.floor(r() * 3)];
  for (const [x, base, size, born] of [[33, 88, .62, .34], [68, 88.5, .5, .5], [50, 87, 1, 0]]){ const k = Math.sqrt(plStep(g, born, born ? 1 - born : .85)) * size; if (k <= .02) continue;
    const H = 40 * k, W = 25 * k * (.5 + .5 * plStep(g, born + .1, .5)), tw = 4.6 * k, ty = base - H, tilt = (x - 50) / 9;
    plGlow(c, x + tilt, ty + 3, 30 * k, pal[1], .3 * g);
    const s = c.createLinearGradient(x - tw, 0, x + tw, 0); s.addColorStop(0, "#8d7355"); s.addColorStop(.6, "#f6e6c6"); s.addColorStop(1, "#cfae80"); c.fillStyle = s;
    c.beginPath(); c.moveTo(x - tw * 1.15, base); c.quadraticCurveTo(x - tw * .6, base - H * .5, x + tilt - tw * .7, ty); c.lineTo(x + tilt + tw * .7, ty); c.quadraticCurveTo(x + tw * .7, base - H * .5, x + tw * 1.2, base); c.fill();
    c.save(); c.translate(x + tilt, ty); c.rotate(tilt * .03);
    const u = c.createRadialGradient(0, 0, 0, 0, 0, W); u.addColorStop(0, "#ffe9bd"); u.addColorStop(1, "#a8713f"); c.fillStyle = u; c.beginPath(); c.ellipse(0, 0, W, W * .2, 0, 0, 7); c.fill();
    c.strokeStyle = "rgba(110,66,30,.45)"; c.lineWidth = .3; for (let i = -7; i <= 7; i++){ c.beginPath(); c.moveTo(i * tw * .08, -W * .02); c.lineTo(i * W * .125, W * .17 * Math.sqrt(1 - Math.pow(i / 8, 2))); c.stroke(); }
    const cap = c.createRadialGradient(W * .35, -W * .55, W * .06, 0, -W * .1, W * 1.15); cap.addColorStop(0, plRgb(plMix(pal[1], [255,250,230], .5))); cap.addColorStop(.35, plRgb(pal[1])); cap.addColorStop(1, plRgb(pal[0])); c.fillStyle = cap;
    c.beginPath(); c.moveTo(-W, W * .02); c.bezierCurveTo(-W * .95, -W * .72, -W * .4, -W * .92, 0, -W * .92); c.bezierCurveTo(W * .4, -W * .92, W * .95, -W * .72, W, W * .02); c.quadraticCurveTo(0, W * .2, -W, W * .02); c.fill();
    for (const [sx, sy, sr] of [[-.52,-.32,.11],[-.12,-.66,.12],[.3,-.4,.15],[.62,-.18,.09],[-.2,-.22,.1],[.42,-.72,.07]]){ c.fillStyle = "rgba(255,246,226,.9)"; c.beginPath(); c.ellipse(sx * W, sy * W, sr * W, sr * W * .75, sx * .6, 0, 7); c.fill(); }
    c.restore(); }
  if (g < .06) plSprout(c, 0);
}
const PLANTS = {tree:plTree, flower:plFlower, shrooms:plShrooms};
function plDraw(cv, kind, g, seed, o){
  const c = cv.getContext("2d"), k = cv.width / 100, r = plSeed(seed + "ground"); g = plClamp(g, 0, 1);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); 
  const z = 1 + .9 * (1 - plStep(g, .02, .5));   // look closer while the plant is small
  c.setTransform(k * z, 0, 0, k * z, 50 * k * (1 - z), 94 * k * (1 - z));
  plGround(c, r); (PLANTS[kind] || plTree)(c, g, seed);
  if (g >= 1 || (o && o.gold)) for (let i = 0; i < 9; i++){ const x = 10 + r() * 80, y = 12 + r() * 66, s = .5 + r() * .5; plGlow(c, x, y, s * 6, [255,220,120], .5); c.fillStyle = "#fff6cf"; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
}
const plShown = new Map();
/* A framed picture of a plant. key = remember how big it was, so new growth is animated once. */
function plantPic(kind, g, seed, o){
  o = o || {};
  const cv = h("canvas",{width:o.px || 320, height:o.px || 320, role:"img", "aria-label":o.label || "Your plant"});
  const from = o.key && plShown.has(o.key) ? plShown.get(o.key) : g; if (o.key) plShown.set(o.key, g);
  if (g > from + .004 && !matchMedia("(prefers-reduced-motion: reduce)").matches){
    plDraw(cv, kind, from, seed, o); const t0 = performance.now(), T = 1600;
    const step = now => { const t = plClamp((now - t0) / T, 0, 1); plDraw(cv, kind, from + (g - from) * (1 - Math.pow(1 - t, 3)), seed, o); if (t < 1 && (cv.isConnected || t < .1)) requestAnimationFrame(step); else plDraw(cv, kind, g, seed, o); };
    requestAnimationFrame(step);
  } else plDraw(cv, kind, g, seed, o);
  return h("div",{class:"plant-pic" + (o.cls ? " " + o.cls : "")}, cv);
}

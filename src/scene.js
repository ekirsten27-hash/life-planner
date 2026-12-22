/* Animated glowing-forest background, drawn on a canvas. Night: bioluminescent mushrooms by a still stream.
   Day: sunbeams through a green forest. Particles pick up the current section's colour. */
(function(){
  const cv = document.getElementById("scene"); if (!cv) return;
  const ctx = cv.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let W = 0, H = 0, DPR = 1, night = true, base = null, photo = null, parts = [], secColor = "#4fd6cf", raf = 0, last = 0, t0 = performance.now();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const isNight = () => { const th = document.documentElement.dataset.theme; if (th) return th === "dark"; return matchMedia("(prefers-color-scheme: dark)").matches; };
  function seeded(n){ let s = n; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

  /* ---------- Hand-painted scenes (original artwork drawn in code) ---------- */
  let art = null, fairyLights = [];

  /* ---------- Living forest: the sky to show (see skyfx.js); null = switched off ---------- */
  let sky = null, skyTo = null, skySecs = 8, skyPool = null, lit = null, litOld = null, litFor = null, litAt = 0, glowPic = null, lastT = 0;
  function relight(){
    const c = document.createElement("canvas"); c.width = base.width; c.height = base.height;
    const x = c.getContext("2d"); x.drawImage(base, 0, 0); x.scale(DPR, DPR);
    if (skyTo.night > .01 && !glowPic) glowPic = SKYFX.lights(base);
    SKYFX.grade(x, W, H, skyTo, glowPic); litFor = {...skyTo}; return c;
  }
  function setSky(s, secs){
    skySecs = secs || 8;
    if (!s){ sky = skyTo = lit = litOld = litFor = null; if (still.matches) draw(0); return; }
    const first = !sky; skyTo = {...s}; if (first || still.matches) sky = {...s};
    if (!SKYFX.same(litFor, skyTo)){ litOld = first ? null : lit; lit = relight(); litAt = performance.now(); }
    if (still.matches){ litOld = null; draw(0); }
  }
  function blob(b, x, y, r, col){ const g = b.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); b.fillStyle = g; b.beginPath(); b.arc(x, y, r, 0, 7); b.fill(); }
  function branch(b, r, x, y, ang, len, w, depth, lights, col){
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    const cx = x + Math.cos(ang + (r() - .5) * .9) * len * .5, cy = y + Math.sin(ang + (r() - .5) * .9) * len * .5;
    b.strokeStyle = col; b.lineWidth = w; b.lineCap = "round";
    b.beginPath(); b.moveTo(x, y); b.quadraticCurveTo(cx, cy, x2, y2); b.stroke();
    const n = Math.round(len / 7); for (let i = 0; i < n; i++){ const tt = r(); const u = 1 - tt; const px = u*u*x + 2*u*tt*cx + tt*tt*x2, py = u*u*y + 2*u*tt*cy + tt*tt*y2; lights.push({x:px + (r()-.5)*w, y:py + (r()-.5)*w, ph:r()*6.28, s:.6 + r()*.8}); }
    if (depth <= 0 || w < 1.4) return [[x2, y2]];
    const kids = depth > 2 ? 2 : 2 + (r() < .5 ? 1 : 0), ends = [];
    for (let i = 0; i < kids; i++){ const spread = (i - (kids - 1) / 2) * (.5 + r() * .35) + (r() - .5) * .25; ends.push(...branch(b, r, x2, y2, ang + spread, len * (.68 + r() * .14), w * .66, depth - 1, lights, col)); }
    return ends;
  }
  function buildTree(b){
    const r = seeded(11), cx = W * .5, base = H * .8, S = Math.min(W, H * .75);
    const g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#06211d"); g.addColorStop(.4, "#0e3d33"); g.addColorStop(.75, "#0b2e27"); g.addColorStop(1, "#04130f"); b.fillStyle = g; b.fillRect(0, 0, W, H);
    blob(b, cx, H * .36, Math.max(W, H) * .55, "rgba(255,214,140,.30)"); blob(b, cx, H * .4, S * .5, "rgba(255,236,190,.28)");
    // far trees
    for (let layer = 0; layer < 2; layer++){ b.filter = "blur(" + (6 - layer * 3) + "px)"; for (let i = 0; i < 7; i++){ const x = r() * W, w = 10 + r() * 22; b.fillStyle = layer ? "rgba(6,30,25,.75)" : "rgba(20,70,58,.5)"; b.beginPath(); b.moveTo(x - w * .4, 0); b.lineTo(x + w * .4, 0); b.lineTo(x + w, H * .85); b.lineTo(x - w, H * .85); b.fill(); } } b.filter = "none";
    // canopy behind
    for (let i = 0; i < 46; i++){ const a = r() * Math.PI, d = S * (.25 + r() * .32); const x = cx + Math.cos(a + Math.PI) * d * 1.25, y = H * .3 - Math.sin(a) * d * .55 + r() * S * .12; blob(b, x, y, S * (.1 + r() * .1), `rgba(${18 + r()*20|0},${70 + r()*40|0},${52 + r()*20|0},.55)`); }
    // trunk with roots
    const tw = S * .13; fairyLights = [];
    const tg = b.createLinearGradient(cx - tw, 0, cx + tw, 0); tg.addColorStop(0, "#1a0f0a"); tg.addColorStop(.45, "#4a2c1b"); tg.addColorStop(.6, "#5e3a22"); tg.addColorStop(1, "#160c08");
    b.fillStyle = tg; b.beginPath(); b.moveTo(cx - tw * 1.9, base + 8); b.bezierCurveTo(cx - tw * .9, base - 10, cx - tw * .55, base - S * .2, cx - tw * .42, base - S * .42); b.lineTo(cx + tw * .42, base - S * .42); b.bezierCurveTo(cx + tw * .55, base - S * .2, cx + tw * .9, base - 10, cx + tw * 2, base + 8); b.closePath(); b.fill();
    for (let i = 0; i < 70; i++){ const yy = base - r() * S * .42, f = (base - yy) / (S * .42), half = tw * (1.9 - f * 1.5) * .8; fairyLights.push({x:cx + (r() - .5) * 2 * half, y:yy, ph:r()*6.28, s:.7 + r()*.8}); }
    const col = "#3d2416"; const tops = [];
    for (const [a, l] of [[-2.35, .3], [-1.95, .34], [-1.55, .3], [-1.2, .34], [-.8, .3]]) tops.push(...branch(b, r, cx + (a + 1.55) * tw * .4, base - S * .4, a, S * l, tw * .38, 4, fairyLights, col));
    // canopy front, lit from behind
    for (const [x, y] of tops){ blob(b, x, y - 6, S * (.09 + r() * .07), `rgba(${24 + r()*20|0},${92 + r()*40|0},${62 + r()*20|0},.42)`); }
    for (const [x, y] of tops){ for (let k = 0; k < 9; k++){ const lx = x + (r() - .5) * S * .13, ly = y - 4 + (r() - .5) * S * .09, lr = S * (.012 + r() * .012), lit = r() < .35;
      b.fillStyle = lit ? `rgba(${150 + r()*60|0},${220 + r()*30|0},${120 + r()*40|0},.85)` : `rgba(${30 + r()*30|0},${105 + r()*55|0},${60 + r()*30|0},.85)`;
      b.beginPath(); b.ellipse(lx, ly, lr * 1.6, lr, r() * 3.14, 0, 7); b.fill(); } }
    // hanging glow vines
    b.strokeStyle = "rgba(150,230,170,.25)"; b.lineWidth = 1.2; for (let i = 0; i < 14; i++){ const [x, y] = tops[Math.floor(r() * tops.length)]; b.beginPath(); b.moveTo(x, y); b.quadraticCurveTo(x + (r() - .5) * 20, y + 40, x + (r() - .5) * 10, y + 50 + r() * 90); b.stroke(); }
    // ground: mossy hill with flowers
    const gg = b.createLinearGradient(0, base - 40, 0, H); gg.addColorStop(0, "#1f5a3c"); gg.addColorStop(1, "#071a12"); b.fillStyle = gg;
    b.beginPath(); b.moveTo(0, base - 6); b.bezierCurveTo(W * .25, base - 34, W * .75, base - 34, W, base - 6); b.lineTo(W, H); b.lineTo(0, H); b.closePath(); b.fill();
    blob(b, cx, base - 10, S * .45, "rgba(255,210,140,.18)");
    const fl = ["255,150,200","255,255,255","170,200,255","255,220,120"];
    for (let i = 0; i < 85; i++){ const x = r() * W, y = base - 16 + Math.pow(r(), .8) * (H - base + 16), s = 1.2 + (y - base) / (H - base) * 2.6 + r() * .8; const c = fl[i % fl.length]; blob(b, x, y, s * 3.2, `rgba(${c},.22)`); b.fillStyle = `rgba(${c},.95)`; for (let k = 0; k < 5; k++){ b.beginPath(); b.ellipse(x + Math.cos(k * 1.256) * s * .7, y + Math.sin(k * 1.256) * s * .7, s * .55, s * .35, k * 1.256, 0, 7); b.fill(); } b.fillStyle = "#ffd76a"; b.beginPath(); b.arc(x, y, s * .35, 0, 7); b.fill(); }
    // tiny glowing mushrooms by the roots
    for (const [fx, s0] of [[-.3, 9], [-.22, 6], [.28, 8], [.35, 5]]){ const x = cx + fx * S, y = base + 2, s = s0 * S / 400; blob(b, x, y - s, s * 4, "rgba(255,180,90,.35)"); b.fillStyle = "#ffe2b0"; b.fillRect(x - s * .15, y - s * .6, s * .3, s * .8); b.fillStyle = "#ffab55"; b.beginPath(); b.ellipse(x, y - s * .6, s * .7, s * .45, 0, Math.PI, 0); b.fill(); }
  }
  function buildGlade(b){
    const r = seeded(23), S = Math.min(W, H * .75);
    const g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#e9f6d2"); g.addColorStop(.3, "#a9d68f"); g.addColorStop(.6, "#5f9f58"); g.addColorStop(1, "#1f4d2c"); b.fillStyle = g; b.fillRect(0, 0, W, H);
    blob(b, W * .58, H * .12, Math.max(W, H) * .6, "rgba(255,250,215,.85)");
    // misty depth trees
    for (let layer = 0; layer < 3; layer++){ b.filter = "blur(" + [8, 4, 1.5][layer] + "px)"; const n = 5 + layer * 2;
      for (let i = 0; i < n; i++){ const side = i % 2 ? 1 : -1, x = W * (.5 + side * (.18 + r() * .38 + layer * .06)), w = (8 + r() * 14) * (1 + layer * .8), col = [[90,140,90,.35],[40,90,55,.6],[18,48,30,.92]][layer];
        b.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${col[3]})`; b.beginPath(); b.moveTo(x - w * .35, 0); b.lineTo(x + w * .35, 0); b.bezierCurveTo(x + w * .45, H * .4, x + w * .5, H * .6, x + w * .9, H * (.7 + layer * .05)); b.lineTo(x - w * .9, H * (.7 + layer * .05)); b.bezierCurveTo(x - w * .5, H * .6, x - w * .45, H * .4, x - w * .35, 0); b.fill();
        for (let k = 0; k < 6; k++) blob(b, x + (r() - .5) * w * 6, r() * H * .35, S * (.06 + r() * .08) * (1 + layer * .3), `rgba(${col[0] + 20},${col[1] + 30},${col[2] + 10},${col[3] * .55})`); } }
    b.filter = "none";
    // sunlit clearing
    const cy = H * .74; const mg = b.createLinearGradient(0, cy - 30, 0, H); mg.addColorStop(0, "#b8e07a"); mg.addColorStop(.35, "#6fb24e"); mg.addColorStop(1, "#1d4a26");
    b.fillStyle = mg; b.beginPath(); b.moveTo(0, cy); b.bezierCurveTo(W * .3, cy - 26, W * .7, cy - 22, W, cy + 4); b.lineTo(W, H); b.lineTo(0, H); b.closePath(); b.fill();
    blob(b, W * .55, cy + 10, S * .5, "rgba(255,248,190,.45)");
    // grass blades
    b.lineWidth = 1.4; for (let i = 0; i < 260; i++){ const x = r() * W, y = cy - 6 + Math.pow(r(), .7) * (H - cy + 6), h0 = 6 + (y - cy) / (H - cy) * 26 + r() * 6; b.strokeStyle = `rgba(${40 + r()*60|0},${110 + r()*60|0},${45 + r()*30|0},.8)`; b.beginPath(); b.moveTo(x, y); b.quadraticCurveTo(x + (r() - .5) * 8, y - h0 * .6, x + (r() - .5) * 10, y - h0); b.stroke(); }
    // soft darker frame so the cards stay readable
    const v = b.createRadialGradient(W * .5, H * .45, Math.min(W, H) * .2, W * .5, H * .5, Math.max(W, H) * .8); v.addColorStop(0, "rgba(5,25,15,0)"); v.addColorStop(1, "rgba(5,25,15,.42)"); b.fillStyle = v; b.fillRect(0, 0, W, H);
    const sh = b.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, "rgba(4,22,14,.25)"); sh.addColorStop(.5, "rgba(4,22,14,.1)"); sh.addColorStop(1, "rgba(4,22,14,.45)"); b.fillStyle = sh; b.fillRect(0, 0, W, H);
    // daisies and pink blossoms in the foreground
    for (let i = 0; i < 90; i++){ const x = r() * W, y = cy + Math.pow(r(), .6) * (H - cy), s = 1.6 + (y - cy) / (H - cy) * 4.2 + r(); const pink = r() < .3;
      if (!pink){ b.fillStyle = "rgba(255,255,255,.95)"; for (let k = 0; k < 8; k++){ b.beginPath(); b.ellipse(x + Math.cos(k * .785) * s * .8, y + Math.sin(k * .785) * s * .45, s * .6, s * .22, k * .785, 0, 7); b.fill(); } b.fillStyle = "#ffcf3a"; b.beginPath(); b.arc(x, y, s * .32, 0, 7); b.fill(); }
      else { blob(b, x, y, s * 3, "rgba(255,160,210,.25)"); b.fillStyle = "#ff9fcf"; for (let k = 0; k < 5; k++){ b.beginPath(); b.arc(x + Math.cos(k * 1.256) * s * .5, y + Math.sin(k * 1.256) * s * .4, s * .45, 0, 7); b.fill(); } } }
    // ferns framing the bottom corners
    for (const side of [-1, 1]) for (let f = 0; f < 4; f++){ const bx = side < 0 ? r() * W * .22 : W - r() * W * .22, by = H + 10, len = H * (.16 + r() * .1), ang = -Math.PI / 2 + side * (.35 + r() * .5);
      b.strokeStyle = "rgba(20,70,35,.9)"; b.lineWidth = 2; b.beginPath(); b.moveTo(bx, by); const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len; b.quadraticCurveTo(bx + Math.cos(ang) * len * .5 + side * 20, by + Math.sin(ang) * len * .5, ex, ey); b.stroke();
      for (let k = 1; k < 16; k++){ const tt = k / 16, px = bx + (ex - bx) * tt + side * 20 * Math.sin(tt * 3.14), py = by + (ey - by) * tt, lw = (1 - tt) * len * .16 + 3; b.fillStyle = `rgba(${30 + k*3},${100 + k*4},${45},.92)`;
        for (const sd of [-1, 1]){ b.beginPath(); b.ellipse(px + Math.cos(ang + sd * 1.3) * lw * .55, py + Math.sin(ang + sd * 1.3) * lw * .55, lw * .55, lw * .16, ang + sd * 1.3, 0, 7); b.fill(); } } }
  }

  function buildBase(){
    base = document.createElement("canvas"); base.width = W * DPR; base.height = H * DPR;
    const b = base.getContext("2d"); b.scale(DPR, DPR);
    const r = seeded(7);
    if (!photo && art === "tree"){ buildTree(b); return; }
    if (!photo && art === "glade"){ buildGlade(b); return; }
    if (photo){
      // the person's own background picture, filling the screen like a phone wallpaper
      const sc = Math.max(W / photo.width, H / photo.height), pw = photo.width * sc, ph = photo.height * sc;
      const fit = (WOOD[bgKind] && photoWood === bgKind) ? WOOD[bgKind][woodWide() ? "wide" : "tall"] : null;
      const fx = fit ? fit.x : .5, fy = fit ? fit.y : .5;
      b.drawImage(photo, (W - pw) * fx, (H - ph) * fy, pw, ph);
      const shade = fit ? fit.shade : [.42, .14, .5];
      const sh = b.createLinearGradient(0, 0, 0, H);
      sh.addColorStop(0, "rgba(2,14,12,"+shade[0]+")"); sh.addColorStop(.45, "rgba(2,14,12,"+shade[1]+")"); sh.addColorStop(1, "rgba(2,14,12,"+shade[2]+")");
      b.fillStyle = sh; b.fillRect(0, 0, W, H);
      return;
    }
    const g = b.createLinearGradient(0, 0, 0, H);
    if (night){ g.addColorStop(0, "#03101a"); g.addColorStop(.45, "#0a2b3b"); g.addColorStop(.75, "#082231"); g.addColorStop(1, "#04131a"); }
    else { g.addColorStop(0, "#e4f3d2"); g.addColorStop(.35, "#b5dca0"); g.addColorStop(.7, "#7fb877"); g.addColorStop(1, "#3f7a45"); }
    b.fillStyle = g; b.fillRect(0, 0, W, H);
    // distant haze glow
    const hz = b.createRadialGradient(W * .62, H * .38, 10, W * .62, H * .38, Math.max(W, H) * .7);
    hz.addColorStop(0, night ? "rgba(90,200,230,.28)" : "rgba(255,250,215,.75)"); hz.addColorStop(1, "rgba(0,0,0,0)");
    b.fillStyle = hz; b.fillRect(0, 0, W, H);
    // tree trunks, back to front
    for (let layer = 0; layer < 3; layer++){
      const n = 4 + layer * 2;
      for (let i = 0; i < n; i++){
        const x = r() * W, w = (8 + r() * 22) * (1 + layer * .9), top = -20, bot = H * (.72 + r() * .2);
        b.filter = "blur(" + [7,3,1][layer] + "px)";
        const tg = b.createLinearGradient(0, 0, 0, bot);
        const col = night ? ["30,85,105","14,48,62","5,20,28"][layer] : ["110,155,100","70,110,65","45,70,38"][layer];
        const al = night ? [.35,.6,.92][layer] : [.22,.42,.7][layer];
        tg.addColorStop(0, `rgba(${col},${al*.5})`); tg.addColorStop(.6, `rgba(${col},${al})`); tg.addColorStop(1, `rgba(${col},${al*.7})`);
        b.fillStyle = tg;
        b.beginPath(); b.moveTo(x - w * .4, top); b.bezierCurveTo(x - w * .45, H * .3, x - w * .5, H * .6, x - w * .9, bot); b.lineTo(x + w * .9, bot); b.bezierCurveTo(x + w * .5, H * .6, x + w * .45, H * .3, x + w * .4, top); b.closePath(); b.fill();
        b.filter = "none";
      }
    }
    // mossy bank on the left, water at the bottom
    const wy = H * .84;
    b.fillStyle = night ? "#082019" : "#4f8a3e";
    b.beginPath(); b.moveTo(0, H * .7); b.bezierCurveTo(W * .18, H * .66, W * .42, H * .74, W * .55, wy); b.lineTo(0, wy); b.closePath(); b.fill();
    { const bg2 = b.createLinearGradient(0, H * .7, 0, wy); bg2.addColorStop(0, night ? "#1d4a35" : "#7cb35c"); bg2.addColorStop(1, night ? "#0b2a20" : "#4e8a3c"); b.fillStyle = bg2; }
    b.beginPath(); b.moveTo(0, H * .74); b.bezierCurveTo(W * .15, H * .71, W * .33, H * .77, W * .45, wy); b.lineTo(0, wy); b.closePath(); b.fill();
    const wg = b.createLinearGradient(0, wy, 0, H);
    wg.addColorStop(0, night ? "rgba(20,70,95,.95)" : "rgba(120,180,150,.9)"); wg.addColorStop(1, night ? "rgba(3,15,22,1)" : "rgba(50,100,70,1)");
    b.fillStyle = wg; b.fillRect(0, wy, W, H - wy);
    // flowers or mushrooms on the bank
    if (night){
      const ms = [[.15,.715,40],[.29,.74,26],[.39,.77,16],[.06,.735,18],[.47,.8,10]];
      for (const [fx, fy, s0] of ms){
        const x = W * fx, y = H * fy, s = s0 * Math.min(1.5, Math.max(.75, W / 520));
        glow(b, x, y - s * .4, s * 3.2, "rgba(255,170,70,.35)");
        const sg = b.createLinearGradient(0, y - s * .5, 0, y + s * .4); sg.addColorStop(0, "#ffe2b0"); sg.addColorStop(1, "#c9874a"); b.fillStyle = sg; b.beginPath(); b.moveTo(x - s * .1, y - s * .5); b.quadraticCurveTo(x - s * .2, y, x - s * .16, y + s * .4); b.lineTo(x + s * .16, y + s * .4); b.quadraticCurveTo(x + s * .2, y, x + s * .1, y - s * .5); b.fill();
        const cg = b.createLinearGradient(0, y - s * 1.1, 0, y - s * .45); cg.addColorStop(0, "#ffe7c2"); cg.addColorStop(1, "#ff9b3d");
        b.fillStyle = cg; b.beginPath(); b.ellipse(x, y - s * .55, s * .75, s * .5, 0, Math.PI, 0); b.fill(); b.fillStyle = "rgba(255,240,220,.85)"; for (let k = 0; k < 7; k++){ b.beginPath(); b.arc(x + (r() - .5) * s * 1.1, y - s * .62 - r() * s * .3, s * .04 + r() * s * .03, 0, 7); b.fill(); } b.fillStyle = "rgba(255,150,60,.55)"; b.beginPath(); b.ellipse(x, y - s * .55, s * .72, s * .1, 0, 0, Math.PI); b.fill();
        // reflection
        b.save(); b.globalAlpha = .28; b.translate(0, 2 * wy); b.scale(1, -1);
        b.fillStyle = "#ff9b3d"; b.beginPath(); b.ellipse(x, y - s * .55 + (wy - y) * .0, s * .75, s * .5, 0, Math.PI, 0); b.fill(); b.restore();
        glow(b, x, 2 * wy - y + s * .4, s * 2, "rgba(255,160,60,.18)");
      }
    } else {
      for (let i = 0; i < 40; i++){ const x = r() * W * .5, y = H * (.73 + r() * .1); if (y > wy - 4) continue; b.fillStyle = ["#ffffff","#ffd6e8","#fff2a8"][i % 3]; b.beginPath(); b.arc(x, y, 1.5 + r() * 1.8, 0, 7); b.fill(); }
    }
  }
  function glow(c, x, y, r, col){ const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

  let orbs = [], twinkles = [], flies = [];
  function makeParts(){
    const n = Math.round(Math.min(70, W * H / 16000));
    parts = Array.from({length: n}, () => newPart(true));
    const oc = ["255,214,130","150,255,220","255,170,215","255,245,200"];
    orbs = Array.from({length: Math.round(Math.min(14, W * H / 45000))}, () => ({ x: rnd(0, W), y: rnd(H * .1, H * .95), r: rnd(10, 26), c: oc[Math.floor(Math.random() * oc.length)], ph: rnd(0, 6.28), sp: rnd(.2, .5), vx: rnd(-.15, .15), vy: rnd(-.12, -.03) }));
    const fc = [["255,200,120","255,150,60"],["170,255,230","80,220,200"],["255,190,230","240,120,190"]];
    flies = Array.from({length: W > 700 ? 4 : 3}, (_, i) => ({ cx: rnd(.15, .85), cy: rnd(.25, .8), ax: rnd(.12, .3), ay: rnd(.06, .16), fx: rnd(.05, .11), fy: rnd(.07, .14), ph: rnd(0, 6.28), s: rnd(7, 11), c: fc[i % fc.length] }));
    twinkles = [];
  }
  function drawMagic(t){
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    // big soft light orbs
    for (const o of orbs){
      o.x += o.vx + Math.sin(t * .3 + o.ph) * .12; o.y += o.vy;
      if (o.y < -30) { o.y = H + 30; o.x = rnd(0, W); } if (o.x < -30) o.x = W + 30; if (o.x > W + 30) o.x = -30;
      const a = .14 + .14 * Math.sin(t * o.sp + o.ph);
      const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 2.4);
      g.addColorStop(0, `rgba(${o.c},${a + .12})`); g.addColorStop(.35, `rgba(${o.c},${a * .6})`); g.addColorStop(1, `rgba(${o.c},0)`);
      ctx.fillStyle = g; ctx.fillRect(o.x - o.r * 2.4, o.y - o.r * 2.4, o.r * 4.8, o.r * 4.8);
    }
    // twinkling star sparkles
    if (!(sky && sky.rain + sky.snow > .15) && Math.random() < .18 && twinkles.length < 10) twinkles.push({ x: rnd(0, W), y: rnd(0, H * .9), b: t, life: rnd(.7, 1.4), s: rnd(5, 11) });
    twinkles = twinkles.filter(k => t - k.b < k.life);
    for (const k of twinkles){
      const p = (t - k.b) / k.life, a = Math.sin(p * Math.PI), s = k.s * (.6 + a * .6);
      ctx.fillStyle = `rgba(255,250,225,${a * .95})`;
      ctx.beginPath(); ctx.moveTo(k.x, k.y - s); ctx.quadraticCurveTo(k.x, k.y, k.x + s, k.y); ctx.quadraticCurveTo(k.x, k.y, k.x, k.y + s); ctx.quadraticCurveTo(k.x, k.y, k.x - s, k.y); ctx.quadraticCurveTo(k.x, k.y, k.x, k.y - s); ctx.fill();
      glow(ctx, k.x, k.y, s * 2.2, `rgba(255,240,200,${a * .35})`);
    }
    // glowing butterflies (they shelter from rain, snow and wind)
    const fair = sky ? Math.max(0, 1 - sky.rain * 3 - sky.snow * 3 - Math.max(0, sky.wind - .5) * 2) : 1;
    if (fair > .02) for (const f of flies){
      const x = W * (f.cx + f.ax * Math.sin(t * f.fx * 6.28 * .3 + f.ph)), y = H * (f.cy + f.ay * Math.sin(t * f.fy * 6.28 * .3 + f.ph * 1.7));
      const dx = Math.cos(t * f.fx * 6.28 * .3 + f.ph), flap = .25 + .75 * Math.abs(Math.sin(t * 9 + f.ph)), s = f.s;
      glow(ctx, x, y, s * 4, `rgba(${f.c[0]},${.28 * fair})`);
      ctx.save(); ctx.globalAlpha = fair; ctx.translate(x, y); ctx.rotate(dx * .35);
      for (const side of [-1, 1]){
        ctx.save(); ctx.scale(side * flap, 1);
        const wg = ctx.createRadialGradient(s * .5, -s * .3, 0, s * .5, -s * .3, s * 1.2); wg.addColorStop(0, `rgba(${f.c[0]},.95)`); wg.addColorStop(1, `rgba(${f.c[1]},.25)`);
        ctx.fillStyle = wg;
        ctx.beginPath(); ctx.ellipse(s * .55, -s * .35, s * .62, s * .5, -.5, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * .4, s * .35, s * .42, s * .34, .5, 0, 7); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = `rgba(255,250,235,.9)`; ctx.beginPath(); ctx.ellipse(0, 0, s * .1, s * .45, 0, 0, 7); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function newPart(anywhere){
    const palette = night ? ["#ffb35c", "#6fe3f0", secColor, "#ff8fc8", "#ffd27a"] : ["#fff6c8", "#ffffff", secColor, "#e9ffd0"];
    return { x: rnd(0, W), y: anywhere ? rnd(0, H) : H + 10, r: rnd(1, night ? 3.4 : 2.6), vy: rnd(-.25, -.07), vx: rnd(-.12, .12), ph: rnd(0, 6.28), sp: rnd(.6, 1.6), c: palette[Math.floor(Math.random() * palette.length)] };
  }
  function frame(now){
    if (still.matches) return;   // "Stop all movement"
    raf = requestAnimationFrame(frame);
    if (now - last < 33) return; last = now;
    draw((now - t0) / 1000);
  }
  function draw(t){
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const dt = Math.max(0, t - lastT); lastT = t;
    if (sky){ SKYFX.ease(sky, skyTo, dt, skySecs);
      const p = litOld ? Math.min(1, (performance.now() - litAt) / (skySecs * 1000)) : 1;   // one light melts into the next
      ctx.drawImage(p < 1 ? litOld : lit, 0, 0, W, H);
      if (p < 1){ ctx.globalAlpha = p * p * (3 - 2 * p); ctx.drawImage(lit, 0, 0, W, H); ctx.globalAlpha = 1; } else litOld = null;
    } else ctx.drawImage(base, 0, 0, W, H);
    // sunbeams or moon haze
    if (!night && !photo && !art){
      ctx.save(); ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 5; i++){
        const a = .07 + .04 * Math.sin(t * .4 + i * 1.7);
        const x = W * (.45 + i * .13);
        const g = ctx.createLinearGradient(x, 0, x - W * .5, H);
        g.addColorStop(0, `rgba(255,250,210,${a * 2})`); g.addColorStop(1, "rgba(255,250,210,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + 40 + i * 12, -10); ctx.lineTo(x - W * .45 + 80, H); ctx.lineTo(x - W * .5, H); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    // light rays drifting slowly over a photo background
    if ((photo || art) && !still.matches && !sky){
      ctx.save(); ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 6; i++){
        const sway = Math.sin(t * .13 + i * 1.9) * W * .04, a = .06 + .05 * Math.sin(t * .35 + i * 2.3);
        const x0 = W * (.08 + i * .17) + sway, wTop = 26 + (i % 3) * 18, spread = W * (.28 + (i % 2) * .1);
        const g = ctx.createLinearGradient(x0, 0, x0 + spread * .6, H);
        g.addColorStop(0, `rgba(255,246,200,${Math.max(0, a * 2.2)})`); g.addColorStop(.55, `rgba(220,255,210,${Math.max(0, a)})`); g.addColorStop(1, "rgba(220,255,210,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, -10); ctx.lineTo(x0 + wTop, -10); ctx.lineTo(x0 + wTop + spread, H); ctx.lineTo(x0 + spread * .55, H); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    // drifting mist
    for (let i = 0; i < 3; i++){
      const y = H * (.55 + i * .1), x = ((t * (6 + i * 3)) % (W + 600)) - 300;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 260);
      g.addColorStop(0, night ? "rgba(120,200,230,.10)" : "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(x - 260, y - 260, 520, 520);
    }
    if (night && !photo && !art){
      const wy = H * .84;
      for (let i = 0; i < 9; i++){
        const yy = wy + 8 + i * (H - wy) / 9, xx = (W * ((i * 37) % 100) / 100 + t * (4 + i)) % (W + 120) - 60;
        ctx.fillStyle = `rgba(140,220,255,${.05 + .06 * Math.abs(Math.sin(t * .7 + i))})`; ctx.fillRect(xx, yy, 40 + (i % 3) * 30, 1.5);
      }
    }
    if (art === "tree"){ ctx.save(); ctx.globalCompositeOperation = "lighter"; for (const l of fairyLights){ const a = .35 + .65 * Math.abs(Math.sin(t * 1.6 * l.s + l.ph)); glow(ctx, l.x, l.y, 5 * l.s, `rgba(255,190,90,${a * .5})`); ctx.fillStyle = `rgba(255,232,170,${a})`; ctx.beginPath(); ctx.arc(l.x, l.y, 1.1 * l.s, 0, 7); ctx.fill(); } ctx.restore(); }
    if (window.LP_TILT) ctx.translate(LP_TILT.x, LP_TILT.y);   // tilt depth: the lights float in front of the trees
    if (!still.matches) drawMagic(t);
    // particles
    ctx.save(); ctx.globalCompositeOperation = night ? "lighter" : "screen";
    for (const p of parts){
      p.x += p.vx + Math.sin(t * .5 + p.ph) * .15; p.y += p.vy;
      if (p.y < -10 || p.x < -10 || p.x > W + 10) Object.assign(p, newPart(false));
      const tw = .45 + .55 * Math.abs(Math.sin(t * p.sp + p.ph));
      ctx.globalAlpha = tw * (night ? .9 : .7);
      glow(ctx, p.x, p.y, p.r * 5, p.c);
      ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .6, 0, 7); ctx.fill();
    }
    ctx.restore();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (sky && !still.matches) SKYFX.paint(ctx, W, H, t, dt, sky, skyPool);
    if (sky && window.LP_SCENE && LP_SCENE.onframe) LP_SCENE.onframe(t, dt, sky, still.matches);
  }
  function setup(){
    DPR = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + "px"; cv.style.height = H + "px";
    night = isNight();
    const s = getComputedStyle(document.documentElement).getPropertyValue("--sec").trim(); if (s) secColor = s;
    buildBase(); makeParts(); skyPool = SKYFX.pool(W, H); glowPic = null; litOld = null; if (skyTo) lit = relight(); draw(0);
  }
  function start(){ cancelAnimationFrame(raf); if (!still.matches && !document.hidden) raf = requestAnimationFrame(frame); }
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => {
    if (WOOD[bgKind] && photoWide !== woodWide()){ applyBg(bgKind); return; }
    if (Math.abs(innerWidth - W) > 40 || Math.abs(innerHeight - H) > 160) setup(); }, 200); });
  document.addEventListener("visibilitychange", () => document.hidden ? cancelAnimationFrame(raf) : start());
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { setup(); });
  function loadPhoto(blob){
    photoWood = null;
    if (!blob){ photo = null; setup(); return; }
    const img = new Image(); img.onload = () => { photo = img; setup(); }; img.onerror = () => { photo = null; setup(); }; img.src = URL.createObjectURL(blob);
  }
  // Built-in backgrounds: free photos from Unsplash (unsplash.com/license), or the drawn glowing night, or your own picture.
  const BG = { sunbeam:"1603346996604-cd77fc859e1d" };
  const bgUrl = (k, w, h) => "https://images.unsplash.com/photo-" + BG[k] + "?w=" + w + "&h=" + h + "&fit=crop&q=72&auto=format";
  // El's woodland scenes (16 Dec 2026): a wide picture on computers, a tall one on phones.
  // x/y = which part of the picture stays in view when it is cropped (0 left/top, 1 right/bottom);
  // shade = darkening at the top, middle and bottom so the cards stay readable.
  const WOOD = {
    creek:   { title:"Storybook Creek",  wide:{ x:.92, y:.55, shade:[.40,.16,.28] }, tall:{ x:.52, y:.96, shade:[.46,.20,.20] } },
    lantern: { title:"Lantern Delivery", wide:{ x:1,   y:.5,  shade:[.40,.14,.26] }, tall:{ x:.56, y:.96, shade:[.46,.18,.20] } },
    firefly: { title:"Firefly Crossing", wide:{ x:.85, y:.6,  shade:[.40,.14,.30] }, tall:{ x:.45, y:.97, shade:[.46,.20,.22] } }
  };
  const woodWide = () => innerWidth >= 820;   // the app's phone/computer breakpoint
  WOOD.wood = { title:"Woodland", get wide(){ return WOOD.lantern.wide; }, get tall(){ return WOOD.creek.tall; } };
  // "wood" = the default: Lantern Delivery on computers, Storybook Creek on phones (El, 16 Dec)
  const woodPick = k => k === "wood" ? (woodWide() ? "lantern" : "creek") : k;
  const woodUrl = k => "icons/bg/" + woodPick(k) + (woodWide() ? "-wide" : "-tall") + ".jpg";
  let photoWood = null, photoWide = null;
  let bgKind = "wood";
  try { bgKind = localStorage.getItem("lp-bgtheme") || "wood"; } catch(e){}
  function loadUrl(u, wood){ const img = new Image(); img.onload = () => { photo = img; photoWood = wood || null; photoWide = woodWide(); setup(); }; img.onerror = () => { photo = null; photoWood = null; setup(); }; img.src = u; }
  function applyBg(k){
    if (!["wood","creek","lantern","firefly","sunbeam","night","own"].includes(k)) k = "wood";
    bgKind = k; try { localStorage.setItem("lp-bgtheme", k); } catch(e){}
    art = (k === "tree" || k === "glade") ? k : null;
    if (art){ photo = null; setup(); }
    else if (WOOD[k]) loadUrl(woodUrl(k), k);
    else if (BG[k]) loadUrl(innerHeight > innerWidth ? bgUrl(k, 1080, 1920) : bgUrl(k, 1920, 1080));
    else if (k === "own" && window.LP_FILES) LP_FILES.get("bg-photo").then(b => loadPhoto(b || null)).catch(() => loadPhoto(null));
    else { photo = null; setup(); }
  }
  setTimeout(() => { let stored = null; try { stored = localStorage.getItem("lp-bgtheme"); } catch(e){}
    if (!stored && window.LP_FILES) LP_FILES.get("bg-photo").then(b => applyBg(b ? "own" : "wood")).catch(() => applyBg("wood")); else applyBg(bgKind); }, 0);
  window.LP_SCENE = { setSky, wake:() => start(), setPhoto: b => { if (b){ bgKind = "own"; try { localStorage.setItem("lp-bgtheme","own"); } catch(e){} } loadPhoto(b); }, hasPhoto: () => !!photo, setBg: applyBg, bg: () => bgKind, themes: BG, wood: WOOD, thumb: k => WOOD[k] ? "icons/bg/" + (k === "wood" ? "lantern" : k) + "-thumb.jpg" : bgUrl(k, 300, 520), refresh(){ const s = getComputedStyle(document.documentElement).getPropertyValue("--sec").trim(); const n = isNight(); if (n !== night){ setup(); } else if (s && s !== secColor){ secColor = s; for (const p of parts) if (Math.random() < .35) p.c = s; } } };
  setup(); start();
})();

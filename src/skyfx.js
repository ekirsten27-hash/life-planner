/* ===== Living forest: light and weather painted over the pictures (22 Dec) =====
   grade() tints a finished picture for the time of day and the sky.
   paint() adds what moves: sunbeams, mist, rain, snow and leaves.
   El has epilepsy: everything here is slow and faint. No lightning, no flicker, no sudden
   changes in brightness, also in a storm. Please keep it that way.
   A sky is {day, gold, morning, night, cloud, rain, snow, fog, wind, dir, moon}: all 0 to 1, dir -1 or 1. */
window.SKYFX = (function(){
  const KEYS = ["day","gold","morning","night","cloud","rain","snow","fog","wind","dir","moon"];
  const sun = s => s.day * (1 - s.cloud);
  const fill = (c, W, H, op, style) => { c.globalCompositeOperation = op; c.fillStyle = style; c.fillRect(0, 0, W, H); };
  const down = (c, H, stops) => { const g = c.createLinearGradient(0, 0, 0, H); stops.forEach(([at, col]) => g.addColorStop(at, col)); return g; };
  const round = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); return g; };

  // Lanterns, fireflies and glowing windows, kept apart (small and soft) so they stay lit when night darkens the rest
  function lights(pic){
    const w = Math.max(1, Math.round(pic.width / 4)), h = Math.max(1, Math.round(pic.height / 4));
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const c = out.getContext("2d", {willReadFrequently:true}); c.drawImage(pic, 0, 0, w, h);
    let im; try { im = c.getImageData(0, 0, w, h); } catch(e){ return null; }   // a photo from another website can't be read
    const d = im.data;
    for (let i = 0; i < d.length; i += 4){
      const warm = Math.min(1, Math.max(0, (d[i] - d[i+2] - 50) / 40)), bright = Math.min(1, Math.max(0, (d[i] - 150) / 80));
      d[i+3] = 255 * warm * bright;
    }
    c.putImageData(im, 0, 0); return out;
  }

  function grade(c, W, H, s, glow){
    c.save();
    const S = sun(s), day = s.day;
    if (day > .01){
      fill(c, W, H, "soft-light", `rgba(255,255,235,${.5 * day})`);
      fill(c, W, H, "screen", down(c, H, [[0, `rgba(190,225,170,${.10 * day + .16 * S})`], [.6, `rgba(120,170,110,${.06 * day + .08 * S})`], [1, "rgba(120,170,110,0)"]]));
      if (S > .01) fill(c, W, H, "screen", round(c, W * .62, -H * .05, Math.max(W, H) * .75, "255,236,170", .34 * S));
    }
    if (s.gold > .01){
      const a = s.gold * (1 - s.cloud * .55), m = s.morning;
      const mix = (e, d) => e.map((v, i) => Math.round(v + (d[i] - v) * m)).join(",");   // evening to morning
      fill(c, W, H, "soft-light", down(c, H, [[0, `rgba(${mix([255,150,60],[255,185,170])},${.75 * a})`], [1, `rgba(${mix([190,80,90],[190,150,200])},${.45 * a})`]]));
      fill(c, W, H, "screen", round(c, W * (m > .5 ? .2 : .8), H * .3, Math.max(W, H) * .7, mix([255,140,50],[255,175,140]), .38 * a));
    }
    const grey = Math.max(s.cloud * .5, s.rain * .6, s.fog * .55, s.snow * .5);
    if (grey > .01){
      fill(c, W, H, "saturation", `rgba(128,128,128,${.6 * grey})`);
      fill(c, W, H, "multiply", `rgba(120,145,165,${.5 * grey})`);
    }
    if (s.fog > .01 || s.snow > .01) fill(c, W, H, "screen", down(c, H, [[0, `rgba(150,170,175,${.16 * s.fog + .14 * s.snow})`], [.55, `rgba(165,185,190,${.3 * s.fog + .14 * s.snow})`], [1, `rgba(150,170,175,${.12 * s.fog + .2 * s.snow})`]]));
    if (s.night > .01){
      fill(c, W, H, "multiply", `rgba(70,92,150,${.72 * s.night})`);
      const moon = s.moon * (1 - s.cloud);
      if (moon > .01) fill(c, W, H, "screen", round(c, W * .55, -H * .05, Math.max(W, H) * .8, "120,160,230", .3 * moon * s.night));
      if (glow){ c.globalCompositeOperation = "lighter"; c.globalAlpha = .9 * s.night; c.drawImage(glow, 0, 0, W, H); }
    }
    c.restore();
  }

  const R = (a, b) => a + Math.random() * (b - a);
  function pool(W, H){
    const area = W * H, n = (per, max) => Math.round(Math.min(max, area / per));
    return {W, H,
      drops:Array.from({length:n(1300, 330)}, (_, i) => ({x:R(0, 1), y:R(0, 1), z:i % 3})),
      rings:Array.from({length:n(26000, 26)}, () => ({x:R(0, 1), y:R(0, 1), p:R(0, 1), v:R(.35, .6)})),
      flakes:Array.from({length:n(6500, 130)}, () => ({x:R(0, 1), y:R(0, 1), r:R(1, 2.8), v:R(16, 34), ph:R(0, 6.28)})),
      leaves:Array.from({length:n(50000, 14)}, () => ({x:R(0, 1), y:R(0, 1), s:R(4, 8), v:R(.6, 1.2), ph:R(0, 6.28), c:["#a9c46a","#d6a24a","#8fb860","#c97f3d"][Math.floor(R(0, 4))]}))};
  }

  // t = seconds, dt = seconds since the last frame
  function paint(c, W, H, t, dt, s, P){
    dt = Math.min(dt, .1); const wrap = (v, lo, hi) => v > hi ? lo : v < lo ? hi : v;
    c.save();
    // sunbeams by day, warm at sunrise and sunset, pale blue under a bright moon
    const S = sun(s), gold = s.gold * (1 - s.cloud), moon = s.night * s.moon * (1 - s.cloud), beam = Math.max(S, gold * .9, moon * .45);
    if (beam > .02){
      c.globalCompositeOperation = "screen";
      const col = moon * .45 >= beam ? "165,195,255" : gold * .9 >= beam ? (s.morning > .5 ? "255,205,175" : "255,180,105") : "255,244,196";
      const lean = gold > S ? .5 : .28;
      for (let i = 0; i < 5; i++){
        const a = beam * (.10 + .035 * Math.sin(t * .22 + i * 2.3)), x = W * (.02 + i * .2 + Math.sin(t * .09 + i * 1.9) * .03), top = W * (.05 + (i % 3) * .025), run = Math.max(W, H) * lean;
        const g = c.createLinearGradient(x, 0, x + run * .5, H); g.addColorStop(0, `rgba(${col},${a * 1.9})`); g.addColorStop(.6, `rgba(${col},${a * .7})`); g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g; c.globalAlpha = .24;   // several thin layers give the beam a soft edge
        for (let k = 0; k < 5; k++){ const e = top * (.35 - k * .17), f = e * 1.6; c.beginPath(); c.moveTo(x + e, -5); c.lineTo(x + top - e, -5); c.lineTo(x + top + run * 1.1 - f, H); c.lineTo(x + run * .7 + f, H); c.closePath(); c.fill(); }
        c.globalAlpha = 1;
      }
    }
    // mist: wide soft banks drifting past
    const mist = Math.max(s.fog, s.rain * .3, s.morning * s.gold * .4);
    if (mist > .02){
      c.globalCompositeOperation = "screen";
      for (let i = 0; i < 5; i++){
        const r = Math.max(W, H) * (.32 + (i % 3) * .08), x = ((i * .29 * W + t * (5 + i * 1.6) * s.dir) % (W + 2 * r) + W + 2 * r) % (W + 2 * r) - r, y = H * (.35 + i * .14);
        c.save(); c.translate(x, y); c.scale(1, .42); c.fillStyle = round(c, 0, 0, r, "185,205,210", .30 * mist); c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
      }
    }
    c.globalCompositeOperation = "source-over";
    if (s.rain > .02){
      const slant = s.dir * (.05 + s.wind * .28), n = P.drops.length * Math.min(1, .2 + s.rain * .8);
      c.lineCap = "round";
      for (let z = 0; z < 3; z++){
        const v = 250 + z * 90, len = 11 + z * 6; c.lineWidth = .8 + z * .35; c.strokeStyle = `rgba(200,225,240,${(.2 + z * .08) * Math.min(1, s.rain * 2.5)})`; c.beginPath();
        for (let i = z; i < n; i += 3){ const d = P.drops[i];
          d.y += v * dt / H; d.x += v * slant * dt / W; if (d.y > 1.03){ d.y = -.05; d.x = R(0, 1); } d.x = wrap(d.x, -.02, 1.02);
          const x = d.x * W, y = d.y * H; c.moveTo(x, y); c.lineTo(x - len * slant, y - len); }
        c.stroke();
      }
      // small rings where drops land
      c.lineWidth = 1;
      for (let i = 0; i < P.rings.length * s.rain; i++){ const r = P.rings[i]; r.p += r.v * dt; if (r.p > 1){ r.p = 0; r.x = R(0, 1); r.y = R(0, 1); }
        c.strokeStyle = `rgba(205,230,240,${.32 * Math.sin(r.p * Math.PI) * Math.min(1, s.rain * 2)})`; c.beginPath(); c.ellipse(r.x * W, H * (.86 + r.y * .13), 2 + r.p * 11, 1 + r.p * 3.6, 0, 0, 7); c.stroke(); }
    }
    if (s.snow > .02){
      c.fillStyle = `rgba(240,248,255,${.7 * Math.min(1, s.snow * 2)})`; c.beginPath();
      for (let i = 0; i < P.flakes.length * s.snow; i++){ const f = P.flakes[i];
        f.y += f.v * dt / H; f.x += (Math.sin(t * .5 + f.ph) * 7 + s.dir * s.wind * 30) * dt / W; if (f.y > 1.02){ f.y = -.02; f.x = R(0, 1); } f.x = wrap(f.x, -.02, 1.02);
        c.moveTo(f.x * W + f.r, f.y * H); c.arc(f.x * W, f.y * H, f.r, 0, 7); }
      c.fill();
    }
    // leaves on a windy day, when it isn't raining
    const blow = Math.max(0, s.wind - .35) / .65 * (1 - Math.min(1, s.rain * 2 + s.snow * 2));
    if (blow > .02) for (const l of P.leaves){
      l.x += s.dir * l.v * (28 + 45 * blow) * dt / W; l.y += (12 + Math.sin(t * .8 + l.ph) * 16) * dt / H;
      if (l.x > 1.04 || l.x < -.04){ l.x = s.dir > 0 ? -.03 : 1.03; l.y = R(0, .8); } if (l.y > 1.04) l.y = -.03;
      c.save(); c.translate(l.x * W, l.y * H); c.rotate(l.ph + Math.sin(t * .6 + l.ph) * 1.1); c.globalAlpha = .75 * Math.min(1, blow * 2); c.fillStyle = l.c;
      c.beginPath(); c.moveTo(-l.s, 0); c.quadraticCurveTo(0, -l.s * .75, l.s, 0); c.quadraticCurveTo(0, l.s * .75, -l.s, 0); c.fill(); c.restore();
    }
    c.restore();
  }
  // Ease one sky towards another, so the weather rolls in over a few seconds
  function ease(from, to, dt, secs){ const k = 1 - Math.exp(-Math.min(dt, .25) / (secs / 3)); for (const x of KEYS) from[x] += (to[x] - from[x]) * k; from.dir = to.dir; return from; }
  const same = (a, b) => !!a && !!b && KEYS.every(k => Math.abs(a[k] - b[k]) < .012);
  return {KEYS, sun, lights, grade, pool, paint, ease, same};
})();

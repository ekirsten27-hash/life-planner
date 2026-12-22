/* ===== Tonight's real moon (22 Dec) =====
   Works out the real phase and the rise and set times on the device (short form of
   Meeus, Astronomical Algorithms), so it needs no internet. South of the equator the
   moon is seen the other way up, so a growing moon is lit on the left. */
const mnRad = Math.PI / 180, mnMod = x => ((x % 360) + 360) % 360, MN_KEY = "h:Tonight's moon";
function mnPos(ms){
  const T = (ms / 86400000 + 2440587.5 - 2451545 + 0.0008) / 36525, s = d => Math.sin(d * mnRad);
  const L = 218.3165 + 481267.8813 * T, D = 297.8502 + 445267.1115 * T, M = 357.5291 + 35999.0503 * T, A = 134.9634 + 477198.8676 * T, F = 93.2721 + 483202.0175 * T;
  const lon = L + 6.2888*s(A) + 1.274*s(2*D-A) + .6583*s(2*D) + .2136*s(2*A) - .1851*s(M) - .1143*s(2*F) + .0588*s(2*D-2*A) + .0572*s(2*D-M-A) + .0533*s(2*D+A)
    + .0458*s(2*D-M) + .041*s(A-M) - .0347*s(D) - .0304*s(M+A) + .0153*s(2*D-2*F) - .0125*s(A+2*F) + .011*s(A-2*F) + .0107*s(4*D-A) + .01*s(3*A) + .0085*s(4*D-2*A);
  const lat = 5.1281*s(F) + .2806*s(A+F) + .2777*s(A-F) + .1732*s(2*D-F) + .0554*s(2*D-A+F) + .0463*s(2*D-A-F) + .0326*s(2*D+F) + .0172*s(2*A+F);
  const sun = 280.4665 + 36000.7698 * T + 1.9146*s(M) + .02*s(2*M);
  return {lon:mnMod(lon), lat, sun:mnMod(sun), T};
}
const mnAge = ms => { const p = mnPos(ms); return mnMod(p.lon - p.sun); };   // 0 new, 90 first quarter, 180 full, 270 last quarter
function mnAlt(ms, la, lo){
  const {lon, lat, T} = mnPos(ms), e = (23.4393 - .013 * T) * mnRad, l = lon * mnRad, b = lat * mnRad;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)), dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const gst = 280.46062 + 360.98564737 * (ms / 86400000 + 2440587.5 - 2451545), H = (gst + lo) * mnRad - ra;
  return Math.asin(Math.sin(la * mnRad) * Math.sin(dec) + Math.cos(la * mnRad) * Math.cos(dec) * Math.cos(H)) / mnRad - .125;   // .125 = size, haze and distance together
}
// The next time the moon reaches an angle
function mnNext(ms, target){
  const off = t => mnMod(mnAge(t) - target + 180) - 180;
  let t = ms + mnMod(target - mnAge(ms)) / 360 * 29.530589 * 86400000;
  for (let i = 0; i < 6; i++) t -= off(t) / 360 * 29.530589 * 86400000;
  return t < ms ? mnNext(ms + 5 * 86400000, target) : t;
}
function mnTonight(now){
  now = now || new Date();
  const noon = new Date(now); if (now.getHours() < 5) noon.setDate(noon.getDate() - 1); noon.setHours(12, 0, 0, 0);
  const nine = new Date(noon); nine.setHours(21); const at = Math.max(+now, +nine), end = +noon + 86400000;
  const loc = (items.get("settings") || {}).wxLoc || {lat:-26.2, lon:28.05};
  const age = mnAge(at), lit = Math.round((1 - Math.cos(age * mnRad)) / 2 * 100);
  const main = [["New moon", 0], ["First quarter", 90], ["Full moon", 180], ["Last quarter", 270]].find(([, a]) => mnNext(+noon, a) < end);
  const name = main ? main[0] : age < 90 ? "Waxing crescent" : age < 180 ? "Waxing gibbous" : age < 270 ? "Waning gibbous" : "Waning crescent";
  const times = []; let prev = mnAlt(+noon, loc.lat, loc.lon);
  for (let t = +noon + 600000; t <= end; t += 600000){ const a = mnAlt(t, loc.lat, loc.lon); if ((a > 0) !== (prev > 0)){ const d = new Date(t - 600000 * Math.abs(a) / (Math.abs(a) + Math.abs(prev))); times.push([a > 0 ? "Rises" : "Sets", pad(d.getHours()) + ":" + pad(d.getMinutes())]); } prev = a; }
  return {age, lit, name, times, south:loc.lat < 0, noon:+noon};
}
/* The moon itself: a lit ball, pixel by pixel, with its dark seas and bright craters */
const MN_SEAS = [[-.32,.42,.3],[.2,.42,.2],[.36,.14,.24],[.72,.3,.12],[.6,-.1,.19],[.4,-.26,.12],[-.14,-.3,.2],[-.46,-.36,.13],[-.6,.1,.3],[-.66,.36,.18],[-.36,-.04,.2],[.02,.05,.1]];
const MN_SPOTS = [[-.12,-.7,.05],[-.3,.14,.05],[-.6,.13,.03],[.1,-.45,.03],[.5,-.55,.04],[.3,.7,.04],[-.5,-.62,.035]];
let mnTex = null;
function mnTexture(n){
  if (mnTex) return mnTex;
  const r = plSeed("moon"), G = 48, grid = Array.from({length:G * G}, r), sm = t => t * t * (3 - 2 * t);
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j), q = (a, b) => grid[((b % G + G) % G) * G + (a % G + G) % G]; return (q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v; };
  mnTex = new Float32Array(n * n);
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++){ const x = (px + .5) / n * 2 - 1, y = 1 - (py + .5) / n * 2; if (x * x + y * y > 1) continue;
    const f = noise(x * 5 + 9, y * 5 + 9) * .5 + noise(x * 12, y * 12 + 30) * .3 + noise(x * 30 + 7, y * 30) * .2;
    let sea = 0; const wx = x + (noise(x * 3 + 20, y * 3) - .5) * .2, wy = y + (noise(x * 3, y * 3 + 20) - .5) * .2;
    for (const [sx, sy, sr] of MN_SEAS) sea += Math.exp(-1.5 * ((wx - sx) ** 2 + (wy - sy) ** 2) / (sr * sr));
    sea = sm(plClamp((sea - .22) / .75, 0, 1)) * (.8 + f * .4);
    let v = .84 + (f - .5) * .2 - sea * .27;
    for (const [sx, sy, sr] of MN_SPOTS){ const dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy); if (d < sr * 1.3) v += .15 * (1 - sm(plClamp((d / sr - .6) / .7, 0, 1))); if (d >= sr && sy < -.6 && sx > -.2 && d < .6) v += .1 * (1 - d / .6) * Math.pow(Math.abs(Math.cos(Math.atan2(dy, dx) * 4.5)), 14); }
    mnTex[py * n + px] = v; }
  return mnTex;
}
function moonPic(age, south, label){
  const n = 220, cv = h("canvas",{width:n, height:n, role:"img", "aria-label":label}), c = cv.getContext("2d"), im = c.createImageData(n, n), tex = mnTexture(n), sx = Math.sin(age * mnRad), sz = -Math.cos(age * mnRad);
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++){ const x = (px + .5) / n * 2 - 1, y = 1 - (py + .5) / n * 2, rr = x * x + y * y; if (rr > 1) continue;
    const z = Math.sqrt(1 - rr), lit = plClamp((x * sx + z * sz + .03) / .22, 0, 1), v = tex[py * n + px], edge = plClamp((1 - Math.sqrt(rr)) * n / 2, 0, 1);
    const to = south ? (n - 1 - py) * n + (n - 1 - px) : py * n + px, b = v * (.86 + .14 * z), i = to * 4;
    im.data[i] = lit * b * 285 + (1 - lit) * v * 44; im.data[i+1] = lit * b * 274 + (1 - lit) * v * 74; im.data[i+2] = lit * b * 240 + (1 - lit) * v * 84; im.data[i+3] = 255 * edge * (lit + (1 - lit) * .5); }
  c.putImageData(im, 0, 0); return cv;
}
const mnWhen = m => m.times.length ? m.times.map(([a, t], i) => (i ? a.toLowerCase() : a) + " " + t).join(", ") : "";
const mnScene = (m, big) => h("div",{class:"moon-sky" + (big ? " big" : ""), style:"--lit:" + (.12 + m.lit / 100 * .6).toFixed(2)}, h("div",{class:"moon-ball"}, moonPic(m.age, m.south, m.name + ", " + m.lit + "% lit")));
function moonCard(){
  const m = mnTonight();
  return h("div",{class:"card c-today moon-card",role:"button",tabindex:"0",onclick:moonSheet,onkeydown:e=>{ if (e.key === "Enter" && e.target === e.currentTarget) moonSheet(); }},
    mnScene(m), h("div",{class:"moon-txt"}, h("h2",null,"Tonight's moon"), h("div",{class:"moon-name"}, m.name), h("div",{class:"small"}, m.lit + "% lit"), mnWhen(m) ? h("div",{class:"small"}, mnWhen(m)) : null));
}
function moonSheet(){
  const m = mnTonight(), f = $("#dlg-form"), now = Date.now();
  const next = [["Full moon",180],["Last quarter",270],["New moon",0],["First quarter",90]].map(([l, a]) => [l, mnNext(now, a), a]).sort((a, b) => a[1] - b[1]);
  f.replaceChildren(mnScene(m, true),
    h("h2",null, m.name), h("div",null, m.lit + "% of the moon is lit tonight. " + (mnWhen(m) ? mnWhen(m) + "." : "")),
    h("div",{class:"list"}, next.map(([l, t, a]) => { const d = ymd(new Date(t)); return h("div",{class:"item moon-next"}, moonPic(a, m.south, ""), h("div",{class:"grow"}, h("div",{class:"t"}, l), h("div",{class:"small muted"}, nice(d) + " · " + rel(diffDays(todayStr(), d))))); })),
    h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"Close")));
  f.onsubmit = e => e.preventDefault(); $("#dlg").showModal();
}
if (!TIDY_KEEP.includes(MN_KEY)) TIDY_KEEP.push(MN_KEY);
{
  const _viewTodayMoon = viewToday;
  viewToday = function(){
    const out = _viewTodayMoon(); if (!Array.isArray(out)) return out;
    const flat = out.flat(Infinity).filter(Boolean), pref = items.get(todayLayoutId()) || {};
    if (!pref.tidy && (pref.hidden || []).includes(MN_KEY)) return flat;
    // after the weather, or after the important things when there is no weather card
    const first = ["hero", "attn", "h:Today's doses", "h:Today", "h:Tomorrow", WX_KEY];
    let at = -1; flat.forEach((el, i) => { if (el.id === "today-doses" || el.id === "today-weather" || first.includes(todayKey2(el))) at = i; });
    flat.splice(at + 1, 0, moonCard());
    return flat;
  };
  VIEWS.today = viewToday;
}

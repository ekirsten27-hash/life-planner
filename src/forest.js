/* ===== Living forest (22 Dec) =====
   The forest follows the real sun, moon and weather at El's weather place.
   The sun and moon are worked out on the device, so day and night work without internet.
   The weather is the same forecast as the Weather card. Painting: skyfx.js and scene.js. */
const FO_KEY = "lp-living", foOn = () => lsGet(FO_KEY, "1") === "1";
const foClamp = v => Math.min(1, Math.max(0, v)), foStep = (a, b, v) => { const x = foClamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const foPlace = () => (items.get("settings") || {}).wxLoc || {lat:-26.2, lon:28.05, name:"Johannesburg"};
// Height of the sun above the horizon, in degrees
function foSunAlt(ms, la, lo){
  const p = mnPos(ms), e = (23.4393 - .013 * p.T) * mnRad, l = p.sun * mnRad;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l));
  const H = (280.46062 + 360.98564737 * (ms / 86400000 + 2440587.5 - 2451545) + lo) * mnRad - ra;
  return Math.asin(Math.sin(la * mnRad) * Math.sin(dec) + Math.cos(la * mnRad) * Math.cos(dec) * Math.cos(H)) / mnRad;
}
const FO_RAIN = {51:.2,53:.3,55:.4,61:.35,63:.6,65:1,66:.4,67:.7,80:.4,81:.6,82:1,95:.8,96:.9,99:1}, FO_SNOW = {71:.4,73:.7,75:1}, FO_CLOUD = {0:0,1:.12,2:.35,3:.8,45:.7,48:.7};
// The weather now. An old forecast still knows what this hour should be like.
function foWeather(){
  const d = wxFresh(); if (!d) return null;
  if (Date.now() - d.t < 90 * 60000) return {code:d.cur.weather_code, wind:d.cur.wind_speed_10m || 0, from:d.cur.wind_direction_10m};
  const H = d.hourly, i = H && H.time ? H.time.findIndex(t => t.slice(0, 13) === wxNow(d).slice(0, 13)) : -1;
  return i < 0 || H.weather_code[i] == null ? null : {code:H.weather_code[i], wind:0, from:null};
}
function foSky(){
  const p = foPlace(), now = Date.now(), alt = foSunAlt(now, p.lat, p.lon), up = foSunAlt(now + 600000, p.lat, p.lon) > alt, w = foWeather();
  const night = foStep(-4, -11, alt), gold = foStep(-7, -1, alt) * foStep(13, 4, alt), code = w ? w.code : 0;
  const rain = FO_RAIN[code] || 0, snow = FO_SNOW[code] || 0;
  return {day:foStep(-3, 9, alt) * (1 - gold * .5), gold, morning:up ? 1 : 0, night, cloud:FO_CLOUD[code] == null ? .9 : FO_CLOUD[code], rain, snow, fog:code === 45 || code === 48 ? 1 : 0,
    wind:foClamp((w ? w.wind : 0) / 45), dir:w && w.from != null && w.from < 180 ? -1 : 1,
    moon:mnAlt(now, p.lat, p.lon) > 0 ? (1 - Math.cos(mnAge(now) * mnRad)) / 2 : 0};
}
function foWords(){
  const s = foSky(), w = foWeather();
  const when = s.night > .6 ? "night" : s.gold > .5 ? (s.morning ? "sunrise" : "sunset") : s.night > .05 ? (s.morning ? "dawn" : "dusk") : "daytime";
  return wxCap(when) + (w ? ", " + wxLabel(w.code).toLowerCase() : "");
}

/* A look at another sky for a minute */
const FO_BASE = {day:0, gold:0, morning:0, night:0, cloud:0, rain:0, snow:0, fog:0, wind:.1, dir:1, moon:0};
const FO_SHOW = [["Sunrise",{gold:1, morning:1, day:.3}],["Sunny",{day:1}],["Sunset",{gold:1, day:.3}],["Night",{night:1, moon:1}],["Rain",{day:1, cloud:.9, rain:.7, wind:.3}],["Mist",{day:1, cloud:.7, fog:1}],["Windy",{day:1, cloud:.2, wind:.9}],["Snow",{day:1, cloud:.8, snow:.8}]];
let foShow = null, foShowT = 0;
function foPreview(name){
  clearTimeout(foShowT); foShow = name;
  if (name) foShowT = setTimeout(() => { foPreview(null); }, 60000);
  forestTick(true);
  document.querySelectorAll(".fo-show button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === (foShow || "Now"))));
}

let foNow = null;   // the sky being shown, or null when switched off
function forestTick(quick){
  const pick = foShow && FO_SHOW.find(x => x[0] === foShow);
  foNow = !foOn() ? null : pick ? {...FO_BASE, ...pick[1]} : foSky();
  if (window.LP_SCENE) LP_SCENE.setSky(foNow, quick ? 2.5 : 8);
  forestHead();
}

/* The picture at the top of each page gets the same light and weather */
let foHead = null;
function forestHead(){
  const sc = document.querySelector("section.view .v-scene.art-head"), r = document.documentElement;
  r.classList.toggle("sky-live", !!foNow);
  if (!foNow || !sc){ if (foHead){ foHead.fx.remove(); foHead.tint.remove(); foHead = null; } return; }
  const s = foNow, S = SKYFX.sun(s), grey = Math.max(s.cloud * .5, s.rain * .6, s.fog * .5, s.snow * .5);
  r.style.setProperty("--sky-pic", `brightness(${(1 + .2 * s.day + .1 * S + .12 * s.gold - .12 * s.night - .1 * grey).toFixed(2)}) saturate(${(1 + .08 * S - .4 * grey).toFixed(2)})`);
  if (!foHead || foHead.sc !== sc || !foHead.fx.isConnected){
    if (foHead){ foHead.fx.remove(); foHead.tint.remove(); }
    const tint = h("div",{class:"sky-tint","aria-hidden":"true"}, h("i",{class:"day"}), h("i",{class:"am"}), h("i",{class:"pm"}), h("i",{class:"night"}), h("i",{class:"grey"}));
    foHead = {sc, tint, fx:h("canvas",{class:"sky-fx","aria-hidden":"true"}), pool:null, w:0, hh:0};
    sc.append(tint, foHead.fx);
  }
  const set = (k, v) => { foHead.tint.querySelector("." + k).style.opacity = v.toFixed(3); };
  set("day", S); set("am", s.gold * s.morning * (1 - s.cloud * .5)); set("pm", s.gold * (1 - s.morning) * (1 - s.cloud * .5)); set("night", s.night); set("grey", grey);
}
if (window.LP_SCENE) LP_SCENE.onframe = (t, dt, sky, still) => {
  if (!foHead || !sky || !foHead.fx.isConnected) return;
  const b = foHead.sc.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight || !b.width) return;
  const cv = foHead.fx, D = Math.min(1.5, devicePixelRatio || 1), w = Math.round(b.width), hh = Math.round(b.height);
  if (w !== foHead.w || hh !== foHead.hh){ foHead.w = w; foHead.hh = hh; cv.width = w * D; cv.height = hh * D; foHead.pool = SKYFX.pool(w, hh); }
  const c = cv.getContext("2d"); c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, w, hh);
  if (!still) SKYFX.paint(c, w, hh, t, dt, sky, foHead.pool);
};

{
  const _renderForest = render;
  render = function(){ _renderForest(); forestTick(); };
  const _enhanceForest = enhanceView;
  enhanceView = function(root){ _enhanceForest(root); forestHead(); };
  const _loadWeatherForest = loadWeather;
  loadWeather = async function(force){ const was = wxState.data; await _loadWeatherForest(force); if (wxState.data !== was) forestTick(); };
}
// The sun moves on, and the forecast is fetched again when it is half an hour old
const foMinute = () => { if (document.hidden) return; if (foOn() && !ARRMODE && !$("#dlg").open) loadWeather(false); forestTick(); };
setInterval(foMinute, 60000);
document.addEventListener("visibilitychange", foMinute);

/* Settings card */
{
  const g = SET_GROUPS.find(([, names]) => names.includes("Background")); if (g) g[1].push("Living forest");
  const _viewSettingsForest = viewSettings;
  viewSettings = function(){
    const out = _viewSettingsForest(); if (!Array.isArray(out)) return out;
    const has = (items.get("settings") || {}).wxLoc, on = foOn();
    out.splice(1, 0, h("div",{class:"card"}, h("h2",null,"Living forest"),
      h("div",{class:"small muted"},"The forest follows your real sunrise, sunset and weather. It is always soft and slow, with no lightning or flashing."),
      h("div",{class:"filters"}, [["1","On"],["0","Off"]].map(([k, l]) => h("button",{type:"button","aria-pressed":String((on ? "1" : "0") === k),onclick:()=>{ lsSet(FO_KEY, k); foPreview(null); render(); }}, l))),
      on ? h("div",{class:"small"}, "Right now: " + foWords() + (has ? " (" + (has.name || "your place") + ")." : ".")) : null,
      on && !has ? h("div",{class:"small muted"},"Add your town so it can follow the weather too. Until then it uses Johannesburg's sunrise and sunset.") : null,
      on && !has ? h("div",null, h("button",{type:"button",class:"btn small",onclick:setWeatherPlace},"Add my town")) : null,
      on ? h("div",null, h("div",{class:"small muted",style:"margin-bottom:6px"},"See another sky for a minute:"),
        h("div",{class:"filters fo-show"}, [["Now"]].concat(FO_SHOW).map(([k]) => h("button",{type:"button","data-k":k,"aria-pressed":String(k === (foShow || "Now")),onclick:()=>foPreview(k === "Now" ? null : k)}, k)))) : null));
    return out;
  };
  VIEWS.settings = viewSettings;
}

/* ===== Weather on Today, told in words (22 Dec) =====
   A sky-coloured panel with the temperature now, then the rest of the day, tomorrow and the week
   as short sentences, plus what to do about it. Tapping the greeting pill jumps to the card. */
const WX_KEY = "h:Weather";
if (!TIDY_KEEP.includes(WX_KEY)) TIDY_KEEP.push(WX_KEY);

function wxFresh(){
  const loc = (items.get("settings") || {}).wxLoc, d = wxState.data;
  return loc && d && d.cur && d.daily && d.key === loc.lat + "," + loc.lon ? d : null;
}
const wxNum = v => v == null || isNaN(v) ? null : Math.round(v);
const wxDeg = v => wxNum(v) == null ? "–" : wxNum(v) + "°";
// Time at the chosen place, as "YYYY-MM-DDTHH:MM", to match the forecast's own times
const wxNow = d => d.off == null ? todayStr() + "T" + pad(new Date().getHours()) + ":00" : new Date(Date.now() + d.off * 1000).toISOString().slice(0, 16);
const wxDayAt = d => d.daily.time ? d.daily.time.indexOf(wxNow(d).slice(0, 10)) : 0;
const wxKind = (code, day) => { const k = (WX[code] || ["", "cloud"])[1]; return day === 0 && (k === "sun" || k === "part") ? "moon" : k; };
const wxFrom = deg => deg == null ? "" : " from the " + ["north","north-east","east","south-east","south","south-west","west","north-west"][Math.round(deg / 45) % 8];
const wxUv = v => v < 3 ? "low" : v < 6 ? "medium" : v < 8 ? "high" : v < 11 ? "very high" : "extreme";
const wxFeel = t => t < 10 ? "cold" : t < 16 ? "cool" : t < 22 ? "mild" : t < 28 ? "warm" : t < 33 ? "hot" : "very hot";
const wxLabel = code => (WX[code] || ["Cloudy"])[0];
const wxCap = s => s.charAt(0).toUpperCase() + s.slice(1);
const wxAnd = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const wxWeekday = t => ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][new Date(t + "T12:00").getDay()];
const wxWet = code => ["rain", "storm", "snow"].includes(wxKind(code));
const wxRange = (lo, hi) => lo === hi ? "around " + wxDeg(hi) : wxDeg(lo) + " to " + wxDeg(hi);
WXI.moon = '<path d="M41 38.5A17 17 0 0 1 25.5 15.5 17 17 0 1 0 41 38.5z" fill="#ffe6a6"/>';
let wxWeekOpen = false;

// What falls, in words: "Thunderstorms are", "Snow is" or "Rain is"
function wxFalls(codes){
  const kinds = codes.map(c => wxKind(c));
  return kinds.includes("storm") ? ["thunderstorms", "are"] : kinds.includes("snow") ? ["snow", "is"] : ["rain", "is"];
}
function wxRainText(pop, codes, from){
  const [what, is] = wxFalls(codes), at = from ? " from about " + from : "";
  if (pop == null) return codes.some(wxWet) ? wxCap(what) + " " + is + " expected." : "";
  if (pop >= 60) return wxCap(what) + " " + is + " likely" + at + " (" + pop + "%).";
  if (pop >= 30) return wxCap(what) + " " + is + " possible" + at + " (" + pop + "%).";
  return pop >= 15 ? "There's only a small chance of rain (" + pop + "%)." : "It should stay dry.";
}
const wxCount = list => { const n = {}; list.forEach(x => { n[x] = (n[x] || 0) + 1; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; };

// The rest of today in parts (this afternoon, this evening, tonight), from the hourly forecast
function wxParts(d){
  const H = d.hourly, now = wxNow(d); if (!H || !H.time) return [];
  const from = H.time.findIndex(t => t.slice(0, 13) >= now.slice(0, 13)); if (from < 0) return [];
  const partOf = t => { const n = +t.slice(11, 13); return n >= 5 && n < 12 ? "morning" : n >= 12 && n < 18 ? "afternoon" : n >= 18 && n < 22 ? "evening" : "night"; };
  const parts = [];
  for (let i = from; i < H.time.length; i++){
    const name = partOf(H.time[i]), last = parts[parts.length - 1];
    if (last && last.name === name) last.at.push(i);
    else { if (last && last.name === "night" && (parts.length > 1 || last.day !== H.time[i].slice(0, 10) || !+now.slice(11, 13) || +now.slice(11, 13) >= 5)) break; if (parts.length > 4) break; parts.push({name, day:H.time[i].slice(0, 10), at:[i]}); }
  }
  return parts.map(p => {
    const temps = p.at.map(i => wxNum(H.temperature_2m[i])).filter(v => v != null), codes = p.at.map(i => H.weather_code[i]);
    if (!temps.length) return null;
    const pops = p.at.map(i => wxNum((H.precipitation_probability || [])[i])), known = pops.filter(v => v != null), pop = known.length ? Math.max(...known) : null;
    const lo = Math.min(...temps), hi = Math.max(...temps), wet = pop == null ? codes.some(wxWet) : pop >= 30;
    const first = pop != null && pop >= 30 ? pops.findIndex(v => v >= (pop >= 60 ? 60 : 30)) : -1;
    const start = first > 0 ? H.time[p.at[first]].slice(11, 16) : "";
    const dry = codes.filter(c => !wxWet(c)), sky = dry.length ? wxLabel(+wxCount(dry)) : "Cloudy";
    const wetCodes = codes.filter(wxWet), icon = wet && wetCodes.length ? +wxCount(wetCodes) : dry.length ? +wxCount(dry) : 3;
    return {name:p.name, title:p.name === "night" ? (p.at[0] === from && +now.slice(11, 13) < 5 ? "Rest of the night" : "Tonight") : "This " + p.name, icon:wxKind(icon, p.name === "night" ? 0 : 1), lo, hi, pop, wet, start, codes,
      text:(p.name === "night" ? sky + ", dropping to " + wxDeg(lo) + "." : sky + " and " + wxFeel(hi) + ", " + wxRange(lo, hi) + ".") + " " + wxRainText(pop, codes, start)};
  }).filter(Boolean);
}

// A whole day in one or two sentences
function wxDayText(D, j){
  const code = D.weather_code[j], pop = wxNum((D.precipitation_probability_max || [])[j]), hi = wxNum(D.temperature_2m_max[j]), lo = wxNum(D.temperature_2m_min[j]);
  return (wxWet(code) ? wxCap(wxFeel(hi)) : wxLabel(code) + " and " + wxFeel(hi)) + ", " + wxRange(lo, hi) + ". " + wxRainText(pop, [code], "");
}

function wxWeekText(D, at){
  const days = (D.time || []).map((t, j) => ({t, j})).slice(at + 1).filter(x => wxNum(D.temperature_2m_max[x.j]) != null); if (days.length < 2) return "";
  const hi = x => wxNum(D.temperature_2m_max[x.j]), top = days.reduce((a, b) => hi(b) > hi(a) ? b : a), low = days.reduce((a, b) => hi(b) < hi(a) ? b : a);
  const wet = days.filter(x => ((D.precipitation_probability_max || [])[x.j] || 0) >= 60).map(x => wxWeekday(x.t));
  return (hi(top) - hi(low) < 3 ? "Much the same each day, " + wxRange(hi(low), hi(top)) + " at the warmest. "
      : wxWeekday(top.t) + " looks warmest at " + wxDeg(hi(top)) + ", and " + wxWeekday(low.t) + " coolest at " + wxDeg(hi(low)) + ". ")
    + (!wet.length ? "No day looks very wet." : wet.length === days.length ? "Rain is likely every day." : "Rain is likely on " + wxAnd(wet) + ".");
}

function weatherCard(){
  const d = wxFresh(); if (!d) return null;
  const at = wxDayAt(d); if (at < 0) return null;   // saved forecast is too old to show
  const c = d.cur, D = d.daily, day = k => D[k] ? D[k][at] : null, now = wxNow(d), hour = +now.slice(11, 13), loc = items.get("settings").wxLoc;
  const parts = wxParts(d), kind = wxKind(c.weather_code, c.is_day), today = parts.filter(p => p.name !== "night" || hour < 5);
  const temp = wxNum(c.temperature_2m), feels = wxNum(c.apparent_temperature), wind = wxNum(c.wind_speed_10m), hum = wxNum(c.relative_humidity_2m), uv = wxNum(day("uv_index_max"));
  const hiLeft = Math.max(temp, ...today.map(p => p.hi)), wetPart = parts.find(p => p.pop >= 60), rainNow = wxWet(c.weather_code);
  const time = k => day(k) ? day(k).slice(11, 16) : "";

  // Now, in words
  const head = (rainNow ? wxCap(wxFeel(temp)) + " with " + wxLabel(c.weather_code).toLowerCase() : wxLabel(c.weather_code) + " and " + wxFeel(temp)) + (rainNow || !wetPart ? "" : ", with " + wxFalls(wetPart.codes)[0] + " likely " + (wetPart.start ? "from " + wetPart.start : wetPart === parts[0] ? "soon" : wetPart.title.toLowerCase()));
  const air = wind == null ? "" : wind < 6 ? "hardly any wind" : wind < 20 ? "a light breeze" + wxFrom(c.wind_direction_10m) : wind < 35 ? "a fresh breeze" + wxFrom(c.wind_direction_10m) : "a strong wind" + wxFrom(c.wind_direction_10m);
  const story = [
    (feels == null || Math.abs(feels - temp) < 2 ? "It feels like " + wxDeg(feels == null ? temp : feels) : "It feels more like " + wxDeg(feels)) + (air ? ", with " + air + (wind >= 6 ? " (" + wind + " km/h)" : "") : "") + ".",
    hum == null ? "" : hum >= 75 ? "The air is humid." : hum <= 30 ? "The air is dry." : "",
    hiLeft > temp ? "It will still climb to " + wxDeg(hiLeft) + " today." : hour >= 12 ? "The warmest part of the day has passed." : "",
    time("sunrise") && now.slice(11, 16) < time("sunrise") ? "The sun rises at " + time("sunrise") + "." : time("sunset") && now.slice(11, 16) < time("sunset") ? "The sun sets at " + time("sunset") + "." : ""
  ].filter(Boolean).join(" ");

  // What to do about it
  const tips = [];
  if (hiLeft >= 30) tips.push(["💧", "Drink plenty of water, since heat and dehydration can be seizure triggers. Extra water for Lienke and " + (petIds().length > 1 ? "the dogs" : petsTitle()) + " too."]);
  if (wetPart) tips.push(["🧺", wetPart.start && !rainNow ? "Bring the washing in before " + wetPart.start + "." : "Keep the washing inside."]);
  if (uv >= 6 && hour < 16) tips.push(["🧢", "The sun is strong today (UV " + uv + ", " + wxUv(uv) + "). Hat and sunscreen for Lienke if you go out."]);
  if (wind >= 35) tips.push(["🍃", "It's windy. Bring in anything loose outside."]);
  if (parts.some(p => p.lo <= 8)) tips.push(["🧦", "It gets cold. Dress Lienke in an extra warm layer."]);

  const row = (icon, title, text) => h("li",{class:"wx-row"}, wxSvg(icon), h("div",null, h("b",null, title), h("div",null, text)));
  const tm = at + 1, hasTm = D.time && D.time[tm] && wxNum(D.temperature_2m_max[tm]) != null, week = wxWeekText(D, at);
  const mins = Math.round((Date.now() - d.t) / 60000), sky = kind === "moon" ? "night" : !c.is_day ? "dusk" : kind === "sun" || kind === "part" ? "sun" : ["rain", "storm", "snow"].includes(kind) ? "rain" : "cloud";
  return h("div",{class:"card c-today wx-card",id:"today-weather"},
    h("div",{class:"wx-sky sky-" + sky},
      h("div",{class:"wx-top"}, h("h2",null,"Weather"), h("button",{class:"wx-place",type:"button",onclick:setWeatherPlace,"aria-label":"Change weather place, now " + (loc.name || "not named")}, (loc.name || "Place") + " ✎")),
      h("div",{class:"wx-now"}, h("div",{class:"wx-t"}, wxDeg(temp)), wxSvg(kind)),
      h("div",{class:"wx-head"}, head),
      h("p",{class:"wx-story"}, story)),
    parts.length || hasTm ? h("ul",{class:"wx-rows"},
      parts.map(p => row(p.icon, p.title, p.text)),
      hasTm ? row(wxKind(D.weather_code[tm]), "Tomorrow", wxDayText(D, tm)) : null) : null,
    tips.length ? h("div",{class:"wx-good"}, h("b",null,"Good to know"), h("ul",null, tips.map(([e, t]) => h("li",null, h("span",{"aria-hidden":"true"}, e), h("span",null, t))))) : null,
    week ? h("div",{class:"wx-week"}, h("b",null,"The week ahead"), h("div",null, week),
      h("details",{open:wxWeekOpen || null, ontoggle:e => { wxWeekOpen = e.currentTarget.open; }}, h("summary",null,"See each day"),
        h("ul",{class:"wx-rows"}, D.time.map((t, j) => j > at && wxNum(D.temperature_2m_max[j]) != null ? row(wxKind(D.weather_code[j]), wxWeekday(t), wxDayText(D, j)) : null)))) : null,
    mins > 60 ? h("div",{class:"small muted"}, "Last updated " + (mins < 120 ? "an hour" : mins < 2880 ? Math.round(mins / 60) + " hours" : Math.round(mins / 1440) + " days") + " ago.") : null);
}

/* The card sits after the important things (doses, today, tomorrow), or after the greeting if those aren't there */
{
  const _viewTodayWx = viewToday;
  viewToday = function(){
    const out = _viewTodayWx(); if (!Array.isArray(out)) return out;
    const flat = out.flat(Infinity).filter(Boolean), pref = items.get(todayLayoutId()) || {};
    if (!pref.tidy && (pref.hidden || []).includes(WX_KEY)) return flat;
    const c = weatherCard(); if (!c) return flat;
    const first = ["hero", "attn", "h:Today's doses", "h:Today", "h:Tomorrow"];
    let at = -1; flat.forEach((el, i) => { if (el.id === "today-doses" || first.includes(todayKey2(el))) at = i; });
    flat.splice(at + 1, 0, c);
    return flat;
  };
  VIEWS.today = viewToday;
}

/* Greeting: a short pill, and no second copy of the weather when the card is showing */
{
  const _tweakTodayWx = tweakToday;
  tweakToday = function(view){
    _tweakTodayWx(view);
    const d = wxFresh(), at = d ? wxDayAt(d) : -1; if (at < 0) return;
    const pill = view.querySelector(".ux-wx"), card = view.querySelector(".wx-card"), hero = view.querySelector(":scope > .card.hero");
    if (pill){
      pill.textContent = wxDeg(d.cur.temperature_2m) + " · " + wxLabel(d.cur.weather_code);
      // a fresh button, because the old one opens "Where are you?" when tapped
      if (card) pill.replaceWith(h("button",{type:"button",class:"ux-wx",title:"See more weather",onclick:() => card.scrollIntoView({behavior:"smooth", block:"start"})}, pill.textContent));
    }
    if (card && hero){
      hero.querySelectorAll(".wx-tip, .wx").forEach(el => el.remove());   // the card has its own tips
      if (pill) hero.hidden = true;
    }
  };
}

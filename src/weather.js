/* ===== More weather on Today (22 Dec) =====
   A Weather card: now, the next 12 hours, today's details and the next 7 days.
   The greeting pill also shows the high, low and chance of rain; tapping it jumps to the card. */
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
const wxWind = deg => deg == null ? "" : ["north","north-east","east","south-east","south","south-west","west","north-west"][Math.round(deg / 45) % 8];
const wxUv = v => v < 3 ? "low" : v < 6 ? "medium" : v < 8 ? "high" : v < 11 ? "very high" : "extreme";
WXI.moon = '<path d="M41 38.5A17 17 0 0 1 25.5 15.5 17 17 0 1 0 41 38.5z" fill="#ffe6a6"/>';

function weatherCard(){
  const d = wxFresh(); if (!d) return null;
  const at = wxDayAt(d); if (at < 0) return null;   // saved forecast is too old to show
  const c = d.cur, D = d.daily, day = k => D[k] ? D[k][at] : null, now = wxNow(d), loc = items.get("settings").wxLoc;
  const strip = (label, cells) => h("div",{class:"wx-strip",role:"list","aria-label":label,tabindex:"0"}, cells);
  const cell = (top, kind, main, sub, rain, name) => h("div",{class:"wx-cell",role:"listitem","aria-label":name},
    h("div",{class:"wx-when"}, top), wxSvg(kind), h("div",{class:"wx-main"}, main, sub ? h("span",{class:"muted"}, " " + sub) : null),
    h("div",{class:"wx-pop"}, rain == null ? "" : "💧" + rain + "%"));

  let hours = [];
  if (d.hourly && d.hourly.time){
    const H = d.hourly, from = H.time.findIndex(t => t.slice(0, 13) >= now.slice(0, 13));
    if (from >= 0) hours = H.time.slice(from, from + 12).map((t, i) => {
      const j = from + i, when = i ? t.slice(11, 16) : "Now", pop = wxNum((H.precipitation_probability || [])[j]);
      return cell(when, wxKind(H.weather_code[j], H.is_day[j]), wxDeg(H.temperature_2m[j]), null, pop,
        when + ", " + (WX[H.weather_code[j]] || [""])[0] + ", " + wxDeg(H.temperature_2m[j]) + (pop == null ? "" : ", " + pop + "% chance of rain"));
    });
  }
  const days = (D.time || []).slice(at).map((t, i) => {
    const j = at + i, when = i ? DAY[new Date(t + "T12:00").getDay()].slice(0, 3) : "Today", pop = wxNum((D.precipitation_probability_max || [])[j]);
    return cell(when, wxKind(D.weather_code[j]), wxDeg(D.temperature_2m_max[j]), wxDeg(D.temperature_2m_min[j]), pop,
      when + ", " + (WX[D.weather_code[j]] || [""])[0] + ", high " + wxDeg(D.temperature_2m_max[j]) + ", low " + wxDeg(D.temperature_2m_min[j]) + (pop == null ? "" : ", " + pop + "% chance of rain"));
  });

  const fact = (l, v, s) => v == null ? null : h("div",{class:"wx-fact"}, h("div",{class:"small muted"}, l), h("div",{class:"wx-v"}, v), s ? h("div",{class:"small muted"}, s) : null);
  const rain = wxNum(day("precipitation_probability_max")), mm = day("precipitation_sum"), uv = wxNum(day("uv_index_max")), hum = wxNum(c.relative_humidity_2m), wind = wxNum(c.wind_speed_10m);
  const facts = [
    fact("Rain today", rain == null ? null : rain + "%", mm > 0 ? "about " + (mm < 1 ? "under 1" : Math.round(mm)) + " mm" : "none expected"),
    fact("Wind", wind == null ? null : wind + " km/h", c.wind_direction_10m == null ? "" : "from the " + wxWind(c.wind_direction_10m)),
    fact("UV today", uv == null ? null : String(uv), uv == null ? "" : wxUv(uv)),
    fact("Humidity", hum == null ? null : hum + "%"),
    fact("Sunrise", day("sunrise") ? day("sunrise").slice(11, 16) : null),
    fact("Sunset", day("sunset") ? day("sunset").slice(11, 16) : null)
  ].filter(Boolean);

  const mins = Math.round((Date.now() - d.t) / 60000);
  return h("div",{class:"card c-today wx-card",id:"today-weather"},
    sectionHead("Weather", h("button",{class:"btn ghost",type:"button",onclick:setWeatherPlace,"aria-label":"Change weather place"}, (loc.name || "Place") + " ✎")),
    h("div",{class:"wx-now"}, wxSvg(wxKind(c.weather_code, c.is_day)),
      h("div",{class:"wx-t"}, wxDeg(c.temperature_2m)),
      h("div",null, h("b",null, (WX[c.weather_code] || [""])[0]),
        h("div",{class:"small muted"}, "Feels like " + wxDeg(c.apparent_temperature)),
        h("div",{class:"small muted"}, "High " + wxDeg(day("temperature_2m_max")) + " · Low " + wxDeg(day("temperature_2m_min"))))),
    hours.length ? [h("div",{class:"eyebrow"},"Next 12 hours"), strip("Next 12 hours", hours)] : null,
    facts.length ? h("div",{class:"wx-facts"}, facts) : null,
    days.length > 1 ? [h("div",{class:"eyebrow"}, days.length > 6 ? "Next 7 days" : "Next few days"), strip("Next days", days)] : null,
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

/* Greeting: fuller pill, and no second copy of the weather when the card is showing */
{
  const _tweakTodayWx = tweakToday;
  tweakToday = function(view){
    _tweakTodayWx(view);
    const d = wxFresh(), at = d ? wxDayAt(d) : -1; if (at < 0) return;
    const pill = view.querySelector(".ux-wx"), card = view.querySelector(".wx-card"), hero = view.querySelector(":scope > .card.hero");
    if (pill){
      const rain = wxNum((d.daily.precipitation_probability_max || [])[at]);
      pill.textContent = wxDeg(d.cur.temperature_2m) + " · " + (WX[d.cur.weather_code] || [""])[0] + " · " + wxDeg(d.daily.temperature_2m_min[at]) + " to " + wxDeg(d.daily.temperature_2m_max[at]) + (rain == null ? "" : " · 💧" + rain + "%");
      // a fresh button, because the old one opens "Where are you?" when tapped
      if (card) pill.replaceWith(h("button",{type:"button",class:"ux-wx",title:"See more weather",onclick:() => card.scrollIntoView({behavior:"smooth", block:"start"})}, pill.textContent));
    }
    if (card && hero){
      const tip = hero.querySelector(".wx-tip"), wx = hero.querySelector(".wx");
      if (tip) card.querySelector(".wx-now").after(tip);
      if (wx) wx.remove();
      if (pill) hero.hidden = true;
    }
  };
}

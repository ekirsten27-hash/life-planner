/* ---------- Sections: colour and icon for each part of the app ---------- */
const SEC = {today:"today", more:"today", medical:"medical", emergency:"emergency", report:"medical", calendar:"calendar", tasks:"tasks",
  daughter:"lienke", money:"money", car:"car", cooking:"cooking", meals:"cooking", zubi:"zubi", documents:"documents", backup:"documents", week:"week", passwords:"passwords"};
const CAT_SEC = {Meds:"medical", Vaccination:"lienke", Birthday:"week", Appointment:"calendar", Important:"documents", Car:"car", Money:"money", Zubi:"zubi", Task:"tasks", Other:"calendar"};
const ICON = {
  news:'<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M7 9h10M7 12.5h10M7 16h6"/>',
  mind:'<path d="M12 21c-1.5-2-6-4-6-9a6 6 0 0 1 12 0c0 5-4.5 7-6 9z"/><path d="M12 8v5M9.5 10.5h5"/>',
  move:'<circle cx="13.5" cy="4.5" r="1.8"/><path d="M9 21l2.5-6 3 2.5V21M7 12l3-3.5h4l2 3.5 3 1M11.5 8.5L10 14"/>',
  today:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
  medical:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M8 11h2l1-2 2 4 1-2h2"/>',
  emergency:'<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M12 9v6M9 12h6"/>',
  calendar:'<path d="M15.5 3.5a8.5 8.5 0 1 0 5 12.5A7 7 0 0 1 15.5 3.5z"/><circle cx="18" cy="5" r=".8"/><circle cx="20.5" cy="9" r=".6"/>',
  tasks:'<path d="M5 19c8 0 14-6 14-14C11 5 5 11 5 19z"/><path d="M5 19l8-8"/>',
  lienke:'<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8c0-3 1.5-5.3 0-6.3-1.5 1-0 3.3 0 6.3zM14.2 12c3 0 5.3 1.5 6.3 0-1-1.5-3.3 0-6.3 0zM12 14.2c0 3-1.5 5.3 0 6.3 1.5-1 0-3.3 0-6.3zM9.8 12c-3 0-5.3-1.5-6.3 0 1 1.5 3.3 0 6.3 0z"/>',
  zubi:'<circle cx="7" cy="9" r="1.8"/><circle cx="11" cy="6" r="1.8"/><circle cx="15" cy="6.5" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M12 11c-3 0-5 3.5-5 6 0 1.6 1.4 2.5 3 2 1.3-.4 2.7-.4 4 0 1.6.5 3-.4 3-2 0-2.5-2-6-5-6z"/>',
  money:'<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.2 0-2.1-.6-2.6-1.6M12 6.5v1.5M12 16v1.5"/>',
  car:'<path d="M4 15l1.5-5A2 2 0 0 1 7.4 8.6h9.2a2 2 0 0 1 1.9 1.4L20 15v3h-2.5M4 15v3h2.5M6.5 18h11"/><circle cx="7.5" cy="15.5" r="1.3"/><circle cx="16.5" cy="15.5" r="1.3"/>',
  cooking:'<path d="M4 12a8 6 0 0 1 16 0z"/><path d="M10 12v6a2 2 0 0 0 4 0v-6"/><circle cx="9" cy="9" r=".9"/><circle cx="14" cy="8" r=".9"/>',
  documents:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 15h5M10 18h3"/>',
  passwords:'<circle cx="8" cy="14" r="4"/><path d="M11 11.5L20 3M16.5 6.5l2 2M14.5 8.5l1.5 1.5"/>',
  week:'<path d="M12 3l1.6 4.6L18 9l-4.4 1.4L12 15l-1.6-4.6L6 9l4.4-1.4z"/><path d="M18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  meals:'<path d="M3 11h18l-2 7H5z"/><path d="M7 11l3-6M17 11l-3-6"/>',
  backup:'<path d="M7 18a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 8.5 4 4 0 0 1 17 18z"/><path d="M12 15V10M9.8 12.2L12 10l2.2 2.2"/>'
};
const icon = (k, cls) => h("span",{class:"ico "+(cls||""),"aria-hidden":"true",html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(ICON[k]||ICON.today)+'</svg>'});
TITLES.passwords = "Passwords";
VIEWS.passwords = viewPasswords;
UNDER_MORE.push("passwords");

function render(){
  const v = current();
  document.querySelectorAll("#tabs a").forEach(a => (a.dataset.v === v || (a.dataset.v === "more" && UNDER_MORE.includes(v)) || (a.dataset.v === "medical" && UNDER_MED.includes(v))) ? a.setAttribute("aria-current","page") : a.removeAttribute("aria-current"));
  const sec = SEC[v] || "today";
  document.documentElement.dataset.sec = sec;
  $("#title").textContent = v === "daughter" && profile().childName ? profile().childName : v === "zubi" ? petsTitle() : TITLES[v];
  let orb = $("#sec-orb"); if (!orb){ orb = h("div",{id:"sec-orb"}); $("header.top").prepend(orb); }
  orb.replaceChildren(icon(v === "meals" ? "meals" : v === "backup" ? "backup" : sec));
  $("#hdr-action").replaceChildren();
  const main = $("#main"); const y = window.scrollY;
  main.replaceChildren(h("section",{class:"view"}, VIEWS[v]()));
  window.scrollTo(0, y);
  if (window.LP_SCENE) LP_SCENE.refresh();
  if (v !== "passwords" && window.vaultLockSoon) vaultLockSoon();
}

function evRow(x){
  const d = parse(x.date), n = diffDays(todayStr(), x.date), s = CAT_SEC[x.cat] || "calendar";
  return h("div",{class:"item c-"+s},
    h("div",{class:"datebox"}, h("b",null,d.getDate()), h("span",null,MON[d.getMonth()])),
    h("div",{class:"grow"}, h("div",{class:"t"}, x.title),
      h("div",{class:"row small muted",style:"gap:6px"}, h("span",{class:"chip cat"}, x.catName||x.cat||"Other"), (x.time ? x.time+" · " : "")+rel(n))),
    x.src ? h("button",{class:"btn ghost small",type:"button",onclick:()=>editEvent(x.src)},"Edit") : null);
}

/* ---------- More hub with section colours and theme choice ---------- */
function viewMore(){
  let pref = "dark"; try { pref = localStorage.getItem("lp-theme") || "dark"; } catch(e){}
  const setTheme = p => { try { localStorage.setItem("lp-theme", p); } catch(e){} applyTheme(); render(); };
  const secFor = {daughter:"lienke", money:"money", car:"car", cooking:"cooking", meals:"cooking", zubi:"zubi", documents:"documents", week:"week", emergency:"emergency", backup:"documents", passwords:"passwords"};
  const list = MORE.concat(MORE.some(m=>m.v==="passwords") ? [] : [{v:"passwords", name:"Passwords", sub:"Locked with your own master password"}]);
  return [
    h("div",{class:"grid2"}, list.map(m => h("a",{href:"#"+m.v,class:"card hub c-"+secFor[m.v]},
      h("div",{class:"row",style:"gap:12px;flex-wrap:nowrap"}, icon(m.v==="meals"?"meals":m.v==="backup"?"backup":secFor[m.v],"orb"),
        h("div",{style:"min-width:0"}, h("h2",null, m.v==="daughter" ? (profile().childName||"Daughter") : m.v==="zubi" ? petsTitle() : m.name), h("div",{class:"muted small"},m.sub)))))),
    h("div",{class:"card"},
      h("h2",null,"Look"),
      h("div",{class:"filters"}, [["auto","Match my phone"],["light","Sunlit forest"],["dark","Glowing night"]].map(([k,l]) => h("button",{type:"button","aria-pressed":String(pref===k),onclick:()=>setTheme(k)},l))),
      h("div",{class:"eyebrow",style:"margin-top:12px"},"Background picture"),
      h("div",{class:"muted small"},"Use any photo from your phone as the app's background. It stays on this phone only."),
      h("div",{class:"row",style:"margin-top:8px"}, bgPicker(),
        window.LP_SCENE && LP_SCENE.hasPhoto() ? h("button",{class:"btn ghost small",type:"button",onclick:async()=>{ try { await LP_FILES.put("bg-photo", null); } catch(e){} LP_SCENE.setPhoto(null); toast("Back to the drawn forest"); setTimeout(render, 300); }},"Use the drawn forest") : null))
  ];
}
function bgPicker(){
  const inp = h("input",{type:"file",accept:"image/*",hidden:true,onchange:async()=>{ const f = inp.files && inp.files[0]; if (!f) return;
    try { await LP_FILES.put("bg-photo", f); LP_SCENE.setPhoto(f); toast("Background updated"); setTimeout(render, 400); } catch(e){ toast("That picture didn't save. Try a smaller one."); } }});
  return h("label",{class:"btn primary small",style:"cursor:pointer"}, inp, window.LP_SCENE && LP_SCENE.hasPhoto() ? "Change picture" : "Choose a picture");
}
function applyTheme(){
  let p = "dark"; try { p = localStorage.getItem("lp-theme") || "dark"; } catch(e){}
  if (p === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = p;
  if (window.LP_SCENE) LP_SCENE.refresh();
}
applyTheme();

/* ---------- Weather (Open-Meteo, free, no account) ---------- */
const WX = {0:["Clear","sun"],1:["Mostly clear","sun"],2:["Partly cloudy","part"],3:["Cloudy","cloud"],45:["Foggy","fog"],48:["Foggy","fog"],51:["Light drizzle","rain"],53:["Drizzle","rain"],55:["Heavy drizzle","rain"],61:["Light rain","rain"],63:["Rain","rain"],65:["Heavy rain","rain"],66:["Freezing rain","rain"],67:["Freezing rain","rain"],71:["Light snow","snow"],73:["Snow","snow"],75:["Heavy snow","snow"],80:["Showers","rain"],81:["Showers","rain"],82:["Heavy showers","rain"],95:["Thunderstorms","storm"],96:["Storms with hail","storm"],99:["Storms with hail","storm"]};
const WXI = {
  sun:'<g class="wx-sun"><circle cx="32" cy="32" r="11" fill="#ffd35c"/><g stroke="#ffd35c" stroke-width="3" stroke-linecap="round">'+[0,45,90,135,180,225,270,315].map(a=>`<line x1="32" y1="9" x2="32" y2="14" transform="rotate(${a} 32 32)"/>`).join("")+'</g></g>',
  part:'<g class="wx-sun"><circle cx="24" cy="24" r="9" fill="#ffd35c"/></g><g class="wx-cloud"><path d="M20 46h26a9 9 0 0 0 0-18 12 12 0 0 0-22 4 7 7 0 0 0-4 14z" fill="#e8f1f5"/></g>',
  cloud:'<g class="wx-cloud"><path d="M16 46h30a10 10 0 0 0 0-20 13 13 0 0 0-25 4 8 8 0 0 0-5 16z" fill="#d6e3ea"/></g>',
  fog:'<g class="wx-cloud"><path d="M16 36h30a10 10 0 0 0 0-20 13 13 0 0 0-25 4 8 8 0 0 0-5 16z" fill="#d6e3ea"/></g><g stroke="#c9d6dd" stroke-width="3" stroke-linecap="round"><line x1="14" y1="44" x2="50" y2="44"/><line x1="18" y1="51" x2="46" y2="51"/></g>',
  rain:'<g class="wx-cloud"><path d="M16 36h30a10 10 0 0 0 0-20 13 13 0 0 0-25 4 8 8 0 0 0-5 16z" fill="#cfdce4"/></g><g class="wx-rain" stroke="#6fc3ff" stroke-width="3" stroke-linecap="round"><line x1="22" y1="42" x2="20" y2="48"/><line x1="32" y1="42" x2="30" y2="48"/><line x1="42" y1="42" x2="40" y2="48"/></g>',
  storm:'<g class="wx-cloud"><path d="M16 34h30a10 10 0 0 0 0-20 13 13 0 0 0-25 4 8 8 0 0 0-5 16z" fill="#b9c8d1"/></g><path class="wx-bolt" d="M32 36l-6 10h6l-3 9 10-13h-6l3-6z" fill="#ffd35c"/>',
  snow:'<g class="wx-cloud"><path d="M16 36h30a10 10 0 0 0 0-20 13 13 0 0 0-25 4 8 8 0 0 0-5 16z" fill="#e8f1f5"/></g><g class="wx-rain" fill="#fff"><circle cx="22" cy="46" r="2.5"/><circle cx="32" cy="48" r="2.5"/><circle cx="42" cy="46" r="2.5"/></g>'
};
const wxSvg = k => h("span",{class:"wx-ico","aria-hidden":"true",html:'<svg viewBox="0 0 64 64">'+(WXI[k]||WXI.sun)+'</svg>'});
let wxState = { data:null, err:null, loading:false };
try { const c = JSON.parse(localStorage.getItem("lp-wx") || "null"); if (c) wxState.data = c; } catch(e){}
async function loadWeather(force){
  const loc = (items.get("settings")||{}).wxLoc; if (!loc) return;
  if (!force && wxState.data && wxState.data.hourly && wxState.data.key === loc.lat+","+loc.lon && Date.now() - wxState.data.t < 30*60000) return;
  // After a failed try, wait 5 minutes, so being offline does not redraw Today over and over
  if (!force && wxState.failedAt && Date.now() - wxState.failedAt < 5*60000) return;
  if (wxState.loading) return; wxState.loading = true;
  try {
    const u = "https://api.open-meteo.com/v1/forecast?latitude="+loc.lat+"&longitude="+loc.lon+"&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,wind_direction_10m,relative_humidity_2m&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,uv_index_max,sunrise,sunset&timezone=auto&forecast_days=7";
    const r = await fetch(u); if (!r.ok) throw new Error("http");
    const j = await r.json();
    wxState.data = { t:Date.now(), key:loc.lat+","+loc.lon, off:j.utc_offset_seconds, cur:j.current, hourly:j.hourly, daily:j.daily };
    wxState.err = null; wxState.failedAt = 0;
    try { localStorage.setItem("lp-wx", JSON.stringify(wxState.data)); } catch(e){}
  } catch(e){ wxState.failedAt = Date.now(); wxState.err = "Couldn't load the weather. Check your internet connection."; }
  wxState.loading = false;
  if (current() === "today" && !$("#dlg").open) render();
}
function setWeatherPlace(){
  const out = h("div",{class:"list"});
  const q = h("input",{id:"wx-q",type:"text",placeholder:"e.g. Pretoria",style:"flex:1;min-width:0;border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:10px 12px"});
  const save = async (lat, lon, name) => { const s = items.get("settings") || {}; await put("settings", {...s, kind:"settings", wxLoc:{lat:+(+lat).toFixed(3), lon:+(+lon).toFixed(3), name}}); $("#dlg").close(); wxState.data = null; loadWeather(true); };
  const f = $("#dlg-form"); f.replaceChildren(
    h("h2",null,"Where are you?"),
    h("div",{class:"muted small"},"The weather comes from Open-Meteo, a free service. Only your town's rough location is sent."),
    h("button",{class:"btn primary",type:"button",onclick:()=>{ if (!navigator.geolocation){ toast("Location isn't available. Type your town instead."); return; } navigator.geolocation.getCurrentPosition(p => save(p.coords.latitude, p.coords.longitude, "My location"), () => toast("Location wasn't allowed. Type your town instead."), {timeout:10000, maximumAge:3600000}); }},"Use my location"),
    h("div",{class:"row"}, q, h("button",{class:"btn",type:"button",onclick:async()=>{
      const v = q.value.trim(); if (!v) return; out.replaceChildren(h("div",{class:"muted small"},"Searching…"));
      try { const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&name="+encodeURIComponent(v)); const j = await r.json();
        const res = (j.results||[]); out.replaceChildren(...(res.length ? res.map(x => h("button",{class:"item btn ghost",type:"button",style:"text-align:left;justify-content:flex-start",onclick:()=>save(x.latitude, x.longitude, x.name)}, x.name+(x.admin1?", "+x.admin1:"")+(x.country?", "+x.country:""))) : [h("div",{class:"empty"},"No town found with that name.")]));
      } catch(e){ out.replaceChildren(h("div",{class:"empty"},"Couldn't search. Check your internet connection.")); }
    }},"Search")),
    out,
    h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{class:"btn",type:"button",onclick:()=>$("#dlg").close()},"Cancel")));
  f.onsubmit = e => e.preventDefault();
  $("#dlg").showModal();
}
function weatherBlock(){
  const loc = (items.get("settings")||{}).wxLoc;
  if (!loc) return h("button",{class:"wx-empty",type:"button",onclick:setWeatherPlace}, wxSvg("part"), h("span",null,"Add your weather"));
  loadWeather(false);
  const d = wxState.data;
  if (!d || d.key !== loc.lat+","+loc.lon) return h("div",{class:"wx"}, h("span",{class:"muted small"}, wxState.err || "Loading weather…"));
  const c = d.cur, [label, kind] = WX[c.weather_code] || ["", "cloud"];
  const k = (!c.is_day && (kind === "sun")) ? "cloud" : kind;
  const hi = Math.round(d.daily.temperature_2m_max[0]), lo = Math.round(d.daily.temperature_2m_min[0]), rain = d.daily.precipitation_probability_max[0], uv = d.daily.uv_index_max[0];
  const tips = [];
  if (hi >= 30) tips.push("Hot today. Drink plenty of water, since heat and dehydration can be seizure triggers. Extra water for Lienke and " + (petIds().length > 1 ? "the dogs" : petsTitle()) + " too.");
  if (rain >= 60) tips.push("Rain is likely ("+rain+"%). Keep the washing inside.");
  if (uv >= 8) tips.push("High UV. Hat and sunscreen for Lienke if you go out.");
  if (lo <= 8) tips.push("Cold night ahead. An extra blanket for Lienke.");
  const tm = d.daily.weather_code[1] != null ? (WX[d.daily.weather_code[1]]||["",""])[0] : null;
  return h("div",{class:"wx"},
    h("div",{class:"row",style:"gap:10px;flex-wrap:nowrap"}, wxSvg(k),
      h("div",null, h("div",{class:"wx-t"}, Math.round(c.temperature_2m)+"°"), h("div",{class:"small"}, label+" · "+lo+"° to "+hi+"°"))),
    h("div",{class:"small muted"}, (loc.name||"")+(tm ? " · Tomorrow: "+tm.toLowerCase()+", "+Math.round(d.daily.temperature_2m_max[1])+"°" : ""), " ", h("button",{class:"btn ghost small",type:"button",onclick:setWeatherPlace},"Change")),
    tips.length ? h("div",{class:"wx-tip small"}, tips[0]) : null);
}

/* ---------- Dashboard ---------- */
function tile(sec, ico, label, value, sub, href){
  return h("a",{href:href||("#"+sec),class:"tile c-"+sec}, icon(ico,"orb small"), h("div",{class:"tile-l"},label), h("div",{class:"tile-v"},value), sub ? h("div",{class:"tile-s"},sub) : null);
}
function viewToday(){
  const t = todayStr(), hr = new Date().getHours();
  const tl = timeline().filter(x => x.date >= t && x.date <= addDays(t,7));
  const tasks = all("task").filter(x => !x.done).sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999"));
  const checked = all("health").some(x => x.date === t);
  // tiles
  let doseTotal = 0, doseDone = 0; const tk = dosesFor(t);
  for (const m of doseMeds()) for (const tm of medTimes(m)){ doseTotal++; if (tk[m.id+"_"+tm]) doseDone++; }
  const medsDue = all("med").map(m => ({m, i:medInfo(m)})).filter(x => x.i.due).sort((a,b)=>a.i.left-b.i.left);
  const nextEv = tl[0];
  const mm = moneyMonth(t.slice(0,7));
  const p = profile();
  const nextVax = p.childDob ? VAX.filter(v => !items.get("vax-"+v.k)).map(v => ({v, d:vaxDue(p.childDob, v.at)})).find(x => x.d >= t) : null;
  const ws = weekStart(t), dinner = (((items.get("meals-"+ws)||{}).days||{})[t]||{}).dinner;
  const zNext = petIds().flatMap(id => ["Vaccination","Deworming","Tick and flea"].map(tp => ({id, tp, d:petNextOf(id, tp)}))).filter(x => x.d).sort((a,b)=>a.d.localeCompare(b.d))[0];
  const tiles = [
    doseTotal ? tile("medical","medical","Doses today", doseDone+" of "+doseTotal, doseDone === doseTotal ? "All taken" : "Tap to tick off", "#today-doses") : null,
    medsDue[0] ? tile("medical","emergency","Next reorder", medsDue[0].i.left <= 0 ? "Now" : medsDue[0].i.left+" days", medsDue[0].m.name, "#medical") : null,
    tile("calendar","calendar","Next up", nextEv ? (diffDays(t,nextEv.date) === 0 ? "Today" : nice(nextEv.date)) : "Free week", nextEv ? nextEv.title : "Nothing planned", "#calendar"),
    tile("tasks","tasks","To do", String(tasks.length), tasks[0] ? tasks[0].title : "All clear", "#tasks"),
    mm.income || mm.out ? tile("money","money","Money left", R(mm.left), "this month", "#money") : tile("money","money","Money","Set budget","under Money","#money"),
    p.childDob ? tile("lienke","lienke", p.childName || "Lienke", ageText(p.childDob), nextVax ? "Next jab "+nice(nextVax.d) : "Milestones", "#daughter") : null,
    tile("zubi","zubi", petsTitle(), zNext ? nice(zNext.d) : "All good", zNext ? (petIds().length > 1 ? petName(zNext.id)+": " : "")+zNext.tp.toLowerCase()+" due" : "Log vet visits", "#zubi"),
    tile("cooking","cooking","Tonight", dinner || "Not planned", dinner ? "dinner" : "Plan meals", "#meals")
  ].filter(Boolean);
  const dc = dosesCard(); if (dc) dc.id = "today-doses";
  return [
    h("div",{class:"hero card"},
      h("div",{class:"row between",style:"align-items:flex-start"},
        h("div",null, h("div",{class:"greet"}, (hr<5?"Good night":hr<12?"Good morning":hr<18?"Good afternoon":"Good evening")+", El"), h("div",{class:"hero-date"}, DAY[new Date().getDay()]+", "+new Date().getDate()+" "+MON[new Date().getMonth()])),
        h("a",{href:"#emergency",class:"btn danger small",style:"text-decoration:none"},"Seizure card")),
      weatherBlock()),
    h("div",{class:"tiles"}, tiles),
    dc,
    [0,1,6].includes(new Date().getDay()) ? h("a",{href:"#week",class:"card hub c-week"}, h("div",{class:"row",style:"gap:12px;flex-wrap:nowrap"}, icon("week","orb"), h("div",null, h("h2",null,"Weekly check-in"), h("div",{class:"muted small"},"See the week ahead and how last week went.")))) : null,
    h("div",{class:"card c-calendar"},
      sectionHead("Next 7 days", h("a",{href:"#calendar",class:"btn ghost"},"Calendar")),
      tl.length ? h("div",{class:"list"}, tl.map(evRow)) : h("div",{class:"empty"},"Nothing in the next week.")),
    h("div",{class:"card c-medical"},
      sectionHead("How are you today?"),
      checked ? h("div",{class:"row"}, h("span",{class:"chip ok"},"Logged today"), h("a",{href:"#medical",class:"btn ghost"},"See health log"))
              : h("div",{class:"row"}, h("span",{class:"muted small"},"A quick check-in builds a picture for your doctor."), h("button",{class:"btn primary",type:"button",onclick:()=>logHealth()},"Check in"))),
    h("div",{class:"card c-tasks"},
      sectionHead("To do", h("a",{href:"#tasks",class:"btn ghost"},"All tasks")),
      tasks.length ? h("div",{class:"list"}, tasks.slice(0,5).map(taskRow)) : h("div",{class:"empty"},"Nothing on the list. Enjoy it.")),
    tipBox(tipOfDay(TIPS.medical))
  ];
}
addEventListener("hashchange", () => { if (location.hash === "#today-doses"){ history.replaceState(null,"","#today"); render(); setTimeout(()=>{ const e = document.getElementById("today-doses"); if (e) e.scrollIntoView({behavior:"smooth", block:"start"}); }, 50); } });

/* ---------- Recipe pictures ---------- */
/* Real food photos: free-to-use photos from Unsplash (unsplash.com/license). Your own photo wins; the drawing shows if a photo can't load. */
const PHOTOS = {
"Plantain, veg scrambled egg and apple": "1540714605746-4f474eefc6d4",
"Banana peanut butter rolls, strawberries and yoghurt": "1611338459946-d128da19cb0b",
"Strawberry banana pancakes with peanut butter yoghurt": "1589627461407-6257b1acf0fd",
"Cheesy French toast, apple and olives": "1661791839093-0b8baf8616ab",
"Mini banana pancakes with apple purée": "1692742250347-f3057b93d414",
"Apple, chia and peanut butter oats": "1559329607-43c470fd9aac",
"Pea omelette squares, avocado and grapes": "1646579933415-92109f9805df",
"Rice patties, herby chicken wings and egg": "1706167754833-4f87ff5f3397",
"Carrot and spinach egg strips, pumpkin bread and grapes": "1609272270052-5aa27050b578",
"Chicken pumpkin soup with pea rice and grapes": "1661111471726-e5fe60818173",
"Sweet potato, beef and pea bowl": "1664339031004-9cfdf88b8017",
"Sweet potato, fish, lentil and spinach bowl": "1714062105876-1756a22c4caf",
"Pan-fried fish, pea rice and tomato sauce": "1669264379590-13f5c5cf2d1a",
"Mushroom spaghetti with broccoli": "1597692493647-35763cb92183",
"Butternut oat pancakes": "1634272115879-1071200aaa1d",
"Butternut and carrot soup": "1679949479680-c65ef800b48b",
"Mashed butternut with cheese": "1728069932353-f78795a973e2",
"Roasted butternut fingers": "1728069930280-8023a4226706",
"Butternut and apple muffins": "1475855841503-917d97ca77b4",
"Butternut mac and cheese": "1701484185547-a71576b65e1a",
"Creamy butternut pasta": "1612152328178-4a6c83d96429",
"Butternut and lentil dhal": "1755090154817-58d9d36ec988",
"Banana oat pancakes": "1528207776546-365bb710ee93",
"Creamy oats with fruit": "1779805903328-d64e57f3f8b4",
"Maltabella with banana": "1598259298632-e785684cfa90",
"Scrambled egg and toast fingers": "1687630433865-f86f07be989a",
"Yoghurt with grated apple": "1593450298197-e6031f033a44",
"French toast fingers": "1484723091739-30a097e8f929",
"Cheesy veg muffins": "1784441607112-8d252798b696",
"Mini cheese and tomato toasties": "1528736235302-52922df5c122",
"Tuna and sweetcorn pasta": "1630492782892-74f99406dc59",
"Avocado and egg mash on toast": "1525351484163-7529414344d8",
"Sweet potato and lentil mash": "1633436375153-d7045cb93e38",
"Bean and cheese quesadilla": "1673990349292-ed2dfa7988c9",
"Butternut and chicken mash": "1476718406336-bb5a9690ee2a",
"Mince and veg pasta": "1621996346565-e3dbc646d9a9",
"Chicken and veg rice": "1603133872878-684f208fb84b",
"Cottage pie": "1696935257293-9ec4f03074a1",
"Lentil and veg stew": "1605909388460-74ec8b204127",
"Fruit and cheese plate": "1570917333569-eb1ad88fd4c1",
"Steamed veg sticks with hummus": "1639427444459-85a1b6ac2d68",
"Frozen yoghurt drops": "1608753478723-494e2dc286f2",
"Mini corn fritters": "1791409484337-f1b9fc5d5f83",
"One-pot spaghetti bolognese": "1622973536968-3ead9e780960",
"Chicken and veg tray bake": "1523813301608-f54a198f6b5f",
"Easy chicken curry": "1708782344490-9026aaa5eec7",
"Vegetable soup": "1603105037880-880cd4edfb0d",
"Mini egg muffins": "1518310532637-f5225f94f3c3",
"Peanut butter banana toast": "1579028222499-e13cfb21995f",
"Chicken and avo wrap": "1626700051175-6818013e1d4f",
"Mini pita pizzas": "1594007654729-407eedc4be65",
"Meatballs in tomato sauce": "1565086869529-8c7802cca7a0",
"Macaroni cheese with peas": "1667499989723-c4ab9549d63c",
"Apple oat bites": "1678554427018-3d8beeeaf08b",
"Baked apple with cinnamon": "1635876021223-bc7717e2b11e",
"Banana nice cream": "1628815870980-f416105d89b3",
"Custard with fruit": "1663446783008-c34241daff22",
"Berry crumble": "1567977750379-8f3550644c2b",
"Creamy rice pudding": "1590055619273-44b5b6ce52e8",
"Banana smoothie": "1594489428504-5c0c480a15fd",
"Mango yoghurt lassi": "1601493700631-2b16ec4b4716",
"Warm cinnamon milk": "1550583724-b2692b85b150",
"Fruity water": "1566739732978-7aade5d19832",
"Green smoothie": "1610622930110-3c076902312a",
"Chicken à la king": "1784902540709-082442918309",
"Creamy chicken pasta": "1555949258-eb67b1ef0ceb",
"Chicken noodle stir-fry": "1772729219168-af0f0e57bb9c",
"Boerewors and potato tray bake": "1675619450128-d8001229a56f",
"Mild butter chicken": "1772730064951-89b427965dbc",
"Homemade beef burgers": "1757834787931-ddd70f3379a5",
"Cheesy tuna pasta bake": "1792736944320-5a57606fc73c",
"Creamy mushroom chicken": "1788462612914-44793f2980f2",
"Loaded baked potatoes": "1761712826074-5f1bab2b2f32",
"Chicken wraps": "1778168199427-4e839943d20f",
"Sticky honey soy drumsticks": "1764756995069-4a0b5f31d792",
"Savoury mince and rice": "1676324812732-d79f2098369e",
"One-bowl banana bread": "1767065888045-8fb06df78e55",
"Soft pap with tomato and onion gravy": "1778851182989-ea3f9d2d280b",
"Fish fingers made at home": "1757715375693-a98372cde4e4",
"Rice cakes with peanut butter": "1723282322490-594f21e53a1d",
"Cheese and tomato toasties": "1768966741319-0ab742d22eb8",
"Easy homemade pizza": "1513104890138-7c749659a591",
"Beef mince tacos": "1687881063470-a78e6ea2590e",
"Mild chilli con carne": "1790701909034-6c7b45c7b58a",
"Easy beef stew": "1445979323117-80453f573b71",
"Chicken and mushroom pie": "1755219302874-10bbd6bf07af",
"Easy lasagne": "1762631883229-95cfb6a063ad",
"Steak and oven chips": "1723180907020-16eaa8763ca7",
"Crispy hake and oven chips": "1764397557799-258db31fe6a4",
"Cinnamon sugar pancakes": "1771250248306-3da13dac0a50",
"Sticky oven pork ribs": "1761712826171-609bcf1d02af",
"Sausages and mash with onion gravy": "1778689949417-17815771b32a",
"Lamb chops with roast veg": "1766589152485-9aafd9812a19",
"Mild lamb curry": "1708782344137-21c48d98dfcc",
"Pilchard fishcakes": "1760047550367-3d72fa3053c5",
"Lemon butter baked salmon": "1771384552858-feb0574f958d",
"Chickpea and spinach curry": "1788602564560-9bcbf0f9acb6",
"Creamy tomato pasta": "1516100882582-96c3a05fe590",
"Garlic butter spaghetti": "1726617956130-20bc88890acb",
"Chicken alfredo": "1724116382285-f4fcbe27f6a1",
"Mild peri-peri chicken pasta": "1773756606644-bbbb1bd16b87",
"Lemon garlic chicken pasta": "1626238584865-319a8f03260d",
"Chicken and broccoli pasta bake": "1795263094379-b56842383e62",
"Chicken mac and cheese": "1650298251706-e9932da7152d",
"Chicken pasta salad": "1750190622795-abc1f383286b",
"Chicken in tomato sauce with pasta": "1778851793893-10f3c1c3e11a",
"Chicken, bacon and mushroom penne": "1638368593067-13a02c7949d0",
"Pesto pasta with tomatoes": "1473093295043-cdd812d0e601",
"Creamy bacon and spinach pasta": "1779915148092-776a6b5e37df",
"Cheesy mince and penne": "1621996346565-e3dbc646d9a9",
"Broccoli and cheese pasta": "1707448460889-e268eb742820",
"Tortellini pasta salad": "1757625620914-1f686e8d15b5",
"Spaghetti and meatballs": "1632808664408-f8ab196b0523",
"Creamy mushroom pasta": "1689793601562-0c4ef1c3083f",
"Stovetop mac and cheese": "1779915008727-23722d1927a5",
"Creamy butternut soup": "1764015939059-2c5dee249315",
"Banana bread fingers": "1767065887793-f68f736ea9d6",
"Overnight oats with mango": "1497888329096-51c27beff665",
"Omelette strips": "1510693206972-df098062cb71",
"Weet-Bix with warm milk and banana": "1574665619640-df774e5f01bb",
"Boiled egg and toast soldiers": "1506279341724-3164373599e4",
"Yoghurt and berry pots": "1778430421258-293163502996",
"Mini berry flapjacks": "1620991565081-82743a5a499c",
"Mini tuna fishcakes": "1760047550367-3d72fa3053c5",
"Chicken noodle soup": "1470324161839-ce2bb6fa6bc3",
"Tomato soup with cheese toast": "1762647420988-5080acf33988",
"Soft pasta salad": "1757625620914-1f686e8d15b5",
"Pumpkin fritters": "1613764816537-a43baeb559c1",
"Hummus and cucumber pita": "1697126248475-a537cc5cce28",
"Broccoli cheese bites": "1593001872095-7d5b3868fb1d",
"Mini veg frittata": "1673960729830-76830e8b3db4",
"Cream cheese and cucumber sandwiches": "1716213377737-8fc32d6894f7",
"Baked beans on toast": "1669655139624-7557832859db",
"Spaghetti bolognese": "1761545832779-bc0b4290fc5e",
"Mild chicken curry with rice": "1708782344490-9026aaa5eec7",
"Hake and potato bake": "1726455431752-fed6c661a31e",
"Beef stew with mash": "1723511413901-99439b957bbf",
"Roast chicken and veg tray": "1600575615458-5129e7cb960b",
"Mini chicken meatballs": "1632808664408-f8ab196b0523",
"Butternut risotto": "1633964913295-ceb43826e7c9",
"Chicken and veg pasta bake": "1792736944320-5a57606fc73c",
"Lamb and veg stew": "1608500218987-0f2b3be34b47",
"Chickpea and sweet potato curry": "1654199903998-e49181b41a95",
"Cauliflower and broccoli cheese": "1626624155295-d0152ab4200c",
"Chicken and veg noodles": "1585032226651-759b368d7246",
"Mini pilchard fishcakes": "1607877200924-1762edf69437",
"Sweet potato wedges": "1745792714512-77cffdb16020",
"Banana oat cookies": "1631311253861-52eaf0337adb",
"Blueberry mini muffins": "1722251172860-39856cdd3bcd",
"Carrot and apple muffins": "1633104061003-a391ef6716e0",
"Cheese scones": "1688783944974-fc8283c7c877",
"Courgette fritters": "1741791415742-61aa540b4d86",
"Avocado on crackers": "1699736685434-b0ef1273b8c2",
"Pear and cheese slices": "1570917333569-eb1ad88fd4c1",
"Fruit ice lollies": "1677513633949-6148b9c6702b",
"Apple and pear crumble": "1767065584306-267605a61c95",
"Strawberry milkshake": "1579954115545-a95591f28bfc",
"Pawpaw and banana smoothie": "1525385133512-2f3bdd039054",
"Peanut butter banana smoothie": "1685967836529-b0e8d6938227"
};
function stockPic(box, name, big){
  const id = PHOTOS[name];
  if (!id) { box.innerHTML = FOODART(name); return; }
  const img = h("img",{alt:name, loading:"lazy", decoding:"async"});
  img.onerror = () => { box.innerHTML = FOODART(name); };
  img.src = "https://images.unsplash.com/photo-"+id+"?w="+(big?640:320)+"&q=70&auto=format&fit=crop";
  box.replaceChildren(img);
}
function foodPic(name, big){
  const ph = items.get("rphoto-"+slug(name));
  const box = h("div",{class:"food-pic"+(big?" big":"")});
  if (ph && ph.assetId && window.LP_FILES){
    LP_FILES.get(ph.assetId).then(b => { if (!b) { stockPic(box, name, big); return; } const img = h("img",{alt:name}); img.src = URL.createObjectURL(b); box.replaceChildren(img); }).catch(()=>{ stockPic(box, name, big); });
  } else stockPic(box, name, big);
  return box;
}
function photoBtn(name){
  const inp = h("input",{type:"file",accept:"image/*",hidden:true,onchange:async()=>{ const f = inp.files && inp.files[0]; if (!f) return; try { const a = await assets.upload(f); await put("rphoto-"+slug(name), {kind:"rphoto", name, assetId:a.id}); toast("Photo added"); } catch(e){ toast("The photo didn't save. Try a smaller one."); } }});
  return h("label",{class:"btn small",style:"cursor:pointer"}, inp, items.get("rphoto-"+slug(name)) ? "Change photo" : "Add my photo");
}
function kidRecipeCard(r, saved){
  const key = r.key || slug(r.name), fav = items.get("kidfav-"+key);
  return h("details",{class:"item recipe c-lienke",style:"display:block"},
    h("summary",{class:"rsum"}, foodPic(r.name), h("span",{class:"rsum-t"}, h("b",null,r.name), h("span",{class:"muted small"}, [r.meal, r.time].filter(Boolean).join(" · ")), typeof kidTags === "function" && kidTags(r).length ? h("span",{class:"muted small",style:"opacity:.85"}, kidTags(r).map(t => KID_TAG_ICON[t]+" "+t).join(" · ")) : null, fav ? h("span",{class:"chip cat",style:"align-self:flex-start"},"Favourite") : null)),
    r.ing && r.ing.length ? [h("div",{class:"eyebrow",style:"margin-top:8px"},"You need"), h("ul",{class:"small",style:"margin:0;padding-left:20px"}, r.ing.map(i => typeof ingLi === "function" ? ingLi(i) : h("li",null,i)))] : null,
    h("div",{class:"eyebrow",style:"margin-top:6px"},"Steps"), typeof stepList === "function" ? stepList(r) : h("ol",{class:"small"}, (r.steps||[]).map(x => h("li",null,x))),
    h("div",{class:"row"},
      h("button",{class:"btn small",type:"button",onclick:()=> fav ? del("kidfav-"+key) : put("kidfav-"+key,{kind:"kidfav",name:r.name})}, fav ? "Remove favourite" : "Favourite"),
      r.ing && r.ing.length ? h("button",{class:"btn small",type:"button",onclick:async()=>{ const shop = items.get("shopping") || {list:[]}; const have = new Set((shop.list||[]).map(x=>x.t.toLowerCase())); await put("shopping",{kind:"shopping", list:(shop.list||[]).concat(r.ing.filter(i=>!have.has(i.toLowerCase())).map(t=>({t,done:false})))}); toast("Added to the shopping list"); }},"Add to shopping list") : null,
      photoBtn(r.name),
      saved ? h("button",{class:"btn ghost small danger",type:"button",onclick:()=>del(saved)},"Delete") : h("button",{class:"btn ghost small danger",type:"button",onclick:()=>hideRecipe(r.name)},"Delete")));
}
function viewCooking(){
  $("#hdr-action").append(addBtn("My recipe",()=>editRecipe(null)));
  const mine = all("recipe").sort((a,b)=>a.title.localeCompare(b.title));
  const skillsDone = SKILLS.filter(s => items.get("skill-"+s.k)).length;
  const recCard = r => { const tried = items.get("cook-"+r.k); return h("details",{class:"card recipe c-cooking"},
    h("summary",{class:"rsum"}, foodPic(r.name, true), h("span",{class:"rsum-t"}, h("b",{style:"font-family:var(--display);font-size:1.3rem;font-weight:600"}, r.name), h("span",{class:"muted small"}, r.time+" · serves "+r.serves), tried ? h("span",{class:"chip ok",style:"align-self:flex-start"},"Made it") : null)),
    h("div",{class:"eyebrow"},"You need"), h("ul",{class:"small",style:"margin:0;padding-left:20px"}, r.ing.map(i => typeof ingLi === "function" ? ingLi(i) : h("li",null,i))),
    h("div",{class:"eyebrow"},"Steps"), typeof stepList === "function" ? stepList(r) : h("ol",{class:"small"}, r.steps.map(s => h("li",null,s))),
    h("div",{class:"row"}, tried ? h("span",{class:"muted small"},"Made "+niceY(tried.date)) : h("button",{class:"btn",type:"button",onclick:()=>put("cook-"+r.k,{kind:"cooked",key:r.k,date:todayStr()})},"I made this"), photoBtn(r.name),
      h("button",{class:"btn small",type:"button",onclick:async()=>{ const shop = items.get("shopping") || {list:[]}; const have = new Set((shop.list||[]).map(x=>x.t.toLowerCase())); await put("shopping",{kind:"shopping", list:(shop.list||[]).concat(r.ing.filter(i=>!have.has(i.toLowerCase())).map(t=>({t,done:false})))}); toast("Added to the shopping list"); }},"Add to shopping list"),
      h("button",{class:"btn ghost small danger",type:"button",onclick:()=>hideRecipe(r.name)},"Delete"))); };
  return [
    h("h2",null,"Easy recipes for you"),
    ...(() => { const groups = []; COOK.forEach(r => { const g = r.group || "More"; let x = groups.find(y => y.g === g); if (!x) groups.push(x = {g, list:[]}); x.list.push(r); });
      const ORDER = ["Pasta","Chicken","Mince","Beef","Pork and sausage","Lamb","Fish and tuna","Meat-free","Sweet treats"]; groups.sort((a,b) => (ORDER.indexOf(a.g)+99)%108 - (ORDER.indexOf(b.g)+99)%108);
      const gid = g => "cookgrp-" + slug(g);
      return [h("div",{class:"filters","data-tab":"recipes"}, groups.map(x => h("button",{type:"button",onclick:()=>{ const el = document.getElementById(gid(x.g)); if (el) el.scrollIntoView({behavior:"smooth", block:"start"}); }}, x.g+" ("+x.list.length+")"))),
        ...groups.map(x => h("div",{"data-tab":"recipes",id:gid(x.g),style:"scroll-margin-top:12px"}, h("h3",{style:"margin:14px 0 8px"}, x.g), h("div",{class:"grid2"}, x.list.map(recCard))))]; })(),
    h("details",{class:"card"},
      h("summary",{class:"rsum",style:"justify-content:space-between"}, h("h2",null,"Kitchen basics"), h("span",{class:"chip acc"}, skillsDone+" of "+SKILLS.length+" learned")),
      h("div",{class:"muted small"},"Learn these eight and you can cook most everyday meals."),
      h("div",{class:"list"}, SKILLS.map(s => { const d = items.get("skill-"+s.k); return h("div",{class:"item"+(d?" done":"")},
        h("input",{type:"checkbox",class:"check","aria-label":s.name,checked:!!d,onchange:async ev=>{ if (ev.target.checked) await put("skill-"+s.k,{kind:"skill",key:s.k,date:todayStr()}); else await del("skill-"+s.k); }}),
        h("div",{class:"grow"}, h("div",{class:"t"},s.name), h("div",{class:"small",style:"margin-top:2px"},s.how))); }))),
    h("div",{class:"card"},
      sectionHead("My recipes"),
      mine.length ? h("div",{class:"list"}, mine.map(r => h("div",{class:"item"},
        foodPic(r.title),
        h("div",{class:"grow"}, h("div",{class:"t"},r.title), r.ingredients ? h("div",{class:"small muted",style:"white-space:pre-wrap"},r.ingredients) : null, r.steps ? h("div",{class:"small",style:"white-space:pre-wrap;margin-top:4px"},r.steps) : null,
          r.link && /^https:\/\//.test(r.link) ? h("a",{class:"file small",href:r.link,target:"_blank",rel:"noopener"},"Open recipe link") : null, h("div",{style:"margin-top:6px"}, photoBtn(r.title))),
        h("button",{class:"btn ghost small",type:"button",onclick:()=>editRecipe(r)},"Edit"))))
      : h("div",{class:"empty"},"Save recipes you like, from family or online, so they're all in one place.")),
    h("div",{class:"row"}, h("a",{href:"#meals",class:"btn primary",style:"text-decoration:none"},"Plan this week's meals"),
      h("a",{href:"#daughter",class:"btn",style:"text-decoration:none"},"Food for "+(profile().childName||"your daughter"))),
    deletedRecipesCard(),
    h("div",{class:"muted small",style:"text-align:center;opacity:.7"},"Food photos from Unsplash. Tap \u201cAdd my photo\u201d on a recipe to use your own."),
    tipBox("Cook once, eat twice: make a double batch of bolognese or curry and freeze half. That's a ready meal for a tired night.")
  ];
}

/* ---------- Passwords: encrypted on this phone with your master password ---------- */
let vault = { key:null, entries:null, timer:null, show:{} };
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function vKey(pw, salt){
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2", salt, iterations:310000, hash:"SHA-256"}, base, {name:"AES-GCM", length:256}, false, ["encrypt","decrypt"]);
}
async function vSave(){
  const v = items.get("vault"); const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({name:"AES-GCM", iv}, vault.key, new TextEncoder().encode(JSON.stringify(vault.entries)));
  await put("vault", {kind:"vault", salt:v.salt, iv:b64(iv), ct:b64(ct)});
}
function vTouch(){ clearTimeout(vault.timer); vault.timer = setTimeout(vLock, 5*60000); }
function vLock(){ vault.key = null; vault.entries = null; vault.show = {}; clearTimeout(vault.timer); if (current() === "passwords" && !$("#dlg").open) render(); }
window.vaultLockSoon = () => { if (vault.key){ clearTimeout(vault.timer); vault.timer = setTimeout(vLock, 60000); } };
document.addEventListener("visibilitychange", () => { if (document.hidden) vLock(); });
function genPw(){ const cs = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?"; const a = crypto.getRandomValues(new Uint32Array(16)); return [...a].map(n => cs[n % cs.length]).join(""); }
function viewPasswords(){
  const v = items.get("vault");
  if (!crypto || !crypto.subtle) return [h("div",{class:"card"}, h("div",{class:"empty"},"Passwords need a secure connection (https). Open the app from its web address."))];
  if (!v){
    const p1 = h("input",{id:"vp1",type:"password",autocomplete:"new-password",minlength:"8"}), p2 = h("input",{id:"vp2",type:"password",autocomplete:"new-password"});
    return [h("form",{class:"card c-passwords",onsubmit:async e=>{ e.preventDefault();
        if (p1.value.length < 8){ toast("Use at least 8 characters."); return; } if (p1.value !== p2.value){ toast("The two passwords don't match."); return; }
        const salt = crypto.getRandomValues(new Uint8Array(16)); vault.key = await vKey(p1.value, salt); vault.entries = [];
        await put("vault", {kind:"vault", salt:b64(salt)}); await vSave(); vTouch(); toast("Password vault created"); }},
      h("h2",null,"Set up your password vault"),
      h("div",null,"Choose one master password. It locks everything here, and the passwords are scrambled (encrypted) on your phone so nobody can read them without it."),
      h("div",{class:"banner"},"Write the master password down somewhere safe. If you forget it, nobody can open the vault, not even me."),
      h("label",{class:"field",for:"vp1"}, h("span",null,"Master password (at least 8 characters)"), p1),
      h("label",{class:"field",for:"vp2"}, h("span",null,"Type it again"), p2),
      h("div",null, h("button",{class:"btn primary",type:"submit"},"Create vault")))];
  }
  if (!vault.key){
    const pw = h("input",{id:"vpw",type:"password",autocomplete:"current-password"});
    const resetRow = h("div",{class:"banner bad",hidden:true}, "This deletes every saved password for good. ", h("button",{class:"btn small danger",type:"button",onclick:async()=>{ await del("vault"); resetRow.hidden = true; }},"Delete vault"), " ", h("button",{class:"btn small",type:"button",onclick:()=>{resetRow.hidden = true;}},"Cancel"));
    setTimeout(()=>pw.focus(), 50);
    return [h("form",{class:"card c-passwords lockcard",onsubmit:async e=>{ e.preventDefault();
        try { const k = await vKey(pw.value, unb64(v.salt)); const pt = await crypto.subtle.decrypt({name:"AES-GCM", iv:unb64(v.iv)}, k, unb64(v.ct)); vault.key = k; vault.entries = JSON.parse(new TextDecoder().decode(pt)); vTouch(); render(); }
        catch(err){ toast("That's not the right master password."); pw.value = ""; } }},
      icon("passwords","orb big"), h("h2",null,"Vault locked"),
      h("label",{class:"field",for:"vpw"}, h("span",null,"Master password"), pw),
      h("div",{class:"row"}, h("button",{class:"btn primary",type:"submit"},"Unlock"), h("button",{class:"btn ghost small",type:"button",onclick:()=>{resetRow.hidden = false;}},"Forgot it?")),
      resetRow)];
  }
  vTouch();
  $("#hdr-action").append(h("button",{class:"btn",type:"button",onclick:vLock},"Lock"), " ", addBtn("Add",()=>editPw(null)));
  const q = (ui.pwq || "").toLowerCase();
  const list = vault.entries.filter(e => e.type !== "card").sort((a,b)=>(a.site||"").localeCompare(b.site||"")).filter(e => !q || (e.site+" "+(e.user||"")).toLowerCase().includes(q));
  const search = h("input",{id:"pw-q",type:"search",placeholder:"Search",value:ui.pwq||"",style:"width:100%;border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:10px 12px",oninput:e=>{ ui.pwq = e.target.value; const pos = e.target.selectionStart; render(); const s = $("#pw-q"); if (s){ s.focus(); s.setSelectionRange(pos,pos); } }});
  const copy = async (txt, what) => { try { await navigator.clipboard.writeText(txt); toast(what+" copied"); } catch(e){ toast("Couldn't copy. Tap Show and copy it by hand."); } };
  return [
    h("div",{class:"muted small"},"Unlocked. It locks itself after 5 minutes, or when you leave the app."),
    search,
    h("div",{class:"card c-passwords"}, list.length ? h("div",{class:"list"}, list.map(e => h("div",{class:"item"},
      h("div",{class:"pw-badge"}, (e.site||"?").trim().charAt(0).toUpperCase()),
      h("div",{class:"grow"}, h("div",{class:"t"}, e.site), e.user ? h("div",{class:"small muted"}, e.user) : null,
        h("div",{class:"pw-val"}, vault.show[e.id] ? e.pw : "••••••••••"),
        h("div",{class:"row",style:"gap:6px;margin-top:4px"},
          h("button",{class:"btn small",type:"button",onclick:()=>{ vault.show[e.id] = !vault.show[e.id]; render(); }}, vault.show[e.id] ? "Hide" : "Show"),
          h("button",{class:"btn small",type:"button",onclick:()=>copy(e.pw,"Password")},"Copy password"),
          e.user ? h("button",{class:"btn small",type:"button",onclick:()=>copy(e.user,"Username")},"Copy username") : null)),
      h("button",{class:"btn ghost small",type:"button",onclick:()=>editPw(e)},"Edit"))))
      : h("div",{class:"empty"}, q ? "Nothing matches that search." : "No passwords yet. Tap Add to save your first one.")),
    tipBox("Use a different password for each account. Tap Suggest when adding one, and the app makes a strong one for you.")
  ];
}
function editPw(e){
  const sug = h("button",{type:"button",class:"btn",onclick:()=>{ const f = $("#f_pw"); if (f){ f.type = "text"; f.value = genPw(); } }},"Suggest");
  openForm(e ? "Edit password" : "Add a password", [
    {k:"site",l:"Website or app",req:true,ph:"e.g. Discovery app, Gmail, FNB"},
    {k:"user",l:"Username or email"},
    {k:"pw",l:"Password",t:"password",req:true},
    {k:"notes",l:"Notes",t:"textarea",ph:"Security question hints, PIN reminders"}
  ], e, async o => {
    if (!vault.key){ toast("The vault locked. Unlock it and try again."); return; }
    if (e) vault.entries = vault.entries.map(x => x.id === e.id ? {...x, ...o} : x); else vault.entries.push({id:uid(), ...o});
    await vSave(); vTouch();
  }, h("span",{class:"row",style:"gap:6px"}, sug, e ? h("button",{type:"button",class:"btn danger",onclick:async()=>{ $("#dlg").close(); vault.entries = vault.entries.filter(x => x.id !== e.id); await vSave(); toast("Deleted"); }},"Delete") : null));
}

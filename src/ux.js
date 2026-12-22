/* ===== 15 Dec: easier to use (24 changes) =====
   El asked to try all 24 ideas and then remove the ones they don't want.
   Every change has its own switch: localStorage lp-ux<N> ("1" on, "0" off),
   listed in Settings → "New changes (15 Dec)". */
const UX_LIST = [
  [1, "Lienke in the bottom bar", "Medical, Lienke, Today, Tasks, More. Calendar moves into More."],
  [2, "No back arrow on bottom-bar pages", "The back arrow only shows on pages that aren't in the bar."],
  [3, "Move button only on Today", "On other pages, press and hold the page title to move things."],
  [4, "Tidier More menu", "Shorter groups, Passwords under Home, own icon for Family share."],
  [5, "Tabs that don't fit", "A soft fade shows there are more tabs, and the chosen tab slides into view."],
  [6, "Important things first on Today", "Your list, doses and tomorrow come straight after the greeting."],
  [7, "Weather in the greeting", "Temperature sits in the greeting picture instead of its own card."],
  [8, "Power and water only once set up", "The card hides until you add your area (Settings → Power and water)."],
  [9, "All done moment", "A calm line when everything for today is ticked off."],
  [10, "Tidier + menu", "No double Say it, plus Dose taken, Shopping item and Photo or document."],
  [11, "Smarter search", "Searches tips and settings too, with results grouped by section."],
  [12, "Tap an item to open it", "Tap a task or appointment to edit it, instead of a small Edit link."],
  [13, "Shorter medicine cards", "One line per medicine, tap for the buttons."],
  [14, "Calendar month view", "A month grid with coloured dots. Tap a day to see it."],
  [15, "Less repeating on Lienke", "Her name shows once, in the photo card."],
  [16, "Lienke milestones folded", "The next 3 milestones, then See all."],
  [17, "Two columns on a computer", "Today uses the wide screen on a computer."],
  [18, "Tidier Settings", "Settings in groups, with a Find a setting box."],
  [19, "Clearer numbers", "Numbers in headings are always plain (R 0, not R o)."],
  [20, "One Add button per page", "The round + adds on the page you're on."],
  [21, "Empty pages say what to do", "A short line and an Add button when a list is empty."],
  [22, "Bigger buttons", "Small arrows and ticks are easier to tap."],
  [23, "Names on the top icons", "Press and hold a top icon to see what it does."],
  [24, "Faster start", "Fonts and pictures don't hold up the first screen."]
];
const UX = n => lsGet("lp-ux" + n, "1") === "1";
const applyUxClasses = () => UX_LIST.forEach(([n]) => document.documentElement.classList.toggle("ux" + n, UX(n)));
applyUxClasses();

/* ---------- 1: Lienke in the bottom bar, Calendar under More ---------- */
{
  const _getTabsUx = getTabs;
  getTabs = function(){
    const t = _getTabsUx();
    if (!UX(1)) return t;
    let saved = null; try { saved = JSON.parse(lsGet("lp-tabs", "null")); } catch(e){}
    const usual = !Array.isArray(saved) || saved.join() === "medical,calendar,tasks";
    return usual ? ["medical", "daughter", "tasks"] : t;
  };
  try { buildTabs(); } catch(e){}
  if (!UNDER_MORE.includes("calendar")) UNDER_MORE.push("calendar");
}

/* ---------- 4: tidier More menu ---------- */
ICON.share = '<circle cx="6.5" cy="12" r="2.3"/><circle cx="17.5" cy="6" r="2.3"/><circle cx="17.5" cy="18" r="2.3"/><path d="M8.6 11l6.8-3.8M8.6 13l6.8 3.8"/>';
{
  const _viewMoreUx = viewMore;
  viewMore = function(){
    if (!UX(4)) return _viewMoreUx();
    const nm = v => v === "daughter" ? (profile().childName||"Lienke") : v === "zubi" ? petsTitle() : (TITLES[v] || v);
    const bar = barOrder();
    const food = (typeof foodHubOn === "function" && foodHubOn()) ? [["food","cooking","Meals, shopping, pantry, recipes"]]
      : [["pantry","cooking","What I have, and what I can make"],["meals","cooking","This week's meals and shopping"],["cooking","cooking","Recipes and lessons"]];
    const groups = [
      ["Family", [["daughter","lienke","Milestones, health, food, school"],["zubi","zubi","Vet, medicine, tips"],["share","share","Send info to family"]]],
      ["Plan", [["calendar","calendar","Appointments, birthdays, dates"],["glance","calendar","The next 7 days"],["tasks","tasks","To-do lists"],["news","news","Today's news, with AI first"]]],
      ["Money", [["money","money","Budget, bills, savings"],["sell","sell","To sell and wishlist"]]],
      ["Home", [["car","car","Services, licence, km"],["documents","documents","IDs, cards, papers"],["passwords","passwords","Locked password vault"]]],
      ["Food", food],
      ["Health and me", [["medical","medical","Meds, health, seizures, records"],["move","move","Walks, workouts, weekly goal"],["mind","mind","Breathe, meditate, rewire your brain"],["focus","focus","A plant grows while you focus"],["vision","vision","Your dreams, in photos and words"],["critters","critters","Woodland friends you've found"],["week","week","How last week went"],["review","week","How the month went"]]],
      ["App", [["settings","today","Look, bottom bar, money lock"],["backup","documents","Sync and backup"]].concat(typeof INBOX !== "undefined" && INBOX.items.length ? [["inbox","today", INBOX.items.length+" shared to sort"]] : [])]
    ];
    return groups.map(([g, rows]) => {
      const list = rows.filter(([v]) => VIEWS[v] && !bar.includes(v)); if (!list.length) return null;
      return h("div",{class:"card more-group"}, h("div",{class:"eyebrow"}, g),
        h("div",{class:"list"}, list.map(([v, s, sub]) => h("a",{href:"#"+v,class:"item more-row c-"+(s === "share" ? "lienke" : s)},
          icon(v === "meals" ? "meals" : v === "backup" ? "backup" : s, "orb small"),
          h("div",{class:"grow"}, h("div",{class:"t"}, nm(v)), h("div",{class:"small muted"}, sub)), h("span",{class:"attn-go","aria-hidden":"true"},"›")))));
    }).filter(Boolean);
  };
  VIEWS.more = viewMore;
}

/* ---------- 10: tidier + menu ---------- */
{
  const _quickAddUx = quickAdd;
  quickAdd = function(){
    _quickAddUx();
    const f = $("#dlg-form"), g = f && f.querySelector(".qa-grid"); if (!g) return;
    // 20: the page's own Add goes first
    const hb = pageAddBtn();
    if (UX(20) && hb){
      const label = hb.textContent.replace(/^\s*\+\s*/, "").trim();
      g.before(h("button",{type:"button",class:"btn primary ux-here",onclick:()=>{ $("#dlg").close(); setTimeout(() => hb.click(), 60); }},
        "+ " + (/^add$/i.test(label) ? "Add to " + (TITLES[current()] || "this page") : label)));
    }
    if (!UX(10)) return;
    [...g.querySelectorAll(".qa")].forEach(b => { if (/^\s*Say it\s*$/.test(b.textContent)) b.remove(); });
    const close = fn => () => { $("#dlg").close(); setTimeout(fn, 60); };
    const qa = (label, sec, fn, ico) => h("button",{type:"button",class:"qa c-"+sec,onclick:close(fn)}, ico || icon(sec,"orb small"), h("span",null,label));
    g.append(
      qa("Dose taken", "medical", () => { location.hash = "#today-doses"; }),
      qa("Shopping item", "cooking", addShopItem),
      qa("Photo or document", "documents", () => editDoc(null)));
  };
}
function addShopItem(){
  openForm("Add to shopping", [{k:"t", l:"What do you need?", req:true, ph:"e.g. Milk, bread"}], null, async o => {
    const shop = items.get("shopping") || {list:[]}, list = shop.list || [];
    const have = new Set(list.map(x => x.t.toLowerCase()));
    const add = String(o.t).split(/\s*,\s*/).map(s => s.trim()).filter(s => s && !have.has(s.toLowerCase()));
    await put("shopping", {...shop, kind:"shopping", list:list.concat(add.map(t => ({t, done:false})))});
    toast(add.length ? "Added to the shopping list" : "Already on the list");
  });
}
function pageAddBtn(){
  const a = $("#hdr-action"); if (!a) return null;
  return [...a.querySelectorAll("button")].find(b => /^\s*\+/.test(b.textContent)) || null;
}

/* ---------- 11: smarter search ---------- */
const SET_GROUPS = [
  ["Look", ["Look","Easier reading","Pictures and movement","Calm look","Simple layout","How roomy","Forest mood","Glass","Background"]],
  ["Today", ["Today page","Home screen","Today page extras","Power and water card","Food in one place"]],
  ["Getting around", ["Getting around","Move things around","Bottom bar","Arrange","Shake to search","Nature sounds"]],
  ["Reminders", ["Gentle nudges","Feel"]],
  ["Privacy and app", ["Money lock","Your data","App icon","App version","New changes (15 Dec)"]]
];
{
  const _searchIndexUx = searchIndex;
  searchIndex = function(){
    const out = _searchIndexUx(); if (!UX(11)) return out;
    const tip = (arr, page, label) => (typeof arr !== "undefined" && Array.isArray(arr) ? arr : []).forEach(t => {
      const [title, text] = Array.isArray(t) ? t : [String(t).split(/[.!?]/)[0], String(t)];
      out.push({kind:"tip", title, sub:label, txt:(title+" "+text).toLowerCase(), page, tip:{title, text}}); });
    try { tip(KID_TIPS, "daughter", "Tip for Lienke"); } catch(e){}
    try { tip(MONEY_TIPS, "money", "Money tip"); } catch(e){}
    try { tip(ZUBI_TIPS, "zubi", "Dog tip"); } catch(e){}
    try { for (const [k, arr] of Object.entries(TIPS)) tip(arr, VIEWS[k] ? k : "today", "Tip"); } catch(e){}
    SET_GROUPS.forEach(([g, names]) => names.forEach(n => out.push({kind:"setting", title:n, sub:g, txt:(n+" setting "+g).toLowerCase(), page:"settings", setting:n})));
    for (const [v, n] of Object.entries(TITLES)) if (VIEWS[v] && !out.some(r => r.kind === "page" && r.page === v)) out.push({kind:"page", title:n, sub:"Open page", txt:n.toLowerCase(), page:v});
    return out;
  };
  KIND_LABEL.tip = ""; KIND_LABEL.setting = "Setting";
  const _openSearchUx = openSearch;
  openSearch = function(){
    if (!UX(11)) return _openSearchUx();
    const idx = searchIndex();
    const inp = h("input",{type:"search",placeholder:"Search everything…",autocomplete:"off","aria-label":"Search",class:"search-in"});
    const res = h("div",{class:"search-res ux-sres"});
    const pageName = v => v === "daughter" ? (profile().childName || "Lienke") : v === "zubi" ? petsTitle() : (TITLES[v] || v);
    const go = r => {
      $("#dlg").close();
      if (r.tip){ setTimeout(() => showTip(r.tip), 80); return; }
      openPetHit(r);
      location.hash = "#" + r.page;
      if (r.setting){ lsSet("lp-setgrp", "All"); setTimeout(() => { const c = [...document.querySelectorAll("section.view > .card, section.view .card")].find(x => (x.querySelector("h2")||{}).textContent === r.setting); if (c){ c.scrollIntoView({behavior:"smooth", block:"start"}); c.classList.add("ux-flash"); setTimeout(() => c.classList.remove("ux-flash"), 1600); } }, 250); return; }
      const ed = r.item && KIND_EDIT()[r.kind]; if (ed) setTimeout(() => ed(r.item), 120);
    };
    const hit = r => h("button",{type:"button",class:"item search-hit c-"+(SEC[r.page]||"today"),onclick:()=>go(r)},
      icon(SEC[r.page]||"today","orb small"), h("div",{class:"grow"}, h("div",{class:"t"}, r.title), h("div",{class:"small muted"}, [KIND_LABEL[r.kind], r.sub].filter(Boolean).join(" · "))));
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      if (!q){ res.replaceChildren(h("div",{class:"muted small"},"Try a name, a medicine, a shop, a recipe or a setting.")); return; }
      const words = q.split(/\s+/);
      const hits = idx.filter(r => words.every(w => r.txt.includes(w) || r.title.toLowerCase().includes(w)))
        .sort((a, b) => (b.title.toLowerCase().startsWith(q) - a.title.toLowerCase().startsWith(q)) || ((b.kind === "page") - (a.kind === "page"))).slice(0, 60);
      if (!hits.length){ res.replaceChildren(h("div",{class:"empty"},"Nothing found for “"+inp.value.trim()+"”.")); return; }
      const pages = hits.filter(r => r.kind === "page"), groups = new Map();
      hits.filter(r => r.kind !== "page").forEach(r => { const k = r.kind === "setting" ? "Settings" : pageName(r.page); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
      res.replaceChildren(...[
        pages.length ? h("div",{class:"ux-sgrp"}, h("div",{class:"eyebrow"},"Pages"), h("div",{class:"list"}, pages.map(hit))) : null,
        ...[...groups].map(([k, rs]) => h("div",{class:"ux-sgrp"}, h("div",{class:"eyebrow"}, k + (rs.length > 1 ? " · " + rs.length : "")), h("div",{class:"list"}, rs.slice(0, 12).map(hit))))].filter(Boolean));
    };
    inp.addEventListener("input", draw);
    const f = $("#dlg-form"); f.replaceChildren(h("h2",null,"Search"), inp, res, h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{class:"btn",type:"button",onclick:()=>$("#dlg").close()},"Close")));
    f.onsubmit = e => { e.preventDefault(); const first = res.querySelector(".search-hit"); if (first) first.click(); };
    draw(); $("#dlg").showModal(); setTimeout(() => inp.focus(), 50);
  };
}
function showTip(t){
  const f = $("#dlg-form"); f.onsubmit = e => { e.preventDefault(); $("#dlg").close(); };
  f.replaceChildren(h("h2",null,t.title), h("p",null,t.text), h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{class:"btn primary",type:"button",onclick:()=>$("#dlg").close()},"Close")));
  $("#dlg").showModal();
}

/* ---------- 13: shorter medicine cards ---------- */
{
  const _medCardUx = medCard;
  medCard = function(m){
    const c = _medCardUx(m); if (!UX(13)) return c;
    const i = medInfo(m), p = (typeof pillInfo === "function") ? pillInfo(m) : null;
    const head = c.firstElementChild; if (!head) return c;
    const bits = [];
    if (i.due) bits.push(i.left > 0 ? "Reorder in " + i.left + (i.left === 1 ? " day" : " days") : i.left === 0 ? "Reorder today" : "Reorder now");
    else bits.push("Set when you last ordered");
    if (p) bits.push(p.left + " pills left");
    const rest = [...c.children].slice(1);
    const more = h("div",{class:"ux-med-more",hidden:true}, rest);
    const urgent = i.state === "bad" || i.state === "warn";
    const tog = h("button",{type:"button",class:"btn ghost small ux-med-tog","aria-expanded":"false",onclick:()=>{ more.hidden = !more.hidden; tog.setAttribute("aria-expanded", String(!more.hidden)); tog.textContent = more.hidden ? "Details ▾" : "Less ▴"; }},"Details ▾");
    c.replaceChildren(head, h("div",{class:"row between ux-med-line"}, h("span",{class:"small"}, bits.join(" · ")), tog),
      ...[urgent ? h("div",{class:"row"}, h("button",{class:"btn primary small",type:"button",onclick:()=>markOrdered(m, todayStr())},"I ordered today")) : null, more].filter(Boolean));
    c.classList.add("ux-med");
    return c;
  };
}

/* ---------- 14: calendar month view ---------- */
let uxCalMonth = null, uxCalDay = null;
function calMonthCard(){
  const t = todayStr(), base = uxCalMonth || t.slice(0, 7);
  const [y, mo] = base.split("-").map(Number);
  const first = new Date(y, mo - 1, 1), days = new Date(y, mo, 0).getDate(), lead = (first.getDay() + 6) % 7;
  const tl = timeline(), by = new Map();
  for (const x of tl){ if (!x.date || x.date.slice(0, 7) !== base) continue; if (!by.has(x.date)) by.set(x.date, []); by.get(x.date).push(x); }
  const ds = d => base + "-" + String(d).padStart(2, "0");
  const shift = n => { const d = new Date(y, mo - 1 + n, 1); uxCalMonth = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); uxCalDay = null; render(); };
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(h("span",{class:"ux-cd blank"}));
  for (let d = 1; d <= days; d++){
    const k = ds(d), xs = by.get(k) || [];
    cells.push(h("button",{type:"button",class:"ux-cd"+(k === t ? " today" : "")+(k === uxCalDay ? " sel" : "")+(k < t ? " past" : ""),"aria-label":d+" "+MON[mo-1]+(xs.length ? ", "+xs.length+" things" : ""),onclick:()=>{ uxCalDay = uxCalDay === k ? null : k; render(); }},
      h("b",null,String(d)), h("span",{class:"ux-dots"}, xs.slice(0, 3).map(x => h("i",{class:"c-"+(CAT_SEC[x.cat] || "calendar")})))));
  }
  const dayList = uxCalDay ? (by.get(uxCalDay) || []) : null;
  return h("div",{class:"card ux-cal","data-fixed":"1"},
    h("div",{class:"row between"}, h("button",{type:"button",class:"btn ghost icon-btn","aria-label":"Previous month",onclick:()=>shift(-1)},"‹"),
      h("h2",null, MON[mo-1] + " " + y), h("button",{type:"button",class:"btn ghost icon-btn","aria-label":"Next month",onclick:()=>shift(1)},"›")),
    h("div",{class:"ux-grid"}, ["M","T","W","T","F","S","S"].map(d => h("span",{class:"ux-wd"}, d)), cells),
    dayList ? h("div",{class:"ux-day"}, h("div",{class:"eyebrow"}, nice(uxCalDay)),
      dayList.length ? h("div",{class:"list"}, dayList.map(evRow)) : h("div",{class:"muted small"},"Nothing on this day."),
      h("div",null, h("button",{type:"button",class:"btn small",onclick:()=>{ editEvent(null); setTimeout(() => { const d = $("#dlg-form input[type=date]"); if (d){ d.value = uxCalDay; } }, 80); }},"+ Add on this day"))) : null);
}

/* ---------- 18: settings in groups ---------- */
{
  const _viewSettingsUx = viewSettings;
  viewSettings = function(){
    const out = _viewSettingsUx(); if (!Array.isArray(out)) return out;
    out.unshift(uxSettingsCard());
    return out;
  };
  VIEWS.settings = viewSettings;
}
function uxSettingsCard(){
  const list = h("div",{class:"list",hidden:true}, UX_LIST.map(([n, label, sub]) => {
    const on = UX(n);
    return h("div",{class:"item set-row"}, h("div",{class:"grow"}, h("div",{class:"t"}, n + ". " + label), h("div",{class:"small muted"}, sub)),
      h("div",{class:"filters ux-onoff"}, [["1","On"],["0","Off"]].map(([k, l]) => h("button",{type:"button","aria-pressed":String((on ? "1" : "0") === k),onclick:()=>{ lsSet("lp-ux" + n, k); applyUxClasses(); if (n === 1){ buildTabs(); } render(); }}, l))));
  }));
  const tog = h("button",{type:"button",class:"btn small",onclick:()=>{ list.hidden = !list.hidden; tog.textContent = list.hidden ? "Show the list" : "Hide the list"; }},"Show the list");
  return h("div",{class:"card ux-new"}, h("h2",null,"New changes (15 Dec)"),
    h("div",{class:"small muted"},"24 changes to make the app easier to use. Switch off any you don't like."), h("div",null, tog), list);
}
function groupSettings(view){
  if (!UX(18) || view.querySelector(".ux-setbar")) return;
  const cards = [...view.children].filter(c => c.classList.contains("card"));
  const grpOf = c => { const t = (c.querySelector("h2") || {}).textContent || ""; const g = SET_GROUPS.find(([, ns]) => ns.includes(t.trim())); return g ? g[0] : "More settings"; };
  const order = SET_GROUPS.map(g => g[0]).concat(["More settings"]);
  const sel = lsGet("lp-setgrp", "All");
  const heads = {};
  order.forEach(g => { heads[g] = h("div",{class:"eyebrow ux-sethead","data-g":g}, g); });
  cards.forEach(c => c.dataset.g = grpOf(c));
  const q = h("input",{type:"search",class:"search-in",placeholder:"Find a setting…","aria-label":"Find a setting"});
  const chips = h("div",{class:"filters"}, ["All"].concat(order.filter(g => cards.some(c => c.dataset.g === g))).map(g =>
    h("button",{type:"button","aria-pressed":String(g === sel),onclick:()=>{ lsSet("lp-setgrp", g); q.value = ""; filter(); chips.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.textContent === g))); }}, g)));
  const none = h("div",{class:"muted small",hidden:true},"No setting matches that.");
  const filter = () => {
    const g = lsGet("lp-setgrp", "All"), s = q.value.trim().toLowerCase();
    cards.forEach(c => { c.hidden = s ? !c.textContent.toLowerCase().includes(s) : (g !== "All" && c.dataset.g !== g); });
    Object.entries(heads).forEach(([k, el]) => { el.hidden = !cards.some(c => c.dataset.g === k && !c.hidden); });
    none.hidden = cards.some(c => !c.hidden);
  };
  q.addEventListener("input", () => { if (q.value) chips.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); filter(); });
  const bar = h("div",{class:"card ux-setbar","data-fixed":"1"}, q, chips, none);
  const firstCard = cards[0]; if (!firstCard) return;
  firstCard.before(bar);
  const frag = document.createDocumentFragment();
  order.forEach(g => { const cs = cards.filter(c => c.dataset.g === g); if (!cs.length) return; frag.append(heads[g], ...cs); });
  bar.after(frag);
  filter();
}

/* ---------- Today: 6, 7, 8, 9 ---------- */
{
  const _viewTodayUx = viewToday;
  viewToday = function(){
    let out = _viewTodayUx(); if (!Array.isArray(out)) return out;
    out = out.flat(Infinity).filter(Boolean);
    if (UX(8)){ const a = (() => { try { return JSON.parse(lsGet("lp-pwarea", "null")); } catch(e){ return null; } })();
      if (!a || !a.suburb) out = out.filter(el => !(el instanceof Element && el.classList.contains("pw-card")) && !(el instanceof Element && /^Power and water/.test(((el.querySelector && el.querySelector("h2")) || {}).textContent || ""))); }
    if (UX(6)){
      const pref = items.get(todayLayoutId()) || {};
      const dragged = (() => { try { return JSON.parse(lsGet("lp-ord:today:main", "null")); } catch(e){ return null; } })();
      if (!(pref.order && pref.order.length) && !(Array.isArray(dragged) && dragged.length)){
        const keyOf = el => { try { return todayKey2(el); } catch(e){ return null; } };
        const first = ["attn", "h:Today's doses", "h:Today", "h:Tomorrow"];
        const top = first.map(k => out.find(el => el instanceof Element && (keyOf(el) === k || (k === "h:Today's doses" && el.id === "today-doses")))).filter(Boolean);
        const hero = out.findIndex(el => el instanceof Element && el.classList.contains("hero"));
        const rest = out.filter(el => !top.includes(el));
        const at = hero >= 0 ? rest.indexOf(out[hero]) + 1 : 0;
        rest.splice(at, 0, ...top);
        out = rest;
      }
    }
    return out;
  };
  VIEWS.today = viewToday;
}
function tweakToday(view){
  const hero = view.querySelector(":scope > .card.hero"), vh = view.querySelector(".v-hero .v-txt");
  if (UX(7) && hero && vh && !vh.querySelector(".ux-wx")){
    const empty = hero.querySelector(".wx-empty"), wx = hero.querySelector(".wx");
    const greetShown = [...hero.querySelectorAll(".greet")].some(g => getComputedStyle(g).display !== "none");
    if (!greetShown){
      if (empty) vh.append(h("button",{type:"button",class:"ux-wx",onclick:setWeatherPlace},"☁ Add weather"));
      else if (wx && wx.querySelector(".wx-t")){
        const temp = wx.querySelector(".wx-t").textContent, lab = ((wx.querySelector(".wx-t") || {}).nextElementSibling || {}).textContent || "";
        vh.append(h("button",{type:"button",class:"ux-wx",onclick:setWeatherPlace,title:"Change weather place"}, temp + " · " + lab.split("·")[0].trim()));
      }
      const tip = hero.querySelector(".wx-tip");
      if (empty || (wx && wx.querySelector(".wx-t"))){ if (tip){ hero.replaceChildren(tip); hero.classList.add("ux-wxtip"); } else hero.hidden = true; }
    }
  }
  if (UX(9)){
    const cards = [...view.querySelectorAll(":scope > .card")];
    const td = cards.find(c => ((c.querySelector("h2") || {}).textContent || "").trim() === "Today");
    if (td){
      const open = td.querySelectorAll(".item:not(.done)").length, any = td.querySelectorAll(".item").length;
      if (!open) td.replaceWith(h("div",{class:"card ux-alldone"}, h("span",{"aria-hidden":"true"},"✨"), h("div",null, h("b",null, "All done for today"), h("div",{class:"small muted"}, any ? "Well done. Time to rest." : "Nothing else due. Enjoy the calm."))));
    }
    const tm = cards.find(c => ((c.querySelector("h2") || {}).textContent || "").trim() === "Tomorrow");
    if (tm && !tm.querySelector(".item")){
      const link = tm.querySelector("a"); tm.classList.add("ux-slim");
      tm.replaceChildren(h("div",{class:"row between"}, h("span",null, h("b",null,"Tomorrow"), h("span",{class:"muted"}," · nothing planned")), link || ""));
    }
  }
}

/* ---------- Desktop: 17 two columns on Today ---------- */
function twoCols(view){
  if (!UX(17) || innerWidth < 1100 || (typeof ARRMODE !== "undefined" && ARRMODE)) return;
  const kids = [...view.children]; if (kids.length < 4) return;
  const L = h("div",{class:"ux-col"}), Rt = h("div",{class:"ux-col"});
  const keyOf = el => { try { return todayKey2(el); } catch(e){ return null; } };
  const leftKeys = ["attn", "h:Today's doses", "h:Today", "h:Tomorrow", "care", "checkin"];
  kids.forEach(el => {
    if (el.classList.contains("v-hero")) return;
    const k = keyOf(el);
    const left = leftKeys.includes(k) || el.id === "today-doses" || el.classList.contains("ux-alldone") || el.classList.contains("ux-slim");
    (left ? L : Rt).append(el);
  });
  view.append(h("div",{class:"ux-cols"}, L, Rt));
}
let uxWide = innerWidth >= 1100;
addEventListener("resize", () => { const w = innerWidth >= 1100; if (w !== uxWide){ uxWide = w; if (current() === "today") render(); } });

/* ---------- After every render ---------- */
{
  const _renderUx = render;
  render = function(){
    _renderUx.apply(this, arguments);
    try { uxAfterRender(); } catch(e){ console.warn("ux", e); }
  };
}
function uxAfterRender(){
  const v = current(), view = $("section.view"), hdr = $("header.top");
  if (!view) return;
  // 2: no back arrow on bottom-bar pages
  const back = $("#back-btn");
  if (back && v !== "today") back.hidden = UX(2) && barOrder().includes(v);
  // 3: move button only on Today
  const arr = $("#arr-btn"); if (arr) arr.classList.remove("ux-hide"); // 22 Dec: ✥ on every page
  // 23: names on icons
  if (hdr) hdr.querySelectorAll("button[aria-label]").forEach(b => { if (!b.title) b.title = b.getAttribute("aria-label"); });
  // 20: page Add lives in the round +
  const hb = pageAddBtn(); if (hb) hb.classList.toggle("ux-hide", UX(20));
  // 5: tabs that don't fit
  if (UX(5)) view.querySelectorAll(".subtabs, .filters").forEach(fitTabs);
  // 15: Lienke's name once
  document.documentElement.classList.toggle("ux-notitle", UX(15) && v === "daughter" && !!view.querySelector(".kid-hero, .kid-name, .kidpic, [class*=kid-]"));
  // 16: milestones folded
  if (UX(16) && v === "daughter") foldMilestones(view);
  // 21: empty pages
  if (UX(21)) emptyHints(v, view);
  // 12: tap an item to open it
  if (UX(12)) view.querySelectorAll(".list > .item").forEach(it => {
    const ed = [...it.querySelectorAll(":scope > button, :scope > .row > button")].find(b => /^\s*Edit\s*$/.test(b.textContent));
    if (ed){ it.classList.add("ux-tap"); ed.classList.add("ux-edit"); }
  });
  if (v === "today"){ tweakToday(view); twoCols(view); }
  if (v === "calendar" && UX(14) && !view.querySelector(".ux-cal")){
    const sc = view.querySelector(":scope > .v-scene"); const c = calMonthCard();
    sc ? sc.after(c) : view.prepend(c);
  }
  if (v === "settings") groupSettings(view);
  if (UX(24)) document.querySelectorAll("img:not([loading])").forEach(i => { i.loading = "lazy"; i.decoding = "async"; });
}
function fitTabs(bar){
  if (bar.dataset.ux) return; bar.dataset.ux = "1";
  const upd = () => {
    const more = bar.scrollWidth > bar.clientWidth + 4;
    bar.classList.toggle("ux-fade-r", more && bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 6);
    bar.classList.toggle("ux-fade-l", more && bar.scrollLeft > 6);
  };
  bar.addEventListener("scroll", upd, {passive:true});
  requestAnimationFrame(() => {
    const s = bar.querySelector('[aria-selected="true"], [aria-pressed="true"]');
    if (s && bar.scrollWidth > bar.clientWidth){ const l = s.offsetLeft - (bar.clientWidth - s.offsetWidth) / 2; bar.scrollLeft = Math.max(0, l); }
    upd();
  });
}
function foldMilestones(view){
  const card = [...view.querySelectorAll(".card")].find(c => /^Milestones/.test(((c.querySelector("h2") || {}).textContent || "").trim()));
  if (!card || card.dataset.ux) return; card.dataset.ux = "1";
  const list = card.querySelector(".list"); if (!list) return;
  const rows = [...list.children], open = rows.filter(r => !r.classList.contains("done")), done = rows.filter(r => r.classList.contains("done"));
  const keep = new Set(open.slice(0, 3)); const extra = rows.filter(r => !keep.has(r));
  if (!extra.length) return;
  extra.forEach(r => r.hidden = true);
  const btn = h("button",{type:"button",class:"btn ghost small ux-seeall",onclick:()=>{ const show = extra[0].hidden; extra.forEach(r => r.hidden = !show); btn.textContent = show ? "Show less" : "See all " + rows.length + (done.length ? " (" + done.length + " done)" : ""); }}, "See all " + rows.length + (done.length ? " (" + done.length + " done)" : ""));
  list.after(h("div",{style:"text-align:center"}, btn));
}
function emptyHints(v, view){
  if (v === "medical"){
    const hd = [...view.querySelectorAll("h2")].find(x => x.textContent.trim() === "Medicines");
    if (hd && !view.querySelector(".ux-empty") && !all("med").length){
      const row = hd.closest(".row") || hd, add = row.querySelector && row.querySelector("button");
      row.after(h("div",{class:"card ux-empty"}, h("div",null,"No medicines yet. Add one and I'll remind you when to reorder."),
        add ? h("div",null, h("button",{type:"button",class:"btn primary small",onclick:()=>add.click()},"+ Add a medicine")) : null));
    }
  }
  // any card that has only a heading row left gets a short hint
  view.querySelectorAll(":scope > .card").forEach(c => {
    if (c.dataset.uxEmpty || c.classList.contains("ux-empty")) return;
    const kids = [...c.children].filter(k => !k.hidden);
    if (kids.length === 1 && kids[0].querySelector("h2") && kids[0].querySelector("button")){
      c.dataset.uxEmpty = "1";
      const add = kids[0].querySelector("button");
      c.append(h("div",{class:"muted small"},"Nothing here yet."), h("div",null, h("button",{type:"button",class:"btn small",onclick:()=>add.click()},"+ Add")));
    }
  });
}

/* ---------- 12: tap an item to open it ---------- */
{
  let sx = 0, sy = 0;
  addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; }, true);
  addEventListener("click", e => {
    if (!UX(12) || (typeof ARRMODE !== "undefined" && ARRMODE)) return;
    const it = e.target.closest && e.target.closest("section.view .list > .item.ux-tap");
    if (!it || e.target.closest("button,input,a,select,textarea,label,summary,img,.att-view")) return;
    if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) return;
    const ed = it.querySelector(".ux-edit"); if (ed) ed.click();
  });
}

/* ---------- 3 + 23: press and hold ---------- */
{
  let tm = null, held = false;
  addEventListener("pointerdown", e => {
    held = false; clearTimeout(tm);
    const title = e.target.closest && e.target.closest("header.top #title");
    const icn = e.target.closest && e.target.closest("header.top button[aria-label], #tabs a");
    if (title && UX(3) && current() !== "today") tm = setTimeout(() => { held = true; try { setArrange(true); markArrange(); toast("Drag things to move them. Tap Done when finished."); } catch(err){} }, 600);
    else if (icn && UX(23) && icn.closest("header.top")) tm = setTimeout(() => { held = true; toast(icn.getAttribute("aria-label")); }, 500);
  });
  ["pointerup","pointercancel","pointermove"].forEach(ev => addEventListener(ev, e => { if (ev !== "pointermove" || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(tm); }));
  addEventListener("click", e => { if (held){ held = false; e.preventDefault(); e.stopPropagation(); } }, true);
}

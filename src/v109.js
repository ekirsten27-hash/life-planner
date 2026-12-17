
/* ===== v109: Cook mode, plan the week, money month picker, Sunday check-in, Zubi vet card,
   bills with reminders, licence disc on Today, power and water card, phone link for Google ===== */

/* ---------- Cook mode: big steps, timers, screen stays on ---------- */
const CM = { lock:null, timers:[], tick:null, acx:null };
function cmBeep(){
  try { CM.acx = CM.acx || new (window.AudioContext || window.webkitAudioContext)(); const c = CM.acx, t0 = c.currentTime;
    [0, .35, .7, 1.4, 1.75, 2.1].forEach(d => { const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = 880;
      g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(.35, t0 + d + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + d + .3);
      o.connect(g).connect(c.destination); o.start(t0 + d); o.stop(t0 + d + .32); }); } catch(e){}
  try { navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]); } catch(e){}
}
async function cmWake(on){
  try {
    if (on && "wakeLock" in navigator){ if (!CM.lock || CM.lock.released) CM.lock = await navigator.wakeLock.request("screen"); }
    else if (!on && CM.lock){ await CM.lock.release(); CM.lock = null; }
  } catch(e){}
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && document.documentElement.classList.contains("cooking-now")) cmWake(true); });
// "Simmer for 20 minutes", "bake 25-30 min", "1 hour" -> seconds
function cmTimesIn(text){
  const out = [], re = /(\d+(?:[.,]\d+)?)\s*(?:(?:-|–|to)\s*(\d+(?:[.,]\d+)?)\s*)?(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/gi; let m;
  while ((m = re.exec(text))){ const n = parseFloat((m[2] || m[1]).replace(",", ".")), u = m[3].toLowerCase();
    const s = Math.round(n * (u[0] === "h" ? 3600 : u[0] === "s" ? 1 : 60)); if (s >= 20 && s <= 6 * 3600) out.push({s, label:m[0]}); }
  return out;
}
const cmFmt = s => { s = Math.max(0, Math.round(s)); const hh = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60; return (hh ? hh + ":" + String(mm).padStart(2, "0") : mm) + ":" + String(ss).padStart(2, "0"); };
function cmAddTimer(s, label){
  CM.timers.push({ id:uid(), label, end:Date.now() + s * 1000, total:s, rang:false });
  try { if (window.Notification && Notification.permission === "default") Notification.requestPermission(); } catch(e){}
  cmTick();
}
function cmTick(){
  clearInterval(CM.tick);
  const box = document.getElementById("cm-timers");
  const draw = () => {
    const b = document.getElementById("cm-timers"); if (!b){ clearInterval(CM.tick); return; }
    const now = Date.now();
    CM.timers.forEach(t => { if (!t.rang && t.end <= now){ t.rang = true; cmBeep(); toast("⏰ Time's up: " + t.label);
      try { if (window.Notification && Notification.permission === "granted" && navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification("Time's up", {body:t.label, tag:"cook-"+t.id, vibrate:[400,200,400]})); } catch(e){} } });
    b.replaceChildren(...CM.timers.map(t => { const left = (t.end - now) / 1000;
      return h("div",{class:"cm-timer" + (left <= 0 ? " done" : "")},
        h("span",{class:"cm-tl"}, t.label), h("b",null, left <= 0 ? "Done!" : cmFmt(left)),
        h("button",{type:"button",class:"btn ghost small","aria-label":"Stop timer",onclick:()=>{ CM.timers = CM.timers.filter(x => x !== t); draw(); }}, left <= 0 ? "OK" : "✕")); }));
    b.hidden = !CM.timers.length;
  };
  if (box){ draw(); CM.tick = setInterval(draw, 1000); }
}
function cookMode(r){
  if (!r) return;
  const ing = (r.ing || (r.ingredients ? String(r.ingredients).split(/\n|,/) : [])).map(x => String(x).trim()).filter(Boolean);
  const steps = (r.steps && Array.isArray(r.steps) ? r.steps : String(r.steps || "").split(/\n+/)).map(x => String(x).replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);
  const name = r.name || r.title || "Recipe";
  let i = -1; // -1 = ingredients page
  const got = new Set();
  const dlg = $("#dlg"), f = $("#dlg-form");
  const body = h("div",{class:"cm-body"}), dots = h("div",{class:"cm-dots"});
  const prev = h("button",{type:"button",class:"btn cm-nav"},"‹ Back"), next = h("button",{type:"button",class:"btn primary cm-nav"},"Next ›");
  const draw = () => {
    dots.replaceChildren(...[-1].concat(steps.map((_, k) => k)).map(k => h("i",{class: k === i ? "on" : k < i ? "past" : ""})));
    prev.disabled = i < 0;
    if (i < 0){
      body.replaceChildren(h("div",{class:"cm-step-n"},"First, get these out"),
        h("div",{class:"cm-ing"}, ing.map(x => h("label",{class:"cm-ing-row"+(got.has(x)?" got":"")},
          h("input",{type:"checkbox",checked:got.has(x),onchange:e=>{ e.target.checked ? got.add(x) : got.delete(x); e.target.parentElement.classList.toggle("got", e.target.checked); }}), h("span",null,x),
          typeof swapFor === "function" && swapFor(x) ? h("button",{type:"button",class:"swap-btn",onclick:ev=>{ ev.preventDefault(); ev.stopPropagation(); const row = ev.target.closest(".cm-ing-row"); const nx = row.nextElementSibling; if (nx && nx.classList.contains("swap-box")){ nx.remove(); return; } row.after(swapBox(swapFor(x))); }},"↔ Swap") : null))));
      next.textContent = steps.length ? "Start cooking ›" : "Done";
    } else {
      const s = steps[i], times = cmTimesIn(s);
      body.replaceChildren(...[h("div",{class:"cm-step-n"},"Step " + (i + 1) + " of " + steps.length),
        typeof stepPic === "function" ? stepPic(s, name, true) : null,
        h("div",{class:"cm-step"}, s),
        times.length ? h("div",{class:"cm-tbtns"}, times.map(t => h("button",{type:"button",class:"btn cm-tbtn",onclick:()=>{ cmAddTimer(t.s, name.split(" ").slice(0,3).join(" ") + ": step " + (i + 1)); buzz && buzz(10); }}, "⏱ Start " + t.label + " timer"))) : null].filter(Boolean));
      next.textContent = i === steps.length - 1 ? "All done ✓" : "Next ›";
    }
    body.scrollTop = 0;
  };
  prev.onclick = () => { if (i >= 0){ i--; draw(); } };
  next.onclick = async () => {
    if (i < steps.length - 1){ i++; draw(); return; }
    dlg.close();
    if (r.k){ await put("cook-" + r.k, {kind:"cooked", key:r.k, date:todayStr()}); }
    try { celebrate("Well done! You made " + name + "."); } catch(e){ toast("Well done! You made " + name + "."); }
  };
  // swipe left/right between steps
  let sx = null; body.addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, {passive:true});
  body.addEventListener("touchend", e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 70) (dx < 0 ? next : prev).click(); }, {passive:true});
  const own = h("div",{class:"cm-add-timer"}, h("button",{type:"button",class:"btn ghost small",onclick:()=>{
    const m = prompt("Timer for how many minutes?", "10"); const n = parseFloat(m); if (n > 0) cmAddTimer(Math.round(n * 60), n + " min timer"); }}, "⏱ My own timer"));
  f.replaceChildren(
    h("div",{class:"cm-top"}, h("div",{class:"cm-title"}, name), h("button",{type:"button",class:"btn ghost cm-close","aria-label":"Close cook mode",onclick:()=>dlg.close()},"✕")),
    dots, h("div",{id:"cm-timers",class:"cm-timers",hidden:true}), body, own,
    h("div",{class:"cm-foot"}, prev, next),
    h("div",{class:"cm-awake small muted"}, "wakeLock" in navigator ? "☀ Your screen stays on while you cook." : "Tip: tap the screen now and then so it stays on."));
  document.documentElement.classList.add("cooking-now"); dlg.classList.add("cook-dlg");
  const onClose = () => { dlg.removeEventListener("close", onClose); dlg.classList.remove("cook-dlg"); document.documentElement.classList.remove("cooking-now"); cmWake(false); };
  dlg.addEventListener("close", onClose);
  draw(); dlg.showModal(); cmWake(true); cmTick();
}
// Put a "Cook mode" button on every recipe
const _viewCookingCM = viewCooking;
viewCooking = function(){
  const out = _viewCookingCM(); if (!Array.isArray(out)) return out;
  out.flat(Infinity).forEach(n => { if (!(n instanceof Element)) return;
    n.querySelectorAll("details.recipe").forEach(d => { const nm = (d.querySelector(".rsum-t b") || {}).textContent; const r = COOK.find(x => x.name === nm); if (!r || d.querySelector(".cm-open")) return;
      const row = d.querySelector(":scope > .row"); const b = h("button",{type:"button",class:"btn primary cm-open",onclick:()=>cookMode(r)},"👩‍🍳 Cook mode");
      if (row) row.prepend(b); else d.append(b); });
    // my own recipes
    if (/My recipes/.test(headOf(n))) n.querySelectorAll(".list > .item").forEach(it => { const t = (it.querySelector(".t") || {}).textContent; const r = all("recipe").find(x => x.title === t);
      if (r && (r.steps || r.ingredients) && !it.querySelector(".cm-open")){ const g = it.querySelector(".grow > div:last-child") || it.querySelector(".grow"); g && g.append(h("button",{type:"button",class:"btn small cm-open",style:"margin-left:6px",onclick:()=>cookMode(r)},"👩‍🍳 Cook mode")); } });
  });
  return out;
};
VIEWS.cooking = viewCooking;

/* ---------- Plan the week in one go ---------- */
function planWeekFlow(ws){
  ws = ws || weekStart(todayStr());
  const plan = (items.get("meals-" + ws) || {}).days || {};
  const days = [0,1,2,3,4,5,6].map(i => addDays(ws, i));
  const mine = all("recipe").map(r => r.title);
  const names = COOK.map(r => r.name).concat(mine);
  const picks = {}; days.forEach(d => { picks[d] = (plan[d] || {}).dinner || ""; });
  const f = $("#dlg-form");
  const selFor = d => h("select",{class:"pw-sel","aria-label":"Dinner on "+nice(d),onchange:e=>{ picks[d] = e.target.value; }},
    h("option",{value:""},"Nothing planned"), names.map(n => h("option",{value:n,selected:picks[d] === n}, n)),
    picks[d] && !names.includes(picks[d]) ? h("option",{value:picks[d],selected:true}, picks[d]) : null);
  const rows = h("div",{class:"list pw-list"});
  const drawRows = () => rows.replaceChildren(...days.map(d => h("div",{class:"item"}, h("div",{class:"datebox"}, h("b",null,parse(d).getDate()), h("span",null,DAY[parse(d).getDay()])), h("div",{class:"grow"}, selFor(d)))));
  const fill = () => {
    // fill empty days with different recipes, mixing the groups so it isn't chicken every night
    const used = new Set(Object.values(picks).filter(Boolean)); const pool = COOK.filter(r => !used.has(r.name) && r.group !== "Sweet treats");
    const byG = {}; pool.forEach(r => (byG[r.group || "More"] = byG[r.group || "More"] || []).push(r));
    Object.values(byG).forEach(l => l.sort(() => Math.random() - .5));
    const gs = Object.keys(byG).sort(() => Math.random() - .5); let gi = 0;
    days.forEach(d => { if (picks[d]) return; for (let k = 0; k < gs.length; k++){ const l = byG[gs[(gi + k) % gs.length]]; if (l && l.length){ picks[d] = l.pop().name; gi = (gi + k + 1) % gs.length; break; } } });
    drawRows();
  };
  const addIng = h("label",{class:"row",style:"gap:8px;align-items:center"}, h("input",{type:"checkbox",id:"pw-ing",checked:true}), h("span",null,"Add the ingredients to my shopping list"));
  drawRows();
  f.replaceChildren(h("h2",null,"Plan the week of " + nice(ws)),
    h("div",{class:"muted small"},"Pick a dinner for each night, or let me fill the empty nights."),
    h("div",null, h("button",{type:"button",class:"btn small",onclick:fill},"✨ Fill empty nights for me")),
    rows, addIng,
    h("div",{class:"row",style:"justify-content:flex-end"},
      h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"Cancel"),
      h("button",{type:"button",class:"btn primary",onclick:async()=>{
        const cur = items.get("meals-" + ws) || {kind:"meals", week:ws, days:{}}; const nd = {...(cur.days || {})};
        days.forEach(d => { nd[d] = {...(nd[d] || {}), dinner:picks[d] || ""}; });
        await put("meals-" + ws, {...cur, kind:"meals", week:ws, days:nd});
        let added = 0;
        if ($("#pw-ing").checked){
          const ing = []; const low = x => String(x || "").trim().toLowerCase();
          days.forEach(d => { const p = nd[d] || {}; const r = COOK.find(c => low(c.name) === low(p.dinner)); if (r) ing.push(...r.ing);
            const m = all("recipe").find(c => low(c.title) === low(p.dinner)); if (m && m.ingredients) ing.push(...m.ingredients.split(/\n|,/).map(x => x.trim()).filter(Boolean));
            const k = RECIPES.concat(all("kidrecipe")).find(c => c && low(c.name) === low(p.lienke)); if (k && k.ing) ing.push(...k.ing); });
          const shop = items.get("shopping") || {list:[]}, list = shop.list || []; const have = new Set(list.map(x => low(x.t)));
          const fresh = [...new Set(ing)].filter(x => !have.has(low(x))); added = fresh.length;
          if (fresh.length) await put("shopping", {kind:"shopping", list:list.concat(fresh.map(t => ({t, done:false})))});
        }
        $("#dlg").close(); toast(added ? "Week planned. " + added + " things added to your shopping list." : "Week planned.");
      }},"Save the week")));
  $("#dlg").showModal();
}
const _viewMealsPW = viewMeals;
viewMeals = function(){
  const out = _viewMealsPW(); if (!Array.isArray(out)) return out;
  const ws = ui.week || weekStart(todayStr());
  const btn = h("div",{class:"card c-cooking planwk-card"}, h("div",{class:"row between",style:"flex-wrap:nowrap;gap:10px"},
    h("div",null, h("div",{class:"t"},"Plan the whole week"), h("div",{class:"small muted"},"Pick 7 dinners at once. The ingredients go on your shopping list.")),
    h("button",{type:"button",class:"btn primary",onclick:()=>planWeekFlow(ws)},"Plan")));
  const flat = out.flat(Infinity); const i = flat.findIndex(n => n instanceof Element && n.classList.contains("card"));
  if (i >= 0) flat.splice(i, 0, btn); else flat.push(btn);
  // tonight's dinner: open cook mode straight from the plan
  const t = todayStr(), tonight = (((items.get("meals-" + ws) || {}).days || {})[t] || {}).dinner, r = tonight && (COOK.find(c => c.name === tonight) || all("recipe").find(c => c.title === tonight));
  if (r) flat.splice(i >= 0 ? i + 1 : flat.length, 0, h("button",{type:"button",class:"card c-cooking cm-tonight",onclick:()=>cookMode(r)}, h("span",{class:"grow"}, h("span",{class:"small muted",style:"display:block"},"Tonight"), h("span",{class:"t"},"👩‍🍳 Cook " + tonight)), h("span",{class:"attn-go"},"›")));
  return flat;
};
VIEWS.meals = viewMeals;

/* ---------- Money: look back at any month, with one tip ---------- */
const _summaryCardM = summaryCard;
summaryCard = function(){
  const c = _summaryCardM(); const mk = curMonth();
  const m = moneyMonth(mk);
  if (m.out){
    // colour the bars per category, and give one tip
    const COL = ["#5fe0d6","#ffd27a","#ff94cc","#9d8cff","#5fe3a6","#e8ae9f","#6f8cff","#d4e86a","#f0a6ff","#8fd3ff","#ffb38a","#c9c9c9"];
    c.querySelectorAll(".hbar .hb-t i").forEach((el, k) => { el.style.background = COL[k % COL.length]; });
    c.append(h("div",{class:"tip-one"}, h("b",null,"💡 One tip: "), moneyTip(m)));
  }
  return c;
};

/* ---------- Bills: reminders a few days before ---------- */
editDebit = function(d){
  openForm(d ? "Edit bill" : "Add a bill or debit order", [
    {k:"name",l:"What is it?",req:true,ph:"e.g. Medical aid, school fees, Netflix"},
    {k:"amount",l:"Amount (R)",t:"number",min:0,req:true},
    {k:"day",l:"Day of the month it's due",t:"number",min:1,def:1,req:true},
    {k:"pay",l:"How is it paid?",t:"select",opts:["Debit order (goes off by itself)","I pay it myself"]},
    {k:"cat",l:"Budget category",t:"select",opts:MONEY_CATS},
    {k:"rem",l:"Remind me every month, 3 days before and on the day (Google Calendar)",t:"check",def:!d || !d.gcalAt}
  ], d ? {...d, pay: d.pay === "self" ? "I pay it myself" : "Debit order (goes off by itself)", rem:false} : null, async o => {
    const rem = o.rem; delete o.rem; o.pay = /myself/.test(o.pay) ? "self" : "debit";
    const id = d ? d.id : "debit-"+uid(); await put(id, {...(d||{}), ...o, kind:"debit"});
    if (rem) setTimeout(() => billReminder(items.get(id)), 300);
  }, d ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(d.id);}},"Delete") : null);
};
async function billReminder(b){
  if (!b) return; const next = nextDebit(b, todayStr());
  const r = await addToGoogle({title:(b.pay === "self" ? "Pay " : "Debit order: ") + b.name + " " + R(b.amount), date:next, time:"09:00",
    notes:(b.pay === "self" ? "Pay this bill today." : "This debit order goes off today. Make sure the money is in.") , reminders:[4320, 0], rrule:"RRULE:FREQ=MONTHLY;BYMONTHDAY=" + Math.min(28, Number(b.day) || 1)});
  if (r.ok){ await put(b.id, {...items.get(b.id), gcalAt:todayStr()}); toast("Monthly reminder added for " + b.name); } else toast(r.msg);
}
// Bills due in the next 3 days on Today (bills you pay yourself too), plus licence discs
const _attentionCardB = attentionCard;
attentionCard = function(){
  let c = _attentionCardB(); const t = todayStr(), extra = [];
  for (const id of carIds()){ const car = items.get(id) || {}; if (!car.licence) continue; const n = diffDays(t, car.licence);
    if (n <= 30) extra.push(["car", n < 0 ? "Licence disc expired: " + carLabel(id) : "Licence disc expires in " + n + " day" + (n === 1 ? "" : "s"), n < 0 ? "Renew it as soon as you can." : "Renew it at the post office, licensing office or online.", "#car"]); }
  const z = items.get("pet") || {}; if (z.nextVet){ const n = diffDays(t, z.nextVet); if (n >= 0 && n <= 3) extra.push(["zubi", (z.name || "Zubi") + "'s vet visit " + (n === 0 ? "is today" : n === 1 ? "is tomorrow" : "in " + n + " days"), z.vet || "Take his vaccination card.", "#zubi"]); }
  for (const d of all("debit")){ if (d.pay !== "self") continue; const n = diffDays(t, nextDebit(d, t)); if (n === 3) extra.push(["money", "Pay " + d.name + " " + R(d.amount), "Due in 3 days", "#money"]); }
  if (moneyLocked && moneyLocked()) for (let k = extra.length - 1; k >= 0; k--) if (extra[k][0] === "money") extra.splice(k, 1);
  if (!extra.length) return c;
  const rows = extra.map(([sec, title, sub, href]) => h("a",{class:"item attn-row c-" + sec, href}, icon(sec, "orb small"), h("div",{class:"grow"}, h("div",{class:"t"}, title), h("div",{class:"small muted"}, sub)), h("span",{class:"attn-go","aria-hidden":"true"},"›")));
  if (!c) c = h("div",{class:"card attn"}, h("h2",null,"Needs attention"), h("div",{class:"list"}));
  c.querySelector(".list").append(...rows);
  return c;
};
// Bills card: label it "Bills and debit orders" and show a bell per bill
const _paydayCardB = paydayCard;
paydayCard = function(){
  const c = _paydayCardB();
  c.querySelectorAll("h2, .eyebrow").forEach(e => { if (/^Debit orders/i.test(e.textContent.trim())) e.textContent = e.textContent.replace(/^Debit orders/i, "Bills and debit orders"); });
  const ds = all("debit").map(d => ({d, next:nextDebit(d, todayStr())})).sort((a, b) => a.next.localeCompare(b.next));
  [...c.querySelectorAll(".list > .item")].forEach((row, k) => { const x = ds[k]; if (!x) return; const d = x.d;
    if (d.pay === "self"){ const sub = row.querySelector(".small.muted"); if (sub) sub.textContent = sub.textContent.replace("Debit order", "Pay it") + " · you pay"; }
    const edit = [...row.querySelectorAll("button")].find(b => /Edit/.test(b.textContent));
    const bell = d.gcalAt ? h("span",{class:"chip acc",title:"Monthly reminder is in Google Calendar"},"🔔") : h("button",{type:"button",class:"btn ghost small",title:"Remind me every month",onclick:()=>billReminder(d)},"🔔 Remind");
    if (edit) edit.before(bell); });
  const add = [...c.querySelectorAll("button")].find(b => /Add/i.test(b.textContent) && /debit/i.test(b.textContent)); if (add) add.textContent = add.textContent.replace(/debit order/i, "bill");
  return c;
};

/* ---------- Zubi: vet card ---------- */
function editVetVisit(){
  const z = items.get("pet") || {name:"Zubi"};
  openForm("Next vet visit", [
    {k:"nextVet",l:"Date",t:"date",req:true,def:z.nextVet || ""},
    {k:"nextVetTime",l:"Time",t:"time",def:z.nextVetTime || "09:00"},
    {k:"nextVetWhy",l:"What for?",ph:"e.g. Yearly vaccinations, check-up"},
    {k:"rem",l:"Remind me a week before, a day before and on the day (Google Calendar)",t:"check",def:true}
  ], z, async o => { const rem = o.rem; delete o.rem; await put("pet", {...z, ...o, kind:"pet"});
    if (rem){ const r = await addToGoogle({title:(z.name || "Zubi") + " to the vet" + (o.nextVetWhy ? ": " + o.nextVetWhy : ""), date:o.nextVet, time:o.nextVetTime || "09:00", notes:[z.vet, z.vetPhone].filter(Boolean).join(" · ") || "Take his vaccination card.", reminders:[10080, 1440, 60]}); if (!r.ok) toast(r.msg); } });
}
function logPetWeight(){
  openForm("Weigh-in", [{k:"kg",l:"Weight (kg)",t:"number",step:"0.1",min:0,req:true},{k:"date",l:"Date",t:"date",req:true,def:todayStr()}], null,
    async o => { await put("petw-" + uid(), {kind:"petweight", kg:Number(o.kg), date:o.date}); const z = items.get("pet") || {}; await put("pet", {...z, kind:"pet", weight:Number(o.kg)}); });
}
function vetCard(){
  const z = items.get("pet") || {}, name = z.name || "Zubi", t = todayStr();
  const logs = all("petlog").sort((a, b) => b.date.localeCompare(a.date));
  const vacc = logs.filter(l => l.type === "Vaccination").slice(0, 4);
  const ws = all("petweight").sort((a, b) => a.date.localeCompare(b.date)).slice(-12);
  const n = z.nextVet ? diffDays(t, z.nextVet) : null;
  let spark = null;
  if (ws.length >= 2){ const min = Math.min(...ws.map(w => w.kg)), max = Math.max(...ws.map(w => w.kg)), W = 220, H = 44, rng = Math.max(.5, max - min);
    const pts = ws.map((w, k) => [k / (ws.length - 1) * W, H - 4 - (w.kg - min) / rng * (H - 8)]);
    spark = h("div",{class:"vet-spark",html:'<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="'+H+'" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="'+pts.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ")+'"/></svg>'}); }
  const vax = nextOfPet("Vaccination");
  return h("div",{class:"card c-zubi vet-card"},
    sectionHead("Vet card"),
    h("div",{class:"list"},
      h("div",{class:"item"}, h("div",{class:"grow"}, h("div",{class:"t"},"Next vet visit"), h("div",{class:"small muted"}, z.nextVet && n >= 0 ? niceY(z.nextVet) + (z.nextVetTime ? " at " + z.nextVetTime : "") + (z.nextVetWhy ? " · " + z.nextVetWhy : "") : "Not booked")),
        z.nextVet && n >= 0 ? h("span",{class:"chip " + (n <= 7 ? "warn" : "ok")}, n === 0 ? "Today" : rel(n)) : null,
        h("button",{type:"button",class:"btn ghost small",onclick:editVetVisit}, z.nextVet && n >= 0 ? "Change" : "Book")),
      h("div",{class:"item"}, h("div",{class:"grow"}, h("div",{class:"t"},"Vaccinations"),
          h("div",{class:"small muted"}, vacc.length ? vacc.map(v => niceY(v.date) + (v.notes ? " (" + v.notes.split("\n")[0].slice(0, 40) + ")" : "")).join(" · ") : "None logged yet"),
          vax ? h("div",{class:"small"}, "Next due " + niceY(vax)) : null),
        vax && vax >= t ? h("button",{type:"button",class:"btn ghost small",onclick:async()=>{ const r = await addToGoogle({title:name + ": vaccination due", date:vax, time:"09:00", notes:"Book at " + (z.vet || "the vet") + ".", reminders:[20160, 10080, 1440]}); toast(r.ok ? "Reminder added" : r.msg); }},"🔔") : null,
        h("button",{type:"button",class:"btn ghost small",onclick:()=>editPetLog(null)},"+ Add")),
      h("div",{class:"item"}, h("div",{class:"grow"}, h("div",{class:"t"},"Weight"),
          h("div",{class:"small muted"}, ws.length ? ws[ws.length - 1].kg + " kg on " + niceY(ws[ws.length - 1].date) + (ws.length >= 2 ? " (" + ((ws[ws.length - 1].kg - ws[ws.length - 2].kg) >= 0 ? "+" : "") + (ws[ws.length - 1].kg - ws[ws.length - 2].kg).toFixed(1) + " kg)" : "") : z.weight ? z.weight + " kg" : "Not weighed yet"),
          spark),
        h("button",{type:"button",class:"btn ghost small",onclick:logPetWeight},"+ Weigh"))));
}
function nextOfPet(type){ const l = all("petlog").sort((a, b) => b.date.localeCompare(a.date)).find(x => x.type === type); return l ? (l.next || (PET_NEXT[type] ? addDays(l.date, PET_NEXT[type]) : null)) : null; }
const _viewZubiV = viewZubi;
viewZubi = function(){
  const out = _viewZubiV(); if (!Array.isArray(out) || lsGet("lp-sub-zubi", "overview") !== "overview") return out;
  const i = out.findIndex(n => n instanceof Element && n.classList.contains("subtabs"));
  out.splice(i >= 0 ? i + 2 : 1, 0, vetCard());
  return out;
};
VIEWS.zubi = viewZubi;
Object.assign(KIND_PAGE, {petweight:"zubi"}); Object.assign(KIND_LABEL, {petweight:"Weigh-in"});

/* ---------- Sunday check-in: next week in one look ---------- */
const _viewWeekS = viewWeek;
viewWeek = function(){
  const out = _viewWeekS(); if (!Array.isArray(out)) return out;
  const t = todayStr(), end = addDays(t, 8), rows = [];
  const row = (sec, label, val, cls, href) => h(href ? "a" : "div",{class:"item wk-row c-" + sec, href:href || null}, h("div",{class:"grow"}, label), h("span",{class:"chip " + (cls || "")}, val));
  const appts = timeline().filter(x => x.date >= t && x.date <= end && !/Birthday|Task/.test(x.cat || ""));
  for (const id of carIds()){ const { svcDate } = carInfo(id); const c = items.get(id) || {};
    if (svcDate && diffDays(t, svcDate) <= 21) rows.push(row("car", carLabel(id) + ": service", diffDays(t, svcDate) < 0 ? "overdue" : nice(svcDate), diffDays(t, svcDate) <= 7 ? "warn" : "", "#car"));
    if (c.licence && diffDays(t, c.licence) <= 30) rows.push(row("car", carLabel(id) + ": licence disc", diffDays(t, c.licence) < 0 ? "expired" : nice(c.licence), "warn", "#car")); }
  for (const m of all("med")){ const p = typeof pillInfo === "function" ? pillInfo(m) : null; const i = medInfo(m);
    const due = p && p.runOut ? addDays(p.runOut, -7) : i.due; if (due && diffDays(t, due) <= 8) rows.push(row("medical", "Reorder " + m.name + (m.who === "dog" ? " (" + ((items.get("pet") || {}).name || "Zubi") + ")" : ""), diffDays(t, due) <= 0 ? "now" : "by " + nice(due), diffDays(t, due) <= 2 ? "warn" : "", "#medical")); }
  if (!(typeof moneyLocked === "function" && moneyLocked())) for (const d of all("debit")){ const n = nextDebit(d, t); if (diffDays(t, n) <= 7) rows.push(row("money", (d.pay === "self" ? "Pay " : "") + d.name + " " + R(d.amount), nice(n), "", "#money")); }
  const z = items.get("pet") || {}; if (z.nextVet && z.nextVet >= t && z.nextVet <= end) rows.push(row("zubi", (z.name || "Zubi") + " to the vet", nice(z.nextVet), "", "#zubi"));
  const card = h("div",{class:"card c-week"}, sectionHead("Next week at a glance"),
    h("div",{class:"eyebrow"},"Appointments"), appts.length ? h("div",{class:"list"}, appts.map(evRow)) : h("div",{class:"muted small"},"No appointments."),
    h("div",{class:"eyebrow"},"Meds, car and bills"), rows.length ? h("div",{class:"list"}, rows) : h("div",{class:"muted small"},"Nothing to order, service or pay."));
  const flat = out.flat(Infinity); const k = flat.findIndex(n => n instanceof Element && /Coming up/.test(headOf(n)));
  if (k >= 0) flat.splice(k, 1, card); else flat.splice(1, 0, card);
  return flat;
};
VIEWS.week = viewWeek;

/* ---------- Power and water: a small card on Today ---------- */
const PW_KEY = "lp-pwarea";
const pwArea = () => { try { return JSON.parse(localStorage.getItem(PW_KEY) || "null"); } catch(e){ return null; } };
function editPwArea(){
  const a = pwArea() || {};
  openForm("Your area for power and water", [
    {k:"suburb",l:"Suburb",req:true,ph:"e.g. Montana Park"},
    {k:"city",l:"Town or city",req:true,ph:"e.g. Pretoria"},
    {k:"water",l:"Your municipality's water outage page (optional)",ph:"Paste the link if you have one"}
  ], a, o => { try { localStorage.setItem(PW_KEY, JSON.stringify(o)); } catch(e){} lsSet("lp-pw-hide", "0"); });
}
function pwCard(){
  if (lsGet("lp-pw-hide", "0") === "1") return null;
  const a = pwArea();
  const g = q => "https://news.google.com/search?q=" + encodeURIComponent(q) + "&hl=en-ZA&gl=ZA&ceid=ZA:en";
  if (!a) return h("div",{class:"card c-today pw-card"}, h("div",{class:"row between",style:"flex-wrap:nowrap;gap:10px"},
    h("div",null, h("h2",{class:"pw-h"},"Power and water"), h("div",{class:"small muted"},"Add your suburb to check for outages in one tap.")),
    h("button",{type:"button",class:"btn small",onclick:editPwArea},"Add area")));
  const place = a.suburb + " " + a.city;
  return h("div",{class:"card c-today pw-card"},
    h("div",{class:"row between"}, h("h2",{class:"pw-h"},"Power and water", h("span",{class:"small muted",style:"font-weight:400"}," · " + a.suburb)), h("button",{type:"button",class:"btn ghost small","aria-label":"Change area",onclick:editPwArea},"✎")),
    h("div",{class:"row",style:"gap:6px"},
      h("a",{class:"btn small",href:"https://esp.info/",target:"_blank",rel:"noopener"},"⚡ Load-shedding"),
      h("a",{class:"btn small",href:g('"' + a.suburb + '" power outage OR "load reduction"'),target:"_blank",rel:"noopener"},"⚡ Power news"),
      h("a",{class:"btn small",href:/^https:\/\//.test(a.water || "") ? a.water : g('"' + a.suburb + '" OR "' + a.city + '" water outage'),target:"_blank",rel:"noopener"},"💧 Water outages")));
}
if (typeof TIDY_KEEP !== "undefined" && !TIDY_KEEP.includes("h:Power and water")) TIDY_KEEP.push("h:Power and water");
const _viewTodayPW = viewToday;
viewToday = function(){
  const out = _viewTodayPW(); if (!Array.isArray(out)) return out;
  const c = pwCard(); if (!c) return out;
  const flat = out.flat(Infinity); const k = flat.findIndex(n => n instanceof Element && (n.classList.contains("attn") || n.id === "today-doses"));
  flat.splice(k >= 0 ? k + 1 : Math.min(2, flat.length), 0, c);
  return flat;
};
VIEWS.today = viewToday;
const _viewSettingsPW = viewSettings;
viewSettings = function(){
  const out = _viewSettingsPW(); if (!Array.isArray(out)) return out; const on = lsGet("lp-pw-hide", "0") !== "1";
  out.push(h("div",{class:"card"}, h("h2",null,"Power and water card"), h("div",{class:"small muted"},"Quick outage links for your area on Today."),
    h("div",{class:"filters"}, [["1","On"],["0","Off"]].map(([k, l]) => h("button",{type:"button","aria-pressed":String((on ? "1" : "0") === k),onclick:()=>{ lsSet("lp-pw-hide", k === "1" ? "0" : "1"); render(); }}, l))),
    h("div",null, h("button",{type:"button",class:"btn small",onclick:editPwArea},"Change my area"))));
  return out;
};
VIEWS.settings = viewSettings;

/* ---------- Google on the phone: send the setup to the other device in one link ---------- */
(function(){
  // A link like …/life-planner/?gcid=XXXX.apps.googleusercontent.com fills in the Client ID on this device
  const m = location.search.match(/[?&]gcid=([\w.-]+\.apps\.googleusercontent\.com)/);
  if (m){ try { localStorage.setItem("lp-gclient", m[1]); } catch(e){}
    try { history.replaceState(history.state, "", location.pathname + "#backup"); } catch(e){}
    setTimeout(() => { if (current() !== "backup") location.hash = "#backup"; else render(); toast("Client ID filled in. Now tap Connect and sign in with your Gmail."); }, 400); }
})();
const _viewBackupP = viewBackup;
viewBackup = function(){
  const out = _viewBackupP(); const id = gId();
  if (!id) return out;
  const link = location.origin + location.pathname + "?gcid=" + encodeURIComponent(id);
  const card = h("div",{class:"card"}, h("h2",null,"Set up your phone in one tap"),
    h("div",{class:"small"},"Send this link to yourself (WhatsApp or email). Open it on your phone in Chrome: it fills in your Client ID, then you just tap Connect and sign in with the same Gmail."),
    h("div",{class:"row",style:"gap:6px"},
      h("a",{class:"btn primary small",href:"https://wa.me/?text=" + encodeURIComponent("Life Planner phone setup: " + link),target:"_blank",rel:"noopener"},"Send on WhatsApp"),
      h("button",{type:"button",class:"btn small",onclick:async()=>{ try { await navigator.clipboard.writeText(link); toast("Link copied"); } catch(e){ prompt("Copy this link:", link); } }},"Copy link"),
      navigator.share ? h("button",{type:"button",class:"btn small",onclick:()=>navigator.share({title:"Life Planner phone setup", url:link}).catch(()=>{})},"Share…") : null));
  if (Array.isArray(out)) out.splice(1, 0, card); else return [out, card];
  return out;
};
VIEWS.backup = viewBackup;

/* ===== Episode log: how I felt during a dizzy / vision / legs episode (v113) ===== */
const EP_SYMPTOMS = [
  ["light", "Lightheaded"],
  ["eyes", "Eyes not working properly / blurry when I look side to side"],
  ["nausea", "Nauseous"],
  ["speech", "Speech slower"],
  ["legs", "Legs feel like they don't work / pulling up too fast"],
  ["fall", "Feel like I'm going to fall over"],
  ["walk", "Can barely walk"]
];
const EP_SEV = ["Very light", "Mild", "Moderate", "Bad", "Severe"];
const EP_LEN = ["Still happening", "Under 5 minutes", "5 to 30 minutes", "30 minutes to 2 hours", "Longer than 2 hours", "Not sure"];
const epList = () => all("episode").sort((a,b)=>((b.date||"")+(b.time||"")).localeCompare((a.date||"")+(a.time||"")));
const epSyms = e => EP_SYMPTOMS.filter(([k]) => e["s_"+k]).map(([,l]) => l.split(" / ")[0]);
function logEpisode(e, pre){
  const now = new Date();
  openForm(e ? "Edit episode" : "Log an episode", [
    {k:"date",l:"Date",t:"date",req:true,def:todayStr()},
    {k:"time",l:"When did it start? (roughly)",t:"time",def:pad(now.getHours())+":"+pad(now.getMinutes())},
    {k:"sev",l:"How bad?",t:"scale",opts:EP_SEV},
    ...EP_SYMPTOMS.map(([k, l]) => ({k:"s_"+k, l, t:"check"})),
    {k:"other",l:"Anything else you felt",t:"textarea",ph:"Other symptoms, in your own words"},
    {k:"length",l:"How long did it last?",t:"select",opts:EP_LEN},
    {k:"before",l:"What was happening before?",t:"textarea",ph:"Optional: standing up, poor sleep, stress, missed or late dose, not eaten…"},
    {k:"now",l:"How do I feel now?",t:"textarea",ph:"Optional: tired, headache, back to normal…"}
  ], e || pre || null, async o => { await put(e ? e.id : "episode-"+uid(), {...(e||{}), ...o, kind:"episode"}); toast(e ? "Saved" : "Logged. Sit or lie down until it passes."); },
  e ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(e.id);}},"Delete") : null);
  const hd = $("#dlg-form h2"); if (hd && !e) hd.after(h("div",{class:"small muted"},"Log it now while it's happening, or later. Tick what you felt — even one tick is enough."));
}
function epUpdate(e){
  openForm("How do I feel now?", [{k:"text",l:"Right now I feel…",t:"textarea",req:true}], null, async o => {
    const now = new Date(), at = todayStr()+" "+pad(now.getHours())+":"+pad(now.getMinutes());
    await put(e.id, {...e, updates:(e.updates||[]).concat([{at, text:o.text}])}); toast("Update added");
  });
}
function episodeCard(){
  const list = epList(), t = todayStr();
  const n30 = list.filter(e => e.date >= addDays(t, -30)).length;
  return h("div",{class:"card c-medical"},
    sectionHead("Episodes", h("button",{class:"btn primary",type:"button",onclick:()=>logEpisode(null)},"Log an episode")),
    h("div",{class:"muted small"}, list.length ? n30+" in the last 30 days · "+list.length+" logged" : "Dizzy, blurry or wobbly-legs spells. Log how you felt, while it happens or afterwards."),
    list.length ? h("div",{class:"list"}, list.slice(0, 15).map(e => h("div",{class:"item"},
      h("div",{class:"datebox"}, h("b",null,parse(e.date).getDate()), h("span",null,MON[parse(e.date).getMonth()])),
      h("div",{class:"grow"},
        h("div",{class:"t"}, [e.time, e.length && e.length !== "Not sure" ? e.length : null].filter(Boolean).join(" · ") || "Episode"),
        h("div",{class:"chips-wrap",style:"margin-top:4px"},
          e.sev ? h("span",{class:"chip "+(e.sev >= 4 ? "bad" : e.sev === 3 ? "warn" : "")}, EP_SEV[e.sev-1]) : null,
          epSyms(e).map(s => h("span",{class:"chip"}, s))),
        e.other ? h("div",{class:"small",style:"margin-top:4px"}, e.other) : null,
        e.before ? h("div",{class:"small muted",style:"margin-top:2px"}, "Before: "+e.before) : null,
        e.now ? h("div",{class:"small",style:"margin-top:2px"}, "After: "+e.now) : null,
        (e.updates||[]).length ? h("div",{class:"ep-notes"}, h("div",{class:"eyebrow"},"Notes"),
          (e.updates||[]).slice().sort((a,b)=>a.at.localeCompare(b.at)).map(u => h("div",{class:"ep-note"}, h("b",null, u.at.slice(11)), h("span",null, u.text)))) : null,
        h("div",{class:"row",style:"gap:6px;margin-top:4px"},
          h("button",{class:"btn ghost small",type:"button",onclick:()=>epUpdate(e)},"+ How I feel now"),
          h("button",{class:"btn ghost small",type:"button",onclick:()=>logEpisode(e)},"Edit"))))))
    : null,
    list.length > 15 ? h("div",{class:"muted small"}, "Showing the latest 15 of "+list.length+".") : null,
    h("div",{class:"small muted",style:"margin-top:6px"},"If an episode is new, much worse than usual, or you can't walk or speak properly, get help: call your doctor, or 112 / 10177 in an emergency."));
}
const _viewMedicalEp = viewMedical;
viewMedical = function(){
  const out = _viewMedicalEp(); if (!Array.isArray(out)) return out;
  if (lsGet("lp-sub-medical", "meds") !== "health") return out;
  const flat = out.flat(Infinity).filter(Boolean), i = flat.findIndex(el => el instanceof Element && el.classList.contains("subtabs"));
  flat.splice(i + 1, 0, episodeCard());
  return flat;
};
VIEWS.medical = viewMedical;
KIND_LABEL.episode = "Episode";
// Doctor visit summary: include episodes
const _visitSummaryEp = visitSummary;
visitSummary = function(){
  const r = _visitSummaryEp(), eps = epList().filter(e => e.date > r.since);
  if (eps.length){
    const counts = {}; eps.forEach(e => epSyms(e).forEach(s => counts[s] = (counts[s]||0) + 1));
    const add = ["• Episodes (dizzy / vision / legs): "+eps.length+", most recent "+niceY(eps[0].date)];
    if (Object.keys(counts).length) add.push("  Symptoms: "+Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([s,n]) => s.toLowerCase()+" ("+n+"×)").join(", "));
    const worst = Math.max(...eps.map(e => e.sev || 0)); if (worst) add.push("  Worst: "+EP_SEV[worst-1].toLowerCase());
    const mi = r.lines.findIndex(l => l.startsWith("• Medicine")); r.lines.splice(mi < 0 ? r.lines.length : mi, 0, ...add);
  }
  return r;
};

/* ===== Dose nudges come from the app, not Google Calendar (v114) ===== */
// Old calendar-based nudges were removed from Google Calendar; forget their ids so nothing tries to use them.
setTimeout(() => { try { const n = nagDoc(); if (n && n.ids) put("nag", {...n, ids:null, mode:"app"}); } catch(e){} }, 3000);
setupNag = function(){
  const n = nagDoc() || {}, slots = mySlots(); if (!slots.length){ toast("Add your medicine under Medical first, with morning and night doses."); return; }
  const fields = slots.map(s => ({k:s, l:s + " dose time", t:"time", def:(n.times || {})[s] || (s === "Morning" ? "07:00" : "19:00")}));
  openForm("Keep reminding me", fields, null, async o => {
    const times = {}; slots.forEach(s => times[s] = o[s] || (s === "Morning" ? "07:00" : "19:00"));
    try { if (window.Notification && Notification.permission === "default") await Notification.requestPermission(); } catch(e){}
    await put("nag", {kind:"nag", on:true, mode:"app", times, ids:null});
    toast(window.Notification && Notification.permission === "granted" ? "Done. The app will nudge you every 10 minutes until you tick the dose." : "Saved. Allow notifications for Life Planner in your phone settings so the nudges can show.");
  });
  const hd = $("#dlg-form h2"); if (hd) hd.after(h("div",{class:"small muted"}, "From the dose time, Life Planner sends a notification every 10 minutes (for up to 3 hours) until you tick the dose. This works while the app is open or recently used. When it's closed, your phone alarm is your reminder. Nothing is added to your calendar."));
};
stopNag = async function(){ await put("nag", {kind:"nag", on:false, mode:"app", ids:null}); closeDoseNotes(); toast("Dose nudges switched off"); };
function closeDoseNotes(slot){
  try { if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.getNotifications()).then(ns => ns.forEach(x => { if (x.tag && x.tag.startsWith("dose-") && (!slot || x.tag === "dose-" + slot)) x.close(); })); } catch(e){}
}
const _toggleDoseApp = toggleDose;
toggleDose = async function(date, key, on){
  await _toggleDoseApp(date, key, on);
  if (on && date === todayStr()){ const slot = key.split("_").pop(); if (slotTicked(date, slot)) closeDoseNotes(slot); }
};
let doseNoteAt = {};
setInterval(() => {
  try {
    const n = nagDoc(); if (!n || !n.on) return;
    if (!(window.Notification && Notification.permission === "granted" && navigator.serviceWorker)) return;
    const d = todayStr(), now = new Date(), hm = pad(now.getHours()) + ":" + pad(now.getMinutes());
    const times = n.times || {Morning:"07:00", Night:"19:00"};
    mySlots().forEach(s => {
      if (!times[s] || hm < times[s] || hm > addMin(times[s], 180)) return;
      if (slotTicked(d, s)){ closeDoseNotes(s); return; }
      if (Date.now() - (doseNoteAt[s] || 0) < 10 * 60000) return;
      doseNoteAt[s] = Date.now();
      const first = hm < addMin(times[s], 10);
      navigator.serviceWorker.ready.then(r => r.showNotification(first ? "💊 Time for your " + s.toLowerCase() + " " + myNames() : "💊 Still not ticked: " + myNames() + " (" + s.toLowerCase() + ")",
        {body:"Tap to open Life Planner and tick it off.", tag:"dose-" + s, renotify:true, requireInteraction:true, icon:"icons/flower-192.png", badge:"icons/flower-192.png", data:{url:"./#today"}, vibrate:[200,100,200]}));
    });
  } catch(e){}
}, 30000);

/* ===== Water reminders come from the app, not Google Calendar (v115) ===== */
// Water is no longer added to Google Calendar (walk and bed still are, if switched on).
careReminders = async function(){
  try { if (window.Notification && Notification.permission === "default") await Notification.requestPermission(); } catch(e){}
  const c = careCfg(), done = [], failed = [];
  for (const n of CARE){ if (n.k === "water") continue; const cf = c[n.k] || {}; if (cf.on === false) continue;
    for (const t of (cf.times || n.times)){ const r = await addToGoogle({title:n.ico+" "+n.name, date:todayStr(), time:t, notes:n.note, reminders:[0], rrule:"RRULE:FREQ=DAILY"}); (r.ok ? done : failed).push(n.name+" "+t); if (!r.ok) break; } }
  await put("selfcare", {...careCfg(), gcal:todayStr(), kind:"selfcare"});
  toast(failed.length ? "Some reminders didn't save: "+failed.join(", ") : "Done. Water reminders now come from the app.");
};
const _careCardW = careCard;
careCard = function(){
  const c = _careCardW(), note = c.querySelector(":scope > .muted.small:last-child");
  if (note) note.textContent = "💧 Water reminders come from Life Planner itself: a notification at each water time, repeated every 30 minutes until you tap + on your water glasses. They work while the app is open or recently used. Walk and bed reminders go into Google Calendar.";
  return c;
};
function closeWaterNotes(){ try { if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.getNotifications({tag:"water"})).then(ns => ns.forEach(x => x.close())); } catch(e){} }
let waterNoteAt = 0;
setInterval(() => {
  try {
    const cf = careCfg().water || {}; if (cf.on === false) return;
    if (!(window.Notification && Notification.permission === "granted" && navigator.serviceWorker)) return;
    const now = new Date(), hm = pad(now.getHours()) + ":" + pad(now.getMinutes()), d = todayStr();
    const times = (cf.times || CARE.find(n => n.k === "water").times).slice().sort();
    const slot = times.filter(t => t <= hm).pop(); if (!slot) return;
    const next = times.find(t => t > slot) || "22:00"; if (hm >= next || hm > addMin(slot, 180)) return;
    const key = "lp-water-" + d + "-" + slot, count = careDay().water || 0;
    let base = lsGet(key, null); if (base == null){ base = String(count); lsSet(key, base); }
    if (count > Number(base)){ closeWaterNotes(); return; }   // a glass was added since this reminder: done
    if (Date.now() - waterNoteAt < 30 * 60000) return;
    waterNoteAt = Date.now();
    navigator.serviceWorker.ready.then(r => r.showNotification("💧 Time for a glass of water", {body:"Tap + on your water glasses in Life Planner when you've had it. ("+count+" of 6 today)", tag:"water", renotify:true, icon:"icons/flower-192.png", badge:"icons/flower-192.png", data:{url:"./#today"}}));
  } catch(e){}
}, 30000);

/* Open a pre-filled episode from a link: ?ep=<url-encoded JSON> (v116) */
(function(){
  const m = location.search.match(/[?&]ep=([^&]+)/); if (!m) return;
  let pre = null; try { pre = JSON.parse(decodeURIComponent(m[1])); } catch(e){}
  try { history.replaceState(history.state, "", location.pathname + "#medical"); } catch(e){}
  if (!pre) return;
  lsSet("lp-sub-medical", "health");
  setTimeout(() => { if (current() !== "medical") location.hash = "#medical"; setTimeout(() => logEpisode(null, pre), 400); }, 600);
})();

/* ===== Remove and add tiles on Today, right from Move mode (v117) =====
   In Move mode every card and button on Today gets a small ✕ to take it off,
   and the bar gets "+ Add" to bring things back. Saved on this device. */
const TODAY_LABELS2 = {news:"Today's news", review:"Monthly review", "h:Power and water":"Power and water", "h:Today's doses":"Today's doses", "h:Today":"Today's list", "h:Tomorrow":"Tomorrow"};
function todayKey2(el){
  if (!(el instanceof Element) || el.classList.contains("v-scene")) return null;
  const k = todayKey(el); if (k) return k;
  if (el.classList.contains("c-news")) return "news";
  if (el.classList.contains("shop-link") && el.getAttribute("href") === "#review") return "review";
  return null;
}
const todayLabel = k => TODAY_LABELS2[k] || TODAY_LABELS[k] || k.replace(/^h:/, "");
function todayPref(){
  const pref = items.get(todayLayoutId()) || {};
  if (!pref.tidy) return {order:pref.order || [], hidden:pref.hidden || []};
  // turn the old "tidy" setting into a plain list of hidden cards, so nothing jumps back
  const keyed = _viewTodayLayout().flat(Infinity).filter(Boolean).map((el, i) => ({el, i, k:todayKey(el)}));
  return {order:pref.order || [], hidden:tidyHidden(pref, keyed)};
}
async function setTodayHidden(hidden){
  const p = todayPref();
  await put(todayLayoutId(), {kind:"todaylayout", order:p.order, hidden:[...new Set(hidden)], tidy:false});
}
// Cards added late (news, power and water, review) also follow the hidden list
const _viewTodayHide = viewToday;
viewToday = function(){
  const out = _viewTodayHide(); if (!Array.isArray(out)) return out;
  const pref = items.get(todayLayoutId()) || {}; if (pref.tidy) return out;
  const hid = pref.hidden || [];
  return out.flat(Infinity).filter(Boolean).filter(el => { const k = todayKey2(el); return !k || !hid.includes(k); });
};
VIEWS.today = viewToday;

async function removeTodayThing(kind, k){
  if (kind === "go"){
    lsSet("lp-go", JSON.stringify(goList().filter(v => v !== k)));
    render(); toast(goLabel(k) + " taken off Today", () => { const l = goList(); l.push(k); lsSet("lp-go", JSON.stringify(l)); render(); });
  } else {
    const p = todayPref(); await setTodayHidden(p.hidden.concat([k]));
    toast(todayLabel(k) + " taken off Today", async () => { await setTodayHidden(todayPref().hidden.filter(x => x !== k)); });
  }
  if (typeof buzz === "function") try { buzz(10); } catch(e){}
}
function addToToday(){
  const f = $("#dlg-form"), body = h("div");
  const draw = () => {
    const hid = todayPref().hidden, cur = goList();
    const cards = hid.map(k => ({k, label:todayLabel(k)}));
    const gos = GO_POOL.filter(v => VIEWS[v] && !cur.includes(v));
    const row = (ico, label, onAdd) => h("div",{class:"item add-row"}, ico, h("div",{class:"grow t"}, label),
      h("button",{type:"button",class:"btn primary small",onclick:async e => { e.currentTarget.disabled = true; await onAdd(); render(); draw(); toast(label + " added to Today"); }},"+ Add"));
    body.replaceChildren(
      h("div",{class:"eyebrow",style:"margin-top:6px"},"Cards"),
      cards.length ? h("div",{class:"list"}, cards.map(c => row(h("span",{class:"add-ico","aria-hidden":"true"},"▢"), c.label, () => setTodayHidden(todayPref().hidden.filter(x => x !== c.k)))))
        : h("div",{class:"muted small"},"All your cards are already on Today."),
      h("div",{class:"eyebrow",style:"margin-top:14px"},"Buttons"),
      gos.length ? h("div",{class:"list"}, gos.map(v => row(icon(SEC[v] || "today","orb small"), goLabel(v), () => { const l = goList(); l.push(v); lsSet("lp-go", JSON.stringify(l)); })))
        : h("div",{class:"muted small"},"Every page already has a button on Today."));
  };
  draw();
  f.replaceChildren(h("h2",null,"Add to Today"), h("div",{class:"muted small"},"Bring back a card you took off, or add a button for any page. Then drag it where you like."), body,
    h("div",{class:"row",style:"justify-content:flex-end;margin-top:10px"}, h("button",{class:"btn primary",type:"button",onclick:()=>$("#dlg").close()},"Done")));
  f.onsubmit = e => { e.preventDefault(); $("#dlg").close(); };
  $("#dlg").showModal();
}
const _markArrangeX = markArrange;
markArrange = function(){
  _markArrangeX();
  document.querySelectorAll(".arr-x").forEach(x => x.remove());
  const bar = $("#arr-bar"), onToday = ARRMODE && current() === "today";
  if (bar){
    const add = $("#arr-add"), msg = bar.querySelector("span");
    if (onToday && !add) bar.insertBefore(h("button",{id:"arr-add",type:"button",class:"btn small",onclick:addToToday},"+ Add"), msg.nextSibling);
    if (!onToday && add) add.remove();
    if (msg) msg.textContent = onToday ? "Drag to move" : "Drag anything to move it";
  }
  if (!onToday) return;
  const view = $("section.view"); if (!view) return;
  const x = (label, fn) => h("button",{type:"button",class:"arr-x","aria-label":"Remove "+label+" from Today",title:"Remove from Today",onclick:e => { e.preventDefault(); e.stopPropagation(); fn(); }},"✕");
  [...view.children].forEach(el => {
    const k = todayKey2(el); if (!k || k === "hero" || k === "go") return;
    el.classList.add("arr-xhost"); el.append(x(todayLabel(k), () => removeTodayThing("card", k)));
  });
  view.querySelectorAll(".go-row > a.go").forEach(a => {
    const v = (a.getAttribute("href") || "").slice(1); if (!v) return;
    a.classList.add("arr-xhost"); a.append(x(goLabel(v), () => removeTodayThing("go", v)));
  });
};

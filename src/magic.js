/* ===== Magical extras (22 Dec) =====
   Focus timer (#focus), vision board (#vision) and brain dump. The savings trees and the
   moon use plants.js and moon.js. */
ICON.focus = '<path d="M12 21v-9"/><path d="M12 13c0-4 2.5-7 7-7 0 4.5-2.5 7-7 7z"/><path d="M12 16c0-3-2-5.5-6-5.5 0 3.5 2 5.5 6 5.5z"/>';
ICON.vision = '<path d="M3 18l5.5-7 4 4.5 2.5-3 6 5.5"/><circle cx="16.5" cy="7" r="2.2"/><path d="M6.5 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8L4 6l1.8-.7z"/>';

/* ---------- Focus timer: a plant grows while you leave your phone alone ----------
   The running session is kept on this device (lp-focus) and follows the clock, so it keeps
   growing with the screen off or the app closed. Picking the phone up is counted, never punished. */
const FOCUS_MINS = [10, 25, 45], FOCUS_PLANTS = ["flower", "tree", "shrooms"], FOCUS_MIN_KEEP = 5;
const FOCUS_NAME = {flower:"flower", tree:"tree", shrooms:"mushrooms"};
let focusLock = null, focusBusy = false;
const focusGet = () => { try { return JSON.parse(lsGet("lp-focus", "null")); } catch(e){ return null; } };
const focusSet = s => lsSet("lp-focus", JSON.stringify(s));
const focusGrown = s => plClamp((Date.now() - s.start) / (s.end - s.start), 0, 1);
const focusList = () => all("focus").sort((a, b) => (b.at || 0) - (a.at || 0));
async function focusWake(on){
  try {
    if (on && !document.hidden && "wakeLock" in navigator){ if (!focusLock || focusLock.released) focusLock = await navigator.wakeLock.request("screen"); }
    else if (!on && focusLock){ const l = focusLock; focusLock = null; await l.release(); }
  } catch(e){}
}
function focusStart(mins){
  const now = Date.now();
  focusSet({start:now, end:now + mins * 60000, mins, plant:FOCUS_PLANTS[Math.floor(Math.random() * FOCUS_PLANTS.length)], peeks:0, away:0});
  render(); window.scrollTo({top:0});
}
async function focusSave(s, grown){
  if (focusBusy) return false; focusBusy = true;
  try {
    for (let i = 0; i < 25 && !col; i++) await new Promise(r => setTimeout(r, 200));
    // the id comes from the start time, so the same session can never be saved twice
    const mins = grown >= 1 ? s.mins : Math.floor((s.end - s.start) * grown / 60000);
    const ok = await put("focus-" + s.start.toString(36), {kind:"focus", date:ymd(new Date(s.start)), at:s.start, mins, plant:s.plant, grown:+grown.toFixed(3), peeks:s.peeks || 0});
    if (ok) focusSet(null);
    return ok;
  } finally { focusBusy = false; }
}
async function focusStop(){
  const s = focusGet(); if (!s) return; const g = focusGrown(s), mins = Math.floor((Date.now() - s.start) / 60000);
  if (g >= 1){ focusTick(); return; }
  if (mins < FOCUS_MIN_KEEP){ focusSet(null); render(); toast("Stopped. Start again whenever you like.", () => { focusSet(s); render(); }); return; }
  if (await focusSave(s, g)){ render(); toast(mins + " calm minutes. Your plant is in the garden."); }
}
function focusTick(){
  const s = focusGet(); if (!s){ focusWake(false); return; }
  if (Date.now() >= s.end){
    if (!focusBusy) focusSave(s, 1).then(ok => { if (!ok) return; buzz([60, 80, 60]); chime(); celebrate(); toast("Time's up. Your " + FOCUS_NAME[s.plant] + (s.plant === "shrooms" ? " are" : " is") + " fully grown."); if (current() === "focus") render(); });
    return;
  }
  const live = $("#focus-live"); focusWake(!!live); if (!live) return;
  const g = focusGrown(s), left = Math.ceil((s.end - Date.now()) / 1000), cv = live.querySelector("canvas");
  live.querySelector(".focus-clock").textContent = Math.floor(left / 60) + ":" + pad(left % 60);
  if (Math.abs(g - Number(cv.dataset.g || -1)) > .003){ cv.dataset.g = g; plDraw(cv, s.plant, g, String(s.start)); }
}
function focusBack(){
  const s = focusGet(); if (!s || !s.away) return;
  const gone = Date.now() - s.away; s.away = 0;
  if (gone > 4000 && Date.now() < s.end) s.peeks = (s.peeks || 0) + 1;
  focusSet(s); if (current() === "focus") render();
}
document.addEventListener("visibilitychange", () => {
  const s = focusGet(); if (!s) return;
  if (document.hidden){ s.away = Date.now(); focusSet(s); } else { focusBack(); focusTick(); }
});
setInterval(focusTick, 1000);
if (!document.hidden) focusBack();
function viewFocus(){
  const s = focusGet(), list = focusList(), t = todayStr();
  if (s && Date.now() < s.end){
    const g = focusGrown(s), left = Math.ceil((s.end - Date.now()) / 1000);
    setTimeout(focusTick, 0);
    return [h("div",{class:"card c-focus focus-live",id:"focus-live"},
      plantPic(s.plant, g, String(s.start), {px:640, cls:"big", label:"Your plant, " + Math.round(g * 100) + "% grown"}),
      h("div",{class:"focus-clock",role:"timer"}, Math.floor(left / 60) + ":" + pad(left % 60)),
      h("div",{class:"focus-say"}, s.peeks ? "Welcome back. It's still growing, so put me down again." : "Put your phone down. I'll grow while you focus."),
      h("button",{type:"button",class:"btn ghost",onclick:focusStop},"Stop early"))];
  }
  const week = list.filter(x => x.date >= weekStart(t)).reduce((n, x) => n + (Number(x.mins) || 0), 0);
  const other = () => openForm("How long?", [{k:"mins", l:"Minutes", t:"number", min:1, req:true, def:15}], null, async o => { focusStart(plClamp(Math.round(o.mins), 1, 240)); });
  return [
    h("div",{class:"card c-focus"}, h("h2",null,"Grow something"),
      h("div",{class:"muted"},"Pick a time and put your phone down. A plant grows while you leave it alone."),
      h("div",{class:"focus-times"}, FOCUS_MINS.map(m => h("button",{type:"button",class:"btn primary",onclick:()=>focusStart(m)}, m + " min")), h("button",{type:"button",class:"btn ghost",onclick:other},"Other"))),
    h("div",{class:"card c-focus"}, h("h2",null,"My garden"),
      h("div",{class:"small muted"}, list.length ? week + " minutes this week · " + list.length + (list.length === 1 ? " plant" : " plants") : "Your first plant will stand here."),
      list.length ? h("div",{class:"garden"}, list.slice(0, 12).map(x => h("button",{type:"button",class:"garden-plot",onclick:()=>focusOpen(x)},
        plantPic(x.plant, x.grown == null ? 1 : x.grown, String(x.at), {px:200, gold:x.grown >= 1 && !x.peeks, label:"Open this plant"}), h("span",{class:"small"}, x.mins + " min"), h("span",{class:"small muted"}, nice(x.date))))) : null)
  ];
}
function focusOpen(x){
  const f = $("#dlg-form"), calm = x.grown >= 1 && !x.peeks;
  f.replaceChildren(plantPic(x.plant, x.grown == null ? 1 : x.grown, String(x.at), {px:640, cls:"big", gold:calm}), h("h2",null, x.mins + " calm minutes"),
    h("div",{class:"muted"}, niceY(x.date) + (calm ? ". You didn't touch your phone once, so it glows." : x.grown < 1 ? ". A young plant." : ".")),
    h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{type:"button",class:"btn danger",onclick:()=>{ $("#dlg").close(); del(x.id); }},"Delete"), h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"Close")));
  f.onsubmit = e => e.preventDefault(); $("#dlg").showModal();
}

/* ---------- Vision board: your own photos and words ---------- */
const dreamUrls = new Map();
function dreamImg(id, alt){
  const img = h("img",{alt:alt || "", decoding:"async"});
  if (dreamUrls.has(id)) img.src = dreamUrls.get(id);
  else LP_FILES.get(id).then(b => { if (!b) throw 0; const u = URL.createObjectURL(b); dreamUrls.set(id, u); img.src = u; }).catch(() => { const box = img.closest(".dream"); if (box) box.classList.add("no-pic"); img.remove(); });
  return img;
}
function editDream(x){
  const has = x && x.assetId;
  openForm(x ? "Edit dream" : "Add to my vision board", [
    {k:"file", l:has ? "Change the photo" : "Photo (optional)", t:"file"},
    {k:"note", l:"In a few words", ph:"e.g. A cottage by the sea"},
    {k:"text", l:"Why it matters to me (optional)", t:"textarea"}
  ], x, async o => {
    if (!o.note && !o.assetId && !has){ toast("Add a photo or a few words."); return; }
    if (o.assetId){ try { const b = await LP_FILES.get(o.assetId); if (b) await LP_FILES.put(o.assetId, await shrinkPic(b, 1400)); } catch(e){} }
    await put(x ? x.id : "dream-" + uid(), {at:Date.now(), ...(x || {}), ...o, kind:"dream"});
  }, x ? h("button",{type:"button",class:"btn danger",onclick:()=>{ $("#dlg").close(); del(x.id); }},"Delete") : null);
  const fi = $("#dlg-form").querySelector('input[type="file"]'); if (fi) fi.accept = "image/*";
}
function openDream(x){
  const f = $("#dlg-form");
  f.replaceChildren(...[x.assetId ? h("div",{class:"dream-big"}, dreamImg(x.assetId, x.note)) : null, x.note ? h("h2",null, x.note) : null, x.text ? h("div",{style:"white-space:pre-line"}, x.text) : null,
    x.done ? h("div",{class:"muted"}, "✨ It came true on " + niceY(x.done) + ".") : null,
    h("div",{class:"row",style:"justify-content:flex-end;gap:8px;flex-wrap:wrap"},
      h("button",{type:"button",class:"btn",onclick:()=>{ $("#dlg").close(); setTimeout(() => editDream(x), 60); }},"Edit"),
      h("button",{type:"button",class:"btn" + (x.done ? "" : " primary"),onclick:async()=>{ $("#dlg").close(); const {id, ...d} = x; if (await put(id, {...d, done:x.done ? "" : todayStr()}) && !x.done) celebrate("It came true!"); }}, x.done ? "Still a dream" : "✨ It came true"),
      h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"Close"))].filter(Boolean));
  f.onsubmit = e => e.preventDefault(); $("#dlg").showModal();
}
function viewVision(){
  $("#hdr-action").append(addBtn("Add", () => editDream(null)));
  const list = all("dream").sort((a, b) => (b.at || 0) - (a.at || 0)), open = list.filter(x => !x.done), done = list.filter(x => x.done);
  const tile = x => h("button",{type:"button",class:"dream tone" + (Math.floor(plSeed(x.id)() * 4)) + (x.assetId ? "" : " no-pic") + (x.wish ? " wish" : ""),onclick:()=>openDream(x)},
    x.assetId ? dreamImg(x.assetId, x.note) : null, x.note || !x.assetId ? h("span",{class:"dream-t"}, x.note || "My dream") : null);
  return [
    open.length ? h("div",{class:"dreams"}, open.map(tile)) : h("div",{class:"card c-vision"}, h("h2",null, done.length ? "Dream something new" : "What do you dream of?"),
      h("div",{class:"muted"},"Add a photo or a few words: a place, a home, a feeling, something to learn."), h("div",null, h("button",{type:"button",class:"btn primary",onclick:()=>editDream(null)},"+ Add a dream"))),
    done.length ? h("div",{class:"card c-vision","data-k":"came-true"}, h("h2",null,"Came true ✨"), h("div",{class:"dreams small-ones"}, done.map(tile))) : null
  ].filter(Boolean);
}
{
  const _severalDream = severalTarget;
  severalTarget = function(){
    if (current() === "vision") return {what:"photos", make:() => ({id:"dream-" + uid(), kind:"dream", note:"", at:Date.now()})};
    return _severalDream();
  };
}

/* ---------- Brain dump: say or type everything, and it becomes separate tasks ---------- */
const BD_VERB = "(?:buy|get|call|phone|ring|email|message|whatsapp|book|pay|send|pick up|fetch|drop|take|make|clean|wash|fix|order|renew|check|find|ask|finish|start|plan|cook|return|cancel|sort|pack|print|sign|write|read|collect|schedule|organi[sz]e|tidy|feed|walk|give|put|move|update|register|apply|invite|reply|look (?:for|into|at)|bath|hang|water the|charge|fill|sell|visit|go to|research|learn|submit|change|replace|wrap|bring|prepare|set up|throw|remember|see|try|speak to|talk to|let)\\b";
const BD_LEAD = "(?:i (?:also |still |really )?(?:need|have|must|want|should|would like|'?ve got)\\b|i'?ve got to\\b|i gotta\\b|we (?:need|have|must|should)\\b|remind me\\b|don'?t forget\\b|remember to\\b)";
const BD_FILL = new RegExp("^(?:and|also|then|plus|oh|um+|uh+|so|okay|ok|well|maybe|next|please|yes|yeah|,|-|•|\\*|\\d+[.)])\\s+", "i");
function bdSplit(text){
  const starts = s => new RegExp("^(?:" + BD_VERB + "|" + BD_LEAD + ")", "i").test(s.replace(BD_FILL, "").replace(BD_FILL, ""));
  const out = [];
  for (const line of String(text).split(/\n+|(?<=[.!?;])\s+/)){
    // clear breaks first: "then", "also", or a new "I need to…"
    const parts = line.split(new RegExp("\\s*[,;]?\\s+(?=(?:and\\s+)?(?:then|also|oh and|plus)\\s)|\\s*,?\\s+(?=(?:and\\s+)?" + BD_LEAD + ")", "i"));
    // "One day I want to…" and "Tomorrow I must…" stay in one piece
    const timeOnly = p => !stripWhen(p.replace(BD_FILL, "").replace(/\b(?:one day|some ?day|next (?:year|month)|this (?:week|weekend|month)|later|first)\b/gi, "")).replace(/[^\p{L}\p{N}]/gu, "");
    for (let i = 0; i < parts.length - 1; i++) if (timeOnly(parts[i])){ parts[i + 1] = parts[i] + " " + parts[i + 1]; parts[i] = ""; }
    for (const part of parts){
      const bits = part.split(/\s*,\s*(?!\d{3}\b)/).filter(b => b.trim());
      // a plain list of things ("dentist, car licence, school shoes") is one task each
      const plain = bits.length > 2 && !starts(bits[0]) && !new RegExp("\\b" + BD_VERB, "i").test(bits[0]);
      let cur = "";
      const flush = () => { if (cur.trim()) out.push(cur.trim()); cur = ""; };
      bits.forEach((b, i) => {
        if (i && (plain || starts(b))) flush();
        else if (i) cur += ", ";
        const ands = b.split(new RegExp("\\s+and\\s+(?=" + BD_VERB + "|" + BD_LEAD + ")", "i"));
        ands.forEach((a, j) => { if (j) flush(); cur += a; });
      });
      flush();
    }
  }
  // a spoken pause can cut a sentence: "and bread" belongs to the task before it
  const joined = [];
  for (const p of out){ if (joined.length && /^(?:and|or|with|for|from|at|on|to)\s/i.test(p) && !starts(p)) joined[joined.length - 1] += " " + p; else joined.push(p); }
  return joined.map(bdTask).filter(Boolean);
}
function bdTask(raw){
  // "by Friday" and "before the 5th" are due dates too; leftover joining words are not tasks
  raw = raw.replace(/\b(?:by|before)\s+(?=tomorrow\b|today\b|tonight\b|next week\b)/gi, "").replace(/\b(?:by|before)\s+(?=the \d|\d{1,2}(?:st|nd|rd|th)?\s+[a-z]|(?:next |this )?(?:mon|tues|wednes|thurs|fri|satur|sun)day\b)/gi, "on ");
  raw = raw.replace(/(?:[\s,]+(?:and|also|then|plus|so|um+|uh+|oh))+[\s,.]*$/i, "");
  if (/^(?:(?:and|also|then|plus|oh|um+|uh+|so|okay|ok|well|maybe|next|please|yes|yeah)[\s,.]*)+$/i.test(raw.trim())) return null;
  const low = raw.toLowerCase(), due = parseWhen(low) || "", time = parseTime(low), cats = taskCats();
  let s = raw.trim(); for (let i = 0; i < 4; i++) s = s.replace(BD_FILL, "");
  s = s.replace(/^(?:one day|some ?day),?\s+(?=i\b)/i, "");
  s = tidy(s).replace(/^(?:i (?:also |still |really )?(?:need|have|want|would like|'?ve got) to|i (?:also |still |really )?(?:must|should)|i'?ve got to|i gotta|i need|we (?:need|have) to|we (?:must|should)|remember to|remind me)\s+/i, "").replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, "");
  if (s.replace(/[^\p{L}\p{N}]/gu, "").length < 2) return null;
  s = s.charAt(0).toUpperCase() + s.slice(1) + (time ? " (" + time + ")" : "");
  const want = petInText(low) || new RegExp("\\b(?:dog|dogs|vet|cat|pet|puppy|" + petIds().map(id => petName(id).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "")).filter(Boolean).join("|") + ")\\b").test(low) ? "Animals" : /\b(?:some ?day|one day|next year|dream of)\b/.test(low) ? "Future" : "General";
  const feeling = /^(?:i'?m|i am|i feel|it'?s|that'?s)\b/i.test(s);   // "I'm tired" is listed but not ticked
  return {title:s, due, on:!feeling, cat:cats.includes(want) ? want : cats.includes("General") ? "General" : cats[0]};
}
function brainDump(){
  const f = $("#dlg-form"), dlg = $("#dlg");
  const box = h("textarea",{class:"dump-box",rows:"8",placeholder:"Buy nappies tomorrow, phone the dentist, fix the gate…","aria-label":"Everything on your mind"}); box.value = lsGet("lp-dump", "");
  const keep = () => lsSet("lp-dump", box.value); box.addEventListener("input", keep);
  let rec = null, on = false;
  const mic = h("button",{type:"button",class:"btn dump-mic",onclick:()=>on ? hush() : listen()});
  const face = () => { mic.innerHTML = SVG(I_MIC) + "<span>" + (on ? "Listening. Tap to stop" : "Talk") + "</span>"; mic.classList.toggle("on", on); mic.setAttribute("aria-pressed", String(on)); };
  function hush(){ on = false; face(); try { rec && rec.stop(); } catch(e){} }
  function listen(){
    on = true; face();
    const go = () => {
      if (!on) return; const base = box.value.replace(/\s+$/, "");
      rec = new SR(); rec.lang = "en-ZA"; rec.interimResults = true; rec.continuous = !IS_ANDROID;   // Android repeats itself in continuous mode, so start again after each pause
      rec.onresult = e => { const said = [...e.results].map(r => r[0].transcript.trim()).filter(Boolean).join("\n"); box.value = base + (base && said ? "\n" : "") + said; keep(); box.scrollTop = box.scrollHeight; };
      rec.onerror = e => { if (e.error === "not-allowed" || e.error === "service-not-allowed"){ on = false; face(); toast("Allow the microphone for this app, then try again."); } else if (e.error === "network"){ on = false; face(); toast("Voice needs the internet. You can type instead."); } };
      rec.onend = () => { if (on) setTimeout(go, 150); };
      try { rec.start(); } catch(e){}
    };
    go();
  }
  dlg.addEventListener("close", hush, {once:true});
  const write = () => { face(); f.replaceChildren(h("h2",null,"Brain dump"), h("div",{class:"muted"}, SR ? "Say or type everything on your mind. I'll turn it into separate tasks." : "Type everything on your mind. I'll turn it into separate tasks."), box,
      h("div",{class:"row",style:"justify-content:space-between;gap:8px;flex-wrap:wrap"}, SR ? mic : h("span"), h("div",{class:"row",style:"gap:8px"}, h("button",{type:"button",class:"btn",onclick:()=>dlg.close()},"Close"), h("button",{type:"submit",class:"btn primary"},"Make tasks"))));
    f.onsubmit = e => { e.preventDefault(); hush(); const ts = bdSplit(box.value); if (!ts.length){ toast("Say or type something first."); return; } check(ts); }; };
  const check = ts => {
    const btn = h("button",{type:"submit",class:"btn primary"}), rows = ts.map(t => { const r = {...t};
      const title = h("input",{type:"text",value:t.title,"aria-label":"Task",oninput:e=>{ r.title = e.target.value; }});
      const cat = h("select",{"aria-label":"Category",onchange:e=>{ r.cat = e.target.value; }}, taskCats().map(c => h("option",{value:c}, c))); cat.value = t.cat;
      const el = h("div",{class:"dump-row"}, h("input",{type:"checkbox",class:"check","aria-label":"Keep this one",checked:t.on,onchange:e=>{ r.on = e.target.checked; el.classList.toggle("off", !r.on); count(); }}),
        h("div",{class:"grow"}, title, h("div",{class:"row dump-more"}, h("input",{type:"date",value:t.due,"aria-label":"Due date",onchange:e=>{ r.due = e.target.value; }}), cat)));
      el.classList.toggle("off", !t.on); r.el = el; return r; });
    const keepers = () => rows.filter(r => r.on && r.title.trim());
    const count = () => { const n = keepers().length; btn.textContent = "Add " + n + (n === 1 ? " task" : " tasks"); btn.disabled = !n; };
    count();
    f.replaceChildren(h("h2",null, ts.length === 1 ? "I heard 1 task" : "I heard " + ts.length + " tasks"), h("div",{class:"muted"},"Change anything that isn't right. Untick what you don't need."), h("div",{class:"dump-list"}, rows.map(r => r.el)),
      h("div",{class:"row",style:"justify-content:flex-end;gap:8px"}, h("button",{type:"button",class:"btn",onclick:write},"Back"), btn));
    f.scrollTop = 0; dlg.scrollTop = 0;
    f.onsubmit = async e => { e.preventDefault(); btn.disabled = true; const ids = [];
      for (const r of keepers()){ const id = "task-" + uid(); if (!await put(id, {kind:"task", title:r.title.trim(), cat:r.cat, due:r.due || "", done:false})){ btn.disabled = false; break; } ids.push(id); r.on = false; }
      if (!ids.length) return;
      if (!keepers().length){ const text = box.value; box.value = ""; keep(); dlg.close();
        toast("Added " + ids.length + (ids.length === 1 ? " task" : " tasks"), async () => { for (const id of ids) await col.doc(id).delete(); lsSet("lp-dump", text); toast("Removed. Your words are still in Brain dump."); }); } };
  };
  write(); dlg.showModal();
}
{
  const _viewTasksDump = viewTasks;
  viewTasks = function(){
    const out = _viewTasksDump(); if (!Array.isArray(out)) return out;
    const flat = out.flat(Infinity).filter(Boolean), at = flat.findIndex(el => el instanceof Element && el.classList.contains("filters"));
    flat.splice(at + 1, 0, h("button",{type:"button",class:"btn dump-open","data-k":"brain-dump",onclick:brainDump}, h("span",{"aria-hidden":"true"},"🧠"), "Brain dump"));
    return flat;
  };
  VIEWS.tasks = viewTasks;
  const _quickAddDump = quickAdd;
  quickAdd = function(){
    _quickAddDump(); const g = $("#dlg-form .qa-grid"); if (!g) return;
    g.append(h("button",{type:"button",class:"qa c-tasks",onclick:()=>{ $("#dlg").close(); setTimeout(brainDump, 60); }}, icon("tasks","orb small"), h("span",null,"Brain dump")));
  };
}

/* ---------- Pages, search and Home bubbles ---------- */
VIEWS.focus = viewFocus; TITLES.focus = "Focus"; SEC.focus = "focus"; UNDER_MORE.push("focus");
VIEWS.vision = viewVision; TITLES.vision = "Vision board"; SEC.vision = "vision"; UNDER_MORE.push("vision");
MORE.push({v:"focus", name:"Focus", sub:"A plant grows while you focus"}, {v:"vision", name:"Vision board", sub:"Dreams, in photos and words"});
Object.assign(KIND_PAGE, {dream:"vision"}); Object.assign(KIND_LABEL, {dream:"Dream", focus:"Focus"});
["focus", "vision"].forEach(v => { if (!GO_DEFAULT.includes(v)) GO_DEFAULT.push(v); if (!GO_POOL.includes(v)) GO_POOL.push(v); });
// Devices with their own saved bubbles get the two new ones once
try {
  if (lsGet("lp-go-magic", "0") !== "1"){
    const saved = JSON.parse(lsGet("lp-go", "null"));
    if (Array.isArray(saved)) lsSet("lp-go", JSON.stringify(saved.concat(["focus", "vision"].filter(v => !saved.includes(v)))));
    lsSet("lp-go-magic", "1");
  }
} catch(e){}

/* ===== Speak an episode (17 Dec) =====
   One big button: talk instead of typing. The screen goes dark and still,
   the time is stamped automatically, and the phone says "Saved" out loud,
   so there is nothing to read during an episode. */
const EP_SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function epSay(txt){ try { const u = new SpeechSynthesisUtterance(txt); u.lang = "en-ZA"; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch(e){} }
function epVibe(p){ try { navigator.vibrate && navigator.vibrate(p); } catch(e){} }
function speakEpisode(o){
  o = o || {};
  if (typeof o.save !== "function") o = {save: saveSpokenEpisode};
  if (document.querySelector(".ep-voice")) return;
  const start = new Date(), date = todayStr(), time = pad(start.getHours())+":"+pad(start.getMinutes());
  if (!EP_SR){ epSay("Voice doesn't work in this browser. Logging the time only."); }
  let finals = "", interim = "", done = false, rec = null, quiet = null, maxT = null;
  const heard = h("div",{class:"ep-heard"});
  const msg = h("div",{class:"ep-msg"}, EP_SR ? "Listening. Just talk." : "Saving the time…");
  const box = h("div",{class:"ep-voice",role:"dialog","aria-label":"Speak an episode note"},
    h("button",{type:"button",class:"ep-cancel",onclick:e=>{ e.stopPropagation(); finish(false); }},"Cancel"),
    h("div",{class:"ep-dot"}), msg, heard,
    h("div",{class:"ep-hint"},"Tap anywhere when you're done"));
  box.addEventListener("click", () => finish(true));
  document.body.append(box);
  const text = () => (finals+" "+interim).replace(/\s+/g," ").trim();
  const resetQuiet = () => { clearTimeout(quiet); quiet = setTimeout(() => finish(true), text() ? 15000 : 30000); };
  async function finish(save){
    if (done) return; done = true;
    clearTimeout(quiet); clearTimeout(maxT);
    try { rec && rec.stop(); } catch(e){}
    box.remove();
    if (!save){ epSay("Cancelled. Nothing saved."); return; }
    let t = text(); if (t) t = t.charAt(0).toUpperCase() + t.slice(1);
    for (let i = 0; i < 25 && !col; i++) await new Promise(r => setTimeout(r, 200));
    const undo = await o.save(t, date, time);
    if (undo){
      epVibe([60,80,60]);
      epSay(t ? "Saved at "+time+". Take it easy." : "Saved the time, "+time+". Take it easy.");
      toast("Saved, "+time+".", undo === true ? null : undo);
    } else epSay("Sorry, it didn't save.");
  }
  epVibe(80);
  if (!EP_SR){ setTimeout(() => finish(true), 600); return; }
  const go = () => {
    if (done) return;
    rec = new EP_SR(); rec.lang = "en-ZA"; rec.continuous = true; rec.interimResults = true;
    rec.onresult = e => {
      interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++){ const r = e.results[i]; if (r.isFinal) finals += " "+r[0].transcript; else interim += r[0].transcript; }
      heard.textContent = text(); resetQuiet();
    };
    rec.onerror = e => { if (e.error === "not-allowed" || e.error === "service-not-allowed"){ msg.textContent = "Microphone is blocked. Tap to save the time only."; epSay("The microphone is blocked. Tap the screen to save the time only."); done || (rec.onend = null); } };
    rec.onend = () => { if (interim){ finals += " "+interim; interim = ""; } if (!done) setTimeout(go, 150); };   // Android stops after a pause: keep listening
    try { rec.start(); } catch(e){}
  };
  go(); resetQuiet();
  maxT = setTimeout(() => finish(true), 5*60*1000);
}
/* Savers: return an undo function (or true) when saved */
async function saveSpokenEpisode(t, date, time){
  const id = "episode-"+uid();
  return await put(id, {kind:"episode", date, time, length:"Still happening", other:t || "Spoken note (no words caught)", voice:true}) && (async () => { await col.doc(id).delete(); toast("Removed"); });
}
async function saveSpokenSeizure(t, date, time){
  const id = "seizure-"+uid();
  return await put(id, {kind:"seizure", date, time, length:"Not sure", notes:t || "Episode (spoken note, no words caught)", voice:true}) && (async () => { await col.doc(id).delete(); toast("Removed"); });
}
const speakUpdate = e => speakEpisode({save: async (t, date, time) => {
  if (!t) return false;
  const cur = items.get(e.id) || e;
  return await put(e.id, {...cur, updates:(cur.updates||[]).concat([{at: date+" "+time, text:t}])}) && true;
}});
/* Big button on the Seizure history page (and Medical → Seizures) */
const epButton = (fn, label) => h("button",{type:"button",class:"btn ep-big",onclick:fn || (()=>speakEpisode({save:saveSpokenSeizure})),html:SVG(I_MIC)+"<span>"+(label||"Speak an episode note")+"</span>"});
const _viewSeizuresEp = viewSeizures;
viewSeizures = function(){
  const out = _viewSeizuresEp();
  const first = Array.isArray(out) ? out[0] : null;
  const btn = first instanceof Element && [...first.querySelectorAll("button")].find(b => b.textContent === "Log a seizure");
  if (btn){ btn.before(epButton()); btn.classList.remove("primary"); btn.textContent = "Type it instead"; }
  return out;
};
VIEWS.seizures = viewSeizures; VIEWS.emergency = viewSeizures; VIEWS.report = viewSeizures;
/* Main place: the Episodes card (Medical → Health) */
const _episodeCardEp = episodeCard;
episodeCard = function(){
  const c = _episodeCardEp();
  c.querySelectorAll(".item").forEach((it, i) => {
    const e = epList()[i], upd = e && [...it.querySelectorAll("button")].find(b => b.textContent === "+ How I feel now");
    if (upd) upd.after(h("button",{class:"btn ghost small",type:"button",onclick:()=>speakUpdate(e),html:SVG(I_MIC)+"<span>Say it</span>"}));
  });
  return c;
};
/* Also in the + sheet */
const _quickAddEp = quickAdd;
quickAdd = function(){
  _quickAddEp();
  const g = $("#dlg-form .qa-grid"); if (!g) return;
  g.prepend(h("button",{type:"button",class:"qa c-medical",onclick:()=>{ $("#dlg").close(); setTimeout(speakEpisode, 60); }}, h("span",{class:"ico orb small",html:SVG(I_MIC)}), h("span",null,"Speak an episode")));
};
/* Long-press the app icon → "Speak an episode" (manifest shortcut opens #speak-episode) */
function epFromLink(){
  if (location.hash !== "#speak-episode") return;
  history.replaceState(null, "", "#seizures"); render();
  setTimeout(speakEpisode, 300);
}
addEventListener("hashchange", epFromLink);
setTimeout(epFromLink, 0);
/* ===== Notes from Claude (17 Dec) =====
   El tells Claude how they feel; Claude sends a link like
   …/#claude-notes=<base64url JSON {n:[{d:"YYYY-MM-DD",t:"HH:MM",x:"text"}]}>.
   The part after # never leaves the phone. One tap adds the notes to that
   day's episode as "How I feel now" updates (or makes the episode). */
function cnDecode(s){
  try { s = s.replace(/-/g,"+").replace(/_/g,"/"); const bin = atob(s); const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const o = JSON.parse(new TextDecoder().decode(bytes)); return Array.isArray(o.n) ? o.n.filter(x => x && /^\d{4}-\d\d-\d\d$/.test(x.d) && x.x) : null; } catch(e){ return null; }
}
async function cnAdd(notes){
  for (let i = 0; i < 25 && !col; i++) await new Promise(r => setTimeout(r, 200));
  let added = 0;
  const byDay = {}; notes.forEach(n => (byDay[n.d] = byDay[n.d] || []).push(n));
  for (const d of Object.keys(byDay)){
    const ns = byDay[d].sort((a,b)=>(a.t||"").localeCompare(b.t||""));
    let ep = epList().filter(e => e.date === d).sort((a,b)=>(a.time||"").localeCompare(b.time||""))[0];
    if (!ep){ const first = ns.shift(); ep = {id:"episode-"+uid(), kind:"episode", date:d, time:first.t||"", length:"Not sure", other:first.x, fromClaude:true}; if (!await put(ep.id, ep)) return added; added++; }
    const cur = items.get(ep.id) || ep, ups = (cur.updates||[]).slice();
    for (const n of ns){ const at = d+" "+(n.t||"00:00"); if ((cur.other||"") === n.x || ups.some(u => u.text === n.x)) continue; ups.push({at, text:n.x}); added++; }
    ups.sort((a,b)=>a.at.localeCompare(b.at));
    if (!await put(ep.id, {...cur, updates:ups})) return added;
  }
  return added;
}
function cnShow(notes){
  const f = $("#dlg-form");
  f.replaceChildren(h("h2",null,"Notes from Claude"),
    h("div",{class:"muted small"}, notes.length === 1 ? "1 note to add to your episodes:" : notes.length+" notes to add to your episodes:"),
    h("div",{class:"list"}, notes.map(n => h("div",{class:"item"}, h("div",{class:"grow"}, h("div",{class:"small muted"}, niceY(n.d)+(n.t ? " · "+n.t : "")), h("div",null,n.x))))),
    h("div",{class:"row",style:"gap:8px;justify-content:flex-end"},
      h("button",{class:"btn",type:"button",onclick:()=>$("#dlg").close()},"Not now"),
      h("button",{class:"btn primary",type:"button",onclick:async()=>{ $("#dlg").close(); const n = await cnAdd(notes); location.hash = "#medical"; lsSet("lp-sub-medical","health"); render(); toast(n ? "Added "+n+" note"+(n>1?"s":"")+" to your episodes" : "Those notes are already there"); }},"Add them")));
  f.onsubmit = e => e.preventDefault();
  $("#dlg").showModal();
}
function cnFromLink(){
  const m = location.hash.match(/^#claude-notes=([A-Za-z0-9_\-+/=]+)/); if (!m) return;
  history.replaceState(null, "", "#medical");
  const notes = cnDecode(m[1]);
  setTimeout(() => notes && notes.length ? cnShow(notes) : toast("That link didn't work. Ask Claude for a new one."), 400);
}
addEventListener("hashchange", cnFromLink);
setTimeout(cnFromLink, 0);
/* Fallback: paste a link or the code part */
function cnPaste(){
  const box = h("textarea",{rows:"4",placeholder:"Press and hold here, then tap Paste",style:"width:100%;font-size:1.1rem"});
  const tryIt = () => { const m = box.value.match(/claude-notes=([A-Za-z0-9_\-+/=]+)/) || box.value.trim().match(/^([A-Za-z0-9_\-]{40,})$/); const notes = m && cnDecode(m[1]); if (notes && notes.length){ $("#dlg").close(); setTimeout(() => cnShow(notes), 80); return true; } return false; };
  box.addEventListener("input", tryIt);
  const f = $("#dlg-form");
  f.replaceChildren(h("h2",null,"Notes from Claude"),
    h("div",{class:"muted small"},"In Claude, press and hold the notes link and tap Copy. Then paste it here."), box,
    h("div",{class:"row",style:"gap:8px;justify-content:flex-end"}, h("button",{class:"btn",type:"button",onclick:()=>$("#dlg").close()},"Close"),
      h("button",{class:"btn primary",type:"button",onclick:()=>{ if (!tryIt()) toast("That isn't a notes link from Claude."); }},"Add")));
  f.onsubmit = e => e.preventDefault();
  $("#dlg").showModal();
  try { navigator.clipboard.readText().then(t => { if (t && !box.value){ box.value = t; tryIt(); } }).catch(()=>{}); } catch(e){}
}
const _episodeCardCn = episodeCard;
episodeCard = function(){
  const c = _episodeCardCn();
  const sub = c.querySelector(":scope > .muted.small");
  (sub || c.firstChild).after(h("button",{class:"btn ghost",type:"button",style:"width:100%;justify-content:center;margin-top:8px",onclick:cnPaste},"📋 Add notes from Claude"));
  return c;
};

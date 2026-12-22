/* ===== El's picks, 22 Dec: 35, 40, 42, 43, 45, 47, 48, 53, 54 =====
   48 Call and Directions on appointments (most important)
   47 Contacts page          40 Save always visible (CSS)
   42 Same as last time      43 Select several at once
   45 Sort lists your way    53 Print or save as PDF
   54 Two columns on more pages (computer)
   35 Pictures on empty pages */

/* ---------- shared helpers ---------- */
const telHref = p => "tel:" + String(p || "").replace(/[^\d+]/g, "");
const waHref = p => { let d = String(p || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "27" + d.slice(1); return "https://wa.me/" + d; };
const mapsHref = a => "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(a);
function actionLinks(o){
  const a = [];
  if (o.phone) a.push(h("a",{class:"btn small act-call",href:telHref(o.phone)},"📞 Call"));
  if (o.phone && o.wa !== false && o.showWa) a.push(h("a",{class:"btn small",href:waHref(o.phone),target:"_blank",rel:"noopener"},"💬 WhatsApp"));
  if (o.where) a.push(h("a",{class:"btn small act-map",href:mapsHref(o.where),target:"_blank",rel:"noopener"},"🧭 Directions"));
  if (o.email) a.push(h("a",{class:"btn small",href:"mailto:"+o.email},"✉ Email"));
  return a.length ? h("div",{class:"row act-row"}, a) : null;
}

/* ---------- 47: Contacts ---------- */
const CONTACT_ROLES = ["Doctor","Specialist","Pharmacy","Hospital or clinic","Vet","School","Family","Friend","Work","Other"];
const contactList = () => all("contact").sort((a, b) => (a.name || "").localeCompare(b.name || ""));
function editContact(c, done){
  openForm(c ? "Edit contact" : "Add a contact", [
    {k:"name",l:"Name",req:true,ph:"e.g. Dr Naidoo"},
    {k:"role",l:"Who are they?",t:"select",opts:CONTACT_ROLES},
    {k:"phone",l:"Phone",t:"tel",ph:"e.g. 082 123 4567"},
    {k:"email",l:"Email",t:"email"},
    {k:"where",l:"Address",ph:"Street, suburb, town"},
    {k:"notes",l:"Notes",t:"textarea",ph:"Practice number, hours, reception name…"}
  ], c, async o => {
    const id = c ? c.id : "contact-" + uid();
    await put(id, {...(c || {}), ...o, kind:"contact"});
    toast(c ? "Saved" : "Contact added");
    if (done) done({...o, id});
  }, c ? h("button",{type:"button",class:"btn danger",onclick:()=>{ $("#dlg").close(); del(c.id); }},"Delete") : null);
}
function viewContacts(){
  $("#hdr-action").append(addBtn("Add", () => editContact(null)));
  const list = contactList();
  if (!list.length) return [h("div",{class:"card"}, h("h2",null,"Your contacts"),
    h("div",{class:"empty"},"Add your doctor, pharmacy, vet, Lienke's school and family, so you can call, WhatsApp or get directions in one tap."),
    h("div",null, h("button",{type:"button",class:"btn primary",onclick:()=>editContact(null)},"+ Add a contact")))];
  const groups = new Map();
  CONTACT_ROLES.forEach(r => { const xs = list.filter(c => (c.role || "Other") === r); if (xs.length) groups.set(r, xs); });
  return [...groups].map(([r, xs]) => h("div",{class:"card"}, h("div",{class:"eyebrow"}, r),
    h("div",{class:"list"}, xs.map(c => h("div",{class:"item contact-row"},
      h("div",{class:"grow"}, h("div",{class:"t"}, c.name),
        c.phone ? h("div",{class:"small muted"}, c.phone) : null,
        c.where ? h("div",{class:"small muted"}, c.where) : null,
        c.notes ? h("div",{class:"small"}, c.notes) : null,
        actionLinks({...c, showWa:true})),
      h("button",{type:"button",class:"btn ghost small",onclick:()=>editContact(c)},"Edit"))))));
}
VIEWS.contacts = viewContacts; TITLES.contacts = "Contacts"; SEC.contacts = "documents";
if (!UNDER_MORE.includes("contacts")) UNDER_MORE.push("contacts");
ICON.contacts = '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>';
KIND_PAGE.contact = "contacts"; KIND_LABEL.contact = "Contact";
TEXT_KEYS.push("role", "phone", "email");
{ // More menu: Contacts under Family
  const _viewMoreC = viewMore;
  viewMore = function(){
    const out = _viewMoreC(); if (!Array.isArray(out)) return out;
    const fam = out.find(c => c instanceof Element && /Family/.test((c.querySelector(".eyebrow") || {}).textContent || ""));
    const list = fam && fam.querySelector(".list");
    if (list && !list.querySelector('a[href="#contacts"]')) list.append(h("a",{href:"#contacts",class:"item more-row c-documents"}, icon("contacts","orb small"),
      h("div",{class:"grow"}, h("div",{class:"t"},"Contacts"), h("div",{class:"small muted"},"Doctor, pharmacy, vet, school, family")), h("span",{class:"attn-go","aria-hidden":"true"},"›")));
    return out;
  };
  VIEWS.more = viewMore;
}

/* ---------- 48: Call and Directions on appointments ---------- */
editEvent = function(e){
  const contacts = contactList();
  const fields = [
    {k:"title",l:"What",req:true,ph:"e.g. Neurologist check-up"},
    {k:"cat",l:"Type",t:"select",opts:["Appointment","Birthday","Important","Car","Other"]},
    {k:"date",l:"Date",t:"date",req:true,def:todayStr()},
    {k:"time",l:"Time",t:"time",help:"Leave empty for 9:00."},
    {k:"yearly",l:"Repeats every year (birthdays, anniversaries)",t:"check"}];
  if (contacts.length) fields.push({k:"contactId",l:"Who with? (from Contacts)",t:"select",opts:["(none)"].concat(contacts.map(c => c.name + (c.role ? " · " + c.role : "")))});
  fields.push(
    {k:"where",l:"Address",ph:"Where it is, for Directions"},
    {k:"phone",l:"Phone number",t:"tel",ph:"To call them in one tap"},
    {k:"notes",l:"Notes",t:"textarea"},
    {k:"google",l:e && e.gcal==="added" ? "Already in Google Calendar" : "Also add to Google Calendar with phone reminders",t:"check",def:!(e && e.gcal==="added")});
  const init = e ? {...e} : null;
  if (init && init.contactId){ const c = contacts.find(x => x.id === init.contactId); init.contactId = c ? c.name + (c.role ? " · " + c.role : "") : "(none)"; }
  openForm(e ? "Edit event" : "Add to calendar", fields, init, async o => {
    const id = e ? e.id : "ev-"+uid(); const want = o.google; delete o.google;
    if (o.contactId !== undefined){ const c = contacts.find(x => o.contactId === x.name + (x.role ? " · " + x.role : "")); o.contactId = c ? c.id : null;
      if (c){ if (!o.where && c.where) o.where = c.where; if (!o.phone && c.phone) o.phone = c.phone; } }
    if (o.cat === "Birthday") o.yearly = true;
    const rec = {...(e||{}), ...o, kind:"event"};
    if (!await put(id, rec)) return;
    if (want && !(e && e.gcal === "added")) pushToGoogle(id, eventForGoogle(rec));
    else toast("Saved");
  }, e ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(e.id);}},"Delete") : null);
  // picking a contact fills address and phone
  const sel = $("#f_contactId");
  if (sel) sel.addEventListener("change", () => { const c = contacts.find(x => sel.value === x.name + (x.role ? " · " + x.role : "")); if (!c) return;
    const w = $("#f_where"), p = $("#f_phone"); if (w && !w.value && c.where) w.value = c.where; if (p && !p.value && c.phone) p.value = c.phone; });
  // save a new place or number as a contact
  const p = $("#f_phone"); if (p && !e) p.closest("label").after(h("div",{class:"small muted"},"Tip: add people under More → Contacts, then pick them here."));
};
{
  const _eventForGoogle = eventForGoogle;
  eventForGoogle = function(r){ const g = _eventForGoogle(r); const extra = [r.where ? "Where: " + r.where : null, r.phone ? "Phone: " + r.phone : null].filter(Boolean).join("\n");
    if (extra) g.notes = [g.notes, extra].filter(Boolean).join("\n"); if (r.where) g.location = r.where; return g; };
}
{
  const _evRowAct = evRow;
  evRow = function(x){
    const row = _evRowAct(x), src = x && x.src; if (!src) return row;
    const c = src.contactId ? items.get(src.contactId) : null;
    const act = actionLinks({phone:src.phone || (c && c.phone), where:src.where || (c && c.where)});
    if (act){ const g = row.querySelector(".grow"); (g || row).append(act); }
    return row;
  };
}

/* ---------- 42: Same as last time ---------- */
function fillForm(rec, skip){
  for (const [k, v] of Object.entries(rec)){
    if (skip.includes(k) || v == null) continue;
    const el = document.getElementById("f_" + k);
    if (el && el.type === "checkbox") el.checked = !!v;
    else if (el && el.tagName === "DIV"){ const r = document.getElementById("f_" + k + "_" + (Number(v) - 1)); if (r) r.checked = true; }
    else if (el && el.type !== "file") el.value = v;
    else { const r = document.getElementById("f_" + k + "_" + (Number(v) - 1)); if (r) r.checked = true; }
  }
}
function sameAsLast(last, skip){
  if (!last) return;
  const hd = $("#dlg-form h2"); if (!hd) return;
  const b = h("button",{type:"button",class:"btn small same-last",onclick:()=>{ fillForm(last, skip); b.textContent = "✓ Filled in from last time"; b.disabled = true; }},"↺ Same as last time");
  hd.after(b);
}
const SAME_SKIP = ["id","kind","date","time","_t","updates","assetId","assetName","file","gone","goneDate","nextId","gcal","gcalId"];
{
  const _logRash = logRash;
  logRash = function(e){ _logRash(e); if (!e) sameAsLast(rashList()[0], SAME_SKIP.concat(["notes"])); };
  const _logEp = logEpisode;
  logEpisode = function(e, pre){ _logEp(e, pre); if (!e && !pre) sameAsLast(epList()[0], SAME_SKIP.concat(["other","before","now","notes"])); };
  const _editTxn = editTxn;
  editTxn = function(t, type){ _editTxn(t, type); if (!t){ const isIn = type === "in"; const last = all("txn").filter(x => (x.type === "in") === isIn).sort((a, b) => ((b.date || "") + (b._t || "")).localeCompare((a.date || "") + (a._t || "")))[0]; sameAsLast(last, SAME_SKIP); } };
}

/* ---------- 43: Select several at once ---------- */
const PAGE_KINDS = {tasks:["task"], documents:["doc"], calendar:["event"], money:["txn"], car:["carlog","fuel","cardoc"], zubi:["petlog"], sell:["sale","wish"], medical:["record","episode","rash","health"], daughter:["memory","school","growth"], seizures:["seizure"], contacts:["contact"]};
const kindName = {task:"Task", doc:"Document", event:"Calendar", txn:"Money", carlog:"Car log", fuel:"Fuel", cardoc:"Car document", petlog:"Zubi log", sale:"For sale", wish:"Wishlist", record:"Medical record", episode:"Episode", rash:"Rash", health:"Check-in", memory:"Photo diary", school:"School", growth:"Growth", seizure:"Seizure", contact:"Contact"};
const itemTitle = x => x.title || x.name || x.note || x.idea || (x.kind === "rash" ? "Rash" + (x.date ? " " + nice(x.date) : "") : x.kind === "episode" ? "Episode" : x.kind === "seizure" ? "Seizure" : x.kind === "txn" ? (x.note || x.cat || "Entry") + " " + R(x.amount || 0) : kindName[x.kind] || "Item");
function selectSeveral(){
  const v = current(), kinds = PAGE_KINDS[v] || []; if (!kinds.length) return;
  const rows = [...items.values()].filter(x => kinds.includes(x.kind) && !(x.kind === "task" && x.done && false))
    .sort((a, b) => ((b.date || b.due || "") + (b._t || "")).localeCompare((a.date || a.due || "") + (a._t || "")));
  const picked = new Set();
  const q = h("input",{type:"search",class:"search-in",placeholder:"Filter…","aria-label":"Filter"});
  const count = h("b",null,"0 selected");
  const box = h("div",{class:"list sel-list"});
  const draw = () => {
    const s = q.value.trim().toLowerCase();
    box.replaceChildren(...rows.filter(x => !s || itemTitle(x).toLowerCase().includes(s)).slice(0, 200).map(x => {
      const cb = h("input",{type:"checkbox",class:"check",checked:picked.has(x.id),onchange:()=>{ cb.checked ? picked.add(x.id) : picked.delete(x.id); count.textContent = picked.size + " selected"; }});
      return h("label",{class:"item sel-row"}, cb, h("div",{class:"grow"}, h("div",{class:"t"}, itemTitle(x)),
        h("div",{class:"small muted"}, [kinds.length > 1 ? kindName[x.kind] : null, x.cat, x.date || x.due ? nice(x.date || x.due) : null].filter(Boolean).join(" · "))));
    }));
  };
  q.addEventListener("input", draw);
  const chosen = () => [...picked].map(id => items.get(id)).filter(Boolean);
  const need = fn => () => { if (!picked.size){ toast("Tick at least one first"); return; } fn(chosen()); };
  const doDelete = async xs => {
    const copies = xs.map(x => ({...x})); $("#dlg").close();
    for (const x of xs) await del(x.id);
    toast(xs.length + " deleted", async () => { for (const c of copies){ const {id, ...rest} = c; await put(id, rest); } });
  };
  const doShare = async xs => {
    const text = xs.map(x => "• " + itemTitle(x) + (x.date || x.due ? " (" + nice(x.date || x.due) + ")" : "") + (x.notes ? " – " + x.notes : "")).join("\n");
    try { if (navigator.share){ await navigator.share({title:TITLES[v] || "Life Planner", text}); return; } } catch(e){ return; }
    try { await navigator.clipboard.writeText(text); toast("Copied. Paste it anywhere."); } catch(e){ toast("Couldn't share from this browser."); }
  };
  const moveTargets = () => {
    const ks = new Set(chosen().map(x => x.kind));
    if (ks.size !== 1) return null;
    const k = [...ks][0];
    if (k === "task") return {label:"category", opts:catList("task")};
    if (k === "doc") return {label:"category", opts:(typeof catList === "function" ? (() => { try { return catList("doc"); } catch(e){ return DOC_CATS; } })() : DOC_CATS)};
    if (k === "txn") return {label:"category", opts:MONEY_CATS};
    if (k === "contact") return {label:"group", opts:CONTACT_ROLES};
    return null;
  };
  const doMove = xs => {
    const t = moveTargets(); const datey = xs.every(x => x.kind === "task" || x.kind === "event");
    if (!t && !datey){ toast("These can't be moved. Pick items of one kind, like only tasks."); return; }
    const flds = [];
    if (t) flds.push({k:"cat",l:"Move to " + t.label,t:"select",opts:["(keep as is)"].concat(t.opts)});
    if (datey) flds.push({k:"date",l:"New date (optional)",t:"date"});
    openForm("Move " + xs.length + (xs.length === 1 ? " item" : " items"), flds, null, async o => {
      for (const x of xs){ const n = {...x};
        if (o.cat && o.cat !== "(keep as is)") n[x.kind === "contact" ? "role" : "cat"] = o.cat;
        if (o.date){ if (x.kind === "task") n.due = o.date; else n.date = o.date; }
        const {id, ...rest} = n; await put(id, rest); }
      toast("Moved " + xs.length);
    });
  };
  const f = $("#dlg-form"); f.onsubmit = e => e.preventDefault();
  f.replaceChildren(h("h2",null,"Select several"),
    h("div",{class:"small muted"},"Tick the ones you want, then choose what to do."), q,
    h("div",{class:"row between"}, count, h("button",{type:"button",class:"btn ghost small",onclick:()=>{ const vis = box.querySelectorAll("input.check"); const all1 = [...vis].every(c => c.checked); vis.forEach(c => { if (c.checked === all1) c.click(); }); }},"All / none")),
    box,
    h("div",{class:"row sel-actions"},
      h("button",{type:"button",class:"btn",onclick:need(doShare)},"↗ Share"),
      h("button",{type:"button",class:"btn",onclick:need(doMove)},"⇢ Move"),
      h("button",{type:"button",class:"btn danger",onclick:need(doDelete)},"🗑 Delete"),
      h("button",{type:"button",class:"btn ghost",onclick:()=>$("#dlg").close()},"Close")));
  draw(); $("#dlg").showModal();
}

/* ---------- 45: Sort lists your way ---------- */
const SORTS = [["usual","Usual order"],["rev","Reversed"],["az","A to Z"],["cat","By category"]];
function sortKeyFor(card, i){ const hd = card.querySelector("h2, .eyebrow"); return "lp-sort:" + current() + ":" + (hd ? hd.textContent.trim().slice(0, 30) : i); }
function applySorts(view){
  [...view.querySelectorAll(".card")].forEach((card, i) => {
    const list = card.querySelector(":scope > .list, :scope > details > .list"); if (!list || card.dataset.sortReady) return;
    const rows = [...list.children].filter(r => r.classList.contains("item"));
    if (rows.length < 5) return;
    card.dataset.sortReady = "1";
    const key = sortKeyFor(card, i), orig = rows.slice();
    const textOf = r => ((r.querySelector(".t") || r).textContent || "").trim().toLowerCase();
    const catOf = r => ((r.querySelector(".chip.cat, .chip") || {}).textContent || "~").trim().toLowerCase();
    const apply = m => {
      let order = orig.slice();
      if (m === "rev") order.reverse();
      if (m === "az") order.sort((a, b) => textOf(a).localeCompare(textOf(b)));
      if (m === "cat") order.sort((a, b) => catOf(a).localeCompare(catOf(b)) || textOf(a).localeCompare(textOf(b)));
      const first = list.firstChild; order.forEach(r => list.insertBefore(r, null));
      btn.textContent = m === "usual" ? "⇅ Sort" : "⇅ " + SORTS.find(s => s[0] === m)[1];
    };
    const btn = h("button",{type:"button",class:"btn ghost small sort-btn","aria-label":"Sort this list",onclick:()=>{
      const cur = lsGet(key, "usual"), j = (SORTS.findIndex(s => s[0] === cur) + 1) % SORTS.length; lsSet(key, SORTS[j][0]); apply(SORTS[j][0]); }});
    list.before(h("div",{class:"sort-row"}, btn));
    apply(lsGet(key, "usual"));
  });
}

/* ---------- 53: Print or save as PDF ---------- */
function printPage(){
  const v = current(), hd = h("div",{class:"print-head"}, h("b",null,"Life Planner · " + (TITLES[v] || v)), h("span",null," · printed " + niceY(todayStr())));
  document.body.prepend(hd);
  // open folded parts so everything prints
  const opened = [...document.querySelectorAll("section.view details:not([open])")]; opened.forEach(d => d.open = true);
  const hidden = [...document.querySelectorAll("section.view [hidden]")].filter(el => el.closest(".list")); hidden.forEach(el => el.hidden = false);
  document.documentElement.classList.add("printing");
  setTimeout(() => { window.print(); setTimeout(() => { hd.remove(); opened.forEach(d => d.open = false); hidden.forEach(el => el.hidden = true); document.documentElement.classList.remove("printing"); }, 500); }, 100);
}

/* ---------- 35: Pictures on empty pages ---------- */
const EMPTY_ART = {daughter:"daughter", zubi:"zubi", money:"money", sell:"sell", car:"car", documents:"documents", passwords:"passwords", food:"food", cooking:"food", meals:"food", pantry:"food", shop:"food", move:"move", mind:"mind", week:"week", glance:"week", review:"review", calendar:"calendar", tasks:"week", medical:"medical", seizures:"medical", contacts:"share", share:"share"};
function emptyArt(v, view){
  const k = EMPTY_ART[v] || "week", src = "icons/art/icon-" + (["medical","tasks"].includes(k) ? (k === "medical" ? "medical" : "week") : k) + ".jpg";
  view.querySelectorAll(".empty, .ux-empty > div:first-child").forEach(e => {
    if (e.dataset.art) return; e.dataset.art = "1";
    e.classList.add("has-art"); e.prepend(h("img",{class:"empty-art",src,alt:"",loading:"lazy",decoding:"async",onerror:function(){ this.remove(); }}));
  });
}

/* ---------- 54: Two columns on more pages (computer) ---------- */
const WIDE_PAGES = ["medical","daughter","money"];
function wideCols(v, view){
  if (innerWidth < 1100 || !WIDE_PAGES.includes(v) || (typeof ARRMODE !== "undefined" && ARRMODE) || view.querySelector(".wide-cols")) return;
  const kids = [...view.children];
  let start = 0; kids.forEach((el, i) => { if (el.matches(".subtabs, .v-scene, .art-head, [class*=art-]") && !el.classList.contains("card")) start = i + 1; });
  const firstCard = kids.findIndex((el, i) => i >= start && el.classList.contains("card"));
  if (firstCard < 0) return;
  const cards = kids.slice(firstCard).filter(el => el.classList.contains("card") || el.tagName === "DETAILS");
  if (cards.length < 3) return;
  const L = h("div",{class:"ux-col"}), Rt = h("div",{class:"ux-col"}), wrap = h("div",{class:"ux-cols wide-cols"}, L, Rt);
  kids[firstCard].before(wrap);
  let hl = 0, hr = 0;
  cards.forEach(c => { const ht = c.getBoundingClientRect().height || 200; if (hl <= hr){ L.append(c); hl += ht; } else { Rt.append(c); hr += ht; } });
}
let wideNow = innerWidth >= 1100;
addEventListener("resize", () => { const w = innerWidth >= 1100; if (w !== wideNow){ wideNow = w; if (WIDE_PAGES.includes(current())) render(); } });

/* ---------- after every render ---------- */
{
  const _renderPicks = render;
  render = function(){
    _renderPicks.apply(this, arguments);
    try { picksAfterRender(); } catch(e){ console.warn("picks", e); }
  };
}
function picksAfterRender(){
  const v = current(), view = $("section.view"), act = $("#hdr-action"); if (!view) return;
  if (act && v !== "today" && v !== "home"){
    if (PAGE_KINDS[v] && !act.querySelector(".sel-btn")) act.append(h("button",{type:"button",class:"btn ghost icon-btn sel-btn","aria-label":"Select several",title:"Select several",onclick:selectSeveral,html:SVG('<rect x="3.5" y="4" width="7" height="7" rx="1.5"/><path d="M5.3 7.6l1.4 1.4 2.4-2.6"/><rect x="3.5" y="13" width="7" height="7" rx="1.5"/><path d="M13.5 7.5h7M13.5 16.5h7"/>')}));
    if (!act.querySelector(".print-btn")) act.append(h("button",{type:"button",class:"btn ghost icon-btn print-btn","aria-label":"Print or save as PDF",title:"Print or save as PDF",onclick:printPage,html:SVG('<path d="M7 9V4h10v5"/><rect x="3.5" y="9" width="17" height="7.5" rx="2"/><path d="M7 14h10v6H7z"/>')}));
  }
  if (!["today","home","settings","more","calendar","glance","week"].includes(v)) applySorts(view);
  emptyArt(v, view);
  wideCols(v, view);
}

/* ===== Most used first (El, 22 Dec): Health (Medical), Cooking, Lienke, Car =====
   Home tiles: once per device, these four move to the front of the saved tile list
   (added back if missing; other hidden tiles stay hidden). Still free to rearrange.
   More: a "Most used" group at the top holding the same four. */
const PRIO = ["medical", "cooking", "daughter", "car"];
{
  const rest = GO_DEFAULT.filter(v => !PRIO.includes(v));
  GO_DEFAULT.splice(0, GO_DEFAULT.length, ...PRIO, ...rest);
  PRIO.forEach(v => { if (!GO_POOL.includes(v)) GO_POOL.push(v); });
  try {
    if (localStorage.getItem("lp-prio-1") !== "1"){
      const saved = JSON.parse(localStorage.getItem("lp-go") || "null");
      if (Array.isArray(saved)) localStorage.setItem("lp-go", JSON.stringify(PRIO.concat(saved.filter(v => !PRIO.includes(v)))));
      // More: put "Most used" first in any saved More layout, take the four out of other groups, unhide them
      const L = JSON.parse(localStorage.getItem("lp-more-layout") || "null");
      if (L && typeof L === "object"){
        if (Array.isArray(L.groups)) L.groups = ["Most used"].concat(L.groups.filter(g => g !== "Most used"));
        if (L.rows){ Object.keys(L.rows).forEach(g => { L.rows[g] = (L.rows[g] || []).filter(k => !PRIO.includes(k) && k !== "food"); }); L.rows["Most used"] = null; delete L.rows["Most used"]; }
        if (Array.isArray(L.hidden)) L.hidden = L.hidden.filter(k => !PRIO.includes(k) && k !== "food");
        localStorage.setItem("lp-more-layout", JSON.stringify(L));
      }
      localStorage.setItem("lp-prio-1", "1");
    }
  } catch(e){}
}
{
  const _viewMorePrio = viewMore;
  viewMore = function(){
    const out = _viewMorePrio(); if (!Array.isArray(out)) return out;
    const groups = out.filter(c => c instanceof Element && c.classList.contains("more-group"));
    const nm = v => v === "daughter" ? (profile().childName || "Lienke") : (TITLES[v] || v);
    const subs = {medical:"Health, meds, seizures, records", cooking:"Recipes, meals, shopping, pantry", food:"Recipes, meals, shopping, pantry", daughter:"Milestones, health, food, school", car:"Services, fuel, licence"};
    const cook = (typeof foodHubOn === "function" && foodHubOn()) ? "food" : "cooking";
    const want = PRIO.map(v => v === "cooking" ? cook : v);
    const rows = want.map(v => {
      let a = null;
      groups.forEach(g => { const r = g.querySelector('.list > a.more-row[href="#' + v + '"]'); if (r && !a){ a = r; } });
      if (a) a.remove();
      else if (VIEWS[v]){ const s = v === "food" ? "cooking" : (SEC[v] || "today");
        a = h("a",{href:"#"+v,class:"item more-row c-"+s}, icon(v === "food" ? "cooking" : s, "orb small"), h("div",{class:"grow"}, h("div",{class:"t"}, nm(v)), h("div",{class:"small muted"}, subs[v] || "")), h("span",{class:"attn-go","aria-hidden":"true"},"›")); }
      if (a){ const sub = a.querySelector(".small.muted"); if (sub && subs[v]) sub.textContent = subs[v]; }
      return a;
    }).filter(Boolean);
    groups.forEach(g => { if (!g.querySelector(".list > a.more-row")) { const i = out.indexOf(g); if (i >= 0) out.splice(i, 1); } });
    const card = h("div",{class:"card more-group more-prio"}, h("div",{class:"eyebrow"},"Most used"), h("div",{class:"list"}, rows));
    const first = out.findIndex(c => c instanceof Element && c.classList.contains("more-group"));
    out.splice(first < 0 ? 0 : first, 0, card);
    return out;
  };
  VIEWS.more = viewMore;
}

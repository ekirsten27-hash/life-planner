
/* ===== v96: clearer text, moving pictures, drag to rearrange, painted look ===== */
const lookName = () => lsGet("lp-look","forest") === "painted" ? "painted" : "forest";
const clearOn = () => lsGet("lp-clear","1") === "1";
const visOn = () => lsGet("lp-vis","1") === "1";
function applyLooks(){
  const r = document.documentElement;
  r.classList.toggle("lp-painted", lookName() === "painted");
  r.classList.toggle("lp-clear", clearOn());
  r.classList.toggle("lp-vis", visOn());
  const want = lookName() === "painted" ? "light" : "dark";
  if (r.dataset.theme !== want){ r.dataset.theme = want; if (window.LP_SCENE) try { LP_SCENE.refresh(); } catch(e){} }
  const m = document.querySelector('meta[name="theme-color"]'); if (m && lookName() === "painted") m.content = "#f3f0ff";
}
if (/[?&]look=painted/.test(location.search)) lsSet("lp-look","painted");
if (/[?&]look=forest/.test(location.search)) lsSet("lp-look","forest");
applyLooks();
applyTheme = function(){ applyLooks(); };

/* --- picture scenes (drawn here, no outside images) --- */
let SCENE_N = 0;
function sceneSVG(kind, W, H, look){
  const id = "sc" + (++SCENE_N), painted = (look || lookName()) === "painted";
  const hill = (y, amp, fill, seed) => { let d = `M-40 ${H} L-40 ${y}`; for (let x = -40; x <= W + 40; x += 40) d += ` Q ${x+20} ${(y - amp*Math.sin((x+seed)/60) - amp*.5).toFixed(1)} ${x+40} ${(y - amp*Math.cos((x+seed)/90)*.6).toFixed(1)}`; return `<path d="${d} L${W+40} ${H} Z" style="fill:${fill}"/>`; };
  const pine = (x, y, s, fill) => `<g class="v-sway" style="animation-delay:-${(x%7)/2}s"><path d="M${x} ${y-44*s} l${9*s} ${14*s} l${-5*s} 0 l${10*s} ${13*s} l${-6*s} 0 l${11*s} ${15*s} l${-38*s} 0 l${11*s} ${-15*s} l${-6*s} 0 l${10*s} ${-13*s} l${-5*s} 0 z" style="fill:${fill}"/><rect x="${x-1.5*s}" y="${y-2*s}" width="${3*s}" height="${5*s}" style="fill:${fill}"/></g>`;
  const cloud = (x, y, s, d) => `<g class="v-drift" style="animation-duration:${d}s;animation-delay:-${(x*3)%d}s"><g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${painted?.95:.12}"><ellipse rx="34" ry="13"/><ellipse cx="-18" cy="-8" rx="18" ry="13"/><ellipse cx="12" cy="-11" rx="22" ry="17"/></g></g>`;
  const c = (p, base) => `color-mix(in srgb,var(--sec-n) ${p}%,${base})`;
  const sx = W - 70, sy = H * .3;
  const dark = "#04131b";
  const sky1 = painted ? c(14, "#ffc9a8") : c(30, "#071d28"), sky2 = painted ? c(14, "#cdb8ff") : c(10, "#0b2a36");
  const h1 = painted ? c(50, "#a99cf5") : c(36, dark), h2 = painted ? c(50, "#6d6fd8") : c(22, dark), h3 = painted ? c(45, "#3f4aa8") : c(12, "#020a10");
  let s = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${sky1}"/><stop offset="1" style="stop-color:${sky2}"/></linearGradient><radialGradient id="${id}g"><stop offset="0" stop-color="${painted?"#fff6cf":"#fff2c7"}" stop-opacity="${painted?.9:.5}"/><stop offset="1" stop-color="#fff2c7" stop-opacity="0"/></radialGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#${id})"/>`;
  if (painted) s += `<g class="v-spin" style="transform-origin:${sx}px ${sy}px" opacity=".22">${Array.from({length:12},(_,i)=>`<path d="M${sx} ${sy} l-6 -${H} l12 0z" fill="#fff" transform="rotate(${i*30} ${sx} ${sy})"/>`).join("")}</g>`;
  s += `<circle class="v-glow" cx="${sx}" cy="${sy}" r="${H*.35}" fill="url(#${id}g)"/><circle cx="${sx}" cy="${sy}" r="${painted?16:13}" fill="${painted?"#fff7d1":"#fff4d6"}"/>`;
  if (!painted) s += `<circle cx="${sx+6}" cy="${sy-4}" r="12" style="fill:${sky1}"/>`;
  if (!painted) for (let i = 0; i < 14; i++) s += `<circle class="v-tw" style="animation-delay:-${(i*.37).toFixed(2)}s" cx="${(i*67)%W}" cy="${(i*29)%(H*.55)+6}" r="${i%3?1:1.6}" fill="#fff"/>`;
  s += cloud(W*.15, H*.25, .8, 50) + cloud(W*.6, H*.15, .6, 64);
  if (painted) s += `<g class="v-fly" fill="none" stroke="#3b3569" stroke-width="1.6" stroke-linecap="round"><path d="M${W*.2} ${H*.4} q5 -5 10 0 q5 -5 10 0"/><path d="M${W*.27} ${H*.33} q3 -3 7 0 q3 -3 7 0"/></g>`;
  s += `<g class="v-par">${hill(H*.62, H*.09, h1, 10)}</g><g class="v-par v-p2">${hill(H*.74, H*.08, h2, 80)}`;
  for (const [x, sc] of [[W*.08,1.1],[W*.14,.8],[W*.88,1.2],[W*.94,.85],[W*.5,.7]]) s += pine(x, H*.8, sc * H/170, painted ? c(55,"#2a2370") : c(12,"#020c12"));
  s += `</g><g class="v-par v-p3">${hill(H*.88, H*.05, h3, 160)}`;
  for (let x = 6; x < W; x += 18) { const gh = 6 + (x*7)%7; s += `<path class="v-grass" style="animation-delay:-${((x%11)/4).toFixed(2)}s" d="M${x} ${H*.9} q2 ${-gh/2} ${x%2?3:-3} ${-gh} q1 ${gh/2} 3 ${gh}z" style="fill:${h3}"/>`; }
  s += `</g>`;
  if (!painted) for (const [x, sc] of [[W*.2,1],[W*.24,.7],[W*.72,.85]]) s += `<g class="v-bob" style="animation-delay:-${x%3}s"><rect x="${x-1.5*sc}" y="${H*.86-9*sc}" width="${3*sc}" height="${9*sc}" fill="#f3e1c4"/><path d="M${x-8*sc} ${H*.86-8*sc} q${8*sc} ${-12*sc} ${16*sc} 0z" fill="#ffb661"/><circle cx="${x}" cy="${H*.86-10*sc}" r="${12*sc}" fill="#ffb661" opacity=".18" class="v-glow"/></g>`;
  // what each page shows
  const ex = {
    medical: `<ellipse cx="${W*.5}" cy="${H*.93}" rx="${W*.28}" ry="${H*.05}" fill="#bff0ff" opacity="${painted?.6:.25}"/>` + [0,1,2,3].map(i=>`<path class="v-shim" style="animation-delay:-${i*.8}s" d="M${W*.32+i*W*.09} ${H*.93} h${W*.05}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`).join(""),
    lienke: `<g class="v-float"><g class="v-bob"><path d="M${W*.3} ${H*.42} q-${H*.12} -2 -${H*.12} -${H*.14} a${H*.12} ${H*.12} 0 0 1 ${H*.24} 0 q0 ${H*.12} -${H*.12} ${H*.14}z" fill="#ff8fb8"/><rect x="${W*.3-4}" y="${H*.45}" width="8" height="6" rx="1.5" fill="#a0603c"/></g></g>` + butterfly(W*.62, H*.5),
    zubi: butterfly(W*.4, H*.45),
    money: [0,1,2,3,4].map(i=>`<path class="v-tw" style="animation-delay:-${i*.5}s" d="M${W*.1+i*W*.18} ${H*.2+(i*37)%(H*.35)} l2 -7 l2 7 l7 2 l-7 2 l-2 7 l-2 -7 l-7 -2z" fill="#fff4c2"/>`).join(""),
    move: `<path d="M${W*.05} ${H} C${W*.3} ${H*.78} ${W*.55} ${H*.9} ${W*.7} ${H*.72}" stroke="${painted?"#fff8e0":"#d4e86a"}" stroke-width="6" fill="none" opacity=".45" stroke-linecap="round"/><path class="v-run" d="M${W*.05} ${H} C${W*.3} ${H*.78} ${W*.55} ${H*.9} ${W*.7} ${H*.72}" stroke="#ff9f43" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    cooking: steam(W*.5, H*.78),
    car: `<path d="M0 ${H*.95} H${W}" stroke="${painted?"#fff":"#9fc0c4"}" stroke-width="2" stroke-dasharray="10 10" opacity=".5"/><g class="v-drive"><g transform="translate(0 ${H*.87})"><rect x="0" y="0" width="34" height="10" rx="4" fill="#ff9f73"/><path d="M6 0 l5 -7 h12 l5 7z" fill="#ffc6a8"/><circle cx="8" cy="11" r="3.5" fill="#222"/><circle cx="26" cy="11" r="3.5" fill="#222"/></g></g>`,
    mind: [0,1,2,3,4,5].map(i=>`<circle class="v-tw" style="animation-delay:-${i*.4}s" cx="${W*.08+i*W*.15}" cy="${H*.12+(i*23)%(H*.3)}" r="2" fill="#fff"/>`).join(""),
    calendar: `<path class="v-shoot" d="M${W*.15} ${H*.1} l40 14" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
    news: `<path class="v-shoot" d="M${W*.15} ${H*.1} l40 14" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  };
  s += ex[kind] || "";
  if (painted && kind === "today") s += ex.lienke.replace(/#ff8fb8/,"#ff8fa3");
  for (let i = 0; i < 7; i++) s += `<circle class="v-ff" style="--fx:${(i%3-1)*12}px;--fy:${-6-(i%4)*5}px;animation-delay:-${(i*.6).toFixed(1)}s" cx="${W*.07+i*W*.14}" cy="${H*.6+(i*17)%(H*.25)}" r="${painted?2.2:2.6}" fill="${painted?"#fff":"#fff6a8"}"/>`;
  if (painted) for (let i = 0; i < 5; i++) s += `<path class="v-petal" style="--dx:${-30-(i*11)%40}px;--dy:${H+20}px;animation-duration:${7+(i*1.7)%5}s;animation-delay:-${(i*2.1)%8}s" d="M${W*.12+i*W*.2} -8 q4 -4 8 0 q-4 4 -8 0z" fill="#ffe3ee"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#${id}d)"/><linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="${painted?"#1b1640":"#000"}" stop-opacity="0"/><stop offset="1" stop-color="${painted?"#1b1640":"#000"}" stop-opacity="${painted?.35:.55}"/></linearGradient></svg>`;
  return s;
  function butterfly(x, y){ return `<g class="v-flutter"><g transform="translate(${x} ${y})"><ellipse class="v-wing" cx="-5" rx="6" ry="8" fill="#fff"/><ellipse class="v-wing v-wing2" cx="5" rx="6" ry="8" fill="#ffe27a"/><rect x="-1.2" y="-6" width="2.4" height="12" rx="1.2" fill="#5a2a4a"/></g></g>`; }
  function steam(x, y){ return `<ellipse cx="${x}" cy="${y}" rx="26" ry="6" fill="#fff" opacity=".9"/><path d="M${x-22} ${y-2} q22 -28 44 0z" fill="#ffe2c8"/>` + [0,1,2].map(i=>`<path class="v-steam" style="animation-delay:-${i}s" d="M${x-10+i*10} ${y-20} q-4 -9 3 -16" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`).join(""); }
}
const SCENE_SKIP = ["more","settings","backup","search","emergency"];
function greetLine(){ const hr = new Date().getHours(); return (hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening") + ", " + lsGet("lp-myname","El"); }
function addScenes(){
  if (!visOn()) return;
  const v = current(), view = $("section.view"); if (!view || view.querySelector(".v-scene")) return;
  const kind = SEC[v] || "today";
  if (v === "today"){
    const left = view.querySelectorAll(".card.c-today .item:not(.done)").length;
    const hero = h("div",{class:"v-scene v-hero","data-fixed":"1"}, h("div",{class:"v-txt"}, h("b",null, greetLine()), h("span",null, left ? left + (left === 1 ? " thing" : " things") + " left today" : nice(todayStr()))));
    hero.insertAdjacentHTML("afterbegin", sceneSVG("today", 400, 200));
    view.prepend(hero);
  } else if (!SCENE_SKIP.includes(v)){
    const b = h("div",{class:"v-scene v-strip","data-fixed":"1"}); b.innerHTML = sceneSVG(kind, 400, 110);
    const tabs = view.querySelector(":scope > .subtabs"); tabs ? tabs.after(b) : view.prepend(b);
  }
}

/* --- drag to rearrange --- */
let ARRMODE = false;
const ordKey = (scope) => "lp-ord:" + scope;
function ordItemKey(el, seen){
  let k = el.dataset.k || el.getAttribute("href") || el.dataset.v || "";
  if (!k){ const c = [...el.classList].find(x => x.startsWith("c-")) || el.className.split(" ")[0] || el.tagName; const t = (el.querySelector("h2,h3,.t,.eyebrow,b") || el).textContent.trim().slice(0, 30); k = c + "|" + t; }
  const n = (seen[k] = (seen[k] || 0) + 1); return n > 1 ? k + "#" + n : k;
}
function arrContainers(){
  const v = current(), view = $("section.view"), out = [];
  const sub = view && view.querySelector(":scope > .subtabs [aria-selected=true]");
  const page = v + (sub ? "/" + sub.textContent.trim() : "");
  if (view) out.push([view, page + ":main", el => !el.dataset.fixed && !el.classList.contains("subtabs") && !el.matches("script,style")]);
  if (view) view.querySelectorAll(".more-group .list, .tiles, .grid2, .card > .list").forEach((l, i) => {
    const name = (l.closest(".card")?.querySelector(".eyebrow,h2")?.textContent || l.className + i).trim().slice(0, 24);
    out.push([l, page + ":" + name, el => el.matches(".item,.tile,a,.card,div")]);
  });
  const st = view && view.querySelector(":scope > .subtabs"); if (st) out.push([st, v + ":subtabs", el => el.matches("button[role=tab]")]);
  const nav = $("#tabs"); if (nav) out.push([nav, "nav", el => el.matches("a[data-v]")]);
  return out;
}
function applyOrders(){
  for (const [box, scope, ok] of arrContainers()){
    let saved; try { saved = JSON.parse(lsGet(ordKey(scope), "null")); } catch(e){ saved = null; }
    if (!Array.isArray(saved) || !saved.length) continue;
    const kids = [...box.children].filter(ok); if (kids.length < 2) continue;
    const seen = {}, keyed = kids.map(el => [el, ordItemKey(el, seen)]);
    const slots = new Array(kids.length), known = [];
    keyed.forEach(([el, k], i) => { const at = saved.indexOf(k); if (at < 0) slots[i] = el; else known.push([at, el]); });
    known.sort((a, b) => a[0] - b[0]); let j = 0;
    for (let i = 0; i < slots.length; i++) if (!slots[i]) slots[i] = known[j++][1];
    const marker = document.createComment("o"); kids[0].before(marker);
    const frag = document.createDocumentFragment(); slots.forEach(el => frag.append(el));
    // keep non-sortable children where they were: put sorted run where the first sortable one was
    marker.replaceWith(frag);
  }
}
function saveOrder(box){
  const c = arrContainers().find(x => x[0] === box); if (!c) return;
  const seen = {}; lsSet(ordKey(c[1]), JSON.stringify([...box.children].filter(c[2]).map(el => ordItemKey(el, seen))));
  if (typeof showSaved === "function") try { showSaved(); } catch(e){}
}
function markArrange(){
  document.querySelectorAll(".arr-on").forEach(e => e.classList.remove("arr-on"));
  if (!ARRMODE) return;
  for (const [box, , ok] of arrContainers()) [...box.children].filter(ok).forEach(el => el.classList.add("arr-on"));
}
function setArrange(on){
  ARRMODE = on; document.documentElement.classList.toggle("arranging", on);
  let bar = $("#arr-bar");
  if (on && !bar){
    bar = h("div",{id:"arr-bar",role:"status"}, h("span",null,"Drag anything to move it"),
      h("button",{type:"button",class:"btn ghost small",onclick:()=>{ const v = current(); Object.keys(localStorage).filter(k => k.startsWith("lp-ord:" + v)).forEach(k => localStorage.removeItem(k)); render(); toast("Back to the normal order."); }},"Reset"),
      h("button",{type:"button",class:"btn primary small",onclick:()=>setArrange(false)},"Done"));
    document.body.append(bar);
  }
  if (!on && bar) bar.remove();
  markArrange();
  const b = $("#arr-btn"); if (b) b.setAttribute("aria-pressed", String(on));
}
(function dragging(){
  let drag = null;
  const block = e => { if (!ARRMODE || !e.target.closest || e.target.closest("#arr-bar,#arr-btn")) return; e.preventDefault(); e.stopPropagation(); };
  addEventListener("click", block, true);
  addEventListener("contextmenu", block, true);
  addEventListener("pointerdown", e => {
    if (!ARRMODE || e.target.closest("#arr-bar,#arr-btn")) return;
    const el = e.target.closest(".arr-on"); if (!el) return;
    e.preventDefault(); e.stopPropagation();
    // innermost sortable wins
    const box = el.parentElement;
    drag = {el, box, id:e.pointerId}; el.classList.add("arr-drag"); try { el.setPointerCapture(e.pointerId); } catch(x){}
    if (navigator.vibrate) try { navigator.vibrate(8); } catch(x){}
  }, true);
  addEventListener("pointermove", e => {
    if (!drag) return; e.preventDefault();
    if (e.clientY < 70) scrollBy(0, -12); else if (e.clientY > innerHeight - 110) scrollBy(0, 12);
    drag.el.style.pointerEvents = "none";
    const under = document.elementFromPoint(e.clientX, e.clientY); drag.el.style.pointerEvents = "";
    let t = under && under.closest(".arr-on"); while (t && t.parentElement !== drag.box) t = t.parentElement && t.parentElement.closest(".arr-on");
    if (!t || t === drag.el) return;
    const r = t.getBoundingClientRect(), dr = drag.el.getBoundingClientRect();
    const sameRow = Math.abs(r.top - dr.top) < r.height / 2;
    const before = sameRow ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2;
    before ? t.before(drag.el) : t.after(drag.el);
  }, {capture:true, passive:false});
  const end = () => { if (!drag) return; drag.el.classList.remove("arr-drag"); saveOrder(drag.box); drag = null; };
  addEventListener("pointerup", end, true); addEventListener("pointercancel", end, true);
})();

const _renderLooks = render;
render = function(){
  _renderLooks();
  applyLooks();
  addScenes();
  applyOrders();
  const hdr = $("header.top");
  if (hdr && !$("#arr-btn")){
    const b = h("button",{id:"arr-btn",type:"button",class:"btn ghost icon-btn","aria-label":"Move things around","aria-pressed":"false",title:"Move things around",onclick:()=>setArrange(!ARRMODE),
      html:'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>'});
    hdr.append(b);
  }
  if (ARRMODE) markArrange();
};
const _enhanceLooks = enhanceView;
enhanceView = function(root){ _enhanceLooks(root); if (root === $("section.view")) { addScenes(); applyOrders(); if (ARRMODE) markArrange(); } };

const _viewSettingsLooks = viewSettings;
viewSettings = function(){
  const out = _viewSettingsLooks(), look = lookName();
  const pick = (k, label, sub, kind) => { const b = h("button",{type:"button",class:"look-pick"+(look === k ? " on" : ""),"aria-pressed":String(look === k),onclick:()=>{ lsSet("lp-look", k); applyLooks(); render(); }}, h("span",{class:"look-art"}), h("b",null,label), h("span",{class:"small"},sub));
    b.querySelector(".look-art").innerHTML = sceneSVG(kind, 160, 90, k); return b; };
  const onOff = (key, def) => { const on = lsGet(key, def) === "1"; return h("div",{class:"filters"}, [["1","On"],["0","Off"]].map(([k, l]) => h("button",{type:"button","aria-pressed":String((on ? "1" : "0") === k),onclick:()=>{ lsSet(key, k); applyLooks(); render(); }}, l))); };
  out.splice(0, 0,
    h("div",{class:"card"}, h("h2",null,"Look"), h("div",{class:"look-row"}, pick("forest","Forest","Glowing night forest","today"), pick("painted","Painted","Bright pastel pictures","lienke"))),
    h("div",{class:"card"}, h("h2",null,"Easier reading"), h("div",{class:"small muted"},"Bigger, clearer text and solid cards."), onOff("lp-clear","1")),
    h("div",{class:"card"}, h("h2",null,"Pictures and movement"), h("div",{class:"small muted"},"Little moving pictures at the top of each page."), onOff("lp-vis","1")),
    h("div",{class:"card"}, h("h2",null,"Move things around"), h("div",{class:"small muted"},"Tap ✥ at the top of any page, then drag cards, rows, tabs or the bottom bar. Tap Done when finished."),
      h("button",{type:"button",class:"btn",onclick:()=>{ Object.keys(localStorage).filter(k => k.startsWith("lp-ord:")).forEach(k => localStorage.removeItem(k)); toast("Everything is back in the normal order."); }},"Reset all to normal order")));
  return out;
};
VIEWS.settings = viewSettings;

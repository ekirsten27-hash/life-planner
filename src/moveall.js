/* ===== Move anything, everywhere (El, 22 Dec) =====
   One way on every page: tap ✥, drag, ✕ to take off, + Add to bring back, Done.
   More menu: whole groups move up/down, rows move inside AND between groups. */
const MORE_LAYOUT = "lp-more-layout";
function moreLayout(){ try { return JSON.parse(lsGet(MORE_LAYOUT, "null")) || {}; } catch(e){ return {}; } }
const moreRowKey = a => (a.getAttribute("href") || "").slice(1);
const moreGroupName = g => ((g.querySelector(":scope > .eyebrow") || {}).textContent || "").trim();
{
  const _viewMoreMove = viewMore;
  viewMore = function(){
    const out = _viewMoreMove(); if (!Array.isArray(out)) return out;
    const L = moreLayout(), hid = L.hidden || [];
    const groups = out.filter(c => c instanceof Element && c.classList.contains("more-group"));
    if (!groups.length) return out;
    const byName = {}; groups.forEach(g => byName[moreGroupName(g)] = g);
    // rows: where they live now, then move per saved layout
    const rows = {}; groups.forEach(g => g.querySelectorAll(".list > a.more-row").forEach(a => { rows[moreRowKey(a)] = a; a.dataset.home = moreGroupName(g); }));
    Object.entries(L.rows || {}).forEach(([g, keys]) => {
      const list = byName[g] && byName[g].querySelector(".list"); if (!list) return;
      keys.forEach(k => { if (rows[k]) list.append(rows[k]); });
    });
    Object.values(rows).forEach(a => { if (hid.includes(moreRowKey(a))) a.remove(); });
    // group order
    const order = L.groups || [];
    const pos = g => { const i = order.indexOf(moreGroupName(g)); return i < 0 ? 999 : i; };
    const sorted = groups.map((g, i) => [g, i]).sort((a, b) => (pos(a[0]) - pos(b[0])) || (a[1] - b[1])).map(x => x[0]);
    groups.forEach(g => { if (!g.querySelector(".list > a.more-row")) g.classList.add("more-empty"); });
    const first = out.indexOf(groups[0]);
    const rest = out.filter(c => !groups.includes(c));
    rest.splice(Math.min(first, rest.length), 0, ...sorted);
    return rest;
  };
  VIEWS.more = viewMore;
}
function saveMoreLayout(){
  const view = $("section.view"); if (!view) return;
  const groups = [...view.querySelectorAll(":scope > .more-group")];
  const L = moreLayout();
  L.groups = groups.map(moreGroupName);
  L.rows = {}; groups.forEach(g => { L.rows[moreGroupName(g)] = [...g.querySelectorAll(".list > a.more-row")].map(moreRowKey); g.classList.toggle("more-empty", !L.rows[moreGroupName(g)].length); });
  lsSet(MORE_LAYOUT, JSON.stringify(L));
  Object.keys(localStorage).filter(k => k.startsWith("lp-ord:more")).forEach(k => localStorage.removeItem(k));
}
{
  const _saveOrderMore = saveOrder;
  saveOrder = function(box){
    if (current() === "more" && box && (box.matches("section.view") || box.closest(".more-group"))){
      saveMoreLayout(); if (typeof showSaved === "function") try { showSaved(); } catch(e){}
      return;
    }
    return _saveOrderMore(box);
  };
  // the More page keeps its own layout, not the generic order
  const _applyOrdersMore = applyOrders;
  applyOrders = function(){ if (current() === "more") return; return _applyOrdersMore(); };
}
// Dragging a More row into another group
function moreDropTarget(drag, x, y){
  if (current() !== "more" || !drag.el.classList.contains("more-row")) return null;
  drag.el.style.pointerEvents = "none";
  const under = document.elementFromPoint(x, y); drag.el.style.pointerEvents = "";
  const g = under && under.closest(".more-group"); if (!g) return null;
  const list = g.querySelector(".list"); if (!list || list === drag.box) return null;
  const row = under.closest("a.more-row");
  return {list, row};
}
// ✕ and + Add for More rows
function hideMoreRow(k, label){
  const L = moreLayout(); L.hidden = (L.hidden || []).filter(x => x !== k).concat([k]); lsSet(MORE_LAYOUT, JSON.stringify(L));
  render(); toast(label + " taken off More", () => { const M = moreLayout(); M.hidden = (M.hidden || []).filter(x => x !== k); lsSet(MORE_LAYOUT, JSON.stringify(M)); render(); });
}
function addToMore(){
  const f = $("#dlg-form"), body = h("div");
  const nm = k => k === "daughter" ? (profile().childName || "Lienke") : (TITLES[k] || k);
  const draw = () => {
    const hid = (moreLayout().hidden || []).filter(k => VIEWS[k]);
    body.replaceChildren(hid.length ? h("div",{class:"list"}, hid.map(k => h("div",{class:"item add-row"}, icon(SEC[k] || "today","orb small"), h("div",{class:"grow t"}, nm(k)),
      h("button",{type:"button",class:"btn primary small",onclick:()=>{ const L = moreLayout(); L.hidden = (L.hidden || []).filter(x => x !== k); lsSet(MORE_LAYOUT, JSON.stringify(L)); render(); draw(); toast(nm(k) + " is back on More"); }},"+ Add"))))
      : h("div",{class:"muted small"},"Everything is already on More."));
  };
  draw();
  f.replaceChildren(h("h2",null,"Add to More"), h("div",{class:"muted small"},"Bring back something you took off. Then drag it where you like."), body,
    h("div",{class:"row",style:"justify-content:flex-end;margin-top:10px"}, h("button",{class:"btn primary",type:"button",onclick:()=>$("#dlg").close()},"Done")));
  f.onsubmit = e => { e.preventDefault(); $("#dlg").close(); };
  $("#dlg").showModal();
}
{
  const _markArrangeMore = markArrange;
  markArrange = function(){
    _markArrangeMore();
    const bar = $("#arr-bar"), onMore = ARRMODE && current() === "more";
    if (bar){
      let add = $("#arr-add-more");
      if (onMore && !add){ const msg = bar.querySelector("span"); bar.insertBefore(h("button",{id:"arr-add-more",type:"button",class:"btn small",onclick:addToMore},"+ Add"), msg.nextSibling); if (msg) msg.textContent = "Drag to move"; }
      if (!onMore && add) add.remove();
    }
    if (!onMore) return;
    document.querySelectorAll("section.view .more-group a.more-row").forEach(a => {
      if (a.querySelector(".arr-x")) return;
      const label = ((a.querySelector(".t") || a).textContent || "").trim();
      a.classList.add("arr-xhost");
      a.append(h("button",{type:"button",class:"arr-x","aria-label":"Remove "+label+" from More",title:"Remove from More",onclick:e => { e.preventDefault(); e.stopPropagation(); hideMoreRow(moreRowKey(a), label); }},"✕"));
    });
  };
}

/* ===== Touch and hold to move (El, 22 Dec): like an Android home screen =====
   Hold a bubble, tile, row, card or tab still for a moment: it lifts, follows your finger, and drops where you let go.
   The page still scrolls normally; list items that open the hold menu (tasks etc.) keep that menu, with "↕ Move" in it. */
(function holdToMove(){
  const HOLD = 420, SLOP = 10;
  let pend = null, lift = null, swallow = false;
  function pickTarget(t){
    if (!t || !t.closest || !t.closest("section.view, #tabs")) return null;
    if (t.closest("input,textarea,select,label,.arr-x,#arr-bar,#dlg,[contenteditable]")) return null;
    const it = t.closest("section.view .list > .item");
    if (it && [...it.querySelectorAll("button")].some(b => /^\s*Edit\s*$/.test(b.textContent))) return null; // hold menu wins
    const boxes = arrContainers();
    for (let n = t; n && n !== document.body; n = n.parentElement){
      const c = boxes.find(([box, , ok]) => n.parentElement === box && ok(n));
      if (c && !n.dataset.fixed) return {el:n, box:c[0]};
    }
    return null;
  }
  function moveTo(x, y){
    const d = lift; d.el.style.pointerEvents = "none";
    const under = document.elementFromPoint(x, y); d.el.style.pointerEvents = "";
    let t = under && under.closest && under.closest("*");
    while (t && t.parentElement !== d.box) t = t.parentElement;
    if (!t){ const m = moreDropTarget(d, x, y); if (m){ if (m.row){ const rr = m.row.getBoundingClientRect(); y < rr.top + rr.height / 2 ? m.row.before(d.el) : m.row.after(d.el); } else m.list.append(d.el); d.box = m.list; } return; }
    if (t === d.el || t.dataset.fixed) return;
    const r = t.getBoundingClientRect(), dr = d.el.getBoundingClientRect();
    const sameRow = Math.abs(r.top - dr.top) < r.height / 2;
    const before = sameRow ? x < r.left + r.width / 2 : y < r.top + r.height / 2;
    before ? t.before(d.el) : t.after(d.el);
  }
  let scrollRaf = null, lastY = 0;
  function autoScroll(){
    if (!lift) { scrollRaf = null; return; }
    const v = lastY < 90 ? -10 : lastY > innerHeight - 130 ? 10 : 0;
    if (v){ scrollBy(0, v); }
    scrollRaf = requestAnimationFrame(autoScroll);
  }
  function start(p){
    lift = {el:p.el, box:p.box}; pend = null; swallow = true;
    p.el.classList.add("hold-lift");
    document.documentElement.classList.add("hold-moving");
    try { const s = getSelection(); s && s.removeAllRanges(); } catch(e){}
    if (typeof buzz === "function") try { buzz(15); } catch(e){} else if (navigator.vibrate) try { navigator.vibrate(15); } catch(e){}
    if (!scrollRaf) scrollRaf = requestAnimationFrame(autoScroll);
  }
  function end(){
    clearTimeout(pend && pend.tm); pend = null;
    if (!lift) return;
    const d = lift; lift = null;
    d.el.classList.remove("hold-lift"); document.documentElement.classList.remove("hold-moving");
    saveOrder(d.box);
    if (d.box.id === "tabs" && typeof buildTabs === "function") { /* bottom bar order saved by saveOrder */ }
    setTimeout(() => { swallow = false; }, 400);
  }
  addEventListener("touchstart", e => {
    if (ARRMODE || e.touches.length !== 1) { end(); return; }
    const t = e.touches[0], p = pickTarget(e.target); if (!p) return;
    p.x = t.clientX; p.y = t.clientY;
    p.tm = setTimeout(() => { if (pend === p) start(p); }, HOLD);
    pend = p;
  }, {passive:true, capture:true});
  addEventListener("touchmove", e => {
    const t = e.touches[0]; if (!t) return;
    if (pend && (Math.abs(t.clientX - pend.x) > SLOP || Math.abs(t.clientY - pend.y) > SLOP)){ clearTimeout(pend.tm); pend = null; return; }
    if (!lift) return;
    e.preventDefault(); e.stopPropagation(); lastY = t.clientY; moveTo(t.clientX, t.clientY);
  }, {passive:false, capture:true});
  addEventListener("touchend", end, {passive:true, capture:true});
  addEventListener("touchcancel", end, {passive:true, capture:true});
  // no phone menu, text selection or tap after a hold
  addEventListener("contextmenu", e => { if (lift || pend || (e.target.closest && pickTarget(e.target))) e.preventDefault(); }, true);
  addEventListener("selectstart", e => { if (lift || pend) e.preventDefault(); }, true);
  addEventListener("click", e => { if (swallow){ swallow = false; e.preventDefault(); e.stopPropagation(); } }, true);
  // mouse: same feel with press and hold (computer)
  let mp = null;
  addEventListener("mousedown", e => {
    if (ARRMODE || e.button !== 0 || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) return;
    const p = pickTarget(e.target); if (!p) return;
    p.x = e.clientX; p.y = e.clientY; p.tm = setTimeout(() => { if (mp === p){ start(p); } }, HOLD + 80); mp = p; pend = p;
  });
  addEventListener("mousemove", e => {
    if (mp && !lift && (Math.abs(e.clientX - mp.x) > SLOP || Math.abs(e.clientY - mp.y) > SLOP)){ clearTimeout(mp.tm); mp = null; pend = null; return; }
    if (lift && mp){ e.preventDefault(); lastY = e.clientY; moveTo(e.clientX, e.clientY); }
  });
  addEventListener("mouseup", () => { if (mp){ clearTimeout(mp.tm); mp = null; end(); } });
})();
// Hold menu on list items gets "↕ Move" (turns on moving for this page)
{
  const _showModalHold = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function(){
    const r = _showModalHold.apply(this, arguments);
    const list = this.querySelector(".hold-list");
    if (list && !list.querySelector(".hold-move")){
      const cancel = [...list.children].find(b => /Cancel/.test(b.textContent));
      const mv = h("button",{type:"button",class:"btn hold-move",onclick:()=>{ this.close(); setTimeout(() => { setArrange(true); toast("Drag to move. Tap Done when finished."); }, 60); }},"↕ Move");
      cancel ? cancel.before(mv) : list.append(mv);
    }
    return r;
  };
}

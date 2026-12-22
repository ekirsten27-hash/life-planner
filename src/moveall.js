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

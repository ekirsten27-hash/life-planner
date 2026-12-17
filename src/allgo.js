/* ===== Today: every category as a big tile (El, 17 Dec) ===== */
{
  const ALL_GO = ["daughter","money","meals","zubi","glance","sell",
    "medical","calendar","tasks","cooking","car","documents","passwords",
    "move","mind","week","review","news","share"];
  const extra = ALL_GO.filter(v => !GO_DEFAULT.includes(v));
  GO_DEFAULT.push(...extra);
  ALL_GO.forEach(v => { if (!GO_POOL.includes(v)) GO_POOL.push(v); });
  // Devices that already saved their own tile list get the missing categories once.
  try {
    if (localStorage.getItem("lp-go-all") !== "1"){
      const saved = JSON.parse(localStorage.getItem("lp-go") || "null");
      if (Array.isArray(saved)) localStorage.setItem("lp-go", JSON.stringify(saved.concat(ALL_GO.filter(v => !saved.includes(v)))));
      localStorage.setItem("lp-go-all", "1");
    }
  } catch(e){}
}

/* Move mode: drag each bubble on its own; the order is the Today button list itself */
{
  const _arrContainersGo = arrContainers;
  arrContainers = function(){
    const out = _arrContainersGo();
    const row = current() === "today" && document.querySelector("section.view .go-row");
    if (row) out.push([row, "today:go", el => el.matches("a.go")]);
    return out;
  };
  const _saveOrderGo = saveOrder;
  saveOrder = function(box){
    if (box && box.classList && box.classList.contains("go-row")){
      const l = [...box.querySelectorAll(":scope > a.go")].map(a => (a.getAttribute("href") || "").slice(1)).filter(Boolean);
      lsSet("lp-go", JSON.stringify(l));
      if (typeof showSaved === "function") try { showSaved(); } catch(e){}
      return;
    }
    return _saveOrderGo(box);
  };
  // Easy to find: a small button under the bubbles that turns on Move mode
  const _enhanceGo = enhanceView;
  enhanceView = function(root){
    _enhanceGo(root);
    const row = root && root.querySelector && root.querySelector(".go-row");
    if (row && !row.nextElementSibling?.classList.contains("go-edit")){
      row.after(h("div",{class:"go-edit","data-fixed":"1"}, h("button",{type:"button",class:"btn ghost small",onclick:()=>{ setArrange(true); window.scrollTo({top:Math.max(0, row.getBoundingClientRect().top + scrollY - 140), behavior:"smooth"}); toast("Drag a bubble to move it, ✕ to remove, + Add for more. Tap Done when finished."); }},"✥ Move, remove or add bubbles")));
    }
  };
}

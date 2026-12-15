/* ===== Rash log: document rash outbreaks (15 Dec, El asked) =====
   Medical → Health, next to Episodes. Kind "rash". */
const RASH_WHERE = ["Face", "Neck", "Chest", "Back", "Tummy", "Arms", "Hands", "Legs", "Feet", "All over"];
const RASH_LOOK = ["Red", "Bumpy", "Blotchy", "Hives (raised welts)", "Dry or flaky", "Blisters", "Swollen", "Burning"];
const RASH_SEV = ["Very light", "Mild", "Moderate", "Bad", "Severe"];
const RASH_ITCH = ["No itch", "A little", "Itchy", "Very itchy", "Unbearable"];
const RASH_CAUSE = ["New food", "New soap or cream", "Washing powder", "Stress", "Heat or sweat", "Plants or outside", "New medicine", "Animals", "Not sure"];
const rashKey = s => s.toLowerCase().replace(/[^a-z]+/g, "_");
const rashList = () => all("rash").sort((a,b)=>((b.date||"")+(b.time||"")).localeCompare((a.date||"")+(a.time||"")));
const rashPick = (e, arr, p) => arr.filter(x => e[p + rashKey(x)]);
function logRash(e){
  const now = new Date();
  const fieldsFor = (arr, p) => arr.map(x => ({k:p + rashKey(x), l:x, t:"check"}));
  openForm(e ? "Edit rash" : "Log a rash", [
    {k:"date",l:"Date",t:"date",req:true,def:todayStr()},
    {k:"time",l:"When did it start? (roughly)",t:"time",def:pad(now.getHours())+":"+pad(now.getMinutes())},
    {k:"sev",l:"How bad?",t:"scale",opts:RASH_SEV},
    {k:"itch",l:"How itchy?",t:"select",opts:RASH_ITCH},
    {k:"h_where",l:"Where on your body?",t:"heading"},
    ...fieldsFor(RASH_WHERE, "w_"),
    {k:"h_look",l:"What does it look like?",t:"heading"},
    ...fieldsFor(RASH_LOOK, "l_"),
    {k:"h_cause",l:"Anything that might have set it off?",t:"heading"},
    ...fieldsFor(RASH_CAUSE, "c_"),
    {k:"notes",l:"Notes",t:"textarea",ph:"What you ate or used, what helped (cream, antihistamine, cool shower), how it changed…"},
    {k:"gone",l:"It has cleared up",t:"check"},
    {k:"file",l:e && e.assetId ? "Replace photo" : "Photo of the rash",t:"file"}
  ], e || null, async o => {
    Object.keys(o).filter(k => k.startsWith("h_")).forEach(k => delete o[k]);
    if (o.gone && !(e && e.goneDate)) o.goneDate = todayStr();
    await put(e ? e.id : "rash-"+uid(), {...(e||{}), ...o, kind:"rash"});
    toast(e ? "Saved" : "Rash logged");
  }, e ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(e.id);}},"Delete") : null);
  // plain headings, with the ticks under each one as tappable chips
  document.querySelectorAll('#dlg-form [id^="f_h_"]').forEach(inp => {
    const lab = inp.closest("label"); if (!lab) return;
    const head = h("div",{class:"eyebrow",style:"margin-top:10px"}, (lab.querySelector("span") || lab).textContent);
    const box = h("div",{class:"rash-chips"});
    let n = lab.nextElementSibling;
    while (n && n.matches("label.field.inline")){ const nx = n.nextElementSibling; box.append(n); n = nx; }
    lab.replaceWith(head, box);
  });
  const hd = $("#dlg-form h2"); if (hd && !e) hd.after(h("div",{class:"small muted"},"Tick what fits. Even a date and a photo is enough."));
}
function rashUpdate(e){
  openForm("How is the rash now?", [{k:"text",l:"Right now it…",t:"textarea",req:true,ph:"e.g. less red, still itchy, spreading to my arms"}], null, async o => {
    const now = new Date(), at = todayStr()+" "+pad(now.getHours())+":"+pad(now.getMinutes());
    await put(e.id, {...e, updates:(e.updates||[]).concat([{at, text:o.text}])}); toast("Update added");
  });
}
function rashPic(e){
  const box = h("div",{class:"mem-pic rash-pic"});
  if (e.assetId && window.LP_FILES) LP_FILES.get(e.assetId).then(b => { if (b){ const img = h("img",{alt:"Rash photo",loading:"lazy"}); img.src = URL.createObjectURL(b); box.append(img); } else box.remove(); }).catch(() => box.remove());
  return box;
}
function rashCard(){
  const list = rashList(), t = todayStr();
  const n30 = list.filter(e => e.date >= addDays(t, -30)).length;
  const counts = {}; list.slice(0, 20).forEach(e => rashPick(e, RASH_CAUSE, "c_").filter(c => c !== "Not sure").forEach(c => counts[c] = (counts[c]||0) + 1));
  const top = Object.entries(counts).sort((a,b) => b[1]-a[1]).filter(([,n]) => n >= 2).slice(0, 2);
  return h("div",{class:"card c-medical rash-card"},
    sectionHead("Rash outbreaks", h("button",{class:"btn primary",type:"button",onclick:()=>logRash(null)},"Log a rash")),
    h("div",{class:"muted small"}, list.length ? n30+" in the last 30 days · "+list.length+" logged" + (top.length ? " · often after: " + top.map(([c]) => c.toLowerCase()).join(", ") : "") : "Log each flare-up with where it is, how it looks and a photo. It helps you and your doctor spot what sets it off."),
    list.length ? h("div",{class:"list"}, list.slice(0, 15).map(e => h("div",{class:"item"},
      h("div",{class:"datebox"}, h("b",null,parse(e.date).getDate()), h("span",null,MON[parse(e.date).getMonth()])),
      h("div",{class:"grow"},
        h("div",{class:"t"}, rashPick(e, RASH_WHERE, "w_").join(", ") || "Rash", e.time ? h("span",{class:"muted"}," · "+e.time) : null),
        h("div",{class:"chips-wrap",style:"margin-top:4px"},
          e.gone ? h("span",{class:"chip ok"},"Cleared" + (e.goneDate ? " " + nice(e.goneDate) : "")) : null,
          e.sev ? h("span",{class:"chip "+(e.sev >= 4 ? "bad" : e.sev === 3 ? "warn" : "")}, RASH_SEV[e.sev-1]) : null,
          e.itch && e.itch !== "No itch" ? h("span",{class:"chip"}, e.itch === "Itchy" ? "Itchy" : e.itch + " itch") : null,
          rashPick(e, RASH_LOOK, "l_").map(s => h("span",{class:"chip"}, s.split(" (")[0]))),
        rashPick(e, RASH_CAUSE, "c_").length ? h("div",{class:"small muted",style:"margin-top:4px"}, "Maybe from: " + rashPick(e, RASH_CAUSE, "c_").join(", ").toLowerCase()) : null,
        e.notes ? h("div",{class:"small",style:"margin-top:2px"}, e.notes) : null,
        (e.updates||[]).map(u => h("div",{class:"small",style:"margin-top:2px"}, h("span",{class:"muted"}, nice(u.at.slice(0,10)) + " " + u.at.slice(11) + " "), u.text)),
        e.assetId ? rashPic(e) : null,
        h("div",{class:"row",style:"gap:6px;margin-top:4px"},
          h("button",{class:"btn ghost small",type:"button",onclick:()=>rashUpdate(e)},"+ How it is now"),
          h("button",{class:"btn ghost small",type:"button",onclick:()=>logRash(e)},"Edit"))))))
    : null,
    list.length > 15 ? h("div",{class:"muted small"}, "Showing the latest 15 of "+list.length+".") : null,
    h("div",{class:"small muted",style:"margin-top:6px"},"Get help straight away if your lips, tongue or throat swell, or it's hard to breathe: call 112 or 10177. A new rash after starting or changing a medicine (including Epitec) needs a call to your doctor the same day."));
}
{
  const _viewMedicalRash = viewMedical;
  viewMedical = function(){
    const out = _viewMedicalRash(); if (!Array.isArray(out)) return out;
    if (lsGet("lp-sub-medical", "meds") !== "health") return out;
    const flat = out.flat(Infinity).filter(Boolean);
    const ep = flat.findIndex(el => el instanceof Element && /^Episodes/.test(((el.querySelector && el.querySelector("h2")) || {}).textContent || ""));
    const i = ep >= 0 ? ep : flat.findIndex(el => el instanceof Element && el.classList.contains("subtabs"));
    flat.splice(i + 1, 0, rashCard());
    return flat;
  };
  VIEWS.medical = viewMedical;
}
KIND_LABEL.rash = "Rash"; KIND_PAGE.rash = "medical";
// Doctor visit summary: include rashes
{
  const _visitSummaryRash = visitSummary;
  visitSummary = function(){
    const r = _visitSummaryRash(), rs = rashList().filter(e => e.date > r.since);
    if (rs.length){
      const add = ["• Rash outbreaks: "+rs.length+", most recent "+niceY(rs[0].date)];
      const where = {}; rs.forEach(e => rashPick(e, RASH_WHERE, "w_").forEach(w => where[w] = (where[w]||0) + 1));
      if (Object.keys(where).length) add.push("  Where: "+Object.entries(where).sort((a,b)=>b[1]-a[1]).map(([w,n]) => w.toLowerCase()+" ("+n+"×)").join(", "));
      const worst = Math.max(...rs.map(e => e.sev || 0)); if (worst) add.push("  Worst: "+RASH_SEV[worst-1].toLowerCase());
      const mi = r.lines.findIndex(l => l.startsWith("• Medicine")); r.lines.splice(mi < 0 ? r.lines.length : mi, 0, ...add);
    }
    return r;
  };
}

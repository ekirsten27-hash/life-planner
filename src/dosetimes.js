/* ===== Change your dose times (17 Dec) ===== */
// One set of times per slot (Morning / Night), kept in the synced "nag" doc. Nudges, "late" checks and the
// Today card all read these, so changing them here changes everything.
const DOSE_DEF = {Morning:"07:00", Night:"19:00"};
function doseTimesNow(){ const n = nagDoc(); return {...DOSE_DEF, ...((n && n.times) || {})}; }
function doseTimesText(slots){ const t = doseTimesNow(); return (slots || mySlots()).map(s => s + " " + t[s]).join(" · "); }
function editDoseTimes(){
  const slots = mySlots();
  if (!slots.length){ toast("Add your medicine under Medical first, with a daily tick-off."); return; }
  const t = doseTimesNow();
  openForm("My dose times", slots.map(s => ({k:s, l:s + " dose", t:"time", req:true, def:t[s]})), null, async o => {
    const times = {...t}; slots.forEach(s => { if (o[s]) times[s] = o[s]; });
    const n = nagDoc() || {on:false, mode:"app"};
    await put("nag", {...n, kind:"nag", times, ids:null});
    doseNoteAt = {};
    toast("Saved. " + myNames() + ": " + doseTimesText(slots));
  });
  const hd = $("#dlg-form h2");
  if (hd){
    const n = nagDoc(), s = items.get("settings") || {};
    hd.after(h("div",{class:"small muted"},
      "Pick the times you take " + myNames() + ". Reminders and the \"Did you take it?\" check use these times." +
      (n && n.on ? " Your nudges move to the new times straight away." : "") +
      (s.doseAlarms ? " If you also set alarms in Google Calendar, change those in Google Calendar too." : "")));
  }
}
// Today's doses card: show each dose's time, a Change times button, and judge "late" by your own times
{
  const _dosesCardT = dosesCard;
  dosesCard = function(){
    const c = _dosesCardT(); if (!c) return c;
    const t = doseTimesNow(), now = new Date(), hm = pad(now.getHours()) + ":" + pad(now.getMinutes());
    c.querySelectorAll(".item").forEach(row => {
      const cb = row.querySelector("input.check"); if (!cb) return;
      const slot = (cb.getAttribute("aria-label") || "").split(" ").pop(); if (!t[slot]) return;
      const tt = row.querySelector(".t"); if (tt && !tt.dataset.timed){ tt.textContent += " · " + t[slot]; tt.dataset.timed = "1"; }
      row.querySelectorAll(".chip.warn").forEach(x => x.remove());
      if (!cb.checked && hm >= addMin(t[slot], 180) && addMin(t[slot], 180) > t[slot])
        row.append(h("span",{class:"chip warn"},"Did you take it?"));
    });
    if (mySlots().length) c.append(h("div",{class:"row between",style:"margin-top:8px;gap:8px"},
      h("span",{class:"small muted"}, "⏰ " + doseTimesText()),
      h("button",{class:"btn ghost small",type:"button",onclick:editDoseTimes},"Change times")));
    return c;
  };
}
// Medical: the same line on your own medicine's card
{
  const _medCardT = medCard;
  medCard = function(m){
    const c = _medCardT(m);
    try {
      if (!c || m.who !== "me" || !medTimes(m).length) return c;
      const line = h("div",{class:"row between",style:"margin-top:6px;gap:8px"},
        h("span",{class:"small"}, "⏰ " + doseTimesText(medTimes(m))),
        h("button",{class:"btn ghost small",type:"button",onclick:editDoseTimes},"Change times"));
      const after = c.querySelector(".ux-med-line") || c.firstElementChild;
      if (after) after.after(line); else c.append(line);
    } catch(e){}
    return c;
  };
}
// "Keep reminding me" form starts from the same times (it already reads nag.times); nothing else to change.

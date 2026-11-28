/* ---------- Upgrades (Nov 2026): pill counter, Lienke growth + photo diary + next jab, payday + debit orders + month summary,
   odometer, gift ideas, and an optional Google connection for Drive backup and direct Calendar reminders. ---------- */

/* ===== Pill counter ===== */
function pillInfo(m){
  const s = m.stock; if (!s || s.count == null) return null;
  const times = medTimes(m), perDose = Number(m.perDose) || 1;
  const perDay = times.length ? times.length * perDose : (Number(m.perDay) || 1);
  let used = 0;
  if (times.length){
    for (const d of all("doses")) if (d.date >= s.date) for (const k of Object.keys(d.taken || {}))
      if (k.startsWith(m.id + "_") && !(d.date === s.date && (s.excl || []).includes(k))) used += perDose;
  } else used = Math.max(0, diffDays(s.date, todayStr())) * perDay;
  const left = Math.max(0, s.count - used), days = Math.floor(left / perDay);
  return { left, perDay, days, runOut: addDays(todayStr(), days), low: days <= 10, ticks: !!times.length };
}
function setPills(m, count){
  const cur = items.get(m.id) || m, t = todayStr();
  const excl = Object.keys(dosesFor(t)).filter(k => k.startsWith(m.id + "_"));
  return put(m.id, {...cur, stock:{count, date:t, excl}});
}
function countPills(m){
  const p = pillInfo(m), ticks = medTimes(m).length > 0;
  openForm("Pills for " + m.name, [
    {k:"count", l:"How many pills do you have right now?", t:"number", min:0, req:true, def: p ? p.left : (m.boxSize || 60)},
    {k:"boxSize", l:"Pills in a new box", t:"number", min:1, def: m.boxSize || 60},
    ticks ? {k:"perDose", l:"Pills per dose", t:"number", min:1, def: m.perDose || 1, help:"Each dose you tick off takes this many off the count."}
          : {k:"perDay", l:"Pills per day", t:"number", min:0.25, step:"0.25", def: m.perDay || 1, help:"This one has no daily tick-off, so I count down by this much each day."}
  ], null, async o => {
    const cur = items.get(m.id) || m, t = todayStr();
    const excl = Object.keys(dosesFor(t)).filter(k => k.startsWith(m.id + "_"));
    await put(m.id, {...cur, boxSize:o.boxSize || 60, ...(ticks ? {perDose:o.perDose || 1} : {perDay:o.perDay || 1}), stock:{count:o.count || 0, date:t, excl}});
    toast("Pill count saved");
  });
}
function pillBox(m){
  const p = pillInfo(m);
  if (!p) return h("div",{class:"pillbox"}, h("div",{class:"small muted"},"Count your pills and I'll warn you about 10 days before they run out."),
    h("div",null, h("button",{class:"btn small",type:"button",onclick:()=>countPills(m)},"Count my pills")));
  const box = m.boxSize || 60;
  return h("div",{class:"pillbox"+(p.low?" low":"")},
    h("div",{class:"row",style:"align-items:baseline;gap:8px"}, h("span",{class:"pill-n"}, p.left), h("span",{class:"muted"}, "pills left · about "+p.days+" day"+(p.days===1?"":"s")),
      p.low ? h("span",{class:"chip warn"}, p.days <= 3 ? "Almost out" : "Running low") : null),
    h("div",{class:"small muted"}, p.days > 0 ? "Runs out around "+nice(p.runOut)+"." : "Out of pills by this count.", p.ticks ? " Counts down as you tick doses." : " Counts down "+p.perDay+" a day."),
    h("div",{class:"row"},
      h("button",{class:"btn small primary",type:"button",onclick:async()=>{ await setPills(m, p.left + box); toast("Added a new box: "+(p.left + box)+" pills"); }},"New box (+"+box+")"),
      h("button",{class:"btn small",type:"button",onclick:()=>countPills(m)},"Correct count"),
      p.low ? h("button",{class:"btn small ghost",type:"button",onclick:async()=>{ const d = p.days > 7 ? addDays(p.runOut,-7) : todayStr(); const r = await addToGoogle({title:"Order "+m.name+" (running low)", date:d, time:"09:00", notes:m.name+" runs out around "+niceY(p.runOut)+".", reminders:[60, 0]}); if (!r.ok) toast(r.msg); }},"Remind me") : null));
}
const _medCard = medCard;
medCard = function(m){ const c = _medCard(m); c.append(pillBox(m)); return c; };

/* ===== Lienke: next vaccination, growth chart, photo diary ===== */
function nextVaxCard(){
  const p = profile(); if (!p.childDob) return null;
  const t = todayStr();
  const nx = VAX.filter(v => !items.get("vax-"+v.k)).map(v => ({v, d:vaxDue(p.childDob, v.at)})).find(x => x.d >= addDays(t,-60));
  if (!nx) return null;
  const n = diffDays(t, nx.d), set = (items.get("vaxrem")||{})[nx.v.k];
  return h("div",{class:"card c-lienke next-jab"},
    h("div",{class:"row",style:"gap:14px;flex-wrap:nowrap;align-items:center"}, icon("lienke","orb"),
      h("div",{class:"grow"}, h("div",{class:"eyebrow"},"Next clinic visit"), h("h2",{style:"margin:2px 0"}, nx.v.name),
        h("div",{class:"muted small"}, n < 0 ? "Was due "+niceY(nx.d)+". Tick it below once she's had it." : niceY(nx.d)))),
    n >= 0 ? h("div",{class:"jab-count"}, h("b",null, n === 0 ? "Today" : n), n === 0 ? null : h("span",null," day"+(n===1?"":"s")+" to go")) : null,
    n >= 0 ? h("div",{class:"row"}, set ? h("span",{class:"chip ok"},"Reminder added") : h("button",{class:"btn small",type:"button",onclick:async()=>{
      const r = await addToGoogle({title:(p.childName||"Lienke")+": clinic, "+nx.v.name, date:nx.d, time:"09:00", notes:"Take her Road to Health booklet.", reminders:[10080, 1440]});
      if (r.ok) await put("vaxrem", {...(items.get("vaxrem")||{}), kind:"vaxrem", [nx.v.k]:true}); else toast(r.msg); }},"Remind me a week before")) : null);
}
// WHO child growth standards for girls (median and 2 SD either side), approximate.
const WHO_W = [[0,2.4,3.2,4.2],[1,3.2,4.2,5.5],[2,3.9,5.1,6.6],[3,4.5,5.8,7.5],[4,5.0,6.4,8.2],[5,5.4,6.9,8.8],[6,5.7,7.3,9.3],[7,6.0,7.6,9.8],[8,6.3,7.9,10.2],[9,6.5,8.2,10.5],[10,6.7,8.5,10.9],[11,6.9,8.7,11.2],[12,7.0,8.9,11.5],[15,7.6,9.6,12.4],[18,8.1,10.2,13.2],[21,8.6,10.9,14.0],[24,9.0,11.5,14.8],[30,10.0,12.7,16.5],[36,10.8,13.9,18.1]];
const WHO_H = [[0,45.4,49.1,52.9],[3,55.6,59.8,64.0],[6,61.2,65.7,70.3],[9,65.3,70.1,75.0],[12,68.9,74.0,79.2],[15,72.0,77.5,83.0],[18,74.9,80.7,86.5],[21,77.5,83.7,89.8],[24,80.0,86.4,92.9],[30,83.6,90.7,97.7],[36,87.4,95.1,102.7]];
function monthsAt(dob, date){ return Math.max(0, diffDays(dob, date) / 30.44); }
function growthChart(rows, key, ref, unit, label){
  const dob = profile().childDob, pts = rows.filter(r => r[key]).map(r => ({x:monthsAt(dob, r.date), y:Number(r[key]), d:r.date}));
  const maxX = Math.max(24, Math.ceil((Math.max(ageMonths(dob), ...pts.map(p=>p.x)) + 3) / 6) * 6), band = ref.filter(r => r[0] <= maxX + 3);
  const ys = band.flatMap(r => [r[1], r[3]]).concat(pts.map(p=>p.y)), minY = Math.floor(Math.min(...ys)), maxY = Math.ceil(Math.max(...ys));
  const W = 320, H = 170, L = 34, B = 24, T = 8, Rr = 8;
  const X = x => L + (x / maxX) * (W - L - Rr), Y = y => T + (1 - (y - minY) / (maxY - minY)) * (H - T - B);
  const up = band.map(r => X(r[0]).toFixed(1)+","+Y(r[3]).toFixed(1)).join(" "), lo = band.slice().reverse().map(r => X(r[0]).toFixed(1)+","+Y(r[1]).toFixed(1)).join(" ");
  const med = band.map(r => X(r[0]).toFixed(1)+","+Y(r[2]).toFixed(1)).join(" ");
  const yt = []; const step = (maxY - minY) > 30 ? 10 : (maxY - minY) > 12 ? 4 : 2; for (let v = Math.ceil(minY/step)*step; v <= maxY; v += step) yt.push(v);
  const xt = []; for (let v = 0; v <= maxX; v += 6) xt.push(v);
  const sorted = pts.sort((a,b)=>a.x-b.x);
  const svg = '<svg viewBox="0 0 '+W+' '+H+'" class="gchart" role="img" aria-label="'+label+' chart">'
    + yt.map(v => '<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" class="grid"/><text x="'+(L-6)+'" y="'+(Y(v)+3.5)+'" text-anchor="end" class="ax">'+v+'</text>').join("")
    + xt.map(v => '<text x="'+X(v)+'" y="'+(H-6)+'" text-anchor="middle" class="ax">'+v+'m</text>').join("")
    + '<polygon points="'+up+' '+lo+'" class="band"><title>Usual range for girls</title></polygon><polyline points="'+med+'" class="med"/>'
    + (sorted.length > 1 ? '<polyline points="'+sorted.map(p => X(p.x).toFixed(1)+","+Y(p.y).toFixed(1)).join(" ")+'" class="line"/>' : '')
    + sorted.map(p => '<g class="pt"><circle cx="'+X(p.x).toFixed(1)+'" cy="'+Y(p.y).toFixed(1)+'" r="10" class="hit"/><circle cx="'+X(p.x).toFixed(1)+'" cy="'+Y(p.y).toFixed(1)+'" r="4.5" class="dot"/><title>'+niceY(p.d)+': '+p.y+' '+unit+'</title></g>').join("")
    + '</svg>';
  return h("div",{class:"gwrap"}, h("div",{class:"eyebrow"}, label+" ("+unit+")"), h("div",{html:svg}));
}
function editGrowth(r){
  openForm(r ? "Edit measurement" : "Add a measurement", [
    {k:"date",l:"Date",t:"date",req:true,def:todayStr()},
    {k:"weight",l:"Weight (kg)",t:"number",step:"0.01",min:0,ph:"e.g. 9.4"},
    {k:"height",l:"Height (cm)",t:"number",step:"0.1",min:0,ph:"e.g. 76.5"},
    {k:"where",l:"Where",ph:"Clinic, doctor or home"}
  ], r, async o => { if (!o.weight && !o.height){ toast("Add a weight or a height."); return; } await put(r ? r.id : "growth-"+uid(), {...(r||{}), ...o, kind:"growth"}); },
  r ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(r.id);}},"Delete") : null);
}
function growthCard(){
  const rows = all("growth").sort((a,b)=>a.date.localeCompare(b.date)), last = rows[rows.length-1];
  const lw = rows.filter(r=>r.weight).pop(), lh = rows.filter(r=>r.height).pop();
  return h("div",{class:"card c-lienke"},
    sectionHead("Growth", addBtn("Measure",()=>editGrowth(null))),
    rows.length ? [
      h("div",{class:"row",style:"gap:24px"},
        lw ? h("div",{class:"stat"}, h("b",null, lw.weight+" kg"), h("span",{class:"muted small"},"weight, "+nice(lw.date))) : null,
        lh ? h("div",{class:"stat"}, h("b",null, lh.height+" cm"), h("span",{class:"muted small"},"height, "+nice(lh.date))) : null),
      h("div",{class:"gcharts"}, growthChart(rows,"weight",WHO_W,"kg","Weight"), growthChart(rows,"height",WHO_H,"cm","Height")),
      h("div",{class:"small muted"},"The shaded area is the usual range for girls her age (WHO). The line is the middle. Staying roughly along her own curve matters more than where it sits. Ask the clinic if it jumps or drops a lot."),
      h("details",{class:"small"}, h("summary",null,"All measurements ("+rows.length+")"),
        h("div",{class:"list"}, rows.slice().reverse().map(r => h("div",{class:"item"},
          h("div",{class:"grow"}, h("div",{class:"t"}, [r.weight ? r.weight+" kg" : null, r.height ? r.height+" cm" : null].filter(Boolean).join(" · ")), h("div",{class:"small muted"}, niceY(r.date)+(r.where?" · "+r.where:""))),
          h("button",{class:"btn ghost small",type:"button",onclick:()=>editGrowth(r)},"Edit")))))
    ] : h("div",{class:"empty"},"Add her weight and height from the clinic card in her Road to Health booklet, or weigh her at home. I'll draw her growth curve."));
}
function memThumb(m){
  const box = h("div",{class:"mem-pic"});
  if (m.assetId && window.LP_FILES) LP_FILES.get(m.assetId).then(b => { if (b){ const img = h("img",{alt:m.title,loading:"lazy"}); img.src = URL.createObjectURL(b); box.replaceChildren(img); } }).catch(()=>{});
  else box.append(icon("lienke"));
  return box;
}
function editMemory(m){
  openForm(m ? "Edit memory" : "Add a memory", [
    {k:"title",l:"What happened?",req:true,ph:"e.g. First steps on her own"},
    {k:"date",l:"Date",t:"date",req:true,def:todayStr()},
    {k:"photo",l:m && m.assetId ? "Change the photo" : "Photo",t:"file"},
    {k:"note",l:"A few words",t:"textarea",ph:"Where you were, what she did, how it felt"}
  ], m, async o => { const keep = m && !o.assetId ? {assetId:m.assetId, assetName:m.assetName} : {}; await put(m ? m.id : "memory-"+uid(), {...(m||{}), ...o, ...keep, kind:"memory"}); },
  m ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(m.id);}},"Delete") : null);
}
function diaryCard(){
  const mems = all("memory").sort((a,b)=>b.date.localeCompare(a.date)), dob = profile().childDob;
  return h("div",{class:"card c-lienke"},
    sectionHead("Photo diary", addBtn("Memory",()=>editMemory(null))),
    mems.length ? h("div",{class:"mem-grid"}, mems.map(m => h("button",{type:"button",class:"mem",onclick:()=>editMemory(m)},
      memThumb(m), h("div",{class:"mem-t"}, m.title), h("div",{class:"small muted"}, niceY(m.date)+(dob && m.date >= dob ? " · "+Math.floor(monthsAt(dob, m.date))+" months old" : "")),
      m.note ? h("div",{class:"small mem-n"}, m.note) : null)))
    : h("div",{class:"empty"},"First steps, first words, first beach trip. Add a photo and a line, and keep her firsts in one place."));
}
const _viewDaughter = viewDaughter;
viewDaughter = function(){
  const out = _viewDaughter(); if (!profile().childDob || !Array.isArray(out)) return out;
  out.splice(1, 0, nextVaxCard());
  out.splice(3, 0, growthCard(), diaryCard());
  return out;
};

/* ===== Money: payday, debit orders, month summary ===== */
const moneyCfg = () => items.get("moneycfg") || {};
function nextPayday(from){
  const day = Number(moneyCfg().payday) || 25, d = parse(from || todayStr());
  const mk = (y, m) => { const last = new Date(y, m+1, 0).getDate(); let x = new Date(y, m, Math.min(day, last)); if (moneyCfg().weekday !== false){ while (x.getDay() === 0 || x.getDay() === 6) x = new Date(x.getFullYear(), x.getMonth(), x.getDate()-1); } return ymd(x); };
  let p = mk(d.getFullYear(), d.getMonth()); if (p < ymd(d)) p = mk(d.getFullYear(), d.getMonth()+1);
  return p;
}
function nextDebit(o, from){
  const day = Number(o.day) || 1, d = parse(from || todayStr());
  const mk = (y, m) => ymd(new Date(y, m, Math.min(day, new Date(y, m+1, 0).getDate())));
  let n = mk(d.getFullYear(), d.getMonth()); if (n < ymd(d)) n = mk(d.getFullYear(), d.getMonth()+1);
  return n;
}
function editPayday(){
  const c = moneyCfg();
  openForm("Payday", [
    {k:"payday",l:"Day of the month you get paid",t:"number",min:1,def:c.payday || 25,req:true},
    {k:"weekday",l:"If it falls on a weekend, I get paid the Friday before",t:"check",def:c.weekday !== false},
    {k:"amount",l:"Take-home pay (optional)",t:"number",min:0}
  ], c, async o => { await put("moneycfg", {...c, ...o, kind:"moneycfg"}); });
}
function editDebit(d){
  openForm(d ? "Edit debit order" : "Add a debit order", [
    {k:"name",l:"What is it?",req:true,ph:"e.g. Medical aid, car insurance, Netflix"},
    {k:"amount",l:"Amount (R)",t:"number",min:0,req:true},
    {k:"day",l:"Day of the month it comes off",t:"number",min:1,def:1,req:true},
    {k:"cat",l:"Budget category",t:"select",opts:MONEY_CATS}
  ], d, async o => { await put(d ? d.id : "debit-"+uid(), {...(d||{}), ...o, kind:"debit"}); },
  d ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(d.id);}},"Delete") : null);
}
function paydayCard(){
  const t = todayStr(), pd = nextPayday(t), n = diffDays(t, pd), c = moneyCfg();
  const debits = all("debit").map(d => ({d, next:nextDebit(d, t)})).sort((a,b)=>a.next.localeCompare(b.next));
  const before = debits.filter(x => x.next < pd || (x.next === pd)), beforeSum = before.reduce((a,x)=>a+(Number(x.d.amount)||0),0);
  const total = debits.reduce((a,x)=>a+(Number(x.d.amount)||0),0);
  return h("div",{class:"card c-money"},
    h("div",{class:"row between",style:"align-items:flex-start"},
      h("div",null, h("div",{class:"eyebrow"},"Payday"), h("div",{class:"pay-n"}, n === 0 ? "Today!" : n+" day"+(n===1?"":"s")), h("div",{class:"muted small"}, n === 0 ? "Pay day" : nice(pd)+(c.payday ? "" : " (tap Set to change)"))),
      h("button",{class:"btn ghost small",type:"button",onclick:editPayday},"Set")),
    h("div",{class:"meter"}, h("i",{style:"width:"+Math.max(4, 100 - n/31*100)+"%"})),
    sectionHead("Debit orders", addBtn("Add",()=>editDebit(null))),
    debits.length ? [
      h("div",{class:"small"}, h("b",null,R(beforeSum)), " still comes off before payday · "+R(total)+" a month in total"),
      h("div",{class:"list"}, debits.map(({d, next}) => { const dn = diffDays(t, next); return h("div",{class:"item"},
        h("div",{class:"datebox"}, h("b",null,parse(next).getDate()), h("span",null,MON[parse(next).getMonth()])),
        h("div",{class:"grow"}, h("div",{class:"t"}, d.name), h("div",{class:"small muted"}, (dn === 0 ? "Today" : dn === 1 ? "Tomorrow" : "In "+dn+" days")+(d.cat ? " · "+d.cat : ""))),
        h("b",{style:"font-variant-numeric:tabular-nums"}, R(d.amount)),
        h("button",{class:"btn ghost small",type:"button",onclick:()=>editDebit(d)},"Edit")); }))
    ] : h("div",{class:"empty"},"Add your debit orders (medical aid, insurance, phone contract) so none of them catch you by surprise."));
}
function summaryCard(){
  const mk = curMonth(), m = moneyMonth(mk), prev = moneyMonth(shiftMonth(mk,-1));
  const cats = Object.entries(m.spent).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  const months = [-5,-4,-3,-2,-1,0].map(i => { const k = shiftMonth(mk,i); const x = moneyMonth(k); return {k, out:x.out, inc:x.income}; });
  const maxC = Math.max(1, ...cats.map(c=>c[1])), maxM = Math.max(1, ...months.map(x=>x.out));
  const diff = m.out - prev.out;
  const lines = [];
  if (m.out){ lines.push("You spent "+R(m.out)+" in "+monthName(mk).split(" ")[0]+"."); if (prev.out) lines.push(diff <= 0 ? R(-diff)+" less than the month before. Well done." : R(diff)+" more than the month before."); if (cats[0]) lines.push("Most went to "+cats[0][0].toLowerCase()+" ("+Math.round(cats[0][1]/m.out*100)+"%)."); if (m.income) lines.push(m.left >= 0 ? "You kept "+R(m.left)+" ("+Math.round(m.left/m.income*100)+"% of what came in)." : "You spent "+R(-m.left)+" more than came in."); }
  const short = k => ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(k.slice(5))-1];
  return h("div",{class:"card c-money"},
    sectionHead("Month summary", h("span",{class:"chip"}, monthName(mk))),
    m.out ? [
      h("div",{class:"small"}, lines.join(" ")),
      h("div",{class:"eyebrow"},"Where it went"),
      h("div",{class:"hbars"}, cats.map(([c,v]) => h("div",{class:"hbar",title:c+": "+R(v)}, h("span",{class:"hb-l"},c), h("span",{class:"hb-t"}, h("i",{style:"width:"+Math.max(2, v/maxC*100)+"%"})), h("span",{class:"hb-v"},R(v))))),
      h("div",{class:"eyebrow"},"Spending, last 6 months"),
      h("div",{class:"vbars"}, months.map(x => h("div",{class:"vbar"+(x.k===mk?" cur":""),title:monthName(x.k)+": "+R(x.out)+" spent"+(x.inc?" of "+R(x.inc):"")},
        h("span",{class:"vb-v"}, x.out ? (x.out >= 1000 ? "R"+(x.out/1000).toFixed(x.out>=10000?0:1)+"k" : R(x.out)) : ""), h("span",{class:"vb-t"}, h("i",{style:"height:"+(x.out ? Math.max(3, x.out/maxM*100) : 0)+"%"})), h("span",{class:"vb-l"}, short(x.k)))))
    ] : h("div",{class:"empty"},"Add spending as it happens and you'll see where the month went here."));
}
const _viewMoney = viewMoney;
viewMoney = function(){
  const out = _viewMoney(); if (!Array.isArray(out)) return out;
  out.splice(2, 0, paydayCard());
  out.splice(5, 0, summaryCard());
  return out;
};

/* ===== Car: keep the odometer up to date ===== */
function editKm(){
  const c = items.get("car") || {};
  openForm("Odometer", [{k:"km",l:"What does the odometer say now? (km)",t:"number",min:0,req:true,def:c.km}], null,
    async o => { await put("car", {...c, kind:c.kind||"car", km:o.km, kmDate:todayStr()}); toast("Odometer updated"); });
}
function kmCard(){
  const { c, svcKm } = carInfo(); if (!c.make && !c.km) return null;
  const left = svcKm && c.km ? svcKm - c.km : null, age = c.kmDate ? diffDays(c.kmDate, todayStr()) : null;
  return h("div",{class:"card c-car"},
    h("div",{class:"row between"},
      h("div",null, h("div",{class:"eyebrow"},"Odometer"), h("h3",{style:"margin:2px 0"}, c.km ? Number(c.km).toLocaleString("en-ZA").replace(/,/g," ")+" km" : "Not set"),
        h("div",{class:"muted small"}, c.kmDate ? "Updated "+(age === 0 ? "today" : rel(-age)) : "Update it every few weeks so I know when the service is due."),
        left != null ? h("div",{class:"small",style:"margin-top:4px"}, left < 0 ? h("span",{class:"chip bad"}, "Service overdue by "+Math.abs(left).toLocaleString("en-ZA").replace(/,/g," ")+" km") : left < 1500 ? h("span",{class:"chip warn"}, "Service in "+left+" km") : h("span",{class:"chip ok"}, left.toLocaleString("en-ZA").replace(/,/g," ")+" km to the next service")) : null),
      h("button",{class:"btn primary small",type:"button",onclick:editKm},"Update km")));
}
const _viewCar = viewCar;
viewCar = function(){ const out = _viewCar(); if (Array.isArray(out)) out.splice(1, 0, kmCard()); return out; };

/* ===== Birthdays and gift ideas ===== */
const bdName = title => String(title||"").replace(/['’]s birthday$/i,"").replace(/\s*birthday\s*/i," ").trim() || title;
function editGift(g, person){
  openForm(g ? "Edit gift idea" : "Gift idea"+(person ? " for "+person : ""), [
    {k:"person",l:"For",req:true,def:person||""},
    {k:"idea",l:"Idea",req:true,ph:"e.g. Bath bombs, a plant, a photo book"},
    {k:"price",l:"About how much? (R)",t:"number",min:0},
    {k:"where",l:"Where to get it",ph:"Shop or link"},
    {k:"bought",l:"Bought it",t:"check"}
  ], g, async o => { await put(g ? g.id : "gift-"+uid(), {...(g||{}), ...o, kind:"gift"}); },
  g ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(g.id);}},"Delete") : null);
}
function giftsCard(){
  const t = todayStr(), gifts = all("gift");
  const bds = timeline().filter(x => x.cat === "Birthday" && x.date >= t).sort((a,b)=>a.date.localeCompare(b.date));
  const seen = new Set(), people = [];
  for (const b of bds){ const n = bdName(b.title); if (seen.has(n.toLowerCase())) continue; seen.add(n.toLowerCase()); people.push({name:n, date:b.date}); }
  for (const g of gifts) if (!seen.has(String(g.person).toLowerCase())){ seen.add(String(g.person).toLowerCase()); people.push({name:g.person, date:null}); }
  const row = g => h("div",{class:"item"+(g.bought?" done":"")},
    h("input",{type:"checkbox",class:"check","aria-label":"Bought "+g.idea,checked:!!g.bought,onchange:e=>put(g.id,{...g,bought:e.target.checked})}),
    h("div",{class:"grow"}, h("div",{class:"t"}, g.idea), h("div",{class:"small muted"}, [g.price ? R(g.price) : null, g.where].filter(Boolean).join(" · "))),
    h("button",{class:"btn ghost small",type:"button",onclick:()=>editGift(g)},"Edit"));
  return h("div",{class:"card c-week"},
    sectionHead("Birthdays and gift ideas", addBtn("Idea",()=>editGift(null))),
    people.length ? h("div",{class:"gift-list"}, people.slice(0,10).map(p => { const mine = gifts.filter(g => String(g.person).toLowerCase() === p.name.toLowerCase()), n = p.date ? diffDays(t, p.date) : null;
      return h("div",{class:"gift-p"},
        h("div",{class:"row between"}, h("div",null, h("b",null,p.name), h("div",{class:"small muted"}, p.date ? (n === 0 ? "Birthday today!" : nice(p.date)+" · in "+n+" day"+(n===1?"":"s")) : "No birthday saved")),
          h("button",{class:"btn ghost small",type:"button",onclick:()=>editGift(null, p.name)},"+ Idea")),
        mine.length ? h("div",{class:"list"}, mine.map(row)) : (n != null && n <= 30 ? h("div",{class:"small muted"},"No gift idea yet.") : null)); }))
    : h("div",{class:"empty"},"Add birthdays in the calendar (type Birthday) and jot gift ideas here whenever you think of them."));
}
const _viewCalendar = viewCalendar;
viewCalendar = function(){ const out = _viewCalendar(); return Array.isArray(out) ? out.concat([giftsCard()]) : [out, giftsCard()]; };

/* ===== Google connection: Drive backup and direct Calendar reminders (optional) ===== */
const G = { token:null, exp:0, lastApi:0, loading:null };
const gId = () => { try { return localStorage.getItem("lp-gclient") || ""; } catch(e){ return ""; } };
const gOn = () => { try { return localStorage.getItem("lp-gon") === "1"; } catch(e){ return false; } };
function gLoad(){
  if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  if (!G.loading) G.loading = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = res; s.onerror = () => { G.loading = null; rej(new Error("load")); }; document.head.append(s); });
  return G.loading;
}
function gToken(){
  if (G.token && Date.now() < G.exp - 60000) return Promise.resolve(G.token);
  return gLoad().then(() => new Promise((res, rej) => {
    const tc = google.accounts.oauth2.initTokenClient({ client_id:gId(), scope:"https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/calendar.events",
      callback: r => { if (r && r.access_token){ G.token = r.access_token; G.exp = Date.now() + (Number(r.expires_in)||3600)*1000; try { localStorage.setItem("lp-gon","1"); } catch(e){} res(G.token); } else rej(new Error(r && r.error || "denied")); },
      error_callback: e => rej(new Error(e && e.type || "popup")) });
    tc.requestAccessToken({prompt: gOn() ? "" : "consent"});
  }));
}
async function gFetch(url, opts){
  const tok = await gToken();
  const r = await fetch(url, {...(opts||{}), headers:{...((opts||{}).headers||{}), Authorization:"Bearer "+tok}});
  if (r.status === 401){ G.token = null; throw new Error("expired"); }
  if (!r.ok) throw new Error("http "+r.status);
  return r;
}
const BK = "life-planner-backup.json";
async function driveFind(){ const r = await gFetch("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id,modifiedTime,size)&q="+encodeURIComponent("name='"+BK+"'")); const j = await r.json(); return (j.files||[])[0] || null; }
async function driveBackup(quiet){
  const obj = await LP_EXPORT(), f = await driveFind();
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(f ? {} : {name:BK, parents:["appDataFolder"]})], {type:"application/json"}));
  form.append("file", new Blob([JSON.stringify(obj)], {type:"application/json"}));
  await gFetch("https://www.googleapis.com/upload/drive/v3/files"+(f ? "/"+f.id : "")+"?uploadType=multipart", {method: f ? "PATCH" : "POST", body:form});
  try { localStorage.setItem("lp-gdrive", new Date().toISOString()); } catch(e){}
  if (!quiet){ toast("Backed up to your Google Drive"); render(); }
}
async function driveRestore(){
  const f = await driveFind(); if (!f){ toast("There's no backup in your Google Drive yet."); return; }
  const obj = await (await gFetch("https://www.googleapis.com/drive/v3/files/"+f.id+"?alt=media")).json();
  toastBtn("Replace everything on this phone with the Drive backup from "+niceY(f.modifiedTime.slice(0,10))+"?", "Restore", async () => { try { await LP_IMPORT(obj); toast("Restored from Google Drive"); } catch(e){ toast("Couldn't restore that backup."); } });
}
const lastDrive = () => { try { return localStorage.getItem("lp-gdrive"); } catch(e){ return null; } };
const gErr = e => toast(/popup|denied|access_denied/.test(String(e && e.message)) ? "Google sign-in was closed or blocked. Try again and allow the pop-up." : /load/.test(String(e && e.message)) ? "Couldn't reach Google. Check your internet." : "Google didn't accept that. Check the setup steps.");
// Calendar: add events directly when connected, otherwise open Google Calendar to save by hand.
const _addToGoogle = addToGoogle;
addToGoogle = async function(ev){
  if (!gOn() || !gId()) return _addToGoogle(ev);
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Johannesburg";
    const t = ev.time || "09:00", [hh, mm] = t.split(":").map(Number), endM = hh*60 + mm + 30;
    const end = endM >= 1440 ? addDays(ev.date,1)+"T"+pad(Math.floor(endM/60)%24)+":"+pad(endM%60)+":00" : ev.date+"T"+pad(Math.floor(endM/60))+":"+pad(endM%60)+":00";
    const body = { summary:ev.title, description:(ev.notes ? ev.notes+"\n\n" : "")+"Added by Life Planner.",
      start:{dateTime:ev.date+"T"+t+":00", timeZone:tz}, end:{dateTime:end, timeZone:tz},
      reminders:{useDefault:false, overrides:(ev.reminders || [1440, 60]).slice(0,5).map(m => ({method:"popup", minutes:Math.min(40320, m)}))} };
    if (ev.rrule) body.recurrence = [ev.rrule]; else if (ev.yearly) body.recurrence = ["RRULE:FREQ=YEARLY"];
    await gFetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body)});
    G.lastApi = Date.now();
    toast("Added to your Google Calendar with reminders");
    return { ok:true };
  } catch(e){ return _addToGoogle(ev); }
};
const _toast = toast;
toast = function(msg, undo){
  if (typeof msg === "string" && /^(Google Calendar opened|Morning alarm opened)/.test(msg) && Date.now() - G.lastApi < 5000) return;
  return _toast(msg, undo);
};
function googleCard(){
  const id = gId(), on = gOn() && id, ld = lastDrive();
  const inp = h("input",{type:"text",placeholder:"…apps.googleusercontent.com",value:id,autocomplete:"off",spellcheck:"false"});
  const steps = h("details",{class:"small",open:!id}, h("summary",null,"How to set it up (about 10 minutes, free)"),
    h("ol",null,
      h("li",null,"On a computer, open ", h("a",{href:"https://console.cloud.google.com/",target:"_blank",rel:"noopener"},"console.cloud.google.com"), " and sign in with your Gmail. Create a project called Life Planner."),
      h("li",null,"Search for “Google Drive API” and tap Enable. Do the same for “Google Calendar API”."),
      h("li",null,"Open Google Auth Platform (OAuth consent screen). Choose External, name it Life Planner and add your email. Under Audience, add your own Gmail as a test user."),
      h("li",null,"Under Clients, create a client of type Web application. Under Authorised JavaScript origins, add: ", h("code",null, location.origin)),
      h("li",null,"Copy the Client ID and paste it below. When Google warns that the app isn't verified, that's expected for your own app. Tap Continue.")));
  return h("div",{class:"card c-documents"},
    sectionHead("Google Drive and Calendar", on ? h("span",{class:"chip ok"},"Connected") : null),
    h("div",{class:"small"},"Connect your Google account so the app can save a backup to your Google Drive with one tap, and put reminders straight into Google Calendar with no extra Save step. The backup goes to a hidden app folder in your Drive that only this app can see."),
    steps,
    h("label",{class:"field"}, h("span",null,"Google Client ID"), inp),
    h("div",{class:"row"},
      h("button",{class:"btn primary",type:"button",onclick:()=>{ const v = inp.value.trim(); if (!/\.apps\.googleusercontent\.com$/.test(v)){ toast("That doesn't look like a Client ID. It ends in .apps.googleusercontent.com"); return; }
        try { localStorage.setItem("lp-gclient", v); } catch(e){}
        gToken().then(() => { toast("Connected to Google"); render(); }).catch(gErr); }}, on ? "Reconnect" : "Connect"),
      on ? h("button",{class:"btn ghost",type:"button",onclick:()=>{ try { localStorage.removeItem("lp-gon"); } catch(e){} G.token = null; toast("Disconnected. Reminders open Google Calendar again."); render(); }},"Disconnect") : null),
    on ? [
      h("div",{class:"row"},
        h("button",{class:"btn",type:"button",onclick:()=>driveBackup().catch(gErr)},"Back up to Drive now"),
        h("button",{class:"btn ghost",type:"button",onclick:()=>driveRestore().catch(gErr)},"Restore from Drive")),
      h("div",{class:"muted small"}, ld ? "Last Drive backup: "+niceY(ld.slice(0,10))+" at "+ld.slice(11,16)+" UTC. The app also backs up by itself once a day while you use it." : "No Drive backup yet.")
    ] : null);
}
const _viewBackup = viewBackup;
viewBackup = function(){ const out = _viewBackup(); return [googleCard()].concat(out); };
// Quiet daily Drive backup whenever we already hold a Google token (no pop-ups).
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "hidden" || !gOn() || !G.token || Date.now() > G.exp - 60000) return;
  const ld = lastDrive(); if (ld && Date.now() - Date.parse(ld) < 20*3600*1000) return;
  driveBackup(true).catch(()=>{});
});
if (gOn() && gId()) gLoad().catch(()=>{});

/* ===== Today: things that need attention ===== */
function attentionCard(){
  const t = todayStr(), rows = [];
  for (const m of all("med")){ const p = pillInfo(m); if (p && p.low) rows.push(["medical", m.name+": "+p.left+" pills left", "About "+p.days+" day"+(p.days===1?"":"s")+". Time to reorder.", "#medical"]); }
  const pd = nextPayday(t), pn = diffDays(t, pd);
  if (pn === 0) rows.push(["money", "It's payday", "A good moment to move something into savings first.", "#money"]);
  for (const d of all("debit")){ const n = diffDays(t, nextDebit(d, t)); if (n <= 2) rows.push(["money", d.name+" "+R(d.amount), n === 0 ? "Debit order goes off today" : n === 1 ? "Debit order goes off tomorrow" : "Debit order in 2 days", "#money"]); }
  const { c, svcKm } = carInfo(), kl = svcKm && c.km ? svcKm - c.km : null;
  if (kl != null && kl < 1500) rows.push(["car", kl < 0 ? "Car service overdue" : "Car service in "+kl+" km", "Book it in.", "#car"]);
  if (c.km && (!c.kmDate || diffDays(c.kmDate, t) > 45)) rows.push(["car", "Update the car's km", "So I can tell when the service is due.", "#car"]);
  for (const b of timeline().filter(x => x.cat === "Birthday" && x.date >= t && diffDays(t, x.date) <= 10)){ const nm = bdName(b.title), has = all("gift").some(g => String(g.person).toLowerCase() === nm.toLowerCase()); const n = diffDays(t, b.date); rows.push(["week", nm+"'s birthday "+(n === 0 ? "is today" : "in "+n+" day"+(n===1?"":"s")), has ? "You have gift ideas saved." : "No gift idea yet.", "#calendar"]); }
  if (gOn() && gId()){ const ld = lastDrive(); if (!ld || Date.now() - Date.parse(ld) > 3*86400000) rows.push(["documents", "Back up to Google Drive", ld ? "Last backup "+niceY(ld.slice(0,10)) : "No Drive backup yet", null, () => driveBackup().catch(gErr)]); }
  if (!rows.length) return null;
  return h("div",{class:"card attn"},
    h("h2",null,"Needs attention"),
    h("div",{class:"list"}, rows.map(([sec, title, sub, href, fn]) => h(fn ? "button" : "a", {class:"item attn-row c-"+sec, href: fn ? null : href, type: fn ? "button" : null, onclick: fn || null},
      icon(sec === "week" ? "week" : sec, "orb small"), h("div",{class:"grow"}, h("div",{class:"t"},title), h("div",{class:"small muted"},sub)), h("span",{class:"attn-go","aria-hidden":"true"},"›")))));
}
const _viewToday = viewToday;
viewToday = function(){ const out = _viewToday(); if (Array.isArray(out)){ const a = attentionCard(); if (a) out.splice(1, 0, a); } return out; };

Object.assign(VIEWS, { today:viewToday, daughter:viewDaughter, money:viewMoney, car:viewCar, calendar:viewCalendar, backup:viewBackup });

/* ===== Put the app on the home screen ===== */
let installEvt = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (current() === "today") render(); });
addEventListener("appinstalled", () => { installEvt = null; try { localStorage.setItem("lp-installed","1"); } catch(e){} render(); });
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function installCard(){
  if (isStandalone()) return null;
  try { if (localStorage.getItem("lp-install-hide") === "1") return null; } catch(e){}
  const inApp = /; wv\)|Claude|FBAN|FBAV|Instagram/i.test(navigator.userAgent);
  const hide = () => { try { localStorage.setItem("lp-install-hide","1"); } catch(e){} render(); };
  return h("div",{class:"card c-today install"},
    h("div",{class:"row",style:"gap:12px;flex-wrap:nowrap;align-items:center"}, h("img",{src:"icons/icon-192.png",alt:"",width:48,height:48,style:"border-radius:12px;flex:none"}),
      h("div",{class:"grow"}, h("h2",{style:"margin:0"},"Put Life Planner on your home screen"),
        h("div",{class:"muted small"}, installEvt ? "It gets its own icon and opens like a normal app, with no browser bars." : inApp ? "You're viewing this inside another app. Open the link in Chrome, then tap Install there." : "In Chrome, tap the ⋮ menu at the top right, then “Add to home screen” or “Install app”."))),
    h("div",{class:"row"},
      installEvt ? h("button",{class:"btn primary",type:"button",onclick:async()=>{ installEvt.prompt(); const r = await installEvt.userChoice.catch(()=>null); installEvt = null; if (r && r.outcome === "accepted") toast("Installed. Look for the Life Planner icon."); render(); }},"Install") : null,
      inApp ? h("button",{class:"btn",type:"button",onclick:()=>{ navigator.clipboard && navigator.clipboard.writeText(location.origin+location.pathname).then(()=>toast("Link copied. Paste it into Chrome.")).catch(()=>{}); }},"Copy link") : null,
      h("button",{class:"btn ghost small",type:"button",onclick:hide},"Not now")));
}
const _viewToday2 = viewToday;
viewToday = function(){ const out = _viewToday2(); if (Array.isArray(out)){ const c = installCard(); if (c) out.splice(1, 0, c); } return out; };
VIEWS.today = viewToday;

/* ===== Seizure history (replaces the seizure card and report) ===== */
function seizureList(){
  const own = all("seizure").map(s => ({...s, src:"log"}));
  const fromCheckin = all("health").filter(x => x.seizure && !own.some(s => s.date === x.date)).map(x => ({id:x.id, date:x.date, notes:x.notes, src:"checkin", hx:x}));
  return own.concat(fromCheckin).sort((a,b)=>(b.date+(b.time||"")).localeCompare(a.date+(a.time||"")));
}
function logSeizure(s){
  const now = new Date();
  openForm(s ? "Edit seizure" : "Log a seizure", [
    {k:"date",l:"Date",t:"date",req:true,def:todayStr()},
    {k:"time",l:"Time (roughly)",t:"time",def:pad(now.getHours())+":"+pad(now.getMinutes())},
    {k:"length",l:"How long?",t:"select",opts:["Not sure","Under 1 minute","1 to 2 minutes","2 to 5 minutes","Over 5 minutes"]},
    {k:"notes",l:"Anything to remember",t:"textarea",ph:"Optional: where you were, how you felt after, poor sleep, missed dose…"}
  ], s, async o => { await put(s ? s.id : "seizure-"+uid(), {...(s||{}), ...o, kind:"seizure"}); toast(s ? "Saved" : "Logged. Take it easy."); },
  s ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(s.id);}},"Delete") : null);
}
function viewSeizures(){
  const list = seizureList(), t = todayStr();
  const inDays = n => list.filter(s => s.date >= addDays(t, -n)).length;
  const last = list[0], since = last ? diffDays(last.date, t) : null;
  const byMonth = new Map(); for (const s of list){ const k = s.date.slice(0,7); if (!byMonth.has(k)) byMonth.set(k, []); byMonth.get(k).push(s); }
  return [
    h("div",{class:"card c-medical"},
      h("div",{style:"display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px"},
        h("div",{class:"stat"}, h("b",null, last ? (since === 0 ? "Today" : since) : "–"), h("span",{class:"muted small"}, last ? (since === 0 ? "last seizure" : "days since last") : "none logged")),
        h("div",{class:"stat"}, h("b",null, inDays(30)), h("span",{class:"muted small"},"last 30 days")),
        h("div",{class:"stat"}, h("b",null, inDays(365)), h("span",{class:"muted small"},"last 12 months"))),
      h("button",{class:"btn primary",type:"button",style:"width:100%;justify-content:center",onclick:()=>logSeizure(null)},"Log a seizure")),
    list.length ? [...byMonth].map(([k, xs]) => h("div",{class:"card c-medical"},
      h("div",{class:"eyebrow"}, monthName(k)+" · "+xs.length),
      h("div",{class:"list"}, xs.map(s => h("div",{class:"item"},
        h("div",{class:"datebox"}, h("b",null,parse(s.date).getDate()), h("span",null,MON[parse(s.date).getMonth()])),
        h("div",{class:"grow"}, h("div",{class:"t"}, [s.time, s.length && s.length !== "Not sure" ? s.length : null].filter(Boolean).join(" · ") || "Seizure"),
          s.notes ? h("div",{class:"small",style:"margin-top:2px"}, s.notes) : null,
          s.src === "checkin" ? h("div",{class:"small muted"},"From your daily check-in") : null),
        h("button",{class:"btn ghost small",type:"button",onclick:()=> s.src === "checkin" ? logHealth(s.hx) : logSeizure(s)},"Edit"))))))
    : h("div",{class:"card"}, h("div",{class:"empty"},"Nothing logged. When one happens, tap Log a seizure. Just the date is enough.")),
    list.length ? h("div",{class:"muted small",style:"text-align:center"},"Show this page to your neurologist at your next visit.") : null
  ];
}
VIEWS.seizures = viewSeizures; VIEWS.emergency = viewSeizures; VIEWS.report = viewSeizures;
TITLES.seizures = "Seizure history"; TITLES.emergency = "Seizure history"; TITLES.report = "Seizure history";
UNDER_MED.push("seizures"); SEC.seizures = "medical"; SEC.emergency = "medical"; SEC.report = "medical";
for (let i = MORE.length - 1; i >= 0; i--) if (MORE[i].v === "emergency") MORE.splice(i, 1);
patternsCard = function(){
  const list = seizureList(), last = list[0];
  return h("a",{href:"#seizures",class:"card hub c-medical"},
    h("div",{class:"row between"}, h("h2",null,"Seizure history"), h("span",{class:"chip"}, list.length ? list.length+" logged" : "Open")),
    h("div",{class:"muted small"}, last ? "Last one "+niceY(last.date)+" ("+rel(-diffDays(last.date, todayStr()))+")." : "Log seizures here when they happen."));
};
const stripEmergency = out => { (Array.isArray(out) ? out.flat(Infinity) : [out]).forEach(n => { if (n instanceof Element){ if (n.matches('a[href="#emergency"]')) n.remove(); else n.querySelectorAll('a[href="#emergency"]').forEach(a => a.remove()); } }); return Array.isArray(out) ? out.flat(Infinity).filter(n => !(n instanceof Element && n.matches('a[href="#emergency"]'))) : out; };
const _viewMedical = viewMedical;
viewMedical = function(){ return stripEmergency(_viewMedical()); };
const _viewToday3 = viewToday;
viewToday = function(){ return stripEmergency(_viewToday3()); };
Object.assign(VIEWS, { medical:viewMedical, today:viewToday });

/* ===== Quick add: one + button on every page ===== */
function quickAdd(){
  const opts = [["Task","tasks",()=>editTask(null)],["Spending","money",()=>editTxn(null)],["Appointment or date","calendar",()=>editEvent(null)],["How I feel today","medical",()=>logHealth()],["Seizure","medical",()=>logSeizure(null)],["Gift idea","week",()=>editGift(null)]];
  const f = $("#dlg-form"); f.replaceChildren(h("h2",null,"Add something"),
    h("div",{class:"qa-grid"}, opts.map(([l, sec, fn]) => h("button",{type:"button",class:"qa c-"+sec,onclick:()=>{ $("#dlg").close(); setTimeout(fn, 50); }}, icon(sec,"orb small"), h("span",null,l)))),
    h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{class:"btn",type:"button",onclick:()=>$("#dlg").close()},"Close")));
  f.onsubmit = e => e.preventDefault();
  $("#dlg").showModal();
}
document.body.append(h("button",{type:"button",class:"fab","aria-label":"Add something",onclick:quickAdd}, "+"));

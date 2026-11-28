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
viewCalendar = function(){ return _viewCalendar(); };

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
  for (const b of timeline().filter(x => x.cat === "Birthday" && x.date >= t && diffDays(t, x.date) <= 10)){ const nm = bdName(b.title), n = diffDays(t, b.date); rows.push(["week", nm+"'s birthday "+(n === 0 ? "is today" : "in "+n+" day"+(n===1?"":"s")), n === 0 ? "Send some love today." : "Time to sort out a card or gift.", "#calendar"]); }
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
  const opts = [["Task","tasks",()=>editTask(null)],["Spending","money",()=>editTxn(null)],["Appointment or date","calendar",()=>editEvent(null)],["How I feel today","medical",()=>logHealth()],["Seizure","medical",()=>logSeizure(null)]];
  const f = $("#dlg-form"); f.replaceChildren(h("h2",null,"Add something"),
    h("div",{class:"qa-grid"}, opts.map(([l, sec, fn]) => h("button",{type:"button",class:"qa c-"+sec,onclick:()=>{ $("#dlg").close(); setTimeout(fn, 50); }}, icon(sec,"orb small"), h("span",null,l)))),
    h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{class:"btn",type:"button",onclick:()=>$("#dlg").close()},"Close")));
  f.onsubmit = e => e.preventDefault();
  $("#dlg").showModal();
}
document.body.append(h("button",{type:"button",class:"fab","aria-label":"Add something",onclick:quickAdd}, "+"));

/* ===== Preferences (pins, home tiles) ===== */
const prefs = () => items.get("prefs") || {};
const setPrefs = p => put("prefs", {...prefs(), ...p, kind:"prefs"});
const SVG = (d, extra) => '<svg viewBox="0 0 24 24" width="20" height="20" fill="'+(extra||"none")+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const I_SEARCH = '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', I_STAR = '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>', I_MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>';

/* ===== Search (9) ===== */
const KIND_PAGE = {task:"tasks", event:"calendar", txn:"money", debit:"money", goal:"money", record:"medical", med:"medical", health:"medical", seizure:"seizures", school:"daughter", growth:"daughter", memory:"daughter", kidrecipe:"daughter", recipe:"cooking", doc:"documents", carlog:"car", petlog:"zubi", };
const KIND_LABEL = {task:"Task", event:"Calendar", txn:"Money", debit:"Debit order", goal:"Savings goal", record:"Medical record", med:"Medicine", health:"Check-in", seizure:"Seizure", school:"School", growth:"Growth", memory:"Photo diary", kidrecipe:"Lienke recipe", recipe:"My recipe", doc:"Document", carlog:"Car", petlog:"Zubi", gift:"Gift idea", page:"Page", built:"Recipe"};
const KIND_EDIT = () => ({task:editTask, event:editEvent, txn:editTxn, debit:editDebit, record:editRecord, seizure:logSeizure, gift:editGift, memory:editMemory, growth:editGrowth, recipe:editRecipe, school:editSchool, doc:editDoc, carlog:editCarLog, petlog:editPetLog, health:logHealth, med:editMed});
const TEXT_KEYS = ["title","name","idea","person","note","notes","text","where","type","cat","ingredients","steps","dose","pharmacy","meal"];
function searchIndex(){
  const out = [];
  for (const x of items.values()){ const page = KIND_PAGE[x.kind]; if (!page) continue;
    const txt = TEXT_KEYS.map(k => Array.isArray(x[k]) ? x[k].join(" ") : x[k]).filter(v => typeof v === "string" || typeof v === "number").join(" · ");
    const title = x.title || x.name || x.idea || x.note || (x.kind === "seizure" ? "Seizure" : x.kind === "growth" ? [x.weight && x.weight+" kg", x.height && x.height+" cm"].filter(Boolean).join(" · ") : KIND_LABEL[x.kind]);
    out.push({kind:x.kind, title:String(title), sub:[x.date ? niceY(x.date) : null, x.amount ? R(x.amount) : null, x.person && x.kind === "gift" ? "for "+x.person : null].filter(Boolean).join(" · "), txt:(txt+" "+(x.date||"")).toLowerCase(), page, item:x}); }
  for (const r of RECIPES) out.push({kind:"built", title:r.name, sub:"Food for "+(profile().childName||"Lienke")+" · "+r.meal, txt:(r.name+" "+r.meal+" "+(r.ing||[]).join(" ")).toLowerCase(), page:"daughter"});
  for (const r of COOK) out.push({kind:"built", title:r.name, sub:"Easy recipe for you", txt:(r.name+" "+(r.ing||[]).join(" ")).toLowerCase(), page:"cooking"});
  const pages = {today:"Today", medical:"Medical", seizures:"Seizure history", calendar:"Calendar", tasks:"Tasks", more:"More"}; for (const m of MORE) pages[m.v] = m.name;
  for (const [v, n] of Object.entries(pages)) if (VIEWS[v]) out.push({kind:"page", title:n, sub:"Open page", txt:n.toLowerCase(), page:v});
  return out;
}
function openSearch(){
  const idx = searchIndex();
  const inp = h("input",{type:"search",placeholder:"Search everything…",autocomplete:"off","aria-label":"Search",class:"search-in"});
  const res = h("div",{class:"list search-res"});
  const go = r => { $("#dlg").close(); location.hash = "#"+r.page; const ed = r.item && KIND_EDIT()[r.kind]; if (ed) setTimeout(() => ed(r.item), 120); };
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    if (!q){ res.replaceChildren(h("div",{class:"muted small"},"Try a name, a medicine, a shop or a recipe.")); return; }
    const words = q.split(/\s+/), hits = idx.filter(r => words.every(w => r.txt.includes(w) || r.title.toLowerCase().includes(w)))
      .sort((a,b) => (b.title.toLowerCase().startsWith(q) - a.title.toLowerCase().startsWith(q)) || (b.kind === "page") - (a.kind === "page")).slice(0, 40);
    res.replaceChildren(...(hits.length ? hits.map(r => h("button",{type:"button",class:"item search-hit c-"+(SEC[r.page]||"today"),onclick:()=>go(r)},
      icon(SEC[r.page]||"today","orb small"), h("div",{class:"grow"}, h("div",{class:"t"}, r.title), h("div",{class:"small muted"}, [KIND_LABEL[r.kind], r.sub].filter(Boolean).join(" · "))))) : [h("div",{class:"empty"},"Nothing found for “"+inp.value.trim()+"”.")]));
  };
  inp.addEventListener("input", draw);
  const f = $("#dlg-form"); f.replaceChildren(h("h2",null,"Search"), inp, res, h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{class:"btn",type:"button",onclick:()=>$("#dlg").close()},"Close")));
  f.onsubmit = e => { e.preventDefault(); const first = res.querySelector(".search-hit"); if (first) first.click(); };
  draw(); $("#dlg").showModal(); setTimeout(() => inp.focus(), 50);
}

/* ===== Pins (10) ===== */
const PIN_OK = v => !["today","search"].includes(v);
function togglePin(v){ const p = prefs().pins || []; setPrefs({pins: p.includes(v) ? p.filter(x => x !== v) : p.concat([v])}); toast(p.includes(v) ? "Removed from your shortcuts" : "Pinned to your shortcuts on Today"); }
function pinsRow(){
  const p = (prefs().pins || []).filter(v => VIEWS[v]); if (!p.length) return null;
  return h("div",{class:"pins"}, p.map(v => h("a",{href:"#"+v,class:"pin c-"+(SEC[v]||"today")}, icon(SEC[v]||"today","orb small"), h("span",null, v === "daughter" ? (profile().childName||"Lienke") : v === "zubi" ? ((items.get("pet")||{}).name||"Zubi") : (TITLES[v]||v)))));
}

/* ===== Home tiles (11) ===== */
function arrangeTiles(out){
  const grid = out.find(n => n instanceof Element && n.classList.contains("tiles")); if (!grid) return;
  const pf = prefs().tiles || {}, order = pf.order || [], hidden = pf.hidden || [];
  const kids = [...grid.children];
  kids.sort((a,b) => { const ia = order.indexOf(a.getAttribute("href")), ib = order.indexOf(b.getAttribute("href")); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  kids.forEach(k => { k.hidden = hidden.includes(k.getAttribute("href")); grid.append(k); });
  out.splice(out.indexOf(grid)+1, 0, h("div",{class:"tiles-edit"}, h("button",{type:"button",class:"btn ghost small",onclick:editTiles},"Choose tiles")));
}
function editTiles(){
  const pf = prefs().tiles || {};
  let src = [...document.querySelectorAll(".tiles > .tile")];
  if (!src.length){ const tmp = h("div",null, VIEWS.today()); src = [...tmp.querySelectorAll(".tiles > .tile")]; }
  let rows = src.map(t => ({href:t.getAttribute("href"), label:t.querySelector(".tile-l").textContent, on:!(pf.hidden||[]).includes(t.getAttribute("href"))}));
  const f = $("#dlg-form"), list = h("div",{class:"list"});
  const draw = () => list.replaceChildren(...rows.map((r, i) => h("div",{class:"item"},
    h("input",{type:"checkbox",class:"check","aria-label":"Show "+r.label,checked:r.on,onchange:e=>{ r.on = e.target.checked; }}),
    h("div",{class:"grow t"}, r.label),
    h("button",{type:"button",class:"btn ghost small","aria-label":"Move "+r.label+" up",disabled:i===0,onclick:()=>{ [rows[i-1], rows[i]] = [rows[i], rows[i-1]]; draw(); }},"↑"),
    h("button",{type:"button",class:"btn ghost small","aria-label":"Move "+r.label+" down",disabled:i===rows.length-1,onclick:()=>{ [rows[i+1], rows[i]] = [rows[i], rows[i+1]]; draw(); }},"↓"))));
  draw();
  f.replaceChildren(h("h2",null,"Choose your tiles"), h("div",{class:"muted small"},"Tick the ones you want on Today and use the arrows to change the order."), list,
    h("div",{class:"row",style:"justify-content:flex-end;margin-top:6px"}, h("button",{class:"btn",type:"button",onclick:()=>$("#dlg").close()},"Cancel"), h("button",{class:"btn primary",type:"submit"},"Save")));
  f.onsubmit = async e => { e.preventDefault(); await setPrefs({tiles:{order:rows.map(r=>r.href), hidden:rows.filter(r=>!r.on).map(r=>r.href)}}); $("#dlg").close(); };
  $("#dlg").showModal();
}
const _viewToday4 = viewToday;
viewToday = function(){ const out = _viewToday4(); if (Array.isArray(out)){ arrangeTiles(out); const pr = pinsRow(); if (pr){ const i = out.findIndex(n => n instanceof Element && n.classList.contains("tiles")); out.splice(i < 0 ? 1 : i, 0, pr); } } return out; };
VIEWS.today = viewToday;

/* Header buttons: search on every page, pin on every page except Today */
const _render = render;
render = function(){
  _render();
  const v = current(), ha = $("#hdr-action"), pinned = (prefs().pins || []).includes(v);
  ha.prepend(...[
    PIN_OK(v) ? h("button",{type:"button",class:"btn ghost icon-btn"+(pinned?" on":""),"aria-label":pinned ? "Unpin this page" : "Pin this page to Today","aria-pressed":String(pinned),title:pinned ? "Unpin" : "Pin to Today",onclick:()=>togglePin(v),html:SVG(I_STAR, pinned ? "currentColor" : "none")}) : null,
    h("button",{type:"button",class:"btn ghost icon-btn","aria-label":"Search",title:"Search",onclick:openSearch,html:SVG(I_SEARCH)})].filter(Boolean));
};

/* ===== Voice notes (4) ===== */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const WD = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"], MN = ["january","february","march","april","may","june","july","august","september","october","november","december"];
function parseWhen(low){
  const t = todayStr();
  if (/\b(today|tonight|this evening)\b/.test(low)) return t;
  if (/\bday after tomorrow\b/.test(low)) return addDays(t,2);
  if (/\btomorrow\b/.test(low)) return addDays(t,1);
  if (/\bnext week\b/.test(low)) return addDays(t,7);
  const wd = low.match(/\b(?:on |next |this )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
  if (wd){ const target = WD.indexOf(wd[1]), now = parse(t).getDay(); let d = (target - now + 7) % 7; if (d === 0) d = 7; return addDays(t, d); }
  const dm = low.match(/\b(\d{1,2})(?:st|nd|rd|th)?(?: of)? (january|february|march|april|may|june|july|august|september|october|november|december)\b/) || low.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december) (\d{1,2})(?:st|nd|rd|th)?\b/);
  if (dm){ const day = Number(/\d/.test(dm[1]) ? dm[1] : dm[2]), mon = MN.indexOf(/\d/.test(dm[1]) ? dm[2] : dm[1]); const y = parse(t).getFullYear(); let d = ymd(new Date(y, mon, day)); if (d < t) d = ymd(new Date(y+1, mon, day)); return d; }
  const th = low.match(/\bon the (\d{1,2})(?:st|nd|rd|th)?\b/);
  if (th){ const day = Number(th[1]), n = parse(t); let d = ymd(new Date(n.getFullYear(), n.getMonth(), day)); if (d < t) d = ymd(new Date(n.getFullYear(), n.getMonth()+1, day)); return d; }
  return null;
}
function parseTime(low){
  const m = low.match(/\bat (\d{1,2})(?:[:h ](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|o'?clock|in the morning|in the afternoon|in the evening)?/);
  if (!m) return null; let hh = Number(m[1]); const mm = Number(m[2]||0), ap = m[3]||"";
  if (/p|afternoon|evening/.test(ap) && hh < 12) hh += 12; if (!ap && hh >= 1 && hh <= 6) hh += 12;
  return hh < 24 ? pad(hh)+":"+pad(mm) : null;
}
function guessCat(low){
  const map = [["Groceries",/grocer|checkers|pick ?n ?pay|woolworths|spar|shoprite|food|bread|milk/],["Transport and petrol",/petrol|fuel|uber|bolt|taxi|parking/],["Medical",/pharmac|clicks|dis-?chem|doctor|medicine|meds|epitec|script/],["Lienke",/lienke|napp|creche|crèche|school|formula/],["Zubi",/zubi|dog|vet|vetmedin/],["Airtime and data",/airtime|data/],["Electricity and water",/electric|water|prepaid|municipal/],["Eating out and treats",/takeaway|take-away|coffee|kfc|mcdonald|restaurant|pizza|nando|treat/],["Insurance",/insurance/]];
  for (const [c, re] of map) if (re.test(low)) return c; return "Other";
}
const stripWhen = s => s.replace(/\b(day after tomorrow|today|tonight|tomorrow|next week|(on |next |this )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)|on the \d{1,2}(st|nd|rd|th)?|(on )?\d{1,2}(st|nd|rd|th)?( of)? (january|february|march|april|may|june|july|august|september|october|november|december)|(on )?(january|february|march|april|may|june|july|august|september|october|november|december) \d{1,2}(st|nd|rd|th)?)\b/gi, "").replace(/\bat \d{1,2}([:h ]\d{2})?\s*(am|pm|a\.m\.|p\.m\.|o'?clock|in the (morning|afternoon|evening))?/gi, "").replace(/\s{2,}/g, " ").replace(/\s+([.,!?])/g, "$1").trim();
const tidy = s => { s = stripWhen(s); s = s.replace(/^(please\s+)?(remind me (to|that|about)|add (a )?(task|reminder|note)( to)?|i need to|i must|i have to|don'?t forget to|note:?)\s+/i, "").trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
async function voiceAdd(txt){
  const low = txt.toLowerCase(), when = parseWhen(low), id0 = uid();
  let id, doc, label;
  const amt = low.match(/\br\s?(\d[\d\s]*(?:[.,]\d{1,2})?)\b|\b(\d[\d\s]*(?:[.,]\d{1,2})?)\s*rand\b/);
  if (amt && /\b(spent|spend|paid|pay|bought|cost)\b/.test(low)){
    const amount = Number(String(amt[1]||amt[2]).replace(/\s/g,"").replace(",","."));
    id = "txn-"+id0; doc = {kind:"txn", type:"out", amount, cat:guessCat(low), date:when && when <= todayStr() ? when : todayStr(), note:tidy(txt.replace(/\b(i )?(spent|paid|bought)\b/i,"").replace(new RegExp(amt[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),"").replace(/^\s*(at|on|for)\s+/i,"").replace(/\s+on\s*$/,"").replace(/\s{2,}/g," ").trim()) || guessCat(low)};
    label = "Spending "+R(amount)+" ("+doc.cat+")";
  } else if (/\bseizure\b/.test(low)){
    id = "seizure-"+id0; doc = {kind:"seizure", date:when && when <= todayStr() ? when : todayStr(), time:parseTime(low) || "", notes:txt}; label = "Seizure on "+nice(doc.date);
  } else if (when && !/^(please\s+)?(remind me to\s+)?(call|phone|email|buy|pay|book|send|pick up|get)\b/.test(low) && /\b(appointment|doctor|dentist|clinic|neurologist|vet|meeting|birthday|check-?up|hair|nails)\b/.test(low)){
    id = "ev-"+id0; doc = {kind:"event", title:tidy(txt), cat:/birthday/.test(low) ? "Birthday" : "Appointment", date:when, time:parseTime(low) || "", yearly:/birthday/.test(low)}; label = doc.cat+" on "+nice(when);
  } else {
    id = "task-"+id0; doc = {kind:"task", title:tidy(txt), cat:/\b(zubi|dog|vet|cat|pet)\b/.test(low) ? "Animals" : "General", due:when || "", done:false}; label = "Task"+(when ? " for "+nice(when) : "");
  }
  if (await put(id, doc)) toast("Added: "+label+". “"+txt+"”", async () => { await col.doc(id).delete(); toast("Removed"); });
}
function startVoice(){
  if (!SR){ toast("Voice isn't available in this browser. Open the app in Chrome."); return; }
  const rec = new SR(); rec.lang = "en-ZA"; rec.interimResults = true; rec.maxAlternatives = 1;
  const heard = h("div",{class:"voice-heard"},"Listening…");
  const f = $("#dlg-form"); let finalTxt = "";
  f.replaceChildren(h("h2",null,"Say it"), h("div",{class:"voice-orb",html:SVG(I_MIC)}), heard,
    h("div",{class:"muted small"},"For example: “Remind me to buy nappies tomorrow”, “Spent R250 at Checkers” or “Dentist on Friday at 3”."),
    h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{class:"btn",type:"button",onclick:()=>{ try { rec.abort(); } catch(e){} $("#dlg").close(); }},"Cancel")));
  f.onsubmit = e => e.preventDefault();
  rec.onresult = e => { let s = ""; for (const r of e.results) s += r[0].transcript; heard.textContent = s; if (e.results[e.results.length-1].isFinal) finalTxt = s; };
  rec.onerror = e => { heard.textContent = e.error === "not-allowed" ? "Allow the microphone for this app, then try again." : e.error === "no-speech" ? "I didn't hear anything. Try again." : "Voice didn't work. Try again."; };
  rec.onend = () => { if (finalTxt.trim()){ $("#dlg").close(); voiceAdd(finalTxt.trim()); } };
  $("#dlg").showModal();
  try { rec.start(); } catch(e){ heard.textContent = "Voice didn't start. Try again."; }
}
/* Quick-add sheet gets Search and Speak at the top; holding the + button starts voice. */
const _quickAdd = quickAdd;
quickAdd = function(){
  _quickAdd();
  const g = $("#dlg-form .qa-grid");
  if (g) g.before(h("div",{class:"row",style:"gap:8px;margin-bottom:4px"},
    h("button",{type:"button",class:"btn primary",style:"flex:1;justify-content:center",onclick:()=>{ $("#dlg").close(); setTimeout(startVoice, 60); },html:SVG(I_MIC)+"<span>Say it</span>"}),
    h("button",{type:"button",class:"btn",style:"flex:1;justify-content:center",onclick:()=>{ $("#dlg").close(); setTimeout(openSearch, 60); },html:SVG(I_SEARCH)+"<span>Search</span>"})));
};
{ const fab = document.querySelector(".fab"); if (fab){ let tm = null, long = false;
  fab.onclick = null; fab.replaceWith(fab.cloneNode(true)); const f2 = document.querySelector(".fab");
  f2.addEventListener("pointerdown", () => { long = false; tm = setTimeout(() => { long = true; startVoice(); }, 550); });
  ["pointerup","pointerleave","pointercancel"].forEach(ev => f2.addEventListener(ev, () => clearTimeout(tm)));
  f2.addEventListener("click", e => { if (long){ e.preventDefault(); long = false; return; } quickAdd(); });
  f2.addEventListener("contextmenu", e => e.preventDefault()); } }

/* ===== Undo after every save (8) ===== */
let undoRec = null;
const _put = put;
put = async function(id, data){ if (undoRec && !undoRec.has(id)) undoRec.set(id, items.has(id) ? JSON.parse(JSON.stringify(items.get(id))) : null); return _put(id, data); };
async function restore(changes){ for (const [id, b] of changes){ if (b){ const {id:_drop, ...rest} = b; await _put(id, rest); } else { try { await col.doc(id).delete(); } catch(e){} } } }
const _openForm = openForm;
openForm = function(title, fields, init, onSave, extra){
  return _openForm(title, fields, init, async o => {
    const before = new Set(document.querySelectorAll(".toast")); undoRec = new Map();
    try { await onSave(o); }
    finally {
      const changes = undoRec; undoRec = null;
      if (changes.size){
        const fresh = [...document.querySelectorAll(".toast")].filter(t => !before.has(t) && !t.querySelector("button"));
        const msg = fresh.length ? (fresh[fresh.length-1].firstChild.textContent || "Saved") : "Saved";
        fresh.forEach(t => t.remove());
        toast(msg, async () => { await restore(changes); toast("Undone"); });
      }
    }
  }, extra);
};

/* ===== Always the dark glass look (the sunlit look is gone); backgrounds chosen in Settings ===== */
applyTheme = function(){ document.documentElement.dataset.theme = "dark"; if (window.LP_SCENE) LP_SCENE.refresh(); };
applyTheme();
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch(e){ return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch(e){} };
ICON.settings = '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>';
SEC.settings = "today";

/* ===== Settings page ===== */
const BG_CHOICES = [["sunbeam","Sunbeam forest"],["night","Glowing night"],["own","My own picture"]];
const TAB_CHOICES = ["today","medical","calendar","tasks","daughter","money","car","cooking","meals","zubi","documents","seizures","week","passwords"];
const tabName = v => v === "daughter" ? (profile().childName || "Lienke") : v === "zubi" ? ((items.get("pet")||{}).name || "Zubi") : v === "seizures" ? "Seizures" : v === "meals" ? "Meals" : v === "documents" ? "Docs" : v === "passwords" ? "Passwords" : v === "week" ? "Week" : (TITLES[v] || v);
let getTabs = () => { try { const t = JSON.parse(lsGet("lp-tabs","null")); if (Array.isArray(t) && t.length === 4) return t; } catch(e){} return ["today","medical","calendar","tasks"]; };
function viewSettings(){
  const cur = window.LP_SCENE ? LP_SCENE.bg() : "glade";
  const bgBtn = ([k, label]) => {
    const pic = k === "night" ? h("span",{class:"bg-thumb night"}) : k === "tree" ? h("span",{class:"bg-thumb tree"}) : k === "glade" ? h("span",{class:"bg-thumb glade"}) : k === "own" ? h("span",{class:"bg-thumb own"}, icon("backup")) : h("span",{class:"bg-thumb",style:"background-image:url('"+LP_SCENE.thumb(k)+"')"});
    const pick = () => { if (k === "own"){ ownInp.click(); return; } LP_SCENE.setBg(k); setTimeout(render, 50); };
    return h("button",{type:"button",class:"bg-opt","aria-pressed":String(cur === k),onclick:pick}, pic, h("span",{class:"bg-l"}, label));
  };
  const ownInp = h("input",{type:"file",accept:"image/*",hidden:true,onchange:async()=>{ const f = ownInp.files && ownInp.files[0]; if (!f) return; try { await LP_FILES.put("bg-photo", f); LP_SCENE.setPhoto(f); toast("Background updated"); setTimeout(render, 300); } catch(e){ toast("That picture didn't save. Try a smaller one."); } }});
  const tabs = getTabs();
  const tabSel = i => { const s = h("select",{"aria-label":"Tab "+(i+1)}, TAB_CHOICES.map(v => h("option",{value:v}, tabName(v)))); s.value = tabs[i]; s.onchange = () => { const t = getTabs(); const j = t.indexOf(s.value); if (j >= 0 && j !== i) t[j] = t[i]; t[i] = s.value; lsSet("lp-tabs", JSON.stringify(t)); buildTabs(); render(); }; return s; };
  const sw = (key, label, sub, def) => { const on = lsGet(key, def ? "1" : "0") === "1"; return h("label",{class:"item set-row"}, h("div",{class:"grow"}, h("div",{class:"t"},label), sub ? h("div",{class:"small muted"},sub) : null),
    h("input",{type:"checkbox",class:"switch",checked:on,onchange:e=>{ lsSet(key, e.target.checked ? "1" : "0"); toast(e.target.checked ? label+" on" : label+" off"); }})); };
  const pins = prefs().pins || [];
  return [
    h("div",{class:"card"}, h("h2",null,"Background"),
      h("div",{class:"bg-grid"}, BG_CHOICES.map(bgBtn)), ownInp,
      h("div",{class:"muted small"},"Sunbeam forest is a free photo from Unsplash. “My own picture” stays on this phone only.")),
    h("div",{class:"card"}, h("h2",null,"Bottom bar"),
      h("div",{class:"muted small"},"Pick the four pages you use most. More is always last."),
      h("div",{class:"tab-sel"}, [0,1,2,3].map(tabSel)),
      h("div",null, h("button",{type:"button",class:"btn ghost small",onclick:()=>{ lsSet("lp-tabs", JSON.stringify(["today","medical","calendar","tasks"])); buildTabs(); render(); }},"Reset to the usual"))),
    h("div",{class:"card"}, h("h2",null,"Home screen"),
      h("div",{class:"list"},
        h("div",{class:"item set-row"}, h("div",{class:"grow"}, h("div",{class:"t"},"Tiles on Today"), h("div",{class:"small muted"},"Hide some and change the order.")), h("button",{type:"button",class:"btn small",onclick:editTiles},"Choose")),
        h("div",{class:"item set-row"}, h("div",{class:"grow"}, h("div",{class:"t"},"Shortcuts"), h("div",{class:"small muted"}, pins.length ? pins.map(tabName).join(", ") : "Tap the ☆ at the top of any page to add one.")), pins.length ? h("button",{type:"button",class:"btn ghost small",onclick:()=>setPrefs({pins:[]})},"Clear") : null))),
    h("div",{class:"card"}, h("h2",null,"Feel"),
      h("div",{class:"list"},
        sw("lp-celebrate","Little celebrations","A sparkle when you finish your doses, tick a task or reach a goal.", true),
        sw("lp-swipe","Swipe between pages","Swipe left or right to move along the bottom bar.", true),
        sw("lp-fold","Fold-away sections","Tap a section's heading to fold it shut.", true))),
    h("div",{class:"card"}, h("h2",null,"Your data"),
      h("div",{class:"list"},
        h("a",{href:"#backup",class:"item set-row link-row"}, h("div",{class:"grow"}, h("div",{class:"t"},"Backup and Google"), h("div",{class:"small muted"},"Save a copy, restore, connect Google Drive and Calendar")), h("span",{class:"attn-go"},"›")),
        h("a",{href:"#passwords",class:"item set-row link-row"}, h("div",{class:"grow"}, h("div",{class:"t"},"Passwords"), h("div",{class:"small muted"},"Locked with your master password")), h("span",{class:"attn-go"},"›")))),
    isStandalone() ? null : h("div",{class:"card"}, h("h2",null,"App icon"), h("div",{class:"small"},"To get the flower icon on your home screen, open this in Chrome, tap ⋮ and then “Add to home screen”."))
  ];
}
VIEWS.settings = viewSettings; TITLES.settings = "Settings"; UNDER_MORE.push("settings");
MORE.push({v:"settings", name:"Settings", sub:"Background, bottom bar, tiles and more"});
const _viewMore = viewMore;
viewMore = function(){
  const out = _viewMore(), grid = Array.isArray(out) ? out[0] : out;
  const card = grid.querySelector && grid.querySelector('a[href="#settings"]');
  if (card){ card.className = "card hub c-today"; const ic = card.querySelector(".ico"); if (ic) ic.replaceWith(icon("settings","orb")); }
  return [grid];
};
VIEWS.more = viewMore;

/* ===== Bottom bar you choose (4) ===== */
const NAV_SVG = {}; document.querySelectorAll("#tabs a").forEach(a => { NAV_SVG[a.dataset.v] = a.querySelector("svg") ? a.querySelector("svg").outerHTML : ""; });
function buildTabs(){
  const nav = $("#tabs"); if (!nav) return;
  const tabs = getTabs().concat(["more"]);
  nav.replaceChildren(...tabs.map(v => { const a = h("a",{href:"#"+v,"data-v":v,class:"c-"+(v === "more" ? "today" : (SEC[v]||"today"))}); a.innerHTML = NAV_SVG[v] || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(ICON[SEC[v]] || ICON.today)+'</svg>'; a.append(v === "more" ? "More" : tabName(v)); return a; }));
}
buildTabs();
const _render2 = render;
render = function(){
  _render2();
  const v = current(), tabs = barOrder();
  if (tabs.includes(v)) document.querySelectorAll('#tabs a[data-v="more"],#tabs a[data-v="medical"]').forEach(a => { if (a.dataset.v !== v) a.removeAttribute("aria-current"); });
  else if (UNDER_MED.includes(v) && !tabs.includes("medical")) { const m = document.querySelector('#tabs a[data-v="more"]'); if (m) m.setAttribute("aria-current","page"); }
  foldSections(v);
};

/* ===== Fold-away sections (2) ===== */
const DEFAULT_FOLDED = ["Vaccinations","Learn money skills","Savings goals","School and crèche","Log","Health log","Kitchen basics","Records"];
function foldSections(v){
  if (lsGet("lp-fold","1") !== "1" || ["today","settings","seizures","more"].includes(v)) return;
  document.querySelectorAll("#main .view > .card, #main .view > div > .card").forEach(card => {
    if (card.tagName === "DETAILS" || card.classList.contains("hub") || card.dataset.fold) return;
    const head = card.firstElementChild; if (!head) return;
    const h2 = head.tagName === "H2" ? head : (head.classList.contains("row") ? head.querySelector(":scope > h2") : null);
    if (!h2 || card.children.length < 2) return;
    const title = h2.textContent.trim(), key = "lp-fold:" + v + ":" + title;
    const folded = lsGet(key, DEFAULT_FOLDED.includes(title) ? "1" : "0") === "1";
    card.dataset.fold = "1"; card.classList.add("foldable"); if (folded) card.classList.add("folded");
    const chev = h("button",{type:"button",class:"fold-btn","aria-expanded":String(!folded),"aria-label":(folded ? "Open " : "Fold ")+title,html:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'});
    const toggle = () => { const f = card.classList.toggle("folded"); lsSet(key, f ? "1" : "0"); chev.setAttribute("aria-expanded", String(!f)); chev.setAttribute("aria-label", (f ? "Open " : "Fold ")+title); };
    chev.onclick = e => { e.stopPropagation(); toggle(); };
    h2.style.cursor = "pointer"; h2.onclick = toggle;
    if (head === h2){ const row = h("div",{class:"row between fold-head"}); h2.replaceWith(row); row.append(h2, chev); } else head.append(chev);
  });
}

/* ===== Tabs inside busy pages (3) ===== */
const headOf = el => { if (!(el instanceof Element)) return ""; const e = el.querySelector(".eyebrow"), x = el.querySelector("h2"); return ((e ? e.textContent.trim() + " " : "") + (x ? x.textContent.trim() : "")).trim(); };
function subTabs(out, page, tabs, classify){
  const key = "lp-sub-" + page, cur = lsGet(key, tabs[0][0]);
  const sel = tabs.some(t => t[0] === cur) ? cur : tabs[0][0];
  const bar = h("div",{class:"subtabs",role:"tablist"}, tabs.map(([k, l]) => h("button",{type:"button",role:"tab","aria-selected":String(k === sel),onclick:()=>{ lsSet(key, k); render(); window.scrollTo({top:0}); }}, l)));
  const kept = [];
  out.flat(Infinity).forEach((el, i) => { if (!el) return; const c = classify(el, i); if (c === "all" || c === sel || (Array.isArray(c) && c.includes(sel))) kept.push(el); });
  const firstIdx = kept.findIndex(el => classify(el, -1) === "all");
  if (firstIdx >= 0) kept.splice(firstIdx + 1, 0, bar); else kept.unshift(bar);
  return kept;
}
const _viewDaughter2 = viewDaughter;
viewDaughter = function(){
  const out = _viewDaughter2(); if (!profile().childDob || !Array.isArray(out)) return out;
  return subTabs(out, "daughter", [["now","Now"],["health","Health"],["diary","Diary"],["food","Food"],["school","School"]], el => {
    const t = headOf(el);
    if (/^Age\b/.test(t)) return "all";
    if (/Next clinic|Milestones/.test(t)) return "now";
    if (/Growth|Vaccinations/.test(t)) return "health";
    if (/Photo diary/.test(t)) return "diary";
    if (/School and/.test(t)) return "school";
    return "food";
  });
};
const _viewMoney2 = viewMoney;
viewMoney = function(){
  const out = _viewMoney2(); if (!Array.isArray(out)) return out;
  return subTabs(out, "money", [["overview","Overview"],["spending","Spending"],["bills","Bills"],["savings","Savings"]], (el, i) => {
    const t = headOf(el);
    if (el instanceof Element && el.classList.contains("row") && el.querySelector("button[aria-label='Previous month']")) return ["overview","spending"];
    if (el instanceof Element && el.classList.contains("tip")) return "overview";
    if (/Payday|Debit orders/.test(t)) return "bills";
    if (/By category|month's entries/.test(t)) return "spending";
    if (/Month summary/.test(t)) return "overview";
    if (/Savings goals|money skills|Lesson/i.test(t)) return "savings";
    if (el instanceof Element && el.querySelector && el.querySelector(".stat")) return "overview";
    return "savings";
  });
};
Object.assign(VIEWS, { daughter:viewDaughter, money:viewMoney });

/* ===== Swipe between pages (7) ===== */
{ let sx = 0, sy = 0, st = 0, ok = false;
  addEventListener("touchstart", e => { const t = e.touches[0]; ok = e.touches.length === 1 && !$("#dlg").open && !e.target.closest("input,textarea,select,.pins,.filters,.subtabs,.gchart,.hbars,.vbars,.tabs"); sx = t.clientX; sy = t.clientY; st = Date.now(); }, {passive:true});
  addEventListener("touchend", e => {
    if (!ok || lsGet("lp-swipe","1") !== "1") return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) < 80 || Math.abs(dy) > Math.abs(dx) * .5 || Date.now() - st > 600) return;
    const tabs = barOrder(), v = current(); let i = tabs.indexOf(v);
    if (i < 0) i = UNDER_MED.includes(v) && tabs.includes("medical") ? tabs.indexOf("medical") : tabs.length - 1;
    const j = i + (dx < 0 ? 1 : -1); if (j < 0 || j >= tabs.length) return;
    document.documentElement.dataset.swipe = dx < 0 ? "left" : "right"; location.hash = "#" + tabs[j];
    setTimeout(() => delete document.documentElement.dataset.swipe, 350);
  }, {passive:true});
}

/* ===== Little celebrations (11) ===== */
function celebrate(msg){
  if (lsGet("lp-celebrate","1") !== "1") return;
  if (msg) setTimeout(() => toast(msg), 30);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = h("canvas",{class:"confetti","aria-hidden":"true"}); document.body.append(c);
  const W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext("2d");
  const cols = ["#ffd27a","#ff9fc8","#7fe0c8","#fff3c4","#b9a2ff"];
  const ps = Array.from({length:70}, () => ({x:W/2 + (Math.random()-.5)*80, y:H*.55, vx:(Math.random()-.5)*9, vy:-Math.random()*11-4, r:Math.random()*4+2.5, c:cols[Math.floor(Math.random()*cols.length)], a:Math.random()*6, petal:Math.random() < .5}));
  const t0 = performance.now();
  (function step(now){
    const k = (now - t0) / 1600; x.clearRect(0,0,W,H);
    for (const p of ps){ p.x += p.vx; p.y += p.vy; p.vy += .32; p.vx *= .99; p.a += .1; x.globalAlpha = Math.max(0, 1 - k); x.fillStyle = p.c;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); if (p.petal){ x.beginPath(); x.ellipse(0, 0, p.r*1.6, p.r*.8, 0, 0, 7); x.fill(); } else { x.beginPath(); for (let i = 0; i < 5; i++){ const ang = i*1.2566; x.lineTo(Math.cos(ang)*p.r*1.4, Math.sin(ang)*p.r*1.4); x.lineTo(Math.cos(ang+.628)*p.r*.55, Math.sin(ang+.628)*p.r*.55); } x.fill(); } x.restore(); }
    if (k < 1) requestAnimationFrame(step); else c.remove();
  })(t0);
}
const _put2 = put;
put = async function(id, data){
  const before = items.get(id) || null, r = await _put2(id, data);
  try {
    if (r && data){
      if (data.kind === "doses"){ let total = 0; for (const m of doseMeds()) total += medTimes(m).length; const n = Object.keys(data.taken||{}).length, b = Object.keys((before && before.taken)||{}).length; if (data.date === todayStr() && total && n >= total && b < total) celebrate("All doses taken today. Well done."); }
      else if (data.kind === "task" && data.done && !(before && before.done)){ const left = all("task").filter(x => !x.done && x.id !== id).length; celebrate(left ? null : "Every task done. Enjoy that feeling."); }
      else if (data.kind === "mile" && !before) celebrate("Another milestone for "+(profile().childName||"Lienke")+"!");
      else if (data.kind === "goal" && data.target && (data.saved||0) >= data.target && !(before && (before.saved||0) >= before.target)) celebrate("Savings goal reached!");
      else if (data.kind === "cooked" && !before) celebrate("You cooked it!");
    }
  } catch(e){}
  return r;
};

/* ===== Repeating tasks (5) ===== */
const REPEATS = ["Doesn't repeat","Every day","Every week","Every 2 weeks","Every month"];
function nextDue(base, rep){
  const t = todayStr(); let d = base || t;
  const step = x => rep === "Every day" ? addDays(x,1) : rep === "Every week" ? addDays(x,7) : rep === "Every 2 weeks" ? addDays(x,14) : (() => { const p = parse(x), day = p.getDate(); const n = new Date(p.getFullYear(), p.getMonth()+1, 1); return ymd(new Date(n.getFullYear(), n.getMonth(), Math.min(day, new Date(n.getFullYear(), n.getMonth()+1, 0).getDate()))); })();
  d = step(d); while (d <= t) d = step(d); return d;
}
const _openForm2 = openForm;
openForm = function(title, fields, init, onSave, extra){
  if (/^(Add a task|Edit task)$/.test(title)){ fields = fields.slice(); const i = fields.findIndex(f => f.k === "notes"); fields.splice(i < 0 ? fields.length : i, 0, {k:"repeat", l:"Repeat", t:"select", opts:REPEATS, help:"When you tick it off, the next one appears by itself."}); }
  return _openForm2(title, fields, init, onSave, extra);
};
const _put3 = put;
put = async function(id, data){
  const before = items.get(id) || null;
  if (data && data.kind === "task"){
    if (data.done && !(before && before.done) && data.repeat && data.repeat !== REPEATS[0]){
      const nid = "task-"+uid(), due = nextDue(data.due, data.repeat);
      const {id:_x, nextId:_n, doneAt:_d, ...rest} = data;
      data = {...data, nextId:nid};
      const r = await _put3(id, data);
      await _put3(nid, {...rest, done:false, due});
      const orig = before ? {...before} : null; setTimeout(() => toast("Done. The next one is due "+nice(due)+".", orig ? () => put(id, orig) : null), 60);
      return r;
    }
    if (!data.done && before && before.done && before.nextId){ const nx = items.get(before.nextId); if (nx && !nx.done){ try { await col.doc(before.nextId).delete(); } catch(e){} } data = {...data}; delete data.nextId; }
  }
  return _put3(id, data);
};
const _taskRow = taskRow;
taskRow = function(x){ const el = _taskRow(x); if (x.repeat && x.repeat !== REPEATS[0]){ const r = el.querySelector(".row.small"); if (r) r.append(h("span",{class:"chip"},"↻ "+x.repeat.replace("Every ","").replace("day","Daily").replace(/^week$/,"Weekly").replace(/^month$/,"Monthly"))); } return el; };

/* ===== Check-in in 3 taps (6) ===== */
const _logHealth = logHealth;
logHealth = function(x){
  if (x) return _logHealth(x);
  const t = todayStr(), cur = {...(all("health").find(e => e.date === t) || {})};
  const id = cur.id || "health-"+t;
  const rows = [
    {k:"mood", q:"How's your mood?", opts:[["😢",1,"Awful"],["😕",2,"Low"],["😐",3,"Okay"],["🙂",4,"Good"],["😄",5,"Great"]]},
    {k:"sleep", q:"How did you sleep?", opts:[["😩",4.5,"Under 5 h"],["🥱",5.5,"5–6 h"],["😌",7.5,"7–8 h"],["😴",9,"9 h +"]]},
    {k:"body", q:"Your energy?", opts:[["🪫",1,"Empty"],["😮‍💨",2,"Low"],["🙂",3,"Okay"],["💪",4,"Good"],["⚡",5,"Great"]]}
  ];
  const f = $("#dlg-form");
  const save = async () => { const {id:_i, ...rest} = cur; await put(id, {...rest, date:t, kind:"health"}); };
  const draw = () => f.replaceChildren(h("h2",null,"How are you today?"),
    ...rows.map(r => h("div",{class:"ci-row"}, h("div",{class:"ci-q"}, r.q),
      h("div",{class:"ci-opts",role:"radiogroup","aria-label":r.q}, r.opts.map(([emo, val, lab]) => h("button",{type:"button",class:"ci-opt",role:"radio","aria-checked":String(cur[r.k] === val),"aria-label":lab,onclick:async()=>{
        cur[r.k] = val; draw(); await save();
        if (rows.every(rr => cur[rr.k] != null)){ setTimeout(() => { if ($("#dlg").open) $("#dlg").close(); celebrate("Check-in saved. Thank you for looking after yourself."); }, 450); }
      }}, h("span",{class:"ci-e"}, emo), h("span",{class:"ci-l"}, lab)))))),
    h("div",{class:"row between",style:"margin-top:8px"},
      h("button",{type:"button",class:"btn ghost small",onclick:()=>{ $("#dlg").close(); setTimeout(() => _logHealth(all("health").find(e => e.date === t) || null), 60); }},"More details"),
      h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"Close")));
  f.onsubmit = e => e.preventDefault();
  draw(); $("#dlg").showModal();
};

/* ===== Content for the new tabs ===== */
const KID_TIPS = [
  ["Parenting with epilepsy", "Change nappies and dress her on a mat on the floor, not a high changing table. Bath her only when another adult is home, or use a damp cloth instead. Use a pram rather than carrying her on stairs on days you feel off. Teach a family member what to do if you have a seizure while you're alone with her."],
  ["A calm bedtime routine", "Same order every night: bath, pyjamas, milk, one book, a song, lights out. Toddlers this age need about 11 to 14 hours of sleep a day, including one or two naps."],
  ["Tantrums", "They're normal from around 15 months, because she has big feelings and few words. Stay close and calm, name the feeling (“You're cross, the cup fell”), and wait. Distraction works better than reasoning right now."],
  ["Teething", "Chilled (not frozen) teething rings, a cold damp facecloth to chew, and gentle gum rubs help. Ask the clinic or pharmacist before using any gels or medicine."],
  ["Milk and water", "After 12 months, full-cream cow's milk from a cup is fine. About 350–500 ml a day is plenty, because too much milk fills her up and pushes out iron-rich food. Water is the best drink between meals."],
  ["Screens", "Under two, it's best to skip screens except video calls with family. Talking, singing and reading with you is what builds her language fastest."],
  ["Talking", "Narrate your day: “Mummy's washing the cup. Splash!” Repeat her sounds back to her, and give her a choice of two things so she has a reason to try words."],
  ["Childproofing", "Now that she's walking: anchor bookcases and TV units to the wall, lock cleaning products and medicine away (including your Epitec), use stair gates, and keep cords and plastic bags out of reach. Always fence or cover pools."],
  ["Poison emergency", "Poison Information Helpline: 0861 555 777 (24 hours). Keep it saved in your phone. Take the container with you if you go to a doctor."],
  ["Sun and heat", "Hat, shade and baby sunscreen (SPF 30+) for outdoor play, and extra water on hot days. Avoid the midday sun between 10:00 and 15:00."],
  ["Car seat", "Keep her rear-facing for as long as her seat allows. It's the safest way for toddlers to travel."],
  ["Look after you too", "A tired parent is a seizure risk. When she naps, rest too if you can, and let someone else do a night feed or early morning when possible."]
];
const KID_GAMES = [
  ["Peekaboo surprises", "12m+", "Hide behind a scarf, a door or your hands. Then hide a toy under a cloth and let her find it.", "Memory and “things still exist when hidden”"],
  ["Ball rolling", "12m+", "Sit facing each other with legs apart and roll a soft ball back and forth. Say “ready, steady, go!”", "Turn-taking and hand-eye skills"],
  ["Stacking and knocking", "12m+", "Stack plastic cups or blocks and let her knock them down. Soon she'll try stacking too.", "Fine motor skills and cause and effect"],
  ["Push-and-walk", "12m+", "A laundry basket with a few toys inside makes a great push toy for wobbly walkers.", "Balance and walking"],
  ["Bubbles", "12m+", "Blow bubbles for her to chase, pop and point at. Say “pop!” each time.", "Pointing, tracking and first words"],
  ["Dance party", "12m+", "Put on music and bounce, clap and spin together. Stop the music and freeze!", "Rhythm, listening and joy"],
  ["Where's your nose?", "12m+", "Point to body parts on you, on her and on a teddy. Then let her show you.", "Words and body awareness"],
  ["Animal sounds", "12m+", "Look at animal pictures or toys and make the sounds together. Zubi counts too!", "Copying sounds, an early step to talking"],
  ["Cushion mountain", "14m+", "Pile cushions on the floor to climb over and crawl through. Stay close.", "Strength and coordination"],
  ["Water play", "14m+", "A shallow tray of water with cups, sponges and spoons, outside or in the bath. Always stay right next to her.", "Senses and pouring"],
  ["Posting game", "15m+", "Post pegs, blocks or lids into a container with a hole cut in the top.", "Fine motor skills and patience"],
  ["Follow the leader", "18m+", "Crawl, stomp, tiptoe and jump and let her copy you, then swap roles.", "Listening and movement"]
];
const KID_DIY = [
  ["Sensory bottle", "12m+", "A clear plastic bottle with water, a little oil, glitter and beads or buttons. Glue the lid shut and tape it too.", "Clear bottle, glitter, small items, glue"],
  ["Scarf pull box", "12m+", "Tie old scarves or cloths together and stuff them into an empty tissue box for her to pull out.", "Tissue box, scarves or fabric strips"],
  ["Posting tin", "12m+", "Cut a slot in the plastic lid of a formula or coffee tin and post old (clean) lids or large pegs through it.", "Tin with plastic lid, big lids or pegs"],
  ["Cardboard box car", "12m+", "A big box with paper-plate wheels drawn on. Push her around in it, or let her push teddy.", "Large box, markers, paper plates"],
  ["Shaker bottles", "12m+", "Fill small bottles with rice, pasta or dried beans and glue and tape the lids. Shake to music.", "Small bottles, rice or pasta, glue, tape"],
  ["Yoghurt paint", "12m+", "Plain yoghurt with a drop of food colouring. Safe if it ends up in her mouth! Paint on a tray or paper.", "Plain yoghurt, food colouring, tray"],
  ["Squish bag", "12m+", "Hair gel or cheap shampoo in a zip bag with a few buttons or pom-poms. Seal with tape and stick it to the floor or a window.", "Zip bag, gel, small items, strong tape"],
  ["Muffin tin sorting", "15m+", "Put big pom-poms or balls in a muffin tin for her to take out, put back and move with a spoon.", "Muffin tin, big pom-poms or balls"],
  ["Ice treasure", "15m+", "Freeze small toys in a container of water, then let her play with the ice in a tray of warm water as they melt free.", "Container, small toys, tray"],
  ["Homemade playdough", "18m+", "1 cup flour, ½ cup salt, 1 tbsp oil, about ½ cup warm water and food colouring. Knead until smooth. Watch she doesn't eat much, because it's very salty.", "Flour, salt, oil, food colouring"],
  ["Cushion tunnel", "15m+", "Drape a sheet over two chairs to make a tunnel or den to crawl through.", "Two chairs, a sheet, cushions"],
  ["Busy board", "18m+", "Screw safe things onto a board: a light switch, a door chain, a zip, a bell or a big latch. Check that nothing comes loose.", "Plank, screws, household bits"]
];
const MONEY_TIPS = [
  ["Plan meals, then shop", "Shop with a list made from your meal plan in this app, and you'll buy less on impulse. Store brands are often 20–30% cheaper for the same thing."],
  ["Loyalty cards", "Use the free cards where you already shop (for example Clicks ClubCard, Checkers Xtra Savings, Pick n Pay Smart Shopper, Dis-Chem Benefits). Load the digital coupons before you go."],
  ["Electricity", "A geyser timer or switching the geyser off during the day can save a lot. Boil only the water you need, and wash clothes in cold water."],
  ["Petrol day", "Fuel prices usually change on the first Wednesday of the month. If an increase is announced, fill up the day before."],
  ["Airtime and data", "Buy bundles, not out-of-bundle data. Check your network's app for cheaper “just for you” deals, and use Wi-Fi at home for big downloads."],
  ["Debit order check", "Once a month, go through your bank statement for subscriptions or insurance you no longer need. Add the ones you keep under Money → Bills."],
  ["Avoid store cards", "Store cards and clothing accounts charge high interest. If you have one, pay it off first and then close it."],
  ["The 24-hour rule", "For anything that's not essential and over R300, wait a day. If you still want it tomorrow, buy it."],
  ["Pay yourself first", "On payday, move a small amount (even R200) into savings before you spend anything else. Small and automatic beats big and sometimes."],
  ["Baby savings", "Buy nappies in bulk when they're on special, and look for second-hand clothes and toys. Babies outgrow things fast."]
];
const MONEY_OPPS = [
  ["Chronic medicine benefit", "In South Africa, epilepsy is on the Chronic Disease List, so medical schemes must cover the treatment as a Prescribed Minimum Benefit. Ask your medical aid to register Epitec as chronic medicine, so it doesn't come out of your day-to-day savings.", "Call your medical aid"],
  ["Medical tax credits", "SARS gives tax credits for medical aid contributions and some out-of-pocket medical costs. Keep your pharmacy and doctor slips (photograph them into Documents). Ask a tax practitioner whether you qualify for the disability allowance too, as epilepsy can count with a doctor's form (ITR-DD).", "Ask a tax practitioner or SARS"],
  ["Tax-free savings account", "Money in a tax-free savings account grows without tax on interest or growth, up to a yearly limit (R36 000 when this was written). Many banks let you start with a small monthly debit order.", "Check the current limit with your bank"],
  ["Child Support Grant", "If your income is under SASSA's means-test limit, you may qualify for the Child Support Grant for Lienke. The limit changes, so check on the SASSA website or at an office.", "Check SASSA"],
  ["Sell what she's outgrown", "Baby clothes, prams, cots and toys sell well on Facebook Marketplace or at baby markets. Put the money straight into savings."],
  ["Cashback and rewards", "Some banks and medical aids give cashback or points for things you already do, like walking, swiping your card at certain shops, or buying fuel at a partner station. Check what your bank and medical aid offer."],
  ["Side income ideas", "Things you can do from home around Lienke's routine: baking or meal prep for others, online admin or typing work, selling handmade items, pet-sitting (you're good with Zubi!), or tutoring."],
  ["Pet costs", "Ask your vet whether there's a generic option or a bigger pack size for Vetmedin, and compare pet insurance and vet wellness plans for Zubi."]
];
const ZUBI_TIPS = [
  ["Vetmedin timing", "Vetmedin works best on an empty stomach, about an hour before food. Check the label and your vet's instructions for Zubi."],
  ["Count his sleeping breaths", "For dogs on heart medicine, vets often suggest counting breaths per minute while asleep. Note it now and then. Call the vet if it's regularly much higher than usual."],
  ["Ticks", "Tick bite fever (biliary) is common in South Africa, especially in summer. Keep up tick and flea treatment and check him after walks. See a vet fast if he's weak, off his food or has pale gums."],
  ["Fireworks", "Around New Year and Guy Fawkes, keep him inside with the curtains closed and the TV on. Ask the vet early about calming help."],
  ["Heat", "Walk him early or late on hot days, and test the tar with your hand. If it's too hot for 5 seconds, it's too hot for his paws."],
  ["Toxic foods", "No chocolate, grapes, raisins, onions, garlic, macadamias, or anything with xylitol (sugar-free sweets and some peanut butters)."],
  ["Dogs and toddlers", "Give Zubi a safe space Lienke can't get into, and never leave them alone together, even if he's gentle. Teach her “soft hands”."],
  ["Teeth and weight", "A healthy weight is easier on his heart. Ask the vet about his ideal weight and a dental check at his yearly visit."]
];
function infoList(items, sec, render){ return h("div",{class:"list info-list"}, items.map(render)); }
const tipCard = (title, list, sec) => h("div",{class:"card c-"+sec}, h("h2",null,title),
  h("div",{class:"list"}, list.map(([t, d]) => t ? h("details",{class:"item info"}, h("summary",null, h("span",{class:"t"}, t)), h("div",{class:"small"}, d)) : h("div",{class:"item small"}, d))));
const actCard = (title, list, sec, extraLabel) => { const age = profile().childDob ? ageMonths(profile().childDob) : 99;
  return h("div",{class:"card c-"+sec}, h("h2",null,title),
    h("div",{class:"muted small"}, "Ideas for "+(profile().childName||"Lienke")+"'s age are marked “good now”."),
    h("div",{class:"list"}, list.map(([t, a, d, x]) => { const m = parseInt(a, 10), now = age >= m; return h("details",{class:"item info"},
      h("summary",null, h("span",{class:"t"}, t), h("span",{class:"chip"+(now?" ok":"")}, now ? "good now" : "from "+a.replace("m+"," months"))),
      h("div",{class:"small"}, d), x ? h("div",{class:"small muted",style:"margin-top:4px"}, (extraLabel||"")+x) : null); }))); };

/* ===== Tabs for every busy page ===== */
// Lienke: add Tips, Games, DIY
const _viewDaughter3 = viewDaughter;
viewDaughter = function(){
  if (!profile().childDob) return _viewDaughter3();
  const extra = [tipCard("Tips for this age", KID_TIPS, "lienke"), actCard("Games to play together", KID_GAMES, "lienke", "Helps with: "), actCard("Make it yourself", KID_DIY, "lienke", "You need: ")];
  extra[0].dataset.tab = "tips"; extra[1].dataset.tab = "games"; extra[2].dataset.tab = "diy";
  const base = _viewDaughter2();
  return subTabs(base.concat(extra), "daughter", [["now","Now"],["health","Health"],["diary","Diary"],["food","Food"],["tips","Tips"],["games","Games"],["diy","DIY"],["school","School"]], el => {
    if (el instanceof Element && el.dataset.tab) return el.dataset.tab;
    const t = headOf(el);
    if (/^Age\b/.test(t)) return "all";
    if (/Next clinic|Milestones/.test(t)) return "now";
    if (/Growth|Vaccinations/.test(t)) return "health";
    if (/Photo diary/.test(t)) return "diary";
    if (/School and/.test(t)) return "school";
    return "food";
  });
};
// Money: add Tips, Learn, Opportunities
viewMoney = function(){
  const out = _viewMoney2(); if (!Array.isArray(out)) return out;
  const tips = tipCard("Everyday money tips", MONEY_TIPS, "money"); tips.dataset.tab = "tips";
  const opp = h("div",{class:"card c-money"}, h("h2",null,"Opportunities"), h("div",{class:"muted small"},"General information to look into, not personal financial advice. Rules and limits change, so check with the organisation named."),
    h("div",{class:"list"}, MONEY_OPPS.map(([t, d, who]) => h("details",{class:"item info"}, h("summary",null, h("span",{class:"t"}, t)), h("div",{class:"small"}, d), who ? h("div",{class:"small muted",style:"margin-top:4px"}, "Next step: "+who) : null))));
  opp.dataset.tab = "opps";
  return subTabs(out.concat([tips, opp]), "money", [["overview","Overview"],["spending","Spending"],["bills","Bills"],["savings","Savings"],["tips","Tips"],["learn","Learn"],["opps","Opportunities"]], (el) => {
    if (el instanceof Element && el.dataset.tab) return el.dataset.tab;
    const t = headOf(el);
    if (el instanceof Element && el.classList.contains("row") && el.querySelector("button[aria-label='Previous month']")) return ["overview","spending"];
    if (el instanceof Element && el.classList.contains("tip")) return "overview";
    if (/Payday|Debit orders/.test(t)) return "bills";
    if (/By category|month's entries/.test(t)) return "spending";
    if (/Month summary/.test(t)) return "overview";
    if (/money skills|Lesson/i.test(t)) return "learn";
    if (/Savings goals/i.test(t)) return "savings";
    if (el instanceof Element && el.querySelector && el.querySelector(".stat")) return "overview";
    return "learn";
  });
};
// Medical: Meds, Health, Seizures, Records
const _viewMedical2 = viewMedical;
viewMedical = function(){
  const out = _viewMedical2(); if (!Array.isArray(out)) return out;
  const sz = viewSeizures().flat(Infinity).filter(Boolean); sz.forEach(e => { if (e instanceof Element) e.dataset.tab = "seizures"; });
  return subTabs(out.filter(e => !(e instanceof Element && e.matches('a[href="#seizures"]'))).concat(sz), "medical", [["meds","Meds"],["health","Health"],["seizures","Seizures"],["records","Records"]], el => {
    if (el instanceof Element && el.dataset.tab) return el.dataset.tab;
    const t = headOf(el);
    if (/Health log|patterns/i.test(t)) return "health";
    if (/Medical aid|Records/.test(t)) return "records";
    if (el instanceof Element && el.classList.contains("tip")) return "health";
    return "meds";
  });
};
// Car: Overview, Log, Tips
const _viewCar2 = viewCar;
viewCar = function(){
  const out = _viewCar2(); if (!Array.isArray(out)) return out;
  const tips = tipCard("Car tips", CAR_TIPS.map(x => typeof x === "string" ? [null, x] : x), "car"); tips.dataset.tab = "tips";
  return subTabs(out.filter(e => !(e instanceof Element && e.classList.contains("tip"))).concat([tips]), "car", [["overview","Overview"],["log","Log"],["tips","Tips"]], el => {
    if (el instanceof Element && el.dataset.tab) return el.dataset.tab;
    const t = headOf(el); if (/^Log\b/.test(t)) return "log"; return "overview";
  });
};
// Cooking: Recipes, Basics, Mine
const _viewCooking = viewCooking;
viewCooking = function(){
  const out = _viewCooking(); if (!Array.isArray(out)) return out;
  return subTabs(out, "cooking", [["recipes","Recipes"],["basics","Basics"],["mine","My recipes"]], el => {
    if (!(el instanceof Element)) return "recipes";
    if (el.tagName === "DETAILS") return "basics";
    const t = headOf(el);
    if (/My recipes/.test(t) || (el.classList.contains("row") && el.querySelector('a[href="#meals"]'))) return "mine";
    if (el.classList.contains("tip")) return "basics";
    return "recipes";
  });
};
// Zubi: Overview, Log, Tips
const _viewZubi = viewZubi;
viewZubi = function(){
  const out = _viewZubi(); if (!Array.isArray(out)) return out;
  const nm = (items.get("pet")||{}).name || "Zubi";
  const tips = tipCard("Tips for "+nm, ZUBI_TIPS, "zubi"); tips.dataset.tab = "tips";
  return subTabs(out.filter(e => !(e instanceof Element && e.classList.contains("tip"))).concat([tips]), "zubi", [["overview","Overview"],["log","Log"],["tips","Tips"]], el => {
    if (el instanceof Element && el.dataset.tab) return el.dataset.tab;
    const t = headOf(el); if (/^Log\b/.test(t)) return "log"; return "overview";
  });
};
Object.assign(VIEWS, { daughter:viewDaughter, money:viewMoney, medical:viewMedical, car:viewCar, cooking:viewCooking, zubi:viewZubi });


/* ===== Navigation: centre Today button (1), back arrow (2), header glow (5), page transitions (12) ===== */
// The bar is now: two of your pages, a big Today button in the middle, one more page, then More.
getTabs = function(){
  let t = null; try { t = JSON.parse(lsGet("lp-tabs","null")); } catch(e){}
  if (!Array.isArray(t)) t = ["medical","calendar","tasks"];
  t = t.filter(v => v !== "today" && v !== "more" && VIEWS[v]);
  for (const d of ["medical","calendar","tasks","daughter","money"]) if (t.length < 3 && !t.includes(d)) t.push(d);
  return t.slice(0, 3);
};
const barOrder = () => { const t = getTabs(); return [t[0], t[1], "today", t[2], "more"]; };
buildTabs = function(){
  const nav = $("#tabs"); if (!nav) return;
  nav.replaceChildren(...barOrder().map(v => {
    const a = h("a",{href:"#"+v,"data-v":v,class:"c-"+(v === "more" || v === "today" ? "today" : (SEC[v]||"today"))+(v === "today" ? " home-tab" : "")});
    const svg = NAV_SVG[v] || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(ICON[SEC[v]] || ICON.today)+'</svg>';
    if (v === "today"){ a.innerHTML = '<span class="home-orb">'+svg+'</span>'; a.append("Today"); } else { a.innerHTML = svg; a.append(v === "more" ? "More" : tabName(v)); }
    return a; }));
};
buildTabs();
// Settings now picks 3 pages (Today is always in the middle)
const _viewSettings = viewSettings;
viewSettings = function(){
  const out = _viewSettings();
  const card = out.find(n => n instanceof Element && headOf(n).includes("Bottom bar"));
  if (card){
    const tabs = getTabs();
    const sel = i => { const s = h("select",{"aria-label":"Bar page "+(i+1)}, TAB_CHOICES.filter(v => v !== "today").map(v => h("option",{value:v}, tabName(v)))); s.value = tabs[i];
      s.onchange = () => { const t = getTabs(); const j = t.indexOf(s.value); if (j >= 0 && j !== i) t[j] = t[i]; t[i] = s.value; lsSet("lp-tabs", JSON.stringify(t)); buildTabs(); render(); }; return s; };
    card.replaceChildren(h("h2",null,"Bottom bar"), h("div",{class:"muted small"},"Today is always the big button in the middle, and More is always last. Pick the other three."),
      h("div",{class:"tab-sel three"}, [0,1,2].map(sel)),
      h("div",null, h("button",{type:"button",class:"btn ghost small",onclick:()=>{ lsSet("lp-tabs", JSON.stringify(["medical","calendar","tasks"])); buildTabs(); render(); }},"Reset to the usual")));
  }
  return out;
};
VIEWS.settings = viewSettings;
// Back arrow on pages that aren't in the bar
const PARENT = v => UNDER_MED.includes(v) ? "medical" : "more";
let lastView = null, navDepth = 0;
addEventListener("hashchange", () => { navDepth++; });
const _render3 = render;
render = function(){
  const v = current(), changed = v !== lastView;
  _render3();
  const hdr = $("header.top"); let back = $("#back-btn");
  const inBar = barOrder().includes(v);
  if (!inBar){
    if (!back){ back = h("button",{id:"back-btn",type:"button",class:"btn ghost icon-btn back-btn","aria-label":"Back",html:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'}); hdr.prepend(back); }
    back.onclick = () => { if (navDepth > 0 && history.length > 1){ navDepth -= 2; history.back(); } else location.hash = "#" + PARENT(v); };
    back.hidden = false;
  } else if (back) back.hidden = true;
  // tap the current tab again to jump to the top
  document.querySelectorAll("#tabs a").forEach(a => { a.onclick = e => { if (a.dataset.v === current()){ e.preventDefault(); window.scrollTo({top:0, behavior:"smooth"}); } }; });
  if (changed && lastView !== null && !document.documentElement.dataset.swipe){ const view = $("#main .view"); if (view){ view.classList.add("enter"); setTimeout(() => view.classList.remove("enter"), 400); } }
  lastView = v;
};

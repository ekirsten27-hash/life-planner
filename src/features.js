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
      callback: r => { if (r && r.access_token && r.scope && !/drive\.appdata/.test(r.scope)){ rej(new Error("scope drive")); return; }
        if (r && r.access_token){ G.token = r.access_token; G.exp = Date.now() + (Number(r.expires_in)||3600)*1000; try { localStorage.setItem("lp-gon","1"); } catch(e){} res(G.token); } else rej(new Error(r && r.error || "denied")); },
      error_callback: e => rej(new Error(e && e.type || "popup")) });
    tc.requestAccessToken({prompt: gOn() ? "" : "consent"});
  }));
}
async function gFetch(url, opts){
  const tok = await gToken();
  const r = await fetch(url, {...(opts||{}), headers:{...((opts||{}).headers||{}), Authorization:"Bearer "+tok}});
  if (r.status === 401){ G.token = null; throw new Error("expired"); }
  if (!r.ok){ let j = null; try { j = await r.json(); } catch(e){} const er = (j && j.error) || {};
    const reasons = [er.status, ...((er.errors||[]).map(x => x.reason)), ...((er.details||[]).map(x => x.reason))].filter(Boolean).join(" ");
    const err = new Error("http "+r.status+" "+reasons); err.http = r.status; err.reasons = reasons; err.gmsg = er.message || ""; err.api = /calendar/.test(url) ? "calendar" : "drive"; throw err; }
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
function whenLocal(iso){ const d = new Date(iso); if (isNaN(d)) return ""; const t = d.toLocaleTimeString("en-ZA",{hour:"2-digit",minute:"2-digit"});
  const day = ymd(d); return day === todayStr() ? "today at "+t : niceY(day)+" at "+t; }
const lastDrive = () => { try { return localStorage.getItem("lp-gdrive"); } catch(e){ return null; } };
const gErr = e => gHelp(e);
function gHelp(e){
  const m = String(e && e.message || ""), rs = (e && e.reasons) || "", proj = (gId().match(/^(\d+)-/) || [])[1];
  const apiLink = api => "https://console.cloud.google.com/apis/library/"+(api === "calendar" ? "calendar-json" : "drive")+".googleapis.com"+(proj ? "?project="+proj : "");
  let title = "Google didn't accept that", text, links = [];
  if (/SERVICE_DISABLED|accessNotConfigured/i.test(rs) || /has not been used|is disabled/i.test((e && e.gmsg) || "")){
    title = "Switch on the Google Drive API";
    text = "Your Google project is set up, but the "+(e.api === "calendar" ? "Google Calendar" : "Google Drive")+" API is still switched off. Open the link below on your computer, check it shows your Life Planner project at the top, and tap Enable. Do the same for the other one. Wait 2 minutes, then try again here.";
    links = [["Enable Google Drive API", apiLink("drive")], ["Enable Google Calendar API", apiLink("calendar")]];
  } else if (/scope|insufficient|ACCESS_TOKEN_SCOPE/i.test(m + " " + rs)){
    title = "Allow Google Drive";
    text = "When Google asked for permission, the Google Drive box wasn't ticked. Tap Reconnect, and on Google's screen tick both boxes (Drive and Calendar), then Continue.";
  } else if (/access_denied|denied/i.test(m)){
    title = "Add yourself as a test user";
    text = "Google blocked the sign-in. In Google Cloud, open Google Auth Platform → Audience, and under Test users add the same Gmail address you sign in with. Then tap Reconnect.";
    links = [["Open Audience settings", "https://console.cloud.google.com/auth/audience"+(proj ? "?project="+proj : "")]];
  } else if (/popup/i.test(m)){
    title = "Allow the Google pop-up"; text = "The Google sign-in window was closed or blocked. Tap Reconnect again and let the pop-up open.";
  } else if (/load/i.test(m)){
    title = "Can't reach Google"; text = "Check your internet connection and try again.";
  } else if (/expired|http 401/.test(m)){
    title = "Sign in again"; text = "Your Google sign-in expired. Tap Reconnect, then try again.";
  } else if (/origin|redirect_uri/i.test(m + " " + rs)){
    title = "Add the app's web address"; text = "In Google Cloud, open your Life Planner client and under Authorised JavaScript origins add: "+location.origin;
  } else {
    text = "Google said: "+(((e && e.gmsg) || m || "unknown error").slice(0, 200))+". Check the setup steps on this page, or send me a screenshot of this message.";
  }
  const f = $("#dlg-form"); f.replaceChildren(h("h2",null,title), h("div",null,text),
    links.length ? h("div",{class:"row"}, links.map(([l, u]) => h("a",{class:"btn primary",href:u,target:"_blank",rel:"noopener",style:"text-decoration:none"}, l))) : null,
    h("div",{class:"row"}, h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"OK")));
  f.onsubmit = ev => ev.preventDefault(); $("#dlg").showModal();
}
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
      h("li",null,"Switch on both APIs (tap Enable on each): ", h("a",{href:"https://console.cloud.google.com/apis/library/drive.googleapis.com",target:"_blank",rel:"noopener"},"Google Drive API"), " and ", h("a",{href:"https://console.cloud.google.com/apis/library/calendar-json.googleapis.com",target:"_blank",rel:"noopener"},"Google Calendar API"), ". Check your Life Planner project is picked at the top first."),
      h("li",null,"Open Google Auth Platform (OAuth consent screen). Choose External, name it Life Planner and add your email. Then open Audience and, under Test users, add the same Gmail you'll sign in with. Without this, Google blocks the sign-in."),
      h("li",null,"Under Clients, create a client of type Web application. Under Authorised JavaScript origins, add: ", h("code",null, location.origin)),
      h("li",null,"Copy the Client ID and paste it below. When Google warns that the app isn't verified, that's expected for your own app. Tap Continue, and tick both boxes (Drive and Calendar) when Google asks.")));
  return h("div",{class:"card c-documents"},
    sectionHead("Sync, backup and Calendar", on ? h("span",{class:"chip ok"},"Connected") : null),
    h("div",{class:"small"},"Right now, everything you add stays on the device you added it on. Connect your Google account to keep your phone and computer in sync through your own Google Drive, back up automatically, and put reminders straight into Google Calendar. The data goes to a hidden app folder in your Drive that only this app can see."),
    h("div",{class:"small"},h("b",null,"Do the setup once on the computer, then tap Connect on the phone and on the computer with the same Client ID."), " After that, changes sync by themselves while the app is open. When the cloud at the top of Today glows gold, tap it to sync."),
    steps,
    h("label",{class:"field"}, h("span",null,"Google Client ID"), inp),
    h("div",{class:"row"},
      h("button",{class:"btn primary",type:"button",onclick:()=>{ const v = inp.value.trim(); if (!/\.apps\.googleusercontent\.com$/.test(v)){ toast("That doesn't look like a Client ID. It ends in .apps.googleusercontent.com"); return; }
        try { localStorage.setItem("lp-gclient", v); } catch(e){}
        gToken().then(() => { toast("Connected to Google"); render(); }).catch(gErr); }}, on ? "Reconnect" : "Connect"),
      on ? h("button",{class:"btn ghost",type:"button",onclick:()=>{ try { localStorage.removeItem("lp-gon"); } catch(e){} G.token = null; toast("Disconnected. Reminders open Google Calendar again."); render(); }},"Disconnect") : null),
    on ? [
      h("div",{class:"sync-status"},
        h("div",{class:"t"}, "✓ This device is connected"),
        h("div",{class:"small"}, ld ? "Last synced "+whenLocal(ld)+"." : "Not synced yet. Tap Sync now."),
        h("div",{class:"small muted"},"Sync brings in what you added on your other device and sends up what you added here. Do it on both devices: on the one where you added things first, then on the other."),
        h("button",{class:"btn primary",type:"button",style:"margin-top:8px",onclick:()=>gSync(true).then(() => render())},"⟳ Sync now")),
      h("details",{class:"small"}, h("summary",null,"More options"),
        h("div",{class:"row",style:"margin-top:8px"},
          h("button",{class:"btn ghost",type:"button",onclick:()=>driveRestore().catch(gErr)},"Replace this device with the Drive copy")),
        h("div",{class:"muted small"},"Only use this if something went wrong. Sync now is the normal way."))
    ] : h("div",{class:"sync-status off"}, h("div",{class:"t"},"✗ This device isn't connected yet"),
        h("div",{class:"small"}, id ? "Tap Connect above and sign in with the same Gmail you use on your other device." : "Paste the same Client ID you used on your other device, then tap Connect.")));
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
const KIND_PAGE = {task:"tasks", event:"calendar", txn:"money", debit:"money", goal:"money", record:"medical", med:"medical", health:"medical", seizure:"seizures", school:"daughter", growth:"daughter", memory:"daughter", kidrecipe:"daughter", recipe:"cooking", doc:"documents", carlog:"car", cardoc:"car", petlog:"zubi", };
const KIND_LABEL = {task:"Task", event:"Calendar", txn:"Money", debit:"Debit order", goal:"Savings goal", record:"Medical record", med:"Medicine", health:"Check-in", seizure:"Seizure", school:"School", growth:"Growth", memory:"Photo diary", kidrecipe:"Lienke recipe", recipe:"My recipe", doc:"Document", carlog:"Car", cardoc:"Car document", petlog:"Zubi", gift:"Gift idea", page:"Page", built:"Recipe"};
const KIND_EDIT = () => ({task:editTask, event:editEvent, txn:editTxn, debit:editDebit, record:editRecord, seizure:logSeizure, gift:editGift, memory:editMemory, growth:editGrowth, recipe:editRecipe, school:editSchool, doc:editDoc, carlog:editCarLog, cardoc:(d)=>editCarDoc(d), petlog:editPetLog, health:logHealth, med:editMed});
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
  addEventListener("touchstart", e => { const t = e.touches[0]; ok = e.touches.length === 1 && !$("#dlg").open && !e.target.closest("input,textarea,select,.pins,.filters,.subtabs,.gchart,.hbars,.vbars,.tabs,.item[data-swipe],.cd-row") && !(t.clientX < 26 && !barOrder().includes(current()) && current() !== "today"); sx = t.clientX; sy = t.clientY; st = Date.now(); }, {passive:true});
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
  const wi = weeklyIdeaCard(false); if (wi){ wi.dataset.tab = "now"; extra.push(wi); }
  const sc = schoolCalCard(); sc.dataset.tab = "school"; extra.push(sc); extra.push(kidDocsCard());
  const base = _viewDaughter2();
  return subTabs(base.concat(extra), "daughter", [["now","Now"],["health","Health"],["docs","Documents"],["diary","Diary"],["food","Food"],["tips","Tips"],["games","Games"],["diy","DIY"],["school","School"]], el => {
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
  const vp = visitPrepCard(); vp.dataset.tab = "visit";
  return subTabs(out.filter(e => !(e instanceof Element && e.matches('a[href="#seizures"]'))).concat(sz, [vp]), "medical", [["meds","Meds"],["health","Health"],["seizures","Seizures"],["visit","Visit prep"],["records","Records"]], el => {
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
  return subTabs(out.filter(e => !(e instanceof Element && e.classList.contains("tip"))).concat([tips]), "car", [["overview","Overview"],["log","Log"],["docs","Documents"],["tips","Tips"]], el => {
    if (el instanceof Element && el.dataset.tab) return el.dataset.tab;
    const t = headOf(el); if (/^Log\b/.test(t)) return "log"; return "overview";
  });
};
// Cooking: Recipes, Basics, Mine
const _viewCooking = viewCooking;
viewCooking = function(){
  const out = _viewCooking(); if (!Array.isArray(out)) return out;
  const cl = cookLessonsCard(); cl.dataset.tab = "basics";
  const pc = pantryCards(); pc.forEach(c => c.dataset.tab = "pantry");
  return subTabs(out.concat([cl], pc), "cooking", [["recipes","Recipes"],["pantry","Pantry"],["basics","Basics"],["mine","My recipes"]], el => {
    if (!(el instanceof Element)) return "recipes";
    if (el.dataset.tab) return el.dataset.tab;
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
  return subTabs(out.filter(e => !(e instanceof Element && e.classList.contains("tip"))).concat([tips]), "zubi", [["overview","Overview"],["log","Log"],["docs","Documents"],["tips","Tips"]], el => {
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
    back.onclick = () => goBack();
    back.hidden = false;
  } else if (back) back.hidden = true;
  // tap the current tab again to jump to the top
  document.querySelectorAll("#tabs a").forEach(a => { a.onclick = e => { if (a.dataset.v === current()){ e.preventDefault(); window.scrollTo({top:0, behavior:"smooth"}); } }; });
  if (changed && lastView !== null && !document.documentElement.dataset.swipe){ const view = $("#main .view"); if (view){ view.classList.add("enter"); setTimeout(() => view.classList.remove("enter"), 400); } }
  lastView = v;
};

/* ===== Weekly Lienke idea (3) ===== */
const weekNo = () => Math.floor((Date.parse(todayStr()+"T00:00:00Z")/86400000 + 3) / 7);
const strHash = s => { let x = 7; for (const c of s) x = (x*31 + c.charCodeAt(0)) >>> 0; return x; };
function ideaPool(){
  const p = profile(); if (!p.childDob) return [];
  const age = ageMonths(p.childDob);
  const g = KID_GAMES.map(x => ({t:x[0], a:x[1], d:x[2], x:"Helps with: "+x[3], type:"Game"}));
  const d = KID_DIY.map(x => ({t:x[0], a:x[1], d:x[2], x:"You need: "+x[3], type:"Make it"}));
  const ok = l => l.filter(i => age >= parseInt(i.a, 10)).sort((a,b) => strHash(a.t) - strHash(b.t));
  const G2 = ok(g), D2 = ok(d), out = [];
  for (let i = 0; i < Math.max(G2.length, D2.length); i++){ if (G2[i]) out.push(G2[i]); if (D2[i]) out.push(D2[i]); }
  return out;
}
function weeklyIdeaCard(forToday){
  const pool = ideaPool(); if (!pool.length) return null;
  const wk = weekNo(), done = items.get("idea-"+wk);
  if (forToday && (done || lsGet("lp-today-ideas","1") !== "1")) return null;
  const skip = Number(lsGet("lp-idea-skip-"+wk, "0")) || 0;
  const it = done ? (pool.find(i => i.t === done.title) || pool[0]) : pool[(wk + skip) % pool.length];
  const nm = profile().childName || "Lienke";
  return h("div",{class:"card c-lienke idea-card"},
    h("div",{class:"row between"}, h("div",{class:"eyebrow"}, "This week with "+nm), h("span",{class:"chip"}, it.type)),
    h("h2",null, it.t),
    h("div",{class:"small"}, it.d),
    h("div",{class:"small muted"}, it.x),
    done ? h("div",{class:"row"}, h("span",{class:"chip ok"},"Done this week"), h("span",{class:"muted small"},"A new idea comes on Monday."))
      : h("div",{class:"row"},
        h("button",{type:"button",class:"btn primary",onclick:async()=>{ await put("idea-"+wk, {kind:"idea", week:wk, title:it.t, date:todayStr()}); celebrate("Lovely. Enjoy it together!"); }},"We did it"),
        h("button",{type:"button",class:"btn ghost small",onclick:()=>{ lsSet("lp-idea-skip-"+wk, String(skip+1)); render(); }},"Another idea")));
}

/* ===== 2-minute lessons (5) ===== */
const COOK_LESSONS = [
  {k:"knife", name:"Hold a knife safely", text:"Curl the fingers of your other hand into a claw, so your knuckles guide the blade and your fingertips stay tucked away. Keep the board steady on a damp cloth. A sharp knife is safer than a blunt one, because it doesn't slip. If you feel unwell or shaky, use pre-cut veg or kitchen scissors that day."},
  {k:"chicken", name:"Is the chicken cooked?", text:"Cut into the thickest part. The meat should be white all the way through, with no pink, and the juices should run clear. Thighs and drumsticks take longer than breast. If you're unsure, give it 5 more minutes. Wash your hands and the board after touching raw chicken."},
  {k:"rice", name:"Perfect rice every time", text:"Use 1 cup of rice to 2 cups of water and a pinch of salt. Bring it to the boil, then turn it right down, put the lid on and leave it alone for 15 minutes. Don't stir! Turn off the heat and let it stand 5 minutes with the lid on, then fluff with a fork."},
  {k:"season", name:"Season as you go", text:"Taste while you cook. If food tastes flat, it usually needs a little salt. If it tastes heavy, a squeeze of lemon or a dash of vinegar brightens it. Too salty? Add a peeled potato to a stew for 10 minutes, or add more unsalted ingredients. Keep Lienke's portion before you add extra salt."},
  {k:"heat", name:"Low, medium or high?", text:"High heat is for boiling water and browning meat quickly. Medium is for most frying, like onions and mince. Low is for simmering sauces and soups, where you see small lazy bubbles. If things are burning on the bottom, turn it down and add a splash of water."},
  {k:"leftovers", name:"Leftovers and the fridge", text:"Cool cooked food and get it into the fridge within 2 hours. Eat leftovers within 2 to 3 days, and reheat until steaming hot all the way through. Reheat rice only once. Label freezer tubs with the date. Most cooked meals keep for 3 months frozen."},
  {k:"eggs", name:"Eggs three ways", text:"Boiled: put eggs into boiling water, 7 minutes for jammy, 10 for hard, then into cold water. Scrambled: whisk with a splash of milk, cook on low heat and stir slowly, taking them off while still a little wet. Fried: medium heat, a little oil, and cover the pan with a lid so the top sets."},
  {k:"clean", name:"Clean as you go", text:"Fill the sink with hot soapy water before you start. Drop in bowls and spoons while things simmer. Wipe spills straight away. By the time dinner is ready, most of the washing up is done and the kitchen feels calm."},
  {k:"oven", name:"Using the oven", text:"Always heat the oven first, usually 10 to 15 minutes. 180°C is for cakes and bakes, 200°C for roasting veg and chicken. Use the middle shelf. Use oven gloves, not a damp cloth, because steam burns. Set a timer on your phone so nothing gets forgotten."},
  {k:"pasta", name:"Pasta without the mess", text:"Use a big pot with lots of boiling water and a good pinch of salt. Add the pasta and stir in the first minute so it doesn't stick. Cook for the time on the packet, then taste a piece. Save half a cup of the pasta water before draining. It helps sauce stick."}
];
const lessonDone = (k) => !!items.get("learn-"+k);
function cookLessonsCard(){
  const n = COOK_LESSONS.filter(l => lessonDone("c-"+l.k)).length;
  return h("div",{class:"card c-cooking"},
    h("div",{class:"row between"}, h("h2",null,"2-minute lessons"), h("span",{class:"chip acc"}, n+" of "+COOK_LESSONS.length)),
    h("div",{class:"meter"}, h("i",{style:"width:"+Math.round(n/COOK_LESSONS.length*100)+"%"})),
    h("div",{class:"list"}, COOK_LESSONS.map(l => { const d = lessonDone("c-"+l.k);
      return h("details",{class:"item info"}, h("summary",null, h("span",{class:"t"}, l.name), d ? h("span",{class:"chip ok"},"Done") : null),
        h("div",{class:"small"}, l.text),
        d ? null : h("button",{type:"button",class:"btn small",style:"margin-top:8px",onclick:()=>put("learn-c-"+l.k, {kind:"learn", key:"c-"+l.k, date:todayStr()})},"Done, I've learnt this")); })));
}
function todayLessonCard(){
  if (lsGet("lp-today-ideas","1") !== "1" || lsGet("lp-lesson-later","") === todayStr()) return null;
  const money = LESSONS.filter(l => !lessonDone(l.k)).map(l => ({...l, id:l.k, sec:"money", from:"Money"}));
  const cook = COOK_LESSONS.filter(l => !lessonDone("c-"+l.k)).map(l => ({...l, id:"c-"+l.k, sec:"cooking", from:"Cooking"}));
  const first = parse(todayStr()).getDate() % 2 ? [cook, money] : [money, cook];
  const l = (first[0][0] || first[1][0]); if (!l) return null;
  return h("div",{class:"card c-"+l.sec+" lesson-card"},
    h("div",{class:"row between"}, h("div",{class:"eyebrow"},"Today's 2-minute lesson"), h("span",{class:"chip"}, l.from)),
    h("details",null, h("summary",null, h("span",{class:"t",style:"font-family:var(--display);font-size:1.1rem"}, l.name), h("span",{class:"muted small"}," · tap to read")),
      h("p",{class:"small",style:"margin:8px 0"}, l.text),
      h("div",{class:"row"},
        h("button",{type:"button",class:"btn primary",onclick:async()=>{ await put("learn-"+l.id, {kind:"learn", key:l.id, date:todayStr()}); toast("Lesson done. Nice one!"); }},"Done"),
        h("button",{type:"button",class:"btn ghost small",onclick:()=>{ lsSet("lp-lesson-later", todayStr()); render(); }},"Later"))));
}

/* ===== Medical visit prep (6) ===== */
const VISIT_QS = ["Is my Epitec dose still right for me?","What should I do if I miss a dose?","Are there side effects I should watch for?","Is it safe with other medicines or contraception?","Do I need any blood tests?","Am I allowed to drive at the moment?","What can I do about sleep and stress?","When should I come back?"];
const VISIT_BRING = ["Medical aid card","ID","Current script","Your medicine box or list","This summary"];
const visitDoc = () => items.get("visitprep") || {kind:"visitprep", qs:[], bring:{}};
const saveVisit = o => put("visitprep", {...visitDoc(), ...o, kind:"visitprep"});
function nextDoctorVisit(){
  const t = todayStr();
  return all("event").filter(e => e.cat === "Appointment" && !e.yearly && e.date >= t).sort((a,b) => (a.date+(a.time||"")).localeCompare(b.date+(b.time||"")))
    .find(e => /neuro|doctor|dr\b|gp|clinic|epilep/i.test(e.title + " " + (e.notes||""))) || null;
}
function visitSummary(){
  const v = visitDoc(), t = todayStr(), since = v.lastVisit || addDays(t, -90);
  const sz = seizureList().filter(s => s.date > since);
  const meds = all("med").filter(m => m.who !== "dog");
  const lens = {}; sz.forEach(s => { if (s.length && s.length !== "Not sure") lens[s.length] = (lens[s.length]||0) + 1; });
  const lines = [];
  lines.push("Since "+niceY(since)+(v.lastVisit ? " (last visit)" : "")+":");
  lines.push("• Seizures: "+sz.length+(sz.length ? ", most recent "+niceY(sz[0].date) : ""));
  if (Object.keys(lens).length) lines.push("• How long: "+Object.entries(lens).map(([k,n]) => n+"× "+k.toLowerCase()).join(", "));
  const notes = sz.filter(s => s.notes).slice(0, 5).map(s => "  – "+nice(s.date)+": "+s.notes);
  if (notes.length){ lines.push("• Notes:"); lines.push(...notes); }
  if (meds.length) lines.push("• Medicine: "+meds.map(m => m.name+(m.dose ? " "+m.dose : "")).join("; "));
  return {since, count:sz.length, lines};
}
function visitPrepCard(){
  const v = visitDoc(), nx = nextDoctorVisit(), sm = visitSummary(), qs = v.qs || [];
  const qIn = h("input",{type:"text",placeholder:"Type a question…","aria-label":"New question"});
  const addQ = async txt => { txt = (txt||"").trim(); if (!txt || qs.some(q => q.t === txt)) return; await saveVisit({qs:qs.concat([{t:txt}])}); };
  const shareText = () => ["Doctor visit: "+(nx ? nx.title+", "+nice(nx.date)+(nx.time ? " "+nx.time : "") : "upcoming"), "", ...sm.lines, "", qs.length ? "My questions:" : "", ...qs.map(q => "• "+q.t)].filter((x,i,a) => x !== "" || a[i-1] !== "").join("\n");
  return h("div",{class:"card c-medical visit-card"},
    h("h2",null,"Doctor visit prep"),
    nx ? h("div",{class:"item"}, h("div",{class:"datebox"}, h("b",null, parse(nx.date).getDate()), h("span",null, MON[parse(nx.date).getMonth()])),
        h("div",{class:"grow"}, h("div",{class:"t"}, nx.title), h("div",{class:"small muted"}, rel(diffDays(todayStr(), nx.date))+(nx.time ? " at "+nx.time : ""))))
      : h("div",{class:"row between"}, h("div",{class:"muted small"},"No doctor appointment in your calendar yet."), h("button",{type:"button",class:"btn small",onclick:()=>editEvent(null)},"+ Add one")),
    h("div",{class:"eyebrow",style:"margin-top:6px"},"Summary to show the doctor"),
    h("div",{class:"small visit-sum"}, sm.lines.map(l => h("div",null,l))),
    h("div",{class:"eyebrow",style:"margin-top:6px"},"My questions"),
    qs.length ? h("div",{class:"list"}, qs.map((q, i) => h("div",{class:"item"+(q.done?" done":"")},
      h("input",{type:"checkbox",class:"check","aria-label":"Asked: "+q.t,checked:!!q.done,onchange:ev=>{ const n = qs.slice(); n[i] = {...q, done:ev.target.checked}; saveVisit({qs:n}); }}),
      h("div",{class:"grow t"}, q.t),
      h("button",{type:"button",class:"btn ghost small","aria-label":"Remove question",onclick:()=>saveVisit({qs:qs.filter((_, j) => j !== i)})},"✕"))))
      : h("div",{class:"muted small"},"Write questions down as you think of them, so nothing is forgotten in the room."),
    h("form",{class:"row",onsubmit:e=>{ e.preventDefault(); addQ(qIn.value); }}, qIn, h("button",{type:"submit",class:"btn"},"Add")),
    h("div",{class:"chips-wrap"}, VISIT_QS.filter(q => !qs.some(x => x.t === q)).slice(0, 4).map(q => h("button",{type:"button",class:"chip qchip",onclick:()=>addQ(q)},"+ "+q))),
    h("div",{class:"eyebrow",style:"margin-top:6px"},"Take with you"),
    h("div",{class:"list"}, VISIT_BRING.map(b => h("label",{class:"item"+(v.bring && v.bring[b] ? " done" : "")},
      h("input",{type:"checkbox",class:"check",checked:!!(v.bring && v.bring[b]),onchange:ev=>saveVisit({bring:{...(v.bring||{}), [b]:ev.target.checked}})}), h("span",{class:"t"}, b)))),
    h("div",{class:"row",style:"margin-top:6px"},
      h("button",{type:"button",class:"btn primary",onclick:()=>shareOut("Doctor visit summary", shareText())},"Share or copy summary"),
      h("button",{type:"button",class:"btn",onclick:()=>openForm("After the visit", [{k:"text",l:"What did the doctor say?",t:"textarea",ph:"Dose changes, tests, next visit…"}], null, async o => {
        if (o.text) await put("rec-"+uid(), {kind:"record", type:"Doctor's note", title:(nx ? nx.title : "Doctor visit"), date:todayStr(), text:o.text});
        await saveVisit({lastVisit:todayStr(), bring:{}, qs:qs.filter(q => !q.done)}); toast("Saved. The summary now starts from today."); })},"Visit done")));
}
function fileOf(b, name){
  const ext = /\.[a-z0-9]+$/i.test(name || "") ? "" : (b.type === "application/pdf" ? ".pdf" : /^image\/(\w+)/.test(b.type) ? "."+b.type.split("/")[1].replace("jpeg","jpg") : "");
  return new File([b], (name || "file")+ext, {type:b.type || "application/octet-stream"});
}
async function shareFile(b, name, text){
  const file = fileOf(b, name);
  try { if (navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title:name || "", text:text || undefined}); return true; } } catch(e){ if (e && e.name === "AbortError") return true; }
  if (text) await shareOut(name, text);
  else { const a = h("a",{href:URL.createObjectURL(b),download:file.name}); document.body.append(a); a.click(); a.remove(); toast("This device can't share files from here, so it was saved instead. Send it from your Downloads."); }
  return false;
}
async function shareItem(title, fields, x){
  const lines = [title];
  for (const fd of fields){ if (fd.t === "file") continue; const v = x[fd.k]; if (v == null || v === "" || v === false || String(v) === title) continue;
    const l = fd.l.replace(/\s*\(optional\)/i, "");
    lines.push(fd.t === "check" ? "✓ "+l : fd.t === "date" ? l+": "+niceY(v) : l+": "+v); }
  for (const e of (x.extra || [])) if (e && (e.l || e.v)) lines.push((e.l || "Note")+": "+(e.v || ""));
  const text = lines.join("\n");
  if (x.assetId && window.LP_FILES){ const b = await LP_FILES.get(x.assetId).catch(() => null); if (b){ await shareFile(b, x.assetName || title, text); return; } }
  shareOut(title, text);
}
async function shareOut(title, text){
  try { if (navigator.share){ await navigator.share({title, text}); return; } } catch(e){ if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast("Copied. Paste it into WhatsApp, email or notes."); } catch(e){ toast("Couldn't share on this device."); }
}

/* ===== School calendar (7) ===== */
const TERM_TYPES = ["Term","Holiday","Closed day","School event"];
function editTerm(x){
  openForm(x ? "Edit school date" : "Add school date", [
    {k:"type",l:"Type",t:"select",opts:TERM_TYPES},
    {k:"title",l:"Name",req:true,ph:"e.g. Term 1, Christmas break, Concert"},
    {k:"start",l:"From",t:"date",req:true,def:todayStr()},
    {k:"end",l:"Until (leave empty for one day)",t:"date"}
  ], x, async o => { if (o.end && o.end < o.start) o.end = o.start; await put(x ? x.id : "term-"+uid(), {...(x||{}), ...o, kind:"term"}); },
  x ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(x.id);}},"Delete") : null);
}
const feeCfg = () => items.get("schoolfee") || null;
function nextFee(t){
  const f = feeCfg(); if (!f || !f.day) return null;
  const d = parse(t), day = Math.min(28, Number(f.day)||1);
  let due = ymd(new Date(d.getFullYear(), d.getMonth(), day));
  if (items.get("feepaid-"+due.slice(0,7)) || due < t){ due = ymd(new Date(d.getFullYear(), d.getMonth()+1, day)); }
  return due;
}
function editFee(){
  const f = feeCfg() || {};
  openForm("School fees", [
    {k:"name",l:"School or crèche",ph:"e.g. Little Stars crèche"},
    {k:"amount",l:"Monthly fee (R)",t:"number",min:0,step:"0.01"},
    {k:"day",l:"Due on day of the month",t:"number",min:1,step:"1",def:1}
  ], f, async o => { await put("schoolfee", {...f, ...o, kind:"schoolfee"}); });
}
function schoolCalCard(){
  const t = todayStr(), f = feeCfg(), due = nextFee(t);
  const terms = all("term").map(x => ({...x, end:x.end || x.start})).sort((a,b) => a.start.localeCompare(b.start));
  const now = terms.filter(x => x.start <= t && x.end >= t), next = terms.filter(x => x.start > t).slice(0, 6);
  const row = x => h("div",{class:"item"},
    h("div",{class:"datebox"}, h("b",null, parse(x.start).getDate()), h("span",null, MON[parse(x.start).getMonth()])),
    h("div",{class:"grow"}, h("div",{class:"t"}, x.title), h("div",{class:"small muted"}, x.type+(x.end !== x.start ? " · until "+nice(x.end) : "")+(x.start > t ? " · "+rel(diffDays(t, x.start)) : ""))),
    h("button",{type:"button",class:"btn ghost small",onclick:()=>editTerm(x)},"Edit"));
  return h("div",{class:"card c-lienke"},
    h("div",{class:"row between"}, h("h2",null,"School calendar"), h("button",{type:"button",class:"btn primary",onclick:()=>editTerm(null)},"+ Add date")),
    f && f.amount ? h("div",{class:"item fee-row"},
        h("div",{class:"grow"}, h("div",{class:"t"}, "Fees "+R(f.amount)+(f.name ? " · "+f.name : "")), h("div",{class:"small muted"}, "Next due "+nice(due)+" ("+rel(diffDays(t, due))+")")),
        h("button",{type:"button",class:"btn small",onclick:async()=>{ const k = "feepaid-"+due.slice(0,7); await put(k, {kind:"feepaid", month:due.slice(0,7), date:t}); toast("Marked "+monthName(due.slice(0,7))+" as paid", () => del(k)); }},"Paid"),
        h("button",{type:"button",class:"btn ghost small",onclick:editFee},"Edit"))
      : h("div",{class:"row between"}, h("div",{class:"muted small"},"Add the monthly fee and I'll remind you before it's due."), h("button",{type:"button",class:"btn small",onclick:editFee},"Set fees")),
    now.length ? [h("div",{class:"eyebrow"},"Now"), h("div",{class:"list"}, now.map(row))] : null,
    next.length ? [h("div",{class:"eyebrow"},"Coming up"), h("div",{class:"list"}, next.map(row))] : null,
    !terms.length ? h("div",{class:"muted small"},"Add term dates, holidays and closed days from the crèche newsletter. They'll show in your calendar too.") : null);
}
const _timeline2 = timeline;
timeline = function(){
  const out = _timeline2(), t = todayStr(), nm = profile().childName || "Lienke";
  for (const x of all("term")){
    out.push({date:x.start, title:nm+": "+x.title+(x.type === "Term" ? " starts" : ""), cat:"School", auto:true});
    if (x.type === "Term" && x.end && x.end !== x.start) out.push({date:x.end, title:nm+": "+x.title+" ends", cat:"School", auto:true});
  }
  const due = nextFee(t), f = feeCfg(); if (due && f && f.amount) out.push({date:due, title:"School fees "+R(f.amount), cat:"Money", auto:true});
  return out.sort((a,b) => (a.date+(a.time||"")).localeCompare(b.date+(b.time||"")));
};
CAT_CLASS.School = "plum";
const _attentionCard2 = attentionCard;
attentionCard = function(){
  const t = todayStr(), due = nextFee(t), f = feeCfg(), card = _attentionCard2();
  const n = due ? diffDays(t, due) : 99;
  if (!(f && f.amount && n <= 3)) return card;
  const row = h("a",{class:"item attn-row c-lienke",href:"#daughter",onclick:()=>lsSet("lp-sub-daughter","school")}, icon("lienke","orb small"),
    h("div",{class:"grow"}, h("div",{class:"t"}, "School fees "+R(f.amount)), h("div",{class:"small muted"}, n === 0 ? "Due today" : n === 1 ? "Due tomorrow" : "Due in "+n+" days")), h("span",{class:"attn-go","aria-hidden":"true"},"›"));
  if (card){ card.querySelector(".list").append(row); return card; }
  return h("div",{class:"card attn"}, h("h2",null,"Needs attention"), h("div",{class:"list"}, row));
};

/* ===== Family share (10) ===== */
const SHARE_OPTS = [["lienke","Lienke's info",true],["contacts","Emergency contacts",true],["zubi","Zubi's care",false],["meds","My medicine",false],["firstaid","What to do if I have a seizure",false]];
function shareOpts(){ let o = {}; try { o = JSON.parse(lsGet("lp-share-opts","{}")) || {}; } catch(e){} const r = {}; for (const [k,,d] of SHARE_OPTS) r[k] = k in o ? !!o[k] : d; return r; }
function shareSections(){
  const o = shareOpts(), p = profile(), e = items.get("emergency") || {}, z = items.get("pet") || {}, out = [];
  const nm = p.childName || "Lienke";
  if (o.lienke && p.childDob){
    const rows = [["Born", niceY(p.childDob)+" ("+ageText(p.childDob)+")"]];
    if (p.childNotes) rows.push(["Allergies, clinic, doctor", p.childNotes]);
    const vx = (typeof VAX !== "undefined") ? VAX.filter(v => !items.get("vax-"+v.k)).map(v => ({v, d:vaxDue(p.childDob, v.at)})).filter(x => x.d >= todayStr()).sort((a,b)=>a.d.localeCompare(b.d))[0] : null;
    if (vx) rows.push(["Next vaccination", vx.v.name+", "+niceY(vx.d)]);
    const f = feeCfg(); if (f && f.name) rows.push(["Crèche", f.name]);
    rows.push(["Poison helpline", "0861 555 777 (24 hours)"]);
    out.push({h:nm, c:"#ff94cc", rows});
  }
  if (o.contacts){
    const rows = [[e.c1Name,e.c1Phone],[e.c2Name,e.c2Phone],[e.doctor ? "Doctor: "+e.doctor : null, e.doctorPhone]].filter(x => x[0]||x[1]).map(([a,b]) => [a||"Contact", b||""]);
    rows.push(["Ambulance","10177"], ["Emergency from a cellphone","112"]);
    out.push({h:"Emergency contacts", c:"#ff8a7a", rows});
  }
  if (o.zubi){
    const rows = []; if (z.vet || z.vetPhone) rows.push(["Vet", [z.vet, z.vetPhone].filter(Boolean).join(" · ")]);
    all("med").filter(m => m.who === "dog").forEach(m => rows.push(["Medicine", m.name+(m.dose ? ", "+m.dose : "")]));
    if (z.notes) rows.push(["Notes", z.notes]);
    if (rows.length) out.push({h:z.name || "Zubi", c:"#f2b25c", rows});
  }
  if (o.meds){ const rows = all("med").filter(m => m.who !== "dog").map(m => [m.name, m.dose || ""]); if (e.allergies) rows.push(["Allergies", e.allergies]); if (rows.length) out.push({h:"My medicine", c:"#7fd1c7", rows}); }
  if (o.firstaid){
    const rows = [["1","Stay calm, stay with me and note the time."],["2","Move hard things away and put something soft under my head."],["3","Don't hold me down or put anything in my mouth."],["4","When the shaking stops, roll me onto my side."],["5","Call 10177 if it lasts over 5 minutes, another starts, or I'm hurt."],["6","Keep "+nm+" safe nearby until I'm fully awake."]];
    if (e.mySeizures) rows.unshift(["What they look like", e.mySeizures]);
    out.push({h:"If I have a seizure", c:"#ff8a7a", rows});
  }
  return out;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function shareText(secs){ return ["Info for family, from El ("+niceY(todayStr())+")", ...secs.flatMap(s => ["", s.h.toUpperCase(), ...s.rows.map(([a,b]) => b ? a+": "+b : a)])].join("\n"); }
function shareHtml(secs){
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Info for family</title><style>body{margin:0;font:16px/1.5 system-ui,sans-serif;background:#0b2230;color:#eef6f3;padding:20px}h1{font-weight:600;margin:0 0 4px}p.m{color:#9fb8b3;margin:0 0 18px;font-size:14px}section{background:#12313f;border-radius:16px;padding:14px 16px;margin:0 0 14px;border-left:4px solid var(--c)}h2{margin:0 0 8px;color:var(--c);font-size:18px}dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 14px}dt{color:#9fb8b3}dd{margin:0;white-space:pre-wrap}a{color:inherit}</style></head><body><h1>Info for family</h1><p class="m">From El · '+esc(niceY(todayStr()))+' · read only</p>'
    + secs.map(s => '<section style="--c:'+s.c+'"><h2>'+esc(s.h)+'</h2><dl>'+s.rows.map(([a,b]) => '<dt>'+esc(a)+'</dt><dd>'+(/^[\d +()-]{6,}$/.test(b) ? '<a href="tel:'+esc(b.replace(/[^\d+]/g,""))+'">'+esc(b)+'</a>' : esc(b))+'</dd>').join("")+'</dl></section>').join("") + '</body></html>';
}
async function shareFamily(asFile){
  const secs = shareSections(); if (!secs.length){ toast("Pick at least one thing to share."); return; }
  if (asFile){
    const file = new File([shareHtml(secs)], "family-info.html", {type:"text/html"});
    try { if (navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title:"Info for family"}); return; } } catch(e){ if (e && e.name === "AbortError") return; }
    const a = h("a",{href:URL.createObjectURL(file), download:"family-info.html"}); document.body.append(a); a.click(); a.remove(); toast("Saved family-info.html. Send it from your Downloads."); return;
  }
  shareOut("Info for family", shareText(secs));
}
function viewShare(){
  const o = shareOpts(), secs = shareSections();
  return [
    h("div",{class:"card c-lienke"},
      h("h2",null,"What to share"),
      h("div",{class:"muted small"},"Nothing leaves your phone until you tap Share and pick who gets it. They get a read-only copy of today's info."),
      h("div",{class:"list"}, SHARE_OPTS.map(([k, l]) => h("label",{class:"item"},
        h("input",{type:"checkbox",class:"check",checked:o[k],onchange:ev=>{ lsSet("lp-share-opts", JSON.stringify({...shareOpts(), [k]:ev.target.checked})); render(); }}), h("span",{class:"t"}, l)))),
      h("div",{class:"row"},
        h("button",{type:"button",class:"btn primary",onclick:()=>shareFamily(false)},"Share as a message"),
        h("button",{type:"button",class:"btn",onclick:()=>shareFamily(true)},"Share as a page")),
      h("div",{class:"row"},
        h("button",{type:"button",class:"btn ghost small",onclick:editEmergency},"Edit contacts"),
        h("button",{type:"button",class:"btn ghost small",onclick:editChild},"Edit "+(profile().childName||"Lienke")+"'s info"))),
    secs.length ? h("div",{class:"eyebrow",style:"padding:0 4px"},"Preview") : null,
    secs.map(s => h("div",{class:"card share-prev",style:"border-left:4px solid "+s.c},
      h("h2",{style:"color:"+s.c}, s.h),
      h("div",{class:"list"}, s.rows.map(([a,b]) => h("div",{class:"item"}, h("div",{class:"grow"}, h("div",{class:"small muted"}, a), b ? h("div",{class:"t"}, b) : null))))))
  ];
}
VIEWS.share = viewShare; TITLES.share = "Family share"; UNDER_MORE.push("share"); SEC.share = "lienke";
{ const i = MORE.findIndex(m => m.v === "settings"); MORE.splice(i < 0 ? MORE.length : i, 0, {v:"share", name:"Family share", sub:"Send Lienke's info and contacts to family"}); }

/* ===== Today: lesson and weekly idea, with a switch in Settings ===== */
const _viewToday5 = viewToday;
viewToday = function(){ const out = _viewToday5(); if (Array.isArray(out)){ const l = todayLessonCard(), w = weeklyIdeaCard(true); out.push(...[w, l].filter(Boolean)); } return out; };
VIEWS.today = viewToday;
const _viewSettings2 = viewSettings;
viewSettings = function(){
  const out = _viewSettings2(); const on = lsGet("lp-today-ideas","1") === "1";
  out.push(h("div",{class:"card"}, h("h2",null,"Today page extras"),
    h("label",{class:"item"}, h("input",{type:"checkbox",class:"check",checked:on,onchange:ev=>{ lsSet("lp-today-ideas", ev.target.checked ? "1" : "0"); }}),
      h("div",{class:"grow"}, h("div",{class:"t"},"Show a 2-minute lesson and the weekly Lienke idea"), h("div",{class:"small muted"},"They disappear once done.")))));
  return out;
};
VIEWS.settings = viewSettings;
CAT_SEC.School = "lienke";

/* ===== Sync between phone and computer (through your own Google Drive) ===== */
const SY = { state: lsGet("lp-sync-pending","") === "1" ? "pending" : "idle", busy:false, timer:null };
const syncReady = () => gOn() && gId();
const hasToken = () => G.token && Date.now() < G.exp - 60000;
function setSync(st){ SY.state = st; const b = $("#sync-btn"); if (b) paintSync(b); }
async function gSync(fromTap){
  if (!syncReady() || SY.busy) return;
  if (!hasToken() && !fromTap){ setSync("pending"); return; }
  SY.busy = true; setSync("busy");
  try {
    const f = await driveFind(); let needPush = !f, changed = false;
    if (f){ const remote = await (await gFetch("https://www.googleapis.com/drive/v3/files/"+f.id+"?alt=media")).json(); const r = await LP_MERGE(remote); needPush = r.needPush; changed = r.changed; }
    if (needPush) await driveBackup(true);
    try { localStorage.setItem("lp-gdrive", new Date().toISOString()); } catch(e){}
    lsSet("lp-sync-pending","0"); SY.busy = false; setSync("ok");
    if (fromTap) toast(changed ? "Synced. Changes from your other device are in." : "All synced");
  } catch(e){ SY.busy = false; setSync("err"); if (fromTap) gErr(e); }
}
addEventListener("lp-change", () => {
  if (!syncReady() || SY.busy) return;
  lsSet("lp-sync-pending","1");
  if (!hasToken()){ setSync("pending"); return; }
  setSync("pending"); clearTimeout(SY.timer); SY.timer = setTimeout(() => gSync(false), 6000);
});
document.addEventListener("visibilitychange", () => { if (syncReady() && hasToken()) gSync(false); });
// On opening the app, offer a one-tap sync (Google needs a tap to sign in again).
let syncAsked = false;
function offerSync(){ if (syncAsked || !syncReady() || hasToken() || SY.busy) return; syncAsked = true;
  toastBtn("Get the latest from your other device?", "Sync", () => gSync(true)); }
setTimeout(offerSync, 2500);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !hasToken()){ syncAsked = false; setTimeout(offerSync, 1200); } });
const SYNC_ICON = {
  ok:'<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5H7z"/><path d="M9.5 13.5l2 2 3.5-4"/>',
  pending:'<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5H7z"/><path d="M12 16v-5M9.8 13l2.2-2.2 2.2 2.2"/>',
  busy:'<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5H7z"/><path d="M9.5 13.5a2.5 2.5 0 0 1 4.6-1.3M14.5 13.5a2.5 2.5 0 0 1-4.6 1.3"/>',
  err:'<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5H7z"/><path d="M12 11v3M12 16.2v.1"/>'};
const SYNC_LABEL = {ok:"Synced", pending:"Tap to sync", busy:"Syncing…", err:"Sync failed, tap to retry", idle:"Tap to sync"};
function paintSync(b){ const st = SY.state === "idle" ? "pending" : SY.state;
  b.className = "btn ghost icon-btn sync-btn sync-"+st; b.title = SYNC_LABEL[SY.state]; b.setAttribute("aria-label", SYNC_LABEL[SY.state]);
  b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+SYNC_ICON[st]+'</svg>'; }
const _render6 = render;
render = function(){
  _render6();
  if (current() !== "today") return;
  const ha = $("#hdr-action"); if (!ha) return;
  const b = h("button",{id:"sync-btn",type:"button",onclick:()=> syncReady() ? gSync(true) : (location.hash = "#backup")});
  if (syncReady()) paintSync(b);
  else { b.className = "btn ghost icon-btn sync-btn sync-off"; b.title = "Set up sync"; b.setAttribute("aria-label","Set up sync between phone and computer"); b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+SYNC_ICON.pending+'</svg>'; }
  ha.prepend(b);
};
// Once connected, the Connect button also does the first sync.
const _gToken2 = gToken;
gToken = function(){ const had = hasToken(); return _gToken2().then(t => { if (!had && syncReady() && !SY.busy) setTimeout(() => gSync(false), 300); return t; }); };

/* ===== Buy and sell: things to sell, wishlist, sold ===== */
ICON.sell = '<path d="M3.5 12.5l8-8H20v8.5l-8 8z"/><circle cx="16" cy="8" r="1.4"/>';
SEC.sell = "sell";
const SELL_WHERE = ["Facebook Marketplace","Gumtree","WhatsApp groups","Baby market","Friends and family","Other"];
const WISH_FOR = ["Me","Lienke","Zubi","Home","Car","Other"];
const SELL_TIPS = [
  ["Good photos sell", "Use daylight near a window, a plain background, and 3 to 5 photos from different sides. Show any marks honestly. Buyers trust that."],
  ["Price it right", "Search for the same thing on Marketplace and price a little below the cheapest good one if you want it gone fast. Baby things in good condition often sell for half the new price."],
  ["Stay safe", "Meet in a busy public place, like a shopping centre or police station parking. Take someone with you if you can. Don't share your home address in public posts."],
  ["Getting paid", "Cash, or an instant payment that shows in your account before they leave. Fake “proof of payment” screenshots are common, so check your banking app first."],
  ["Wishlist trick", "Wait until something on your wishlist goes on special, or look for it second-hand first. Saving for it with a savings goal under Money feels great when you buy it."]
];
function sellThumb(x){ const box = h("div",{class:"sell-pic"}); if (x.assetId && window.LP_FILES) LP_FILES.get(x.assetId).then(b => { if (b){ const img = h("img",{alt:x.title,loading:"lazy"}); img.src = URL.createObjectURL(b); box.replaceChildren(img); } }).catch(()=>{}); else box.append(icon("sell")); return box; }
function editSale(x){
  openForm(x ? "Edit item" : "Something to sell", [
    {k:"title",l:"What is it?",req:true,ph:"e.g. Baby walker"},
    {k:"price",l:"Asking price (R)",t:"number",min:0,step:"1"},
    {k:"status",l:"Where is it at?",t:"select",opts:["Still to list","Listed","Sold"]},
    {k:"where",l:"Selling on",t:"select",opts:SELL_WHERE},
    {k:"notes",l:"Notes",t:"textarea",ph:"Size, condition, who's interested…"},
    {k:"file",l:x && x.assetId ? "Replace photo" : "Photo",t:"file"}
  ], x, async o => { if (o.status === "Sold" && !(x && x.status === "Sold")){ o.soldFor = o.soldFor || o.price; o.soldDate = todayStr(); } await put(x ? x.id : "sale-"+uid(), {...(x||{}), ...o, kind:"sale"}); },
  x ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(x.id);}},"Delete") : null);
}
function markSold(x){
  openForm("Sold: "+x.title, [{k:"soldFor",l:"Sold for (R)",t:"number",min:0,step:"1",def:x.price||""},{k:"toMoney",l:"Add it to Money as income",t:"check",def:true}], null, async o => {
    await put(x.id, {...x, status:"Sold", soldFor:o.soldFor||0, soldDate:todayStr(), kind:"sale"});
    if (o.toMoney && o.soldFor) await put("txn-"+uid(), {kind:"txn", type:"in", amount:o.soldFor, date:todayStr(), note:"Sold: "+x.title});
    celebrate("Sold for "+R(o.soldFor||0)+"!");
  });
}
function editWish(x){
  openForm(x ? "Edit wish" : "Add to wishlist", [
    {k:"title",l:"What would you like?",req:true,ph:"e.g. Air fryer"},
    {k:"price",l:"Roughly how much (R)",t:"number",min:0,step:"1"},
    {k:"for",l:"For",t:"select",opts:WISH_FOR},
    {k:"want",l:"How much do you want it?",t:"select",opts:["Really want","Would be nice","One day"]},
    {k:"link",l:"Link (optional)",ph:"https://…"},
    {k:"notes",l:"Notes",t:"textarea",ph:"Colour, size, where it's cheapest…"}
  ], x, async o => { await put(x ? x.id : "wish-"+uid(), {...(x||{}), ...o, kind:"wish"}); },
  x ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(x.id);}},"Delete") : null);
}
function viewSell(){
  const sales = all("sale"), open = sales.filter(x => x.status !== "Sold").sort((a,b) => (a.status === "Listed" ? 0 : 1) - (b.status === "Listed" ? 0 : 1) || a.title.localeCompare(b.title));
  const sold = sales.filter(x => x.status === "Sold").sort((a,b) => (b.soldDate||"").localeCompare(a.soldDate||""));
  const wishes = all("wish").filter(w => !w.bought), got = all("wish").filter(w => w.bought);
  const order = {"Really want":0, "Would be nice":1, "One day":2};
  wishes.sort((a,b) => (order[a.want]??1) - (order[b.want]??1) || (Number(a.price)||0) - (Number(b.price)||0));
  const sum = l => l.reduce((s, x) => s + (Number(x) || 0), 0);
  const tab = lsGet("lp-sub-sell","sell");
  $("#hdr-action").append(tab === "wish" ? addBtn("Add", () => editWish(null)) : addBtn("Add", () => editSale(null)));
  const sellCard = h("div",{class:"card c-sell"},
    h("div",{class:"sell-stats"},
      h("div",{class:"stat"}, h("b",null, String(open.length)), h("span",{class:"muted small"},"to sell")),
      h("div",{class:"stat"}, h("b",null, R(sum(open.map(x => x.price)))), h("span",{class:"muted small"},"asking")),
      h("div",{class:"stat"}, h("b",null, R(sum(sold.map(x => x.soldFor)))), h("span",{class:"muted small"},"made so far"))),
    open.length ? h("div",{class:"list"}, open.map(x => h("div",{class:"item sell-row"}, sellThumb(x),
      h("div",{class:"grow"}, h("div",{class:"t"}, x.title), h("div",{class:"small muted"}, [x.price ? R(x.price) : null, x.where].filter(Boolean).join(" · ")), extraView(x),
        h("span",{class:"chip"+(x.status === "Listed" ? " ok" : "")}, x.status || "Still to list")),
      h("div",{class:"sell-act"},
        x.status !== "Listed" ? h("button",{type:"button",class:"btn small",onclick:()=>put(x.id, {...x, status:"Listed", listed:todayStr(), kind:"sale"})},"Listed") : null,
        h("button",{type:"button",class:"btn primary small",onclick:()=>markSold(x)},"Sold"),
        h("button",{type:"button",class:"btn ghost small",onclick:()=>editSale(x)},"Edit")))))
      : h("div",{class:"empty"},"Add things you want to sell, like clothes and toys Lienke has outgrown. Tap Sold when they go and I'll add the money to your income."));
  sellCard.dataset.tab = "sell";
  const wishCard = h("div",{class:"card c-sell"},
    h("div",{class:"row between"}, h("h2",null,"Wishlist"), wishes.length ? h("span",{class:"chip"}, "About "+R(sum(wishes.map(w => w.price)))) : null),
    wishes.length ? h("div",{class:"list"}, wishes.map(w => h("div",{class:"item"},
      h("input",{type:"checkbox",class:"check","aria-label":"Got it: "+w.title,onchange:async()=>{ await put(w.id, {...w, bought:todayStr(), kind:"wish"}); celebrate("Enjoy your "+w.title+"!"); }}),
      h("div",{class:"grow"}, h("div",{class:"t"}, w.title), h("div",{class:"small muted"}, [w.price ? R(w.price) : null, w.for && w.for !== "Me" ? "for "+w.for : null, w.want].filter(Boolean).join(" · ")),
        w.link && /^https:\/\//.test(w.link) ? h("a",{class:"file small",href:w.link,target:"_blank",rel:"noopener"},"Open link") : null,
        w.notes ? h("div",{class:"small"}, w.notes) : null, extraView(w)),
      h("div",{class:"sell-act"},
        w.price ? h("button",{type:"button",class:"btn small",onclick:async()=>{ const id = "goal-"+uid(); await put(id, {kind:"goal", name:w.title, target:Number(w.price), saved:0}); toast("Savings goal added under Money"); }},"Save for it") : null,
        h("button",{type:"button",class:"btn ghost small",onclick:()=>editWish(w)},"Edit")))))
      : h("div",{class:"empty"},"Things you'd like one day. Tick them off when you get them."));
  wishCard.dataset.tab = "wish";
  const soldCard = h("div",{class:"card c-sell"}, h("h2",null,"Sold"),
    sold.length ? h("div",{class:"list"}, sold.map(x => h("div",{class:"item"}, sellThumb(x),
      h("div",{class:"grow"}, h("div",{class:"t"}, x.title), h("div",{class:"small muted"}, (x.soldDate ? niceY(x.soldDate) : "")+(x.where ? " · "+x.where : ""))),
      h("b",null, R(x.soldFor||0)), h("button",{type:"button",class:"btn ghost small",onclick:()=>editSale(x)},"Edit"))))
      : h("div",{class:"empty"},"Nothing sold yet."),
    got.length ? [h("div",{class:"eyebrow",style:"margin-top:8px"},"Wishes you got"), h("div",{class:"list"}, got.map(w => h("div",{class:"item done"}, h("div",{class:"grow t"}, w.title), h("span",{class:"small muted"}, niceY(w.bought)),
      h("button",{type:"button",class:"btn ghost small",onclick:()=>put(w.id, {...w, bought:null, kind:"wish"})},"Undo"))))] : null);
  soldCard.dataset.tab = "sold";
  const tips = tipCard("Selling tips", SELL_TIPS, "sell"); tips.dataset.tab = "sell";
  return subTabs([sellCard, wishCard, soldCard, tips], "sell", [["sell","To sell"],["wish","Wishlist"],["sold","Sold"]], el => el.dataset.tab);
}
VIEWS.sell = viewSell; TITLES.sell = "Buy & sell"; UNDER_MORE.push("sell");
TAB_CHOICES.push("sell");
{ const i = MORE.findIndex(m => m.v === "documents"); MORE.splice(i < 0 ? MORE.length : i, 0, {v:"sell", name:"Buy and sell", sub:"Things to sell and your wishlist"}); }
Object.assign(KIND_PAGE, {sale:"sell", wish:"sell"}); Object.assign(KIND_LABEL, {sale:"To sell", wish:"Wishlist"});
// More hub: give the newer pages their colour and icon
const _viewMore2 = viewMore;
viewMore = function(){
  const out = _viewMore2();
  const fix = { sell:"sell", share:"lienke", settings:"today" };
  (Array.isArray(out) ? out : [out]).forEach(n => { if (n instanceof Element) n.querySelectorAll("a.hub").forEach(a => { const v = a.getAttribute("href").slice(1); if (fix[v]){ a.className = "card hub c-"+fix[v]; const o = a.querySelector(".ico"); if (o) o.replaceWith(icon(fix[v] === "today" ? "today" : fix[v], "orb")); } }); });
  return out;
};
VIEWS.more = viewMore;

/* ===== Money lock: a PIN that keeps the Money page private on this phone ===== */
const ML = { until:0 };
const mlCfg = () => { try { return JSON.parse(lsGet("lp-mpin","null")); } catch(e){ return null; } };
const moneyLocked = () => !!mlCfg() && Date.now() > ML.until;
const unlockMoney = () => { ML.until = Date.now() + 5*60000; };
async function pinHash(pin, salt){
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2", salt:new TextEncoder().encode(salt), iterations:150000, hash:"SHA-256"}, k, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2,"0")).join("");
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") ML.until = 0; });
addEventListener("hashchange", () => { if (ML.until && current() !== "money") ML.until = Math.min(ML.until, Date.now() + 60000); });
function pinPad(title, sub, onDone, extra){
  let val = "";
  const dots = h("div",{class:"pin-dots","aria-live":"polite"});
  const paint = () => { dots.replaceChildren(...[0,1,2,3].map(i => h("span",{class: i < val.length ? "on" : ""}))); dots.setAttribute("aria-label", val.length+" of 4 digits"); };
  const press = async d => { if (d === "del"){ val = val.slice(0,-1); paint(); return; } if (val.length >= 4) return; val += d; paint();
    if (val.length === 4){ const v = val; setTimeout(async () => { const ok = await onDone(v); if (!ok){ val = ""; paint(); dots.classList.remove("shake"); void dots.offsetWidth; dots.classList.add("shake"); } }, 120); } };
  paint();
  return h("div",{class:"card c-money lockcard pin-card"},
    icon("money","orb big"), h("h2",null,title), sub ? h("div",{class:"muted small",style:"text-align:center"}, sub) : null, dots,
    h("div",{class:"pin-pad"}, ["1","2","3","4","5","6","7","8","9","","0","del"].map(d => d === "" ? h("span") :
      h("button",{type:"button",class:"pin-key","aria-label":d === "del" ? "Delete" : d,onclick:()=>press(d)}, d === "del" ? "⌫" : d))),
    extra || null);
}
function moneyLockView(){
  const c = mlCfg();
  const forgot = h("div",{class:"small",style:"text-align:center"},
    h("button",{type:"button",class:"btn ghost small",onclick:()=>{ forgot.replaceChildren(h("div",{class:"muted small"},"Forgot your PIN? You can switch the lock off. Your money info stays, and you can set a new PIN in Settings."),
      h("button",{type:"button",class:"btn small",onclick:()=>{ lsSet("lp-mpin","null"); try { localStorage.removeItem("lp-mpin"); } catch(e){} toast("Money lock is off. Set a new PIN in Settings."); render(); }},"Switch the lock off")); }},"Forgot PIN?"));
  return [pinPad("Money is locked", "Enter your 4-digit PIN", async v => { if (await pinHash(v, c.salt) === c.hash){ unlockMoney(); render(); return true; } toast("That's not the right PIN."); return false; }, forgot)];
}
const _viewMoney9 = viewMoney;
viewMoney = function(){
  if (moneyLocked()) return moneyLockView();
  const out = _viewMoney9();
  const ha = $("#hdr-action");
  if (ha) ha.prepend(mlCfg() ? h("button",{type:"button",class:"btn ghost small",title:"Lock Money now",onclick:()=>{ ML.until = 0; render(); }},"🔒 Lock")
    : h("button",{type:"button",class:"btn ghost small",title:"Lock Money with a PIN",onclick:setPinFlow},"🔒 Set PIN"));
  return out;
};
VIEWS.money = viewMoney;
// Hide money details elsewhere while it's locked
const _timeline9 = timeline;
timeline = function(){ const out = _timeline9(); return moneyLocked() ? out.filter(x => x.cat !== "Money") : out; };
const _attentionCard9 = attentionCard;
attentionCard = function(){ const c = _attentionCard9(); if (c && moneyLocked()){ c.querySelectorAll(".attn-row.c-money").forEach(r => r.remove()); if (!c.querySelector(".attn-row")) return null; } return c; };
const _searchIndex9 = searchIndex;
searchIndex = function(){ const out = _searchIndex9(); return moneyLocked() ? out.filter(r => r.page !== "money" || r.kind === "page") : out; };
const _viewToday9 = viewToday;
viewToday = function(){
  const out = _viewToday9();
  if (moneyLocked() && Array.isArray(out)) out.flat(Infinity).forEach(n => { if (n instanceof Element) n.querySelectorAll('a.tile[href="#money"]').forEach(t => t.replaceWith(tile("money","money","Money","Locked","tap to open","#money"))); });
  return out;
};
VIEWS.today = viewToday;
const _viewWeek9 = viewWeek;
viewWeek = function(){
  const out = _viewWeek9();
  if (moneyLocked()) (Array.isArray(out) ? out.flat(Infinity) : [out]).forEach(n => { if (!(n instanceof Element)) return; [...n.querySelectorAll("*")].filter(e => e.children.length === 0 && /^Money left this month$/.test(e.textContent)).forEach(e => { const row = e.parentElement; [...row.children].forEach(ch => { if (ch !== e) ch.textContent = "Locked"; }); }); });
  return out;
};
VIEWS.week = viewWeek;
// Settings: set, change or remove the PIN
function setPinFlow(){
  let first = null;
  const dlgBody = () => { const f = $("#dlg-form"); f.replaceChildren(
    pinPad(first ? "Type it again" : "Choose a 4-digit PIN", first ? "To make sure it's right" : "Pick something other people won't guess", async v => {
      if (!first){ first = v; dlgBody(); return true; }
      if (v !== first){ toast("Those didn't match. Try again."); first = null; dlgBody(); return true; }
      const salt = uid(); lsSet("lp-mpin", JSON.stringify({salt, hash: await pinHash(v, salt)})); ML.until = 0; $("#dlg").close(); toast("Money is now locked with your PIN"); render(); return true; }),
    h("div",{class:"row",style:"justify-content:center"}, h("button",{type:"button",class:"btn ghost",onclick:()=>$("#dlg").close()},"Cancel"))); };
  dlgBody(); $("#dlg-form").onsubmit = e => e.preventDefault(); $("#dlg").showModal();
}
function removePinFlow(){
  const c = mlCfg(), f = $("#dlg-form");
  f.replaceChildren(pinPad("Enter your PIN", "To switch the Money lock off", async v => { if (await pinHash(v, c.salt) !== c.hash){ toast("That's not the right PIN."); return false; } try { localStorage.removeItem("lp-mpin"); } catch(e){} $("#dlg").close(); toast("Money lock is off"); render(); return true; }),
    h("div",{class:"row",style:"justify-content:center"}, h("button",{type:"button",class:"btn ghost",onclick:()=>$("#dlg").close()},"Cancel")));
  f.onsubmit = e => e.preventDefault(); $("#dlg").showModal();
}
const _viewSettings9 = viewSettings;
viewSettings = function(){
  const out = _viewSettings9(), on = !!mlCfg();
  out.splice(1, 0, h("div",{class:"card c-money"},
    h("div",{class:"row between"}, h("h2",null,"Money lock"), on ? h("span",{class:"chip ok"},"On") : null),
    h("div",{class:"small"},"Keep your Money page private with a 4-digit PIN. It locks again when you leave the app or after a few minutes, and amounts are hidden on Today and in search."),
    h("div",{class:"muted small"},"This keeps people who pick up your phone out. It isn't bank-level security, so don't store bank passwords here. Use Passwords for those."),
    h("div",{class:"row"}, on ? [h("button",{type:"button",class:"btn",onclick:setPinFlow},"Change PIN"), h("button",{type:"button",class:"btn ghost",onclick:removePinFlow},"Switch off")]
      : h("button",{type:"button",class:"btn primary",onclick:setPinFlow},"Set a PIN"))));
  return out;
};
VIEWS.settings = viewSettings;

/* ===== Share into the app: files and links from WhatsApp, Gmail, Photos… ===== */
const INBOX = { items:[] };
const inboxDb = () => new Promise((res, rej) => { const r = indexedDB.open("lp-inbox", 1); r.onupgradeneeded = () => r.result.createObjectStore("items"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function inboxLoad(){ try { const d = await inboxDb(); INBOX.items = await new Promise((res, rej) => { const out = []; const c = d.transaction("items").objectStore("items").openCursor(); c.onsuccess = () => { const cur = c.result; if (cur){ out.push(cur.value); cur.continue(); } else res(out); }; c.onerror = () => rej(c.error); }); INBOX.items.sort((a,b) => b.at - a.at); } catch(e){ INBOX.items = []; } }
async function inboxRemove(id){ try { const d = await inboxDb(); await new Promise(res => { const t = d.transaction("items","readwrite"); t.objectStore("items").delete(id); t.oncomplete = res; t.onerror = res; }); } catch(e){} INBOX.items = INBOX.items.filter(x => x.id !== id); }
const sharedName = x => { const raw = (x.title || (x.name ? x.name.replace(/\.[a-z0-9]{2,4}$/i,"").replace(/[_-]+/g," ") : "") || x.text || "Shared item").trim(); return raw.slice(0, 80); };
const sharedText = x => [x.text, x.url].filter(Boolean).join("\n");
const DEST = [
  {k:"school", label:"Lienke: school", sec:"lienke", go:"daughter", sub:"school"},
  {k:"record", label:"Medical record", sec:"medical", go:"medical", sub:"records"},
  {k:"doc", label:"Documents", sec:"documents", go:"documents"},
  {k:"memory", label:"Lienke's photo diary", sec:"lienke", go:"daughter", sub:"diary", img:true},
  {k:"sale", label:"Buy & sell", sec:"sell", go:"sell", sub:"sell"},
  {k:"task", label:"A task", sec:"tasks", go:"tasks"}
];
function fileInfo(x){ return x.assetId ? {assetId:x.assetId, assetName:x.name} : {}; }
function saveShared(x, dest){
  const t = sharedName(x), txt = sharedText(x), d = todayStr();
  const done = async (doc, id) => { await put(id, {...doc, ...fileInfo(x)}); await inboxRemove(x.id); if (dest.sub) lsSet("lp-sub-"+dest.go, dest.sub);
    toast("Saved to "+dest.label, async () => { await del(id); }); location.hash = "#" + dest.go; };
  if (dest.k === "school") openForm("Save to Lienke's school", [
      {k:"type",l:"Type",t:"select",opts:["Invoice","Newsletter","Information","Other"],def:/invoice|statement|fee|account/i.test(t+" "+txt) ? "Invoice" : /newsletter|news/i.test(t+" "+txt) ? "Newsletter" : "Information"},
      {k:"title",l:"Title",req:true,def:t}, {k:"date",l:"Date",t:"date",def:d}, {k:"amount",l:"Amount in rand (invoices)",t:"number",step:"0.01",min:0}, {k:"text",l:"Details",t:"textarea",def:txt}],
    null, o => done({...o, paid:false, kind:"school"}, "school-"+uid()));
  else if (dest.k === "record") openForm("Save as a medical record", [
      {k:"type",l:"Type",t:"select",opts:["Script","Doctor's note","Medical aid","Doctor","Test result","Other"],def:/script|rx|prescription/i.test(t) ? "Script" : "Doctor's note"},
      {k:"title",l:"Title",req:true,def:t}, {k:"date",l:"Date",t:"date",def:d}, {k:"text",l:"Details",t:"textarea",def:txt}],
    null, o => done({...o, kind:"record"}, "rec-"+uid()));
  else if (dest.k === "doc") openForm("Save to Documents", [
      {k:"cat",l:"Category",t:"select",opts:docCats()}, {k:"title",l:"Document",req:true,def:t}, {k:"expires",l:"Expiry date (optional)",t:"date"}, {k:"notes",l:"Notes",t:"textarea",def:txt}],
    null, o => done({...o, kind:"doc"}, "doc-"+uid()));
  else if (dest.k === "memory") openForm("Add to the photo diary", [
      {k:"title",l:"What happened?",req:true,def:x.title || ""}, {k:"date",l:"Date",t:"date",req:true,def:d}, {k:"note",l:"A few words",t:"textarea",def:x.text || ""}],
    null, o => done({...o, kind:"memory"}, "memory-"+uid()));
  else if (dest.k === "sale") openForm("Something to sell", [
      {k:"title",l:"What is it?",req:true,def:x.title || ""}, {k:"price",l:"Asking price (R)",t:"number",min:0,step:"1"}, {k:"notes",l:"Notes",t:"textarea",def:txt}],
    null, o => done({...o, status:"Still to list", kind:"sale"}, "sale-"+uid()));
  else openForm("Make it a task", [
      {k:"title",l:"Task",req:true,def:t}, {k:"cat",l:"Category",t:"select",opts:taskCats()}, {k:"due",l:"Due date (optional)",t:"date"}, {k:"notes",l:"Notes",t:"textarea",def:txt}],
    null, o => done({...o, done:false, kind:"task"}, "task-"+uid()));
}
function sharedPreview(x){
  const box = h("div",{class:"sell-pic in-pic"});
  if (x.assetId && /^image\//.test(x.type)) LP_FILES.get(x.assetId).then(b => { if (b){ const img = h("img",{alt:""}); img.src = URL.createObjectURL(b); box.replaceChildren(img); } }).catch(()=>{});
  else box.append(h("span",{class:"in-ext"}, x.assetId ? (/pdf/.test(x.type) ? "PDF" : "File") : "Text"));
  return box;
}
function viewInbox(){
  if (!INBOX.items.length) return [h("div",{class:"card"}, h("h2",null,"Nothing to sort"),
    h("div",{class:"small"},"To save a newsletter, invoice, photo or PDF here: in WhatsApp, Gmail, Photos or Files, tap Share, then pick Life Planner. It lands here and you choose where it goes."),
    h("div",{class:"muted small"},"Don't see Life Planner in the share menu? Remove the app's icon from your home screen and add it again from Chrome, then it shows up."))];
  return [h("div",{class:"muted small",style:"padding:0 4px"},"Choose where each shared item should go."),
    INBOX.items.map(x => h("div",{class:"card c-today in-card"},
      h("div",{class:"row",style:"flex-wrap:nowrap;gap:12px;align-items:flex-start"}, sharedPreview(x),
        h("div",{class:"grow",style:"min-width:0"}, h("div",{class:"t",style:"overflow-wrap:anywhere"}, sharedName(x)), sharedText(x) && sharedText(x) !== sharedName(x) ? h("div",{class:"small muted",style:"overflow-wrap:anywhere;white-space:pre-wrap"}, sharedText(x).slice(0, 200)) : null,
          h("div",{class:"small muted"}, "Shared "+new Date(x.at).toLocaleString("en-ZA",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})))),
      h("div",{class:"eyebrow"},"Save to"),
      h("div",{class:"in-dest"}, DEST.filter(dd => !dd.img || (x.assetId && /^image\//.test(x.type))).map(dd => h("button",{type:"button",class:"btn small c-"+dd.sec,onclick:()=>saveShared(x, dd)}, icon(dd.sec === "sell" ? "sell" : dd.sec,"orb tiny"), dd.label))),
      h("div",null, h("button",{type:"button",class:"btn ghost small",onclick:async()=>{ await inboxRemove(x.id); if (x.assetId) try { const d = await new Promise((res, rej) => { const r = indexedDB.open("lp-files", 1); r.onsuccess = () => res(r.result); r.onerror = rej; }); d.transaction("files","readwrite").objectStore("files").delete(x.assetId); } catch(e){} toast("Removed"); render(); }},"Don't keep it"))))];
}
VIEWS.inbox = viewInbox; TITLES.inbox = "Shared with the app"; UNDER_MORE.push("inbox"); SEC.inbox = "today";
const _attentionCard10 = attentionCard;
attentionCard = function(){
  const c = _attentionCard10(), n = INBOX.items.length; if (!n) return c;
  const row = h("a",{class:"item attn-row c-today",href:"#inbox"}, icon("today","orb small"), h("div",{class:"grow"}, h("div",{class:"t"}, n+" shared item"+(n===1?"":"s")+" to sort"), h("div",{class:"small muted"},"Choose where they go")), h("span",{class:"attn-go","aria-hidden":"true"},"›"));
  if (c){ c.querySelector(".list").prepend(row); return c; }
  return h("div",{class:"card attn"}, h("h2",null,"Needs attention"), h("div",{class:"list"}, row));
};
inboxLoad().then(() => { if (INBOX.items.length) render(); });
addEventListener("hashchange", () => { if (current() === "inbox" || current() === "today") inboxLoad().then(() => { if (current() === "inbox" || current() === "today") render(); }); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") inboxLoad().then(render); });

/* ===== Gentle self-care: water, a short walk, bed on time ===== */
const CARE = [
  {k:"water", name:"Drink water", ico:"💧", times:["10:00","13:00","16:00"], note:"A glass of water. Staying hydrated helps with headaches and tiredness."},
  {k:"walk", name:"Short walk", ico:"🌿", times:["16:30"], note:"10 minutes outside, with Lienke in the pram or Zubi on the lead."},
  {k:"bed", name:"Bed on time", ico:"🌙", times:["21:30"], note:"Start winding down. Good sleep is one of the best seizure protections."}
];
const careCfg = () => items.get("selfcare") || {kind:"selfcare"};
const careDay = () => items.get("care-"+todayStr()) || {kind:"care", date:todayStr(), water:0};
const saveCareDay = o => put("care-"+todayStr(), {...careDay(), ...o, kind:"care", date:todayStr()});
function careStrip(){
  const c = careCfg(), d = careDay(), hr = new Date().getHours(), on = k => (c[k] || {}).on !== false;
  const goal = 6, w = Math.min(goal, d.water || 0);
  const chips = [];
  if (on("water")) chips.push(h("button",{type:"button",class:"care-chip"+(w >= goal ? " done" : ""),onclick:()=>{ saveCareDay({water:(d.water||0)+1}); if ((d.water||0)+1 === goal) celebrate("6 glasses today. Well done!"); },"aria-label":"Add a glass of water"},
    h("span",{class:"care-e"},"💧"), h("span",null, w+" of "+goal+" glasses"), h("span",{class:"care-plus"},"+")));
  if (on("walk")) chips.push(h("button",{type:"button",class:"care-chip"+(d.walk ? " done" : ""),onclick:()=>{ saveCareDay({walk:!d.walk}); if (!d.walk) celebrate("Lovely. Fresh air helps."); }},
    h("span",{class:"care-e"},"🌿"), h("span",null, d.walk ? "Walk done" : "Short walk")));
  if (on("bed") && hr >= 17) chips.push(h("div",{class:"care-chip soft"}, h("span",{class:"care-e"},"🌙"), h("span",null, "Bed by "+(((c.bed||{}).times||[])[0] || "21:30"))));
  if (!chips.length) return null;
  return h("div",{class:"care-strip"}, chips);
}
async function careReminders(){
  const c = careCfg(), done = [], failed = [];
  for (const n of CARE){ const cf = c[n.k] || {}; if (cf.on === false) continue;
    for (const t of (cf.times || n.times)){ const r = await addToGoogle({title:n.ico+" "+n.name, date:todayStr(), time:t, notes:n.note, reminders:[0], rrule:"RRULE:FREQ=DAILY"}); (r.ok ? done : failed).push(n.name+" "+t); if (!r.ok) break; } }
  await put("selfcare", {...careCfg(), gcal:todayStr(), kind:"selfcare"});
  toast(failed.length ? "Some reminders didn't save: "+failed.join(", ") : "Daily nudges are in your Google Calendar");
}
function careCard(){
  const c = careCfg();
  return h("div",{class:"card c-week"},
    h("h2",null,"Gentle nudges"),
    h("div",{class:"small"},"Little reminders to look after yourself. Choose which ones and when."),
    h("div",{class:"list"}, CARE.map(n => { const cf = c[n.k] || {}, on = cf.on !== false, times = (cf.times || n.times).join(", ");
      return h("div",{class:"item"},
        h("input",{type:"checkbox",class:"check","aria-label":n.name,checked:on,onchange:ev=>put("selfcare", {...careCfg(), [n.k]:{...(careCfg()[n.k]||{}), on:ev.target.checked}, kind:"selfcare"})}),
        h("div",{class:"grow"}, h("div",{class:"t"}, n.ico+" "+n.name), h("div",{class:"small muted"}, times)),
        h("button",{type:"button",class:"btn ghost small",onclick:()=>openForm(n.name+" times", [{k:"times",l:"Times (comma between them)",def:times,ph:"e.g. 10:00, 15:00"}], null, async o => {
          const ts = String(o.times||"").split(/[,\s]+/).map(x => x.trim()).filter(x => /^\d{1,2}:\d{2}$/.test(x)).map(x => x.padStart(5,"0"));
          await put("selfcare", {...careCfg(), [n.k]:{...(careCfg()[n.k]||{}), times: ts.length ? ts : n.times}, kind:"selfcare"}); })},"Times")); })),
    h("div",{class:"row"}, h("button",{type:"button",class:"btn primary",onclick:careReminders}, c.gcal ? "Update phone reminders" : "Turn on phone reminders")),
    h("div",{class:"muted small"}, c.gcal ? "Reminders were added to Google Calendar on "+niceY(c.gcal)+". After changing times, delete the old “💧 Drink water” style events in Google Calendar, then tap Update." : "Reminders go into Google Calendar as daily events, so your phone pings you even when the app is closed."));
}

/* ===== Week at a glance ===== */
function viewGlance(){
  const t = todayStr(), tl = timeline(), ws = weekStart(t);
  const plan = d => (((items.get("meals-"+weekStart(d))||{}).days||{})[d]) || {};
  const tasks = all("task").filter(x => !x.done && x.due);
  return [0,1,2,3,4,5,6].map(i => { const d = addDays(t, i), ev = tl.filter(x => x.date === d && x.cat !== "Task"), tk = tasks.filter(x => i === 0 ? x.due <= d : x.due === d), m = plan(d);
    const empty = !ev.length && !tk.length && !m.dinner && !m.lienke;
    return h("div",{class:"card glance-day"+(i === 0 ? " today" : "")},
      h("div",{class:"row between"}, h("button",{type:"button",class:"btn ghost small glance-add","aria-label":"Add something on "+d,onclick:()=>addForDay(d)},"+ Add"), h("h2",null, i === 0 ? "Today" : i === 1 ? "Tomorrow" : ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][parse(d).getDay()]), h("span",{class:"muted small"}, parse(d).getDate()+" "+MON[parse(d).getMonth()])),
      empty ? h("div",{class:"muted small"},"Nothing planned. A gentle day.") : h("div",{class:"list"},
        ev.map(x => h("div",{class:"item c-"+(CAT_SEC[x.cat]||"calendar")}, icon(CAT_SEC[x.cat]||"calendar","orb tiny"), h("div",{class:"grow t"}, x.title), x.time ? h("span",{class:"small muted"}, x.time) : null)),
        tk.map(x => h("div",{class:"item c-tasks"}, h("input",{type:"checkbox",class:"check","aria-label":"Done: "+x.title,onchange:()=>put(x.id, {...x, done:true})}), h("div",{class:"grow t"}, x.title), x.due < t ? h("span",{class:"chip warn"},"overdue") : null)),
        m.dinner || m.lienke ? h("div",{class:"item c-cooking"}, icon("cooking","orb tiny"), h("div",{class:"grow small"}, [m.dinner ? "Dinner: "+m.dinner : null, m.lienke ? (profile().childName||"Lienke")+": "+m.lienke : null].filter(Boolean).join(" · "))) : null)); });
}
function addForDay(d){
  const f = $("#dlg-form"), lbl = d === todayStr() ? "today" : d === addDays(todayStr(),1) ? "tomorrow" : ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][parse(d).getDay()]+" "+parse(d).getDate()+" "+MON[parse(d).getMonth()];
  const go = (fn, field) => { $("#dlg").close(); setTimeout(() => { fn(null); setTimeout(() => { const el = $("#"+field); if (el){ el.value = d; el.dispatchEvent(new Event("input")); } }, 30); }, 60); };
  f.onsubmit = e => e.preventDefault();
  f.replaceChildren(h("h2",null,"Add for "+lbl),
    h("div",{class:"qa-grid"},
      h("button",{type:"button",class:"qa c-tasks",onclick:()=>go(editTask,"f_due")}, icon("tasks","orb small"), h("span",null,"Task")),
      h("button",{type:"button",class:"qa c-calendar",onclick:()=>go(editEvent,"f_date")}, icon("calendar","orb small"), h("span",null,"Appointment or reminder")),
      h("button",{type:"button",class:"qa c-cooking",onclick:()=>{ $("#dlg").close(); location.hash = "#meals"; }}, icon("cooking","orb small"), h("span",null,"Meal"))),
    h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{class:"btn",type:"button",onclick:()=>$("#dlg").close()},"Close")));
  $("#dlg").showModal();
}
const _viewGlanceAdd = viewGlance;
viewGlance = function(){ const ha = $("#hdr-action"); if (ha) ha.append(addBtn("Add",()=>addForDay(todayStr()))); return _viewGlanceAdd(); };
VIEWS.glance = viewGlance; TITLES.glance = "This week"; UNDER_MORE.push("glance"); SEC.glance = "calendar";

/* ===== Simple Today ===== */
const simpleToday = () => lsGet("lp-today-mode","simple") === "simple";
const _viewToday11 = viewToday;
viewToday = function(){
  const full = _viewToday11();
  if (!simpleToday() || !Array.isArray(full)) return full;
  const flat = full.flat(Infinity).filter(n => n instanceof Element);
  const hero = flat.find(n => n.classList.contains("hero")), attn = flat.find(n => n.classList.contains("attn")), doses = flat.find(n => n.id === "today-doses"), pins = flat.find(n => n.classList.contains("pins")), inst = flat.find(n => /Add to your home screen|Install/i.test(headOf(n)));
  const t = todayStr(), tm = addDays(t, 1), tl = timeline();
  const tasks = all("task").filter(x => !x.done);
  const dayList = (d, isToday) => { const ev = tl.filter(x => x.date === d && x.cat !== "Task"), tk = tasks.filter(x => x.due && (isToday ? x.due <= d : x.due === d));
    return { n: ev.length + tk.length, el: h("div",{class:"list"},
      ev.map(evRow),
      tk.map(x => h("div",{class:"item c-tasks"}, h("input",{type:"checkbox",class:"check","aria-label":"Done: "+x.title,onchange:()=>put(x.id, {...x, done:true})}), h("div",{class:"grow"}, h("div",{class:"t"}, x.title), h("div",{class:"small muted"}, x.due < t ? "Overdue" : "Task")))) )}; };
  const td = dayList(t, true), tmr = dayList(tm, false);
  const go = goList().map(v => [v, goLabel(v), SEC[v] || "today"]);
  const checked = all("health").some(x => x.date === t);
  return [
    hero,
    careStrip(),
    attn,
    doses,
    h("div",{class:"card c-today"}, h("h2",null,"Today"), td.n ? td.el : h("div",{class:"muted small"},"Nothing else due today. Breathe.")),
    h("div",{class:"card c-calendar"}, h("div",{class:"row between"}, h("h2",null,"Tomorrow"), h("a",{href:"#glance",class:"btn ghost small"},"Whole week")), tmr.n ? tmr.el : h("div",{class:"muted small"},"Nothing planned yet.")),
    checked ? null : h("button",{type:"button",class:"card c-medical checkin-row",onclick:()=>logHealth()}, icon("medical","orb small"), h("div",{class:"grow"}, h("div",{class:"t"},"How are you today?"), h("div",{class:"small muted"},"3 taps")), h("span",{class:"attn-go","aria-hidden":"true"},"›")),
    h("div",{class:"go-row",role:"navigation","aria-label":"Go to"}, go.map(([v, l, s]) => h("a",{href:"#"+v,class:"go c-"+s}, icon(s,"orb small"), h("span",null,l)))),
    h("div",{style:"text-align:right;margin-top:-6px"}, h("button",{type:"button",class:"btn ghost small",onclick:arrangeGo},"⇅ Arrange buttons")),
    pins, inst,
    weeklyIdeaCard(true), todayLessonCard(),
    h("div",{style:"text-align:center"}, h("button",{type:"button",class:"btn ghost small",onclick:()=>{ lsSet("lp-today-mode","full"); render(); }},"Show the full Today page"))
  ].filter(Boolean);
};
VIEWS.today = viewToday;

/* ===== A simpler More menu, in groups ===== */
viewMore = function(){
  const nm = v => v === "daughter" ? (profile().childName||"Lienke") : v === "zubi" ? ((items.get("pet")||{}).name||"Zubi") : (TITLES[v] || v);
  const groups = [
    ["Family", [["daughter","lienke","Milestones, health, food, school"],["zubi","zubi","Vet, medicine, tips"],["share","lienke","Send info to family"]]],
    ["Money", [["money","money","Budget, bills, savings"],["sell","sell","To sell and wishlist"]]],
    ["Home", [["car","car","Services, licence, km"],["documents","documents","IDs, cards, papers"]]],
    ["Food", [["pantry","cooking","What I have, and what I can make"],["meals","cooking","This week's meals and shopping"],["cooking","cooking","Recipes and lessons"]]],
    ["Me", [["ask","ask","Ask me anything"],["news","news","Today's news, with AI first"],["glance","calendar","The next 7 days"],["week","week","How last week went"],["move","move","Walks, workouts, weekly goal"],["mind","mind","Breathe, meditate, rewire your brain"],["review","week","How the month went"],["passwords","passwords","Locked password vault"]]],
    ["App", [["settings","today","Look, bottom bar, money lock"],["backup","documents","Sync and backup"]].concat(INBOX.items.length ? [["inbox","today", INBOX.items.length+" shared to sort"]] : [])]
  ];
  return groups.map(([g, rows]) => h("div",{class:"card more-group"}, h("div",{class:"eyebrow"}, g),
    h("div",{class:"list"}, rows.filter(([v]) => VIEWS[v]).map(([v, s, sub]) => h("a",{href:"#"+v,class:"item more-row c-"+s}, icon(v === "meals" ? "meals" : v === "backup" ? "backup" : s, "orb small"),
      h("div",{class:"grow"}, h("div",{class:"t"}, nm(v)), h("div",{class:"small muted"}, sub)), h("span",{class:"attn-go","aria-hidden":"true"},"›"))))));
};
VIEWS.more = viewMore;
TITLES.backup = TITLES.backup || "Backup";
// Settings: Today style and nudges
const _viewSettings11 = viewSettings;
viewSettings = function(){
  const out = _viewSettings11(), simple = simpleToday();
  out.splice(1, 0, h("div",{class:"card"}, h("h2",null,"Today page"),
    h("div",{class:"filters"}, [["simple","Simple"],["full","Everything"]].map(([k, l]) => h("button",{type:"button","aria-pressed":String((k === "simple") === simple),onclick:()=>{ lsSet("lp-today-mode", k); render(); }}, l))),
    h("div",{class:"muted small"},"Simple shows just today, tomorrow and quick links. Everything shows all the tiles and cards.")), careCard());
  return out;
};
VIEWS.settings = viewSettings;

/* ===== Grocery prices per shop ===== */
const SHOPS = ["Checkers","Shoprite","Pick n Pay","Woolworths","Spar","Boxer","Usave","Clicks","Dis-Chem","Makro","Other"];
const itemKey = s => String(s||"").toLowerCase().replace(/\(.*?\)/g," ")
  .replace(/^\s*(a few|a little|a handful of|handful of|half a|half|quarter of an?|some)\s+/, "")
  .replace(/^\s*[\d½¼¾.,\/\s-]+\s*(kg|g|ml|l|litres?|tbsp|tsp|cups?|tins?|packs?|packets?|slices?|bags?|bunch|x)?\b\s*(of\s+)?/, "")
  .replace(/^\s*(slices?|cups?|tins?|tbsp|tsp|packs?|packets?|pieces?|bunch|bags?|cans?)\s+(of\s+)?/, "")
  .replace(/,.*$/, "").replace(/\b(chopped|grated|cubed|cooked|ripe|small|large|big|fresh|frozen)\b/g," ").replace(/\s+/g," ").trim();
function pricesFor(name){
  const k = itemKey(name); if (!k) return [];
  const latest = {};
  for (const p of all("price")) if (p.key === k && (!latest[p.shop] || p.date >= latest[p.shop].date)) latest[p.shop] = p;
  return Object.values(latest).sort((a,b) => a.price - b.price);
}
function logPrice(name, after){
  const last = all("price").filter(p => p.key === itemKey(name)).sort((a,b) => b.date.localeCompare(a.date))[0];
  openForm("Price of "+itemKey(name), [
    {k:"shop",l:"Shop",t:"select",opts:SHOPS,def:lsGet("lp-last-shop", last ? last.shop : "Checkers")},
    {k:"price",l:"Price (R)",t:"number",req:true,min:0,step:"0.01"},
    {k:"size",l:"Size (optional)",ph:"e.g. 1 kg, 6 pack",def:last && last.size || ""}
  ], null, async o => { lsSet("lp-last-shop", o.shop); const id = "price-"+uid(); await put(id, {kind:"price", key:itemKey(name), name:itemKey(name), shop:o.shop, price:Number(o.price)||0, size:o.size||"", date:todayStr()});
    const ps = pricesFor(name); toast(ps[0] && ps[0].shop !== o.shop && ps.length > 1 ? "Saved. It's cheaper at "+ps[0].shop+" ("+R2(ps[0].price)+")" : "Price saved", () => del(id)); if (after) after(); });
}
const R2 = n => "R "+(Number(n)||0).toFixed(2).replace(".",",");
function priceChip(name){
  const ps = pricesFor(name);
  return h("button",{type:"button",class:"price-chip"+(ps.length ? "" : " empty"),"aria-label":"Prices for "+name,onclick:ev=>{ ev.stopPropagation(); logPrice(name); }},
    ps.length ? [h("b",null, R2(ps[0].price)), h("span",null, ps[0].shop + (ps.length > 1 ? " · cheapest" : ""))] : h("span",null,"+ R"));
}
function listByShop(list){
  const open = list.filter(x => !x.done); if (open.length < 2) return null;
  const tot = {};
  for (const x of open) for (const p of pricesFor(x.t)){ tot[p.shop] = tot[p.shop] || {n:0, sum:0}; tot[p.shop].n++; tot[p.shop].sum += p.price; }
  const rows = Object.entries(tot).filter(([, v]) => v.n >= Math.max(2, Math.ceil(open.length/2))).sort((a,b) => b[1].n - a[1].n || a[1].sum - b[1].sum);
  if (!rows.length) return h("div",{class:"muted small"},"Tap “+ R” next to an item to save what it costs. Once you have prices from a few shops, I'll show where it's cheapest.");
  return h("div",{class:"shop-tot"}, h("div",{class:"eyebrow"},"This list at each shop"),
    rows.slice(0,4).map(([s, v], i) => h("div",{class:"row between small"}, h("span",null, s+(v.n < open.length ? " ("+v.n+" of "+open.length+" items)" : "")), h("b",{class: i === 0 && rows.length > 1 && rows[1][1].n === v.n ? "cheap" : ""}, R2(v.sum)))));
}
function pricesCard(){
  const keys = {}; for (const p of all("price")) (keys[p.key] = keys[p.key] || []).push(p);
  const q = h("input",{type:"search",placeholder:"Search prices…","aria-label":"Search prices",value:ui.priceQ||""});
  const body = h("div",{class:"list"});
  const draw = () => { const s = q.value.trim().toLowerCase(); ui.priceQ = q.value; const ks = Object.keys(keys).filter(k => !s || k.includes(s)).sort();
    body.replaceChildren(...(ks.length ? ks.slice(0, 40).map(k => { const ps = pricesFor(k);
      return h("details",{class:"item info"}, h("summary",null, h("span",{class:"t"}, k), h("span",{class:"small"}, h("b",null, R2(ps[0].price)), " "+ps[0].shop)),
        h("div",{class:"list"}, ps.map((p, i) => h("div",{class:"row between small"}, h("span",null, p.shop+(p.size ? " · "+p.size : "")+" · "+niceY(p.date)), h("b",{class: i === 0 && ps.length > 1 ? "cheap" : ""}, R2(p.price))))),
        h("div",{class:"row"}, h("button",{type:"button",class:"btn small",onclick:()=>logPrice(k)},"+ Add a price"),
          h("button",{type:"button",class:"btn ghost small",onclick:async()=>{ const old = keys[k]; for (const p of old) await del(p.id); toast("Removed "+k, async () => { for (const p of old){ const {id, ...rest} = p; await put(id, rest); } }); }},"Remove"))); })
      : [h("div",{class:"muted small"}, s ? "No prices saved for “"+s+"” yet." : "No prices yet. Tap “+ R” on the shopping list, or add one here.")])); };
  q.oninput = draw; draw();
  return h("div",{class:"card c-cooking"},
    h("div",{class:"row between"}, h("h2",null,"Prices"), h("button",{type:"button",class:"btn small",onclick:()=>openForm("Which item?", [{k:"n",l:"Item",req:true,ph:"e.g. Milk 2 L"}], null, o => setTimeout(() => logPrice(o.n), 80))},"+ Add")),
    h("div",{class:"muted small"},"What you paid at each shop, so you know where things are cheapest."), q, body);
}
const _viewMeals2 = viewMeals;
viewMeals = function(){
  const out = _viewMeals2(); if (!Array.isArray(out)) return out;
  const list = (items.get("shopping") || {}).list || [];
  const card = out.flat(Infinity).find(n => n instanceof Element && headOf(n).includes("Shopping list"));
  if (card){
    const rows = card.querySelectorAll(".list > .item");
    rows.forEach((r, i) => { if (list[i] && !list[i].done) r.append(priceChip(list[i].t)); });
    const tot = listByShop(list); const form = card.querySelector("form"); if (tot && form) form.after(tot);
    if (list.some(x => x.done)) { const clr = [...card.querySelectorAll("button")].find(b => /Clear ticked/.test(b.textContent));
      const pb = h("button",{class:"btn ghost",type:"button",title:"Move ticked items into your pantry",onclick:async()=>{ const got = list.filter(x => x.done).map(x => x.t); await pantryAdd(got); await put("shopping", {kind:"shopping", list:list.filter(x => !x.done)}); toast("Put " + got.length + " in the pantry"); }},"Into pantry");
      if (clr) clr.before(pb); }
    const i = out.indexOf(card); out.splice(i + 1, 0, pricesCard());
  } else out.push(pricesCard());
  return out;
};
VIEWS.meals = viewMeals;
Object.assign(KIND_PAGE, {price:"meals"}); Object.assign(KIND_LABEL, {price:"Price"});

/* ===== Back that always works (app button and the phone's back) ===== */
// Every screen gets a numbered place in the history, starting with Today at 0,
// so the phone's back steps through screens and only leaves the app from Today.
const NAV = { depth:0, ignorePop:false };
(function(){
  const start = location.hash.slice(1) || "today";
  try {
    history.replaceState({lp:0}, "", "#today");
    if (start !== "today"){ history.pushState({lp:1}, "", "#"+start); NAV.depth = 1; }
  } catch(e){}
})();
addEventListener("hashchange", () => {
  const st = history.state;
  if (st && typeof st.lp === "number") NAV.depth = st.lp;
  else { NAV.depth++; try { history.replaceState({lp:NAV.depth}, ""); } catch(e){} }
});
addEventListener("popstate", e => {
  if (NAV.ignorePop){ NAV.ignorePop = false; return; }
  const dlg = $("#dlg"); if (dlg && dlg.open){ NAV.closingByBack = true; dlg.close(); }
  const st = e.state; if (st && typeof st.lp === "number") NAV.depth = st.lp;
});
function goBack(){
  const v = current();
  if (NAV.depth > 0) history.back();
  else location.hash = "#" + (v === "today" ? "today" : (barOrder().includes(v) ? "today" : PARENT(v)));
}
// Pop-up forms: the phone's back closes the form instead of leaving the screen
{ const dlg = $("#dlg");
  if (dlg){
    const _show = dlg.showModal.bind(dlg);
    dlg.showModal = function(){ if (!dlg.open){ try { history.pushState({lp:NAV.depth, dlg:1}, ""); } catch(e){} } return _show(); };
    dlg.addEventListener("close", () => { if (NAV.closingByBack){ NAV.closingByBack = false; return; } if (history.state && history.state.dlg){ NAV.ignorePop = true; history.back(); } });
  } }

/* ===== Attachments as thumbnails, long entries folded ===== */
const PDFJS = { p:null };
function loadPdfJs(){
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!PDFJS.p) PDFJS.p = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"; s.onload = () => { try { pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"; res(pdfjsLib); } catch(e){ rej(e); } }; s.onerror = () => { PDFJS.p = null; rej(new Error("load")); }; document.head.append(s); });
  return PDFJS.p;
}
async function pdfPages(blob, max, width){
  const lib = await loadPdfJs(), doc = await lib.getDocument({data: new Uint8Array(await blob.arrayBuffer())}).promise, out = [];
  for (let i = 1; i <= Math.min(max, doc.numPages); i++){ const pg = await doc.getPage(i), vp0 = pg.getViewport({scale:1}), vp = pg.getViewport({scale: width / vp0.width});
    const c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height; await pg.render({canvasContext:c.getContext("2d"), viewport:vp}).promise; out.push(c); }
  return {pages:out, total:doc.numPages};
}
const THUMBS = new Map();
const isPdf = (b, name) => (b && b.type === "application/pdf") || /\.pdf$/i.test(name||"");
function attThumb(id, name){
  const btn = h("button",{type:"button",class:"att-thumb","aria-label":"Open "+name,title:name}, h("span",{class:"att-ext"}, /\.pdf$/i.test(name) ? "PDF" : "FILE"));
  btn.onclick = e => { e.preventDefault(); e.stopPropagation(); openAttachment(id, name); };
  const show = src => { const img = h("img",{alt:"",loading:"lazy"}); img.src = src; btn.replaceChildren(img); if (isPdf(null, name)) btn.append(h("span",{class:"att-badge"},"PDF")); };
  if (THUMBS.has(id)) show(THUMBS.get(id));
  else if (window.LP_FILES) LP_FILES.get(id).then(async b => { if (!b) return;
    if (/^image\//.test(b.type)){ const u = URL.createObjectURL(b); THUMBS.set(id, u); show(u); }
    else if (isPdf(b, name)){ try { const r = await pdfPages(b, 1, 160); const u = r.pages[0].toDataURL("image/jpeg", .8); THUMBS.set(id, u); show(u); } catch(e){} } }).catch(()=>{});
  return btn;
}
async function openAttachment(id, name){
  const b = window.LP_FILES ? await LP_FILES.get(id).catch(() => null) : null;
  if (!b){ toast("That file isn't on this device. It may have been added on another phone or computer."); return; }
  const url = URL.createObjectURL(b), f = $("#dlg-form"), body = h("div",{class:"att-view"});
  f.replaceChildren(h("h2",null, name || "Attachment"), body,
    h("div",{class:"row"}, h("button",{type:"button",class:"btn",onclick:()=>shareFile(b, name)},"↗ Share"), h("a",{class:"btn",href:url,download:name || "file",style:"text-decoration:none"},"Save to phone"), h("button",{type:"button",class:"btn primary",onclick:()=>$("#dlg").close()},"Close")));
  f.onsubmit = e => e.preventDefault(); $("#dlg").showModal();
  if (/^image\//.test(b.type)) body.append(h("img",{src:url,alt:name||""}));
  else if (isPdf(b, name)){ body.append(h("div",{class:"muted small"},"Loading pages…"));
    try { const r = await pdfPages(b, 12, Math.min(900, (body.clientWidth || 340) * 2)); body.replaceChildren(...r.pages, r.total > 12 ? h("div",{class:"muted small"},"Showing 12 of "+r.total+" pages. Tap Save to phone to see the rest.") : null); }
    catch(e){ body.replaceChildren(h("div",{class:"small"},"I can't show this PDF here without internet. Tap Save to phone to open it.")); } }
  else body.append(h("div",{class:"small"},"Tap Save to phone to open this file."));
}
function enhanceView(root){
  root.querySelectorAll('a.file[data-asset]').forEach(a => {
    const id = a.dataset.asset, name = a.dataset.name || a.textContent.replace(/^Open\s+/,"");
    const item = a.closest(".item"), th = attThumb(id, name);
    if (item && !item.querySelector(".att-thumb")){ const db = item.querySelector(":scope > .datebox"), gr = item.querySelector(":scope > .grow"); if (db && gr){ th.classList.add("small"); gr.after(th); } else item.prepend(th); a.remove(); } else a.replaceWith(th);
  });
  root.querySelectorAll('.item .grow > div[style*="pre-wrap"]').forEach(d => {
    if (d.textContent.length < 70 && (d.textContent.match(/\n/g)||[]).length < 2) return;
    const item = d.closest(".item"), grow = d.parentElement; if (!item || item.classList.contains("fold-item")) return;
    item.classList.add("fold-item","folded");
    grow.querySelectorAll(':scope > div[style*="pre-wrap"]').forEach(x => x.classList.add("fold-body"));
    const t = grow.querySelector(".t"); if (t) t.append(h("span",{class:"fold-chev","aria-hidden":"true"},"›"));
    grow.setAttribute("role","button"); grow.tabIndex = 0; grow.setAttribute("aria-expanded","false");
    const tog = () => { const open = item.classList.toggle("folded") === false; grow.setAttribute("aria-expanded", String(open)); };
    grow.onclick = e => { if (e.target.closest("a,button,input")) return; tog(); };
    grow.onkeydown = e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); tog(); } };
  });
}
const _render12 = render;
render = function(){ _render12(); const m = $("#main"); if (m) enhanceView(m); };

/* ===== More than one car ===== */
const carIds = () => { const ids = all("car").map(c => c.id).sort((a,b) => a === "car" ? -1 : b === "car" ? 1 : (items.get(a).added||"").localeCompare(items.get(b).added||"")); return ids.length ? ids : ["car"]; };
const activeCar = () => { const id = lsGet("lp-car","car"); return items.get(id) ? id : (carIds()[0] || "car"); };
const carLabel = id => { const c = items.get(id) || {}, i = carIds().indexOf(id); return c.nick || (c.make ? c.make+(c.model ? " "+c.model : "") : (i > 0 ? "Car "+(i+1) : "My car")); };
carInfo = function(id){
  id = id || activeCar();
  const c = items.get(id) || {};
  const logs = all("carlog").filter(l => (l.carId || "car") === id).sort((a,b)=>b.date.localeCompare(a.date));
  const lastSvc = logs.find(l => l.type === "Service");
  const months = c.svcMonths || 12, kmInt = c.svcKm || 15000;
  const t = todayStr(), svcs = logs.filter(l => l.type === "Service"), est = [];
  if (c.firstSvc && /^\d{4}-\d\d-\d\d$/.test(c.firstSvc)){
    for (let i = 0, d = c.firstSvc; d <= t && i < 60; i++, d = addMonthsStr(c.firstSvc, months * i)){
      if (!svcs.some(l => Math.abs(diffDays(l.date, d)) <= 120)) est.push(d);
    }
  }
  const lastEst = est.length ? est[est.length - 1] : null;
  const base = lastSvc && (!lastEst || lastSvc.date >= lastEst) ? lastSvc.date : lastEst;
  const svcDate = base ? addMonthsStr(base, months) : null;
  const svcKm = lastSvc && lastSvc.km ? lastSvc.km + kmInt : null;
  return { c, logs, lastSvc, svcDate, svcKm, id, est, svcs, svcEstimated: !!base && base === lastEst && (!lastSvc || lastSvc.date < lastEst) };
};
function addMonthsStr(d, n){
  const [y, m, dd] = d.split("-").map(Number), tm = (m - 1) + n, ny = y + Math.floor(tm / 12), nm = ((tm % 12) + 12) % 12;
  const last = new Date(ny, nm + 1, 0).getDate(), p = x => String(x).padStart(2, "0");
  return ny + "-" + p(nm + 1) + "-" + p(Math.min(dd, last));
}
function serviceCard(){
  for (const cid of carIds()){ const cc = items.get(cid);
    if (cc && !cc.firstSvc && /white/i.test(carLabel(cid)) && !localStorage.getItem("lp-seed-firstsvc")){
      localStorage.setItem("lp-seed-firstsvc", "1"); setTimeout(() => put(cid, {...items.get(cid), firstSvc:"2021-01-14", kind:"car"}), 0); } }
  const { c, est, svcs, svcDate, svcKm, svcEstimated, id } = carInfo(), fmt = n => Number(n).toLocaleString("en-ZA").replace(/,/g," ");
  const rows = svcs.map(l => ({date:l.date, l})).concat(est.map(d => ({date:d}))).sort((a,b) => b.date.localeCompare(a.date));
  const card = h("div",{class:"card svc-card"},
    sectionHead("Service history", h("button",{class:"btn ghost small",type:"button",onclick:()=>editCar(id)}, c.firstSvc ? "Change" : "Set first service")),
    svcDate ? h("div",{class:"svc-next"}, h("div",{class:"eyebrow"},"Next service"+(svcEstimated ? " (estimated)" : "")), h("h3",null, niceY(svcDate)),
      h("div",{class:"muted small"}, svcKm ? "Or at about "+fmt(svcKm)+" km, whichever comes first." : "Log a service with the odometer reading and I'll estimate the km too.")) : null,
    c.firstSvc ? h("div",{class:"muted small"}, "First service "+niceY(c.firstSvc)+", then every "+(c.svcMonths||12)+" months.") : h("div",{class:"empty"},"Add the date of the first service in car details, and I'll estimate every service since then and when the next one is due."),
    rows.length ? h("div",{class:"list"}, rows.map(r => h("div",{class:"item"+(r.l ? "" : " svc-est")},
      h("div",{class:"datebox"}, h("b",null,parse(r.date).getDate()), h("span",null,MON[parse(r.date).getMonth()]+" "+String(r.date).slice(2,4))),
      h("div",{class:"grow"}, h("div",{class:"t"}, r.l ? "Service"+(r.l.where ? " · "+r.l.where : "") : "Service (estimated)"),
        h("div",{class:"small muted"}, r.l ? [r.l.km ? fmt(r.l.km)+" km" : null, r.l.cost ? R(r.l.cost) : null].filter(Boolean).join(" · ") || "Logged" : "Not logged yet. Tap Log it if it was done.")),
      r.l ? h("button",{class:"btn ghost small",type:"button",onclick:()=>editCarLog(r.l)},"Edit")
          : h("button",{class:"btn ghost small",type:"button",onclick:()=>editCarLog({id:"carlog-"+uid(), kind:"carlog", carId:id, type:"Service", date:r.date})},"Log it")))) : null);
  card.dataset.tab = "overview";
  return card;
}
editCar = function(id, isNew){
  id = id || activeCar(); const c = isNew ? {} : (items.get(id) || {});
  openForm(isNew ? "Add a car" : "Car details", [
    {k:"nick",l:"Name it (optional)",ph:"e.g. My car, the bakkie"},
    {k:"file",l:c.assetId ? "Change the car's photo" : "Photo of the car (optional)",t:"file"},
    {k:"make",l:"Make",ph:"e.g. Toyota"}, {k:"model",l:"Model",ph:"e.g. Corolla"},
    {k:"reg",l:"Registration number"}, {k:"km",l:"Odometer now (km)",t:"number",min:0},
    {k:"licence",l:"Licence disc expiry",t:"date"},
    {k:"firstSvc",l:"First service date",t:"date",help:"I'll estimate every service after it, using the interval below."},
    {k:"svcMonths",l:"Service every … months",t:"number",min:1,def:12},
    {k:"svcKm",l:"Service every … km",t:"number",min:1000,def:15000,help:"Check the service book. 15 000 km or 12 months is common."},
    {k:"colour",l:"Colour",ph:"e.g. White"}, {k:"vin",l:"VIN number"}, {k:"engine",l:"Engine number"},
    {k:"insurer",l:"Insurer and policy number"}, {k:"roadside",l:"Roadside assistance number"}
  ], c, async o => { const nid = isNew ? (items.get("car") ? "car-"+uid() : "car") : id; await put(nid, {...c, ...o, kind:"car", added:c.added || new Date().toISOString()}); if (isNew){ lsSet("lp-car", nid); toast("Car added"); } },
  !isNew && carIds().length > 1 ? h("button",{type:"button",class:"btn danger",onclick:async()=>{ $("#dlg").close(); const logs = all("carlog").filter(l => (l.carId||"car") === id); await del(id); for (const l of logs) await del(l.id); lsSet("lp-car", carIds().find(x => x !== id) || "car"); toast("Removed "+carLabel(id)); }},"Remove this car") : null);
};
editCarLog = function(l){
  const cid = l ? (l.carId || "car") : activeCar();
  openForm(l ? "Edit log entry" : "Add to "+carLabel(cid)+"'s log", [
    {k:"type",l:"Type",t:"select",opts:["Service","Tyres","Repair","Licence renewal","Fuel","Other"]},
    {k:"date",l:"Date",t:"date",req:true,def:todayStr()},
    {k:"km",l:"Odometer (km)",t:"number",min:0},
    {k:"cost",l:"Cost (R)",t:"number",min:0,step:"0.01"},
    {k:"where",l:"Where",ph:"e.g. dealership, tyre shop"},
    {k:"notes",l:"Notes",t:"textarea"},
    {k:"file",l:l && l.assetId ? "Replace photo" : "Photo or invoice (optional)",t:"file"}
  ], l, async o => {
    await put(l ? l.id : "carlog-"+uid(), {...(l||{}), ...o, carId:cid, kind:"carlog"});
    const c = items.get(cid) || {};
    if (o.km && (!c.km || o.km > c.km)) await put(cid, {...c, km:o.km, kmDate:o.date, kind:"car"});
    if (o.type === "Licence renewal") toast("Saved. Update the new licence expiry date in car details.");
  }, l ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(l.id);}},"Delete") : null);
};
editKm = function(){
  const id = activeCar(), c = items.get(id) || {};
  openForm(carLabel(id)+": odometer", [{k:"km",l:"What does the odometer say now? (km)",t:"number",min:0,req:true,def:c.km}], null,
    async o => { await put(id, {...c, kind:"car", km:o.km, kmDate:todayStr()}); toast("Odometer updated"); });
};
const CAR_FKEY = "lp-fields:nick,file,make,model,reg,km,licence,firstSvc,svcMonths,svcKm,colour,vin,engine,insurer,roadside";
function carShown(k){ return !(fieldCfg(CAR_FKEY).hidden || []).includes(k); }
function carLabelFor(k, l){ return (fieldCfg(CAR_FKEY).labels || {})[k] || l; }
function shareCar(id){
  const { c, svcDate, svcKm, lastSvc } = carInfo(id), docs = all("cardoc").filter(d => (d.carId || "car") === id);
  const fmt = n => Number(n).toLocaleString("en-ZA").replace(/,/g," ");
  const rows = [
    ["make","Make and model", [c.make, c.model].filter(Boolean).join(" ")], ["colour","Colour", c.colour], ["reg","Registration", c.reg],
    ["vin","VIN", c.vin], ["engine","Engine number", c.engine], ["km","Odometer", c.km ? fmt(c.km)+" km" : ""],
    ["licence","Licence disc expires", c.licence ? niceY(c.licence) : ""], ["insurer","Insurance", c.insurer], ["roadside","Roadside assistance", c.roadside],
    ["lastsvc","Last service", lastSvc ? niceY(lastSvc.date)+(lastSvc.km ? " at "+fmt(lastSvc.km)+" km" : "") : ""],
    ["nextsvc","Next service due", svcDate ? niceY(svcDate)+(svcKm ? " or "+fmt(svcKm)+" km" : "") : ""]
  ].concat((c.extra || []).filter(e => e && e.v).map((e, i) => ["x"+i, e.l || "Note", e.v])).filter(r => r[2]);
  const PRIV = ["vin","engine","insurer"];
  let saved = {}; try { saved = JSON.parse(localStorage.getItem("lp-carshare") || "{}"); } catch(e){}
  const on = k => saved[k] != null ? saved[k] : !PRIV.includes(k);
  const files = [c.assetId ? {k:"photo", l:"Photo of the car", id:c.assetId, name:c.assetName || carLabel(id)} : null]
    .concat(docs.filter(d => d.assetId).map(d => ({k:"doc-"+d.id, l:(d.title || d.type), id:d.assetId, name:d.assetName || d.title}))).filter(Boolean);
  const f = $("#dlg-form"); f.onsubmit = e => e.preventDefault();
  const box = k => h("input",{type:"checkbox",class:"check","data-k":k,checked:on(k)});
  f.replaceChildren(...[h("h2",null,"Share "+carLabel(id)),
    h("p",{class:"muted small"},"Tick what to send. VIN, engine and insurance start unticked. Nothing is sent until you pick who gets it."),
    rows.length ? h("div",{class:"list"}, rows.map(([k, l, v]) => h("label",{class:"item"}, box(k), h("div",{class:"grow"}, h("div",{class:"t"}, l), h("div",{class:"small muted"}, v))))) : h("div",{class:"empty"},"Add the car's details first (tap Edit)."),
    files.length ? h("div",{class:"eyebrow",style:"margin-top:10px"},"Photos and documents") : null,
    files.length ? h("div",{class:"list"}, files.map(x => h("label",{class:"item"}, h("input",{type:"checkbox",class:"check","data-k":x.k,checked:saved[x.k] === true}), h("div",{class:"grow t"}, x.l)))) : null,
    h("div",{class:"row",style:"justify-content:flex-end;margin-top:8px"},
      h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"Cancel"),
      h("button",{type:"button",class:"btn primary",onclick:async()=>{
        const pick = {}; f.querySelectorAll("input[data-k]").forEach(i => pick[i.dataset.k] = i.checked);
        try { localStorage.setItem("lp-carshare", JSON.stringify(pick)); } catch(e){}
        const text = [carLabel(id)].concat(rows.filter(r => pick[r[0]]).map(r => r[1]+": "+r[2])).join("\n");
        const blobs = [];
        for (const x of files) if (pick[x.k] && window.LP_FILES){ const b = await LP_FILES.get(x.id).catch(() => null); if (b) blobs.push(fileOf(b, x.name)); }
        $("#dlg").close();
        if (blobs.length){
          try { if (navigator.canShare && navigator.canShare({files:blobs})){ await navigator.share({files:blobs, title:carLabel(id), text}); return; } } catch(e){ if (e && e.name === "AbortError") return; }
          toast("Files couldn't be attached on this device, so only the details were shared.");
        }
        shareOut(carLabel(id), text);
      }},"↗ Share"))].filter(Boolean));
  $("#dlg").showModal();
}
function carBase(){
  $("#hdr-action").append(addBtn("Log",()=>editCarLog(null)));
  const { c, logs, lastSvc, svcDate, svcKm, id } = carInfo(), t = todayStr();
  const yr = t.slice(0,4), spentYr = logs.filter(l => l.date.startsWith(yr)).reduce((a,l)=>a+(Number(l.cost)||0),0);
  const dueChip = (d, label) => { if (!d) return h("span",{class:"chip"},"Not set"); const n = diffDays(t,d); return h("span",{class: n < 0 ? "chip bad" : n <= 30 ? "chip warn" : "chip ok"}, n < 0 ? label+" overdue" : label+" "+rel(n)); };
  const kmLeft = svcKm && c.km ? svcKm - c.km : null, fmt = n => Number(n).toLocaleString("en-ZA").replace(/,/g," ");
  const ids = carIds();
  const switcher = h("div",{class:"car-switch",role:"tablist","aria-label":"Cars"},
    ids.filter(x => items.get(x)).map(x => h("button",{type:"button",role:"tab","aria-selected":String(x === id),onclick:()=>{ lsSet("lp-car", x); render(); }}, (items.get(x)||{}).assetId ? carPic(items.get(x), "car-tabpic") : null, carLabel(x))),
    h("button",{type:"button",class:"car-add",onclick:()=>editCar(null, true)},"+ Add a car"));
  switcher.dataset.tab = "all";
  return [
    switcher,
    h("div",{class:"card"},
      sectionHead(carLabel(id), h("div",{class:"row",style:"gap:6px"}, h("button",{class:"btn ghost car-share",type:"button",onclick:()=>shareCar(id)},"↗ Share"), h("button",{class:"btn ghost",type:"button",onclick:()=>editCar(id)},"Edit"))),
      c.assetId ? h("button",{type:"button",class:"car-photo",onclick:()=>openAttachment(c.assetId, c.assetName || carLabel(id))}, carPic(c, ""))
        : h("label",{class:"btn small car-photo-add"}, h("input",{type:"file",accept:"image/*",hidden:true,onchange:async ev=>{ const f = ev.target.files && ev.target.files[0]; if (!f) return; const aid = "f"+uid(); await LP_FILES.put(aid, f); await put(id, {...(items.get(id)||{}), assetId:aid, assetName:f.name, kind:"car"}); toast("Photo added"); }}), "📷 Add a photo of this car"),
      c.make || c.reg ? h("div",{class:"row small muted",style:"gap:12px"}, [c.nick && c.make && carShown("make") ? c.make+(c.model && carShown("model")?" "+c.model:"") : null, carShown("colour") && c.colour || null, c.reg && carShown("reg") ? "Reg "+c.reg : null, c.km ? fmt(c.km)+" km" : null].filter(Boolean).map(x => h("span",null,x)))
        : h("div",{class:"empty"},"Add the car's details: make, registration, licence disc date and service interval."),
      extraView({extra:[["vin","VIN"],["engine","Engine number"],["insurer","Insurance"],["roadside","Roadside assistance"]].filter(([k]) => c[k] && carShown(k)).map(([k, l]) => ({l:carLabelFor(k, l), v:c[k]})).concat(c.extra || [])})),
    h("div",{class:"grid2"},
      h("div",{class:"card"}, h("div",{class:"eyebrow"},"Next service"),
        h("h3",null, svcDate ? nice(svcDate) : "Log the last service"),
        h("div",{class:"row"}, dueChip(svcDate,"Due"), kmLeft != null ? h("span",{class: kmLeft < 0 ? "chip bad" : kmLeft < 1500 ? "chip warn" : "chip"}, kmLeft < 0 ? fmt(Math.abs(kmLeft))+" km over" : fmt(kmLeft)+" km to go") : null),
        h("div",{class:"muted small"}, lastSvc ? "Last service "+niceY(lastSvc.date)+(lastSvc.km?" at "+lastSvc.km+" km":"")+". Every "+(c.svcMonths||12)+" months or "+fmt(c.svcKm||15000)+" km." : svcDate ? "Estimated from the first service date. Every "+(c.svcMonths||12)+" months." : "Add a log entry of type Service, or the first service date in car details."),
        svcDate && svcDate >= t ? gcalChip({gcal:c.gcalSvc===svcDate?"added":null}, async()=>{ const r = await addToGoogle({title:carLabel(id)+": service due", date:svcDate, time:"09:00", notes:"Book the car service.", reminders:[20160, 10080, 1440]}); if (r.ok) await put(id,{...c,gcalSvc:svcDate}); toast(r.ok?"Service reminder added to Google Calendar":r.msg); }) : null),
      h("div",{class:"card"}, h("div",{class:"eyebrow"},"Licence disc"),
        h("h3",null, c.licence ? "Expires "+niceY(c.licence) : "Add the expiry date"),
        h("div",{class:"row"}, dueChip(c.licence,"Expires")),
        c.licence && c.licence >= t ? gcalChip({gcal:c.gcalLic===c.licence?"added":null}, async()=>{ const r = await addToGoogle({title:"Renew licence disc: "+carLabel(id), date:addDays(c.licence,-21), time:"09:00", notes:"Licence disc expires "+niceY(c.licence)+".", reminders:[1440, 0]}); if (r.ok) await put(id,{...c,gcalLic:c.licence}); toast(r.ok?"Licence reminder added to Google Calendar":r.msg); }) : null)),
    h("div",{class:"card"},
      sectionHead("Log", h("span",{class:"muted small"}, R(spentYr)+" spent in "+yr)),
      logs.length ? h("div",{class:"list"}, logs.slice(0,40).map(l => h("div",{class:"item"},
        h("div",{class:"datebox"}, h("b",null,parse(l.date).getDate()), h("span",null,MON[parse(l.date).getMonth()])),
        h("div",{class:"grow"}, h("div",{class:"t"}, l.type+(l.where?" · "+l.where:"")), h("div",{class:"small muted"}, [l.km ? l.km+" km" : null, l.notes].filter(Boolean).join(" · ")), extraView(l)),
        l.assetId ? attThumb(l.assetId, l.assetName || "photo") : null,
        l.cost ? h("b",{style:"font-variant-numeric:tabular-nums"},R(l.cost)) : null,
        h("button",{class:"btn ghost small",type:"button",onclick:()=>editCarLog(l)},"Edit"))))
      : h("div",{class:"empty"},"Services, tyres, repairs and licence renewals. Add costs to see what the car really costs you.")),
    tipBox(tipOfDay(CAR_TIPS))
  ];
}
const CARDOC_TYPES = ["Registration papers","Licence disc","Insurance","Service book","Purchase papers","Roadworthy","Warranty","Invoice","Other"];
function editCarDoc(d){
  const cid = d ? (d.carId || "car") : activeCar();
  openForm(d ? "Edit document" : "Add a document for "+carLabel(cid), [
    {k:"title",l:"Name",req:true,ph:"e.g. Registration certificate"},
    {k:"type",l:"Type",t:"select",opts:CARDOC_TYPES},
    {k:"file",l:d && d.assetId ? "Replace the photo or PDF" : "Photo or PDF",t:"file"},
    {k:"expiry",l:"Expires (optional)",t:"date"},
    {k:"notes",l:"Notes",t:"textarea"}
  ], d, async o => { await put(d ? d.id : "cardoc-"+uid(), {...(d||{}), ...o, carId:cid, kind:"cardoc"}); toast(d ? "Saved" : "Document added"); },
  d ? h("button",{type:"button",class:"btn danger",onclick:()=>{ $("#dlg").close(); del(d.id); }},"Delete") : null);
}
function carDocsCard(){
  const id = activeCar(), t = todayStr();
  const docs = all("cardoc").filter(d => (d.carId || "car") === id).sort((a,b) => CARDOC_TYPES.indexOf(a.type) - CARDOC_TYPES.indexOf(b.type) || (a.title||"").localeCompare(b.title||""));
  const many = h("label",{class:"btn ghost small"}, h("input",{type:"file",accept:"image/*,application/pdf",multiple:true,hidden:true,onchange:async ev=>{
    const fs = [...(ev.target.files || [])]; if (!fs.length) return;
    for (const f of fs){ const aid = "f"+uid(); try { await LP_FILES.put(aid, f); } catch(e){ toast("A file didn't save. Try a smaller one."); continue; }
      await put("cardoc-"+uid(), {kind:"cardoc", carId:id, title:f.name.replace(/\.[a-z0-9]+$/i,"").replace(/[_-]+/g," "), type:"Other", assetId:aid, assetName:f.name}); }
    toast(fs.length+" document"+(fs.length>1?"s":"")+" added. Tap Edit to name them."); }}), "📎 Add several");
  const card = h("div",{class:"card cardoc-card"},
    sectionHead("Documents", h("div",{class:"row",style:"gap:6px"}, many, h("button",{class:"btn ghost small",type:"button",onclick:()=>editCarDoc(null)},"+ Add"))),
    docs.length ? h("div",{class:"list"}, docs.map(d => { const n = d.expiry ? diffDays(t, d.expiry) : null; return h("div",{class:"item"},
      d.assetId ? attThumb(d.assetId, d.assetName || d.title || "file") : h("div",{class:"att-thumb"}, h("span",{class:"att-ext"},"NO FILE")),
      h("div",{class:"grow"}, h("div",{class:"t"}, d.title || d.type),
        h("div",{class:"row",style:"gap:6px;margin-top:4px"}, h("span",{class:"chip"}, d.type || "Other"),
          d.expiry ? h("span",{class: n < 0 ? "chip bad" : n <= 30 ? "chip warn" : "chip ok"}, n < 0 ? "Expired "+niceY(d.expiry) : "Expires "+niceY(d.expiry)) : null),
        d.notes ? h("div",{class:"small muted"}, d.notes) : null, extraView(d)),
      h("button",{class:"btn ghost small",type:"button",onclick:()=>editCarDoc(d)},"Edit")); }))
      : h("div",{class:"empty"},"Keep the registration papers, licence disc, insurance, service book and purchase papers here. Add photos or PDFs."));
  card.dataset.tab = "docs";
  return card;
}
viewCar = function(){
  const out = carBase(); out.splice(2, 0, kmCard()); out.splice(4, 0, serviceCard()); out.push(carDocsCard());
  const tips = tipCard("Car tips", CAR_TIPS.map(x => typeof x === "string" ? [null, x] : x), "car"); tips.dataset.tab = "tips";
  return subTabs(out.filter(e => !(e instanceof Element && e.classList.contains("tip"))).concat([tips]), "car", [["overview","Overview"],["log","Log"],["docs","Documents"],["tips","Tips"]], el => {
    if (el instanceof Element && el.dataset.tab) return el.dataset.tab;
    const t = headOf(el); if (/^Log\b/.test(t)) return "log"; return "overview";
  });
};
VIEWS.car = viewCar;
const _timeline13 = timeline;
timeline = function(){
  const out = _timeline13().filter(x => !(x.auto && (x.title === "Car service due" || x.title === "Car licence disc expires")));
  const many = carIds().filter(id => items.get(id)).length > 1;
  for (const id of carIds()){ if (!items.get(id)) continue; const ci = carInfo(id), nm = many ? carLabel(id)+": " : "Car ";
    if (ci.svcDate) out.push({date:ci.svcDate, title:many ? nm+"service due" : "Car service due", cat:"Car", auto:true});
    if (ci.c.licence) out.push({date:ci.c.licence, title:many ? nm+"licence disc expires" : "Car licence disc expires", cat:"Car", auto:true}); }
  for (const d of all("cardoc")) if (d.expiry && items.get(d.carId || "car")) out.push({date:d.expiry, title:carLabel(d.carId || "car")+": "+(d.title || d.type)+" expires", cat:"Car", auto:true});
  return out.sort((a,b) => (a.date+(a.time||"")).localeCompare(b.date+(b.time||"")));
};

/* ===== Updates: notice a newer version and offer a one-tap update ===== */
const APP_VERSION = "__APP_VERSION__";
let updShown = false;
async function checkUpdate(){
  if (updShown || location.protocol === "file:") return;
  try {
    const r = await fetch("version.txt?t="+Date.now(), {cache:"no-store"}); if (!r.ok) return;
    const v = (await r.text()).trim();
    if (v && /^\d{14}$/.test(v) && v > APP_VERSION){ updShown = true;
      const bar = h("div",{class:"update-bar",role:"status"}, h("span",null,"A new version of the app is ready."),
        h("button",{type:"button",class:"btn primary small",onclick:async()=>{ bar.querySelector("button").textContent = "Updating…";
          try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch(e){}
          location.replace(location.pathname + "?v=" + v + location.hash); }},"Update now"));
      document.body.append(bar); }
  } catch(e){}
}
setTimeout(checkUpdate, 2500);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkUpdate(); });
setInterval(checkUpdate, 30*60000);
// Settings: show the version and a manual check
const _viewSettings14 = viewSettings;
viewSettings = function(){ const out = _viewSettings14();
  out.push(h("div",{class:"card"}, h("h2",null,"App version"), h("div",{class:"muted small"},"Version "+APP_VERSION.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d).*/, "$3/$2/$1 $4:$5")),
    h("div",null, h("button",{type:"button",class:"btn",onclick:async()=>{ updShown = false; await checkUpdate(); if (!updShown) toast("You have the newest version"); }},"Check for updates"))));
  return out; };
VIEWS.settings = viewSettings;

function carPic(c, cls){ const box = h("span",{class:"car-pic "+(cls||"")}); if (c.assetId && window.LP_FILES) LP_FILES.get(c.assetId).then(b => { if (b){ const img = h("img",{alt:""}); img.src = URL.createObjectURL(b); box.replaceChildren(img); } }).catch(()=>{}); return box; }

/* ===== Arrange: reorder and choose tabs, the bottom bar and Today's buttons ===== */
function arrangeList(title, note, list, opts, onSave, onReset){
  // list: [{k, label, on}]; opts: {hide:true|false, exact:n}
  let rows = list.map(x => ({...x}));
  const f = $("#dlg-form");
  const draw = () => {
    const onCount = rows.filter(r => r.on !== false).length;
    f.replaceChildren(h("h2",null,title), note ? h("div",{class:"muted small"}, note) : null,
      h("div",{class:"list arrange"}, rows.map((r, i) => h("div",{class:"item arr-row"+(r.on === false ? " off" : "")},
        opts.hide ? h("input",{type:"checkbox",class:"check","aria-label":"Show "+r.label,checked:r.on !== false,onchange:ev=>{ if (!ev.target.checked && onCount <= 1){ ev.target.checked = true; toast("Keep at least one."); return; } if (ev.target.checked && opts.exact && onCount >= opts.exact){ ev.target.checked = false; toast("Pick "+opts.exact+". Untick one first."); return; } r.on = ev.target.checked; draw(); }}) : null,
        h("div",{class:"grow t"}, r.label),
        h("button",{type:"button",class:"arr-btn","aria-label":"Move "+r.label+" up",disabled:i === 0,onclick:()=>{ [rows[i-1], rows[i]] = [rows[i], rows[i-1]]; draw(); }},"↑"),
        h("button",{type:"button",class:"arr-btn","aria-label":"Move "+r.label+" down",disabled:i === rows.length-1,onclick:()=>{ [rows[i+1], rows[i]] = [rows[i], rows[i+1]]; draw(); }},"↓")))),
      h("div",{class:"row between"},
        h("button",{type:"button",class:"btn ghost small",onclick:()=>{ onReset(); $("#dlg").close(); render(); toast("Back to the usual order"); }},"Reset"),
        h("div",{class:"row"}, h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"Cancel"),
          h("button",{type:"button",class:"btn primary",onclick:()=>{ if (opts.exact && rows.filter(r => r.on !== false).length !== opts.exact){ toast("Pick exactly "+opts.exact+"."); return; } onSave(rows); $("#dlg").close(); render(); toast("Saved"); }},"Save"))));
  };
  draw(); f.onsubmit = e => e.preventDefault(); $("#dlg").showModal();
}
// Tabs inside each page: rename, hide, reorder and add your own (synced)
const tabPref = page => { const d = items.get("tabs-"+page); if (d) return d; try { return JSON.parse(lsGet("lp-taborder-"+page, "null")); } catch(e){ return null; } };
const saveTabPref = (page, p) => put("tabs-"+page, {...p, kind:"tabprefs"});
const _subTabs2 = subTabs;
subTabs = function(out, page, tabs, classify){
  const pref = tabPref(page) || {}, labels = pref.labels || {}, custom = (pref.custom || []).map(c => [c.k, c.label]);
  const base = tabs.concat(custom);
  let use = base;
  if (Array.isArray(pref.order)){ const byK = Object.fromEntries(base.map(t => [t[0], t])); use = pref.order.filter(k => byK[k]).map(k => byK[k]).concat(base.filter(t => !pref.order.includes(t[0]))); }
  const hidden = pref.hidden || []; const vis = use.filter(t => !hidden.includes(t[0])); if (vis.length) use = vis;
  use = use.map(([k, l]) => [k, labels[k] || l]);
  const extra = custom.map(([k, l]) => customTabCard(page, k, labels[k] || l));
  const cls = (el, i) => (el instanceof Element && el.dataset.ctab) ? el.dataset.ctab : classify(el, i);
  const kept = _subTabs2([].concat(out, extra), page, use, cls);
  const bar = kept.find(n => n instanceof Element && n.classList.contains("subtabs"));
  if (bar) bar.append(h("button",{type:"button",class:"sub-arrange","aria-label":"Edit these tabs",title:"Rename, add, hide or move tabs",onclick:()=>editTabs(page, tabs)}, "✎"));
  return kept;
};
function editTabs(page, tabs){
  const pref = tabPref(page) || {}, labels = pref.labels || {}, hidden = pref.hidden || [];
  let custom = (pref.custom || []).map(c => ({...c}));
  const base = () => tabs.map(([k, l]) => ({k, orig:l, custom:false})).concat(custom.map(c => ({k:c.k, orig:c.label, custom:true})));
  let rows = (() => { const b = base(), byK = Object.fromEntries(b.map(r => [r.k, r]));
    const ord = Array.isArray(pref.order) ? pref.order.filter(k => byK[k]).map(k => byK[k]).concat(b.filter(r => !pref.order.includes(r.k))) : b;
    return ord.map(r => ({...r, name:labels[r.k] || r.orig, on:!hidden.includes(r.k)})); })();
  const f = $("#dlg-form"); f.onsubmit = e => e.preventDefault();
  const draw = () => f.replaceChildren(h("h2",null,"Edit tabs"),
    h("p",{class:"muted small"},"Tap a name to rename it. Untick to hide a tab (nothing is deleted, tick it again to bring it back). Use the arrows to move tabs, or add your own tab for notes and files."),
    h("div",{class:"fe-list"}, rows.map((r, i) => h("div",{class:"fe-row"+(r.on ? "" : " off")},
      h("input",{type:"checkbox",class:"check",checked:r.on,"aria-label":"Show "+r.name,onchange:e=>{ if (!e.target.checked && rows.filter(x => x.on).length <= 1){ e.target.checked = true; toast("Keep at least one tab."); return; } r.on = e.target.checked; draw(); }}),
      h("input",{type:"text",class:"fe-name",value:r.name,"aria-label":"Name for "+r.orig,oninput:e=>{ r.name = e.target.value; }}),
      h("button",{type:"button",class:"arr-btn","aria-label":"Move up",disabled:i===0,onclick:()=>{ [rows[i-1], rows[i]] = [rows[i], rows[i-1]]; draw(); }},"↑"),
      h("button",{type:"button",class:"arr-btn","aria-label":"Move down",disabled:i===rows.length-1,onclick:()=>{ [rows[i+1], rows[i]] = [rows[i], rows[i+1]]; draw(); }},"↓")))),
    h("button",{type:"button",class:"btn ghost small",style:"margin-top:6px",onclick:()=>{ const k = "c-"+uid(); custom.push({k, label:"New tab"}); rows.push({k, orig:"New tab", custom:true, name:"", on:true}); draw(); const ins = f.querySelectorAll(".fe-name"); ins[ins.length-1].focus(); }},"+ Add a tab"),
    h("div",{class:"row",style:"justify-content:space-between;margin-top:10px;flex-wrap:wrap;gap:6px"},
      h("button",{type:"button",class:"btn ghost small",onclick:async()=>{ $("#dlg").close(); await saveTabPref(page, {custom, hidden:custom.map(c => c.k)}); try { localStorage.removeItem("lp-taborder-"+page); } catch(e){} toast("Tabs are back to the original. Your own tabs are hidden, not deleted."); }},"Reset to original"),
      h("div",{class:"row",style:"gap:6px"},
        h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"Cancel"),
        h("button",{type:"button",class:"btn primary",onclick:async()=>{
          const lab = {}; rows.forEach(r => { const n = (r.name || "").trim(); if (r.custom){ const c = custom.find(c => c.k === r.k); if (c) c.label = n || "My tab"; } else if (n && n !== r.orig) lab[r.k] = n; });
          $("#dlg").close();
          await saveTabPref(page, {order:rows.map(r => r.k), hidden:rows.filter(r => !r.on).map(r => r.k), labels:lab, custom});
          try { localStorage.removeItem("lp-taborder-"+page); } catch(e){} toast("Tabs saved"); }},"Save"))));
  draw(); $("#dlg").showModal();
}
function editTabNote(page, tab, n){
  openForm(n ? "Edit" : "Add", [
    {k:"title",l:"Title",req:true}, {k:"date",l:"Date",t:"date",def:todayStr()},
    {k:"text",l:"Notes",t:"textarea"}, {k:"file",l:n && n.assetId ? "Replace photo or PDF" : "Photo or PDF (optional)",t:"file"}
  ], n, async o => { await put(n ? n.id : "tabnote-"+uid(), {...(n||{}), ...o, page, tab, kind:"tabnote"}); },
  n ? h("button",{type:"button",class:"btn danger",onclick:()=>{ $("#dlg").close(); del(n.id); }},"Delete") : null);
}
function customTabCard(page, tab, label){
  const notes = all("tabnote").filter(n => n.page === page && n.tab === tab).sort((a,b) => (b.date||"").localeCompare(a.date||""));
  const card = h("div",{class:"card"},
    sectionHead(label, h("button",{class:"btn ghost small",type:"button",onclick:()=>editTabNote(page, tab, null)},"+ Add")),
    notes.length ? h("div",{class:"list"}, notes.map(n => h("div",{class:"item"},
      n.assetId ? attThumb(n.assetId, n.assetName || n.title || "file") : null,
      h("div",{class:"grow"}, h("div",{class:"t"}, n.title), n.date ? h("div",{class:"small muted"}, niceY(n.date)) : null, n.text ? h("div",{class:"small",style:"white-space:pre-wrap"}, n.text) : null, extraView(n)),
      h("button",{class:"btn ghost small",type:"button",onclick:()=>editTabNote(page, tab, n)},"Edit"))))
      : h("div",{class:"empty"},"Your own tab. Add notes, photos or files here."));
  card.dataset.ctab = tab; card.dataset.tab = tab;
  return card;
}
// Bottom bar: pick 3 and their order (Today stays in the middle)
function arrangeBar(){
  const cur = getTabs(), pool = TAB_CHOICES.filter(v => v !== "today" && VIEWS[v]);
  const list = cur.map(v => ({k:v, label:tabName(v), on:true})).concat(pool.filter(v => !cur.includes(v)).map(v => ({k:v, label:tabName(v), on:false})));
  arrangeList("Bottom bar", "Tick the 3 pages you want in the bar. The first two go left of Today, the third goes right.", list, {hide:true, exact:3},
    rows => { lsSet("lp-tabs", JSON.stringify(rows.filter(r => r.on !== false).map(r => r.k))); buildTabs(); },
    () => { lsSet("lp-tabs", JSON.stringify(["medical","calendar","tasks"])); buildTabs(); });
}
// Today's quick buttons
const GO_DEFAULT = ["daughter","money","meals","zubi","glance","sell"];
const GO_POOL = ["daughter","money","meals","zubi","glance","sell","car","documents","cooking","medical","calendar","tasks","share","week","passwords","seizures"];
const goLabel = v => v === "glance" ? "Week" : v === "sell" ? "Buy & sell" : tabName(v);
function goList(){ let l = null; try { l = JSON.parse(lsGet("lp-go","null")); } catch(e){} return (Array.isArray(l) ? l : GO_DEFAULT).filter(v => VIEWS[v]); }
function arrangeGo(){
  const cur = goList();
  arrangeList("Today's buttons", "Tick the pages you want as big buttons on Today, and put them in your order.", cur.map(v => ({k:v, label:goLabel(v), on:true})).concat(GO_POOL.filter(v => !cur.includes(v) && VIEWS[v]).map(v => ({k:v, label:goLabel(v), on:false}))), {hide:true},
    rows => lsSet("lp-go", JSON.stringify(rows.filter(r => r.on !== false).map(r => r.k))), () => { try { localStorage.removeItem("lp-go"); } catch(e){} });
}
// Settings: one place to arrange everything
const _viewSettings15 = viewSettings;
viewSettings = function(){
  const out = _viewSettings15();
  const card = out.find(n => n instanceof Element && headOf(n).includes("Bottom bar"));
  const arr = h("div",{class:"card"}, h("h2",null,"Arrange"),
    h("div",{class:"muted small"},"Swap things around to suit you. Every page with tabs also has a ⇅ button at the end of its tabs."),
    h("div",{class:"row"}, h("button",{type:"button",class:"btn",onclick:arrangeBar},"Bottom bar"), h("button",{type:"button",class:"btn",onclick:arrangeGo},"Today's buttons")));
  if (card) card.after ? out.splice(out.indexOf(card) + 1, 0, arr) : out.push(arr); else out.splice(1, 0, arr);
  return out;
};
VIEWS.settings = viewSettings;


/* ===== Your own extra fields on any form (e.g. VIN, engine number) ===== */
function fieldCfg(key){ try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch(e){ return {}; } }
function applyFieldCfg(fields, cfg){
  const order = cfg.order || [], hid = cfg.hidden || [], lab = cfg.labels || {};
  const pos = k => { const i = order.indexOf(k); return i < 0 ? 999 : i; };
  return fields.map((fd, i) => ({fd, i})).sort((a, b) => (pos(a.fd.k) - pos(b.fd.k)) || (a.i - b.i)).map(x => x.fd)
    .filter(fd => fd.req || !hid.includes(fd.k)).map(fd => lab[fd.k] ? {...fd, l:lab[fd.k]} : fd);
}
function editFieldCfg(all, key, reopen){
  const cfg = fieldCfg(key), lab = cfg.labels || {}, hid = cfg.hidden || [];
  let list = applyFieldCfg(all, {order:cfg.order}).map(fd => {
    const orig = all.find(o => o.k === fd.k);
    return {k:fd.k, orig:orig.l, l:lab[fd.k] || orig.l, show:!hid.includes(fd.k) || !!orig.req, req:!!orig.req};
  });
  const f = $("#dlg-form"); f.onsubmit = e => e.preventDefault();
  const draw = () => {
    f.replaceChildren(h("h2",null,"Change the fields"),
      h("p",{class:"muted small"},"Rename a field, untick it to hide it, or use the arrows to move it. Hidden fields keep what you saved in them, so you can bring them back any time."),
      h("div",{class:"fe-list"}, list.map((r, i) => h("div",{class:"fe-row"+(r.show ? "" : " off")},
        h("input",{type:"checkbox",class:"check",checked:r.show,disabled:r.req,"aria-label":"Show "+r.l,title:r.req ? "This one is needed" : "Show or hide",onchange:e=>{ r.show = e.target.checked; draw(); }}),
        h("input",{type:"text",class:"fe-name",value:r.l,"aria-label":"Name for "+r.orig,oninput:e=>{ r.l = e.target.value; }}),
        h("button",{type:"button",class:"arr-btn","aria-label":"Move up",disabled:i===0,onclick:()=>{ [list[i-1], list[i]] = [list[i], list[i-1]]; draw(); }},"↑"),
        h("button",{type:"button",class:"arr-btn","aria-label":"Move down",disabled:i===list.length-1,onclick:()=>{ [list[i+1], list[i]] = [list[i], list[i+1]]; draw(); }},"↓")))),
      h("div",{class:"row",style:"justify-content:space-between;margin-top:10px;flex-wrap:wrap;gap:6px"},
        h("button",{type:"button",class:"btn ghost small",onclick:()=>{ localStorage.removeItem(key); toast("Fields are back to how they started"); reopen(); }},"Reset to original"),
        h("div",{class:"row",style:"gap:6px"},
          h("button",{type:"button",class:"btn",onclick:()=>reopen()},"Back"),
          h("button",{type:"button",class:"btn primary",onclick:()=>{
            const labels = {}; list.forEach(r => { const t = (r.l || "").trim(); if (t && t !== r.orig) labels[r.k] = t; });
            localStorage.setItem(key, JSON.stringify({order:list.map(r => r.k), hidden:list.filter(r => !r.show).map(r => r.k), labels}));
            toast("Fields saved"); reopen();
          }},"Done"))));
  };
  draw();
}
function extraView(x){
  const ex = ((x && x.extra) || []).filter(e => e && (e.l || e.v)); if (!ex.length) return null;
  return h("dl",{class:"extra-dl"}, ex.map(e => [h("dt",null, e.l || "Note"), h("dd",{style:"user-select:all"}, e.v || "")]));
}
const NO_EXTRA = /PIN|times$|^Which item|^Price of|After the visit|Sold:|odometer|Odometer|Daily dose|Emergency card|^Add to |Add money|Budget|Gentle|Your daughter/i;
const _openForm9 = openForm;
openForm = function(title, fields, init, onSave, extra){
  const keys = (fields || []).map(f => f.k);
  const use = (fields || []).length >= 3 && keys.some(k => ["title","make","name","nick","idea","type","aidName","cat"].includes(k)) && !NO_EXTRA.test(title || "") && !(fields || []).some(f => f.t === "scale");
  if (!use) return _openForm9(title, fields, init, onSave, extra);
  const fkey = "lp-fields:" + keys.join(","), cfg = fieldCfg(fkey), all = fields;
  fields = applyFieldCfg(all, cfg);
  const hiddenKeep = o => { const k = {}; all.forEach(fd => { if (!fields.includes(fd) && init && init[fd.k] != null) k[fd.k] = init[fd.k]; }); return {...k, ...o}; };
  let box;
  const collect = () => box ? [...box.querySelectorAll(".xf-row")].map(r => ({l:r.querySelector(".xf-l").value.trim(), v:r.querySelector(".xf-v").value.trim()})).filter(e => e.l || e.v) : [];
  _openForm9(title, fields, init, o => onSave(hiddenKeep({...o, extra:collect()})), extra);
  const f = $("#dlg-form"), rowFor = (e) => { const r = h("div",{class:"xf-row"},
      h("input",{class:"xf-l",type:"text",placeholder:"Name, e.g. VIN",value:e.l || "","aria-label":"Field name"}),
      h("input",{class:"xf-v",type:"text",placeholder:"Value",value:e.v || "","aria-label":"Field value"}),
      h("button",{type:"button",class:"arr-btn","aria-label":"Remove this field",onclick:()=>r.remove()},"✕")); return r; };
  box = h("div",{class:"xf-box"}, h("div",{class:"eyebrow"},"Your own fields"), ((init && init.extra) || []).map(rowFor),
    h("div",{class:"row",style:"gap:6px;flex-wrap:wrap"},
      h("button",{type:"button",class:"btn ghost small xf-add",onclick:ev=>{ const r = rowFor({}); ev.currentTarget.parentNode.before(r); r.querySelector(".xf-l").focus(); }},"+ Add a field"),
      h("button",{type:"button",class:"btn ghost small xf-edit",onclick:()=>{
        const cur = {...(init || {})}; fields.forEach(fd => { const c = $("#f_"+fd.k); if (c && fd.t !== "file") cur[fd.k] = fd.t === "check" ? c.checked : c.value; });
        cur.extra = collect();
        editFieldCfg(all, fkey, () => { $("#dlg").close(); setTimeout(() => openForm(title, all, cur, onSave, extra), 60); });
      }},"✎ Rename, hide or move fields"),
      init && init.id ? h("button",{type:"button",class:"btn ghost small xf-share",onclick:()=>{
        const name = init.title || init.name || init.nick || init.idea || init.make || init.type || title;
        shareItem(String(name), applyFieldCfg(all, cfg), init); }},"↗ Share") : null));
  const btns = [...f.children].reverse().find(n => n.classList && n.classList.contains("row")); if (btns) btns.before(box); else f.append(box);
};

/* ===== Lienke's profile photo: on her page, on Today and in the menus ===== */
const kidPicId = () => (items.get("kidpic") || {}).assetId || null;
const KIDPIC = { id:null, url:null };
async function kidPicUrl(){ const id = kidPicId(); if (!id || !window.LP_FILES) return null; if (KIDPIC.id === id) return KIDPIC.url;
  const b = await LP_FILES.get(id).catch(() => null); if (!b) return null; KIDPIC.id = id; KIDPIC.url = URL.createObjectURL(b); return KIDPIC.url; }
function pickKidPic(){
  const inp = h("input",{type:"file",accept:"image/*",onchange:async()=>{ const f = inp.files && inp.files[0]; if (!f) return;
    const aid = "f"+uid(); try { await LP_FILES.put(aid, f); } catch(e){ toast("That photo didn't save. Try a smaller one."); return; }
    await put("kidpic", {kind:"kidpic", assetId:aid, assetName:f.name}); toast("Photo saved"); }});
  inp.click();
}
function kidHero(){
  const name = profile().childName || "Lienke", box = h("button",{type:"button",class:"kid-avatar big","aria-label":kidPicId() ? "Change "+name+"'s photo" : "Add a photo of "+name,onclick:pickKidPic}, h("span",{class:"kid-plus"},"📷"));
  kidPicUrl().then(u => { if (u){ const img = h("img",{alt:name}); img.src = u; box.replaceChildren(img, h("span",{class:"kid-edit"},"✎")); } });
  return h("div",{class:"kid-hero card c-lienke"}, box, h("div",null, h("div",{class:"kid-name"}, name), h("div",{class:"small muted"}, kidPicId() ? "Tap the photo to change it" : "Tap to add a photo")));
}
const _viewDaughterPic = viewDaughter;
viewDaughter = function(){ const out = _viewDaughterPic(); return Array.isArray(out) ? [kidHero()].concat(out) : out; };
VIEWS.daughter = viewDaughter;
const _enhanceKid = enhanceView;
enhanceView = function(root){
  _enhanceKid(root);
  if (!kidPicId()) return;
  kidPicUrl().then(u => { if (!u) return;
    document.querySelectorAll('a[href="#daughter"] .ico, button[data-go="daughter"] .ico, [data-v="daughter"] .ico').forEach(ic => {
      if (ic.querySelector("img.kid-ico")) return; ic.classList.add("kid-ico-wrap"); const img = h("img",{class:"kid-ico",alt:""}); img.src = u; ic.replaceChildren(img); });
  });
};


/* ===== Your own categories: add, rename, remove and reorder the filter chips ===== */
const CAT_DEF = { doc:{list:["ID and personal","Medical","Lienke","Zubi","Car","Home","Money","Other"], kind:"doc", fallback:"Other", name:"document"},
                  task:{list:["General","Animals","Future"], kind:"task", fallback:"General", name:"task"} };
function catList(k){ const d = items.get("cats-"+k); return d && Array.isArray(d.list) && d.list.length ? d.list.slice() : CAT_DEF[k].list.slice(); }
const docCats = () => catList("doc"), taskCats = () => catList("task");
function catOpts(k, cur){ const l = catList(k); return cur && !l.includes(cur) ? l.concat([cur]) : l; }
function catManageBtn(k){ return h("button",{type:"button",class:"cat-manage","aria-label":"Add, rename or arrange categories",title:"Add, rename or arrange",onclick:()=>manageCats(k)},"⇅ Edit"); }
function manageCats(k){
  const def = CAT_DEF[k];
  let rows = catList(k).map(c => ({orig:c, name:c}));
  const f = $("#dlg-form"); f.onsubmit = e => e.preventDefault();
  const draw = () => f.replaceChildren(h("h2",null,"Your categories"),
    h("p",{class:"muted small"},"Rename, move with the arrows, or remove with ✕. If you remove one, its "+def.name+"s move to "+def.fallback+" (or your first category), so nothing is deleted."),
    h("div",{class:"fe-list"}, rows.map((r, i) => h("div",{class:"fe-row cat-row"},
      h("input",{type:"text",class:"fe-name",value:r.name,"aria-label":"Category name",oninput:e=>{ r.name = e.target.value; }}),
      h("button",{type:"button",class:"arr-btn","aria-label":"Move up",disabled:i===0,onclick:()=>{ [rows[i-1], rows[i]] = [rows[i], rows[i-1]]; draw(); }},"↑"),
      h("button",{type:"button",class:"arr-btn","aria-label":"Move down",disabled:i===rows.length-1,onclick:()=>{ [rows[i+1], rows[i]] = [rows[i], rows[i+1]]; draw(); }},"↓"),
      h("button",{type:"button",class:"arr-btn","aria-label":"Remove "+r.name,disabled:rows.length<=1,onclick:()=>{ rows.splice(i, 1); draw(); }},"✕")))),
    h("button",{type:"button",class:"btn ghost small",style:"margin-top:6px",onclick:()=>{ rows.push({orig:null, name:""}); draw(); const ins = f.querySelectorAll(".fe-name"); ins[ins.length-1].focus(); }},"+ Add a category"),
    h("div",{class:"row",style:"justify-content:space-between;margin-top:10px;flex-wrap:wrap;gap:6px"},
      h("button",{type:"button",class:"btn ghost small",onclick:async()=>{ await saveCats(k, def.list.map(c => ({orig:c, name:c}))); }},"Back to original"),
      h("div",{class:"row",style:"gap:6px"},
        h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"Cancel"),
        h("button",{type:"button",class:"btn primary",onclick:()=>saveCats(k, rows)},"Save"))));
  draw(); $("#dlg").showModal();
}
async function saveCats(k, rows){
  const def = CAT_DEF[k], seen = new Set(), clean = [];
  for (const r of rows){ const n = (r.name || "").trim(); if (!n || seen.has(n.toLowerCase())) continue; seen.add(n.toLowerCase()); clean.push({orig:r.orig, name:n}); }
  if (!clean.length){ toast("Keep at least one category."); return; }
  const list = clean.map(r => r.name), ren = {}; clean.forEach(r => { if (r.orig && r.orig !== r.name) ren[r.orig] = r.name; });
  const first = list.includes(def.fallback) ? def.fallback : list[0];
  $("#dlg").close();
  let moved = 0;
  for (const x of all(def.kind)){ const c = x.cat || (k === "task" ? "General" : "Other");
    const nc = ren[c] || (list.includes(c) ? c : first); if (nc !== c){ await put(x.id, {...x, cat:nc}); moved++; } }
  await put("cats-"+k, {kind:"cats", list});
  if (k === "doc" && ui.docCat && ui.docCat !== "All" && !list.includes(ui.docCat)) ui.docCat = ren[ui.docCat] || "All";
  if (k === "task" && ui.taskCat && ui.taskCat !== "All" && !list.includes(ui.taskCat)) ui.taskCat = ren[ui.taskCat] || "All";
  try { saveUi(); } catch(e){}
  toast("Categories saved"+(moved ? ". "+moved+" "+def.name+(moved>1?"s":"")+" updated." : ""));
}


/* ===== Compact or comfy view ===== */
const density = () => lsGet("lp-density","comfy");
const applyDensity = () => document.documentElement.classList.toggle("compact", density() === "compact");
applyDensity();
const _viewSettingsDen = viewSettings;
viewSettings = function(){
  const out = _viewSettingsDen(), d = density();
  out.splice(0, 0, h("div",{class:"card"}, h("h2",null,"How roomy"),
    h("div",{class:"small muted"},"Compact fits more on the screen. Comfy gives everything more space."),
    h("div",{class:"filters"}, [["comfy","Comfy"],["compact","Compact"]].map(([k, l]) => h("button",{type:"button","aria-pressed":String(d === k),onclick:()=>{ lsSet("lp-density", k); applyDensity(); render(); }}, l)))));
  return out;
};
VIEWS.settings = viewSettings;

/* ===== Lienke: exact age and her own documents ===== */
function ageExact(dob){
  if (!dob) return ""; const t = todayStr(); if (dob > t) return "";
  let [y, m, d] = dob.split("-").map(Number), [ty, tm, td] = t.split("-").map(Number);
  let months = (ty - y) * 12 + (tm - m); if (td < d) months--;
  const since = addMonthsStr(dob, months), days = diffDays(since, t), weeks = Math.floor(days / 7);
  const yrs = Math.floor(months / 12), mo = months % 12, pl = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  if (months < 1) return pl(weeks, "week") + (days % 7 ? ", " + pl(days % 7, "day") : "");
  if (yrs >= 2) return pl(yrs, "year") + (mo ? ", " + pl(mo, "month") : "");
  return pl(months, "month") + (weeks ? ", " + pl(weeks, "week") : "");
}
const _kidHeroAge = kidHero;
kidHero = function(){
  const el = _kidHeroAge(), p = profile(), sub = el.querySelector(".small.muted");
  if (p.childDob && sub){ sub.replaceChildren(h("span",{class:"kid-age"}, ageExact(p.childDob)), h("br"), h("span",null, "Born "+niceY(p.childDob)+(kidPicId() ? " · tap photo to change" : " · tap to add a photo"))); }
  return el;
};
function kidDocsCard(){
  const nm = profile().childName || "Lienke", t = todayStr();
  const docs = all("doc").filter(d => d.cat === "Lienke").sort((a,b) => (a.title||"").localeCompare(b.title||""));
  const addOne = () => { editDoc(null); setTimeout(() => { const s = $("#f_cat"); if (s){ if (![...s.options].some(o => o.value === "Lienke")) s.append(h("option",{value:"Lienke"},"Lienke")); s.value = "Lienke"; } }, 40); };
  const many = h("label",{class:"btn ghost small"}, h("input",{type:"file",accept:"image/*,application/pdf",multiple:true,hidden:true,onchange:async ev=>{
    const fs = [...(ev.target.files || [])]; if (!fs.length) return;
    for (const f of fs){ const aid = "f"+uid(); try { await LP_FILES.put(aid, f); } catch(e){ toast("A file didn't save. Try a smaller one."); continue; }
      await put("doc-"+uid(), {kind:"doc", cat:"Lienke", title:f.name.replace(/\.[a-z0-9]+$/i,"").replace(/[_-]+/g," "), assetId:aid, assetName:f.name}); }
    toast(fs.length+" document"+(fs.length>1?"s":"")+" added. Tap Edit to name them."); }}), "📎 Add several");
  const card = h("div",{class:"card c-lienke kid-docs"},
    sectionHead(nm+"'s documents", h("div",{class:"row",style:"gap:6px"}, many, h("button",{class:"btn ghost small",type:"button",onclick:addOne},"+ Add"))),
    docs.length ? h("div",{class:"list"}, docs.map(d => { const n = d.expires ? diffDays(t, d.expires) : null; return h("div",{class:"item"},
      d.assetId ? attThumb(d.assetId, d.assetName || d.title || "file") : h("div",{class:"att-thumb"}, h("span",{class:"att-ext"},"NO FILE")),
      h("div",{class:"grow"}, h("div",{class:"t"}, d.title),
        h("div",{class:"row small muted",style:"gap:6px"}, d.number ? h("span",{style:"user-select:all"}, d.number) : null,
          d.expires ? h("span",{class: n < 0 ? "chip bad" : n <= 60 ? "chip warn" : "chip ok"}, (n < 0 ? "Expired " : "Expires ")+niceY(d.expires)) : null),
        d.notes ? h("div",{class:"small muted"}, d.notes) : null, extraView(d)),
      h("button",{class:"btn ghost small",type:"button",onclick:()=>editDoc(d)},"Edit")); }))
      : h("div",{class:"empty"},"Birth certificate, ID, clinic card (Road to Health booklet), medical aid card, passport. Add a photo or PDF of each."));
  card.dataset.tab = "docs";
  return card;
}

/* ===== Forest moods (colour themes) ===== */
const MOODS = [["glow","Glowing forest","the usual"],["misty","Misty morning","soft and pale"],["golden","Golden hour","warm sunset"],["moon","Moonlit","cool blue"],["blossom","Blossom","pink and gentle"]];
let applyMood = () => { const m = lsGet("lp-mood","glow"); if (m === "glow") delete document.documentElement.dataset.mood; else document.documentElement.dataset.mood = m; };
applyMood();
const _viewSettingsMood = viewSettings;
viewSettings = function(){
  const out = _viewSettingsMood(), cur = lsGet("lp-mood","glow");
  out.splice(1, 0, h("div",{class:"card"}, h("h2",null,"Forest mood"),
    h("div",{class:"small muted"},"Changes the colour of the forest and the glow. Works with day and night."),
    h("div",{class:"mood-grid"}, MOODS.map(([k, l, s]) => h("button",{type:"button",class:"mood-opt mood-"+k,"aria-pressed":String(cur === k),onclick:()=>{ lsSet("lp-mood", k); applyMood(); render(); }},
      h("span",{class:"mood-sw"}), h("b",null,l), h("span",{class:"small muted"}, s))))));
  return out;
};
VIEWS.settings = viewSettings;

/* ===== Today: progress rings and countdowns ===== */
function ring(pct, label, val, color){
  const r = 26, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct || 0));
  return h("div",{class:"ring"+(p >= 1 ? " full" : "")},
    h("div",{class:"ring-svg",html:'<svg viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="'+r+'" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="7"/><circle cx="32" cy="32" r="'+r+'" fill="none" stroke="'+color+'" stroke-width="7" stroke-linecap="round" stroke-dasharray="'+(c*p).toFixed(1)+' '+c.toFixed(1)+'" transform="rotate(-90 32 32)"/></svg>'},),
    h("div",{class:"ring-val"}, val), h("div",{class:"ring-l"}, label));
}
function ringsCard(){
  const t = todayStr(), rings = [];
  const c = careCfg(); if ((c.water || {}).on !== false){ const w = careDay().water || 0; rings.push(ring(w/6, "Water", w+"/6", "#6fc9f0")); }
  const tk = all("task"), doneT = tk.filter(x => x.done && x.doneAt === t).length, openT = tk.filter(x => !x.done && x.due && x.due <= t).length;
  rings.push(ring(doneT + openT ? doneT / (doneT + openT) : 1, "Tasks today", doneT + openT ? doneT+"/"+(doneT+openT) : "✓", "#8fe0a0"));
  const goals = all("goal").filter(g => Number(g.target) > 0);
  if (goals.length && !(typeof moneyLocked === "function" && moneyLocked())){ const sv = goals.reduce((a,g)=>a+(Number(g.saved)||0),0), tg = goals.reduce((a,g)=>a+Number(g.target),0);
    rings.push(ring(sv/tg, "Savings", Math.round(100*sv/tg)+"%", "#ffcf7a")); }
  return h("div",{class:"card rings-card"}, h("div",{class:"rings"}, rings));
}
function countdownCard(){
  const t = todayStr(), lim = addDays(t, 60), seen = new Set();
  const list = timeline().filter(x => x.date > t && x.date <= lim && x.cat !== "Task" && !(moneyLocked() && x.cat === "Money"))
    .filter(x => { const k = x.title+x.date; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 6);
  if (!list.length) return null;
  return h("div",{class:"card countdowns"}, h("div",{class:"eyebrow"},"Countdowns"),
    h("div",{class:"cd-row"}, list.map(x => { const n = diffDays(t, x.date); return h("div",{class:"cd c-"+(CAT_SEC[x.cat] || "calendar")},
      h("b",null, n), h("span",{class:"cd-u"}, n === 1 ? "day" : "days"), h("span",{class:"cd-t"}, x.title)); })));
}
const _viewTodayRings = viewToday;
viewToday = function(){
  const out = _viewTodayRings(); if (!Array.isArray(out)) return out;
  const extra = [ringsCard(), countdownCard()].filter(Boolean);
  let i = out.findIndex(n => n instanceof Element && n.classList.contains("hero"));
  out.splice(i < 0 ? Math.min(1, out.length) : i + 1, 0, ...extra);
  return out;
};
VIEWS.today = viewToday;

/* ===== Flip the order of dated lists (newest first / oldest first), remembered per page ===== */
const MONTH_RE = /^(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4}/i;
function flipKey(){ const pg = current(); return "lp-flip-" + pg + ":" + lsGet("lp-sub-"+pg, ""); }
function flipDated(root){
  const pg = current(); if (["today","calendar","glance","tasks","more","settings","search"].includes(pg)) return;
  const lists = [...root.querySelectorAll(".list")].filter(l => { const its = [...l.children].filter(c => c.classList.contains("item")); return its.length >= 2 && its.every(c => c.querySelector(":scope > .datebox")); });
  const parents = new Map();
  root.querySelectorAll(".card > .eyebrow:first-child").forEach(e => { if (!MONTH_RE.test(e.textContent.trim())) return; const c = e.parentElement, p = c.parentElement; if (!parents.has(p)) parents.set(p, []); parents.get(p).push(c); });
  const groups = [...parents.values()].filter(g => g.length >= 2);
  if (!lists.length && !groups.length) return;
  const flipped = lsGet(flipKey(), "") === "1";
  if (flipped){
    lists.forEach(l => { const its = [...l.children].filter(c => c.classList.contains("item")); const anchor = its[its.length-1].nextSibling; its.reverse().forEach(c => l.insertBefore(c, anchor)); });
    groups.forEach(g => { const p = g[0].parentElement, anchor = g[g.length-1].nextSibling; g.slice().reverse().forEach(c => p.insertBefore(c, anchor)); });
  }
  const first = groups.length ? (flipped ? groups[0][groups[0].length-1] : groups[0][0]) : (lists[0].closest(".card") || lists[0]);
  if (!first || !first.parentElement || first.parentElement.querySelector(":scope > .flip-row")) return;
  first.before(h("div",{class:"flip-row"}, h("button",{type:"button",class:"flip-btn","aria-pressed":String(flipped),onclick:()=>{ lsSet(flipKey(), flipped ? "" : "1"); render(); }},
    flipped ? "⇅ Order flipped · tap to undo" : "⇅ Flip order (oldest ↔ newest)")));
}
const _enhanceFlip = enhanceView;
enhanceView = function(root){ _enhanceFlip(root); try { flipDated(root); } catch(e){} };

/* ===== "Add several" everywhere files can be added: one item per photo or PDF ===== */
const fileTitle = f => f.name.replace(/\.[a-z0-9]+$/i,"").replace(/[_-]+/g," ").trim() || "Photo";
function severalTarget(){
  const pg = current(), sub = lsGet("lp-sub-"+pg, ""), t = todayStr();
  if (pg === "documents") return {what:"documents", make:f => ({id:"doc-"+uid(), kind:"doc", cat:(ui.docCat && ui.docCat !== "All" && docCats().includes(ui.docCat)) ? ui.docCat : (docCats().includes("Other") ? "Other" : docCats()[0]), title:fileTitle(f)})};
  if (pg === "medical" && sub === "records") return {what:"records", make:f => ({id:"rec-"+uid(), kind:"record", type:"Other", title:fileTitle(f), date:t})};
  if (pg === "daughter" && sub === "diary") return {what:"photos", make:f => ({id:"memory-"+uid(), kind:"memory", title:fileTitle(f), date:t})};
  if (pg === "daughter" && sub === "school") return {what:"school items", make:f => ({id:"school-"+uid(), kind:"school", type:"Other", title:fileTitle(f), date:t, paid:false})};
  if (pg === "zubi" && (sub === "log" || sub === "docs")) return {what:"entries", make:f => ({id:"petlog-"+uid(), kind:"petlog", type:"Other", date:t, notes:fileTitle(f)})};
  if (pg === "sell" && (sub === "sell" || !sub)) return {what:"items", make:f => ({id:"sale-"+uid(), kind:"sale", title:fileTitle(f), status:"Still to list"})};
  if (sub && sub.startsWith("c-")) return {what:"files", make:f => ({id:"tabnote-"+uid(), kind:"tabnote", page:pg, tab:sub, title:fileTitle(f), date:t})};
  if (pg === "car" && sub === "log") return {what:"slips or receipts", make:f => ({id:"carlog-"+uid(), kind:"carlog", carId:activeCar(), type:"Other", date:t, notes:fileTitle(f)})};
  return null;
}
function severalBtn(tg){
  const inp = h("input",{type:"file",accept:"image/*,application/pdf",multiple:true,hidden:true,onchange:async ev=>{
    const fs = [...(ev.target.files || [])]; if (!fs.length) return; let n = 0;
    for (const f of fs){ const aid = "f"+uid(); try { await LP_FILES.put(aid, f); } catch(e){ toast("A file didn't save. Try a smaller one."); continue; }
      const d = tg.make(f); const id = d.id; delete d.id; await put(id, {...d, assetId:aid, assetName:f.name}); n++; }
    if (n) toast(n+" added. Tap Edit on each to fill in the details."); }});
  return h("label",{class:"btn ghost several-btn"}, inp, "📎 Add several "+tg.what+" at once");
}
const _renderSeveral = render;
render = function(){
  _renderSeveral();
  const m = $("#main"); if (!m) return; const tg = severalTarget(); if (!tg) return;
};
// "Add several" sits next to the file picker inside the add form, not on the page
const _openFormSeveral = openForm;
openForm = function(title, fields, init, onSave, extra){
  const r = _openFormSeveral(title, fields, init, onSave, extra);
  try {
    const tg = severalTarget(), adding = true;
    const fi = $("#dlg-form") && $("#dlg-form").querySelector('input[type="file"]:not([multiple])');
    if (tg && adding && fi){
      const b = severalBtn(tg); b.classList.add("small"); b.lastChild.textContent = "📎 Add several at once";
      b.querySelector("input").addEventListener("change", () => setTimeout(() => $("#dlg").close(), 50));
      fi.after(b);
    }
  } catch(e){}
  return r;
};

/* ===== Look settings (background, day/night, forest mood) follow you between devices ===== */
const LOOK = { applying:false, born:Date.now() };
function lookNow(){ return { bg:(window.LP_SCENE && LP_SCENE.bg()) || lsGet("lp-bgtheme","sunbeam"), theme:lsGet("lp-theme","dark"), mood:lsGet("lp-mood","glow") }; }
function markLook(){
  if (LOOK.applying) return;
  setTimeout(() => { lsSet("lp-look-at", String(Date.now())); put("look", {kind:"look", ...lookNow()}); }, 60);
}
function applyLookDoc(){
  const d = items.get("look"); if (!d || !d._t) return;
  if (d._t <= Number(lsGet("lp-look-at","0"))) return;
  const cur = lookNow(); LOOK.applying = true;
  try {
    lsSet("lp-look-at", String(d._t));
    if (d.theme && d.theme !== cur.theme){ lsSet("lp-theme", d.theme); applyTheme(); }
    if (d.mood && d.mood !== cur.mood){ lsSet("lp-mood", d.mood); applyMood(); }
    if (d.bg && d.bg !== cur.bg && window.LP_SCENE) LP_SCENE.setBg(d.bg);
  } finally { LOOK.applying = false; }
}
setTimeout(function wrapScene(){ if (!window.LP_SCENE){ setTimeout(wrapScene, 300); return; }
  const _setBg = LP_SCENE.setBg, _setPhoto = LP_SCENE.setPhoto;
  LP_SCENE.setBg = k => { _setBg(k); markLook(); };
  LP_SCENE.setPhoto = b => { _setPhoto(b); markLook(); };
}, 0);
const _applyThemeLook = applyTheme;
applyTheme = function(){ _applyThemeLook(); if (Date.now() - LOOK.born > 1500) markLook(); };
const _applyMoodLook = applyMood;
applyMood = function(){ _applyMoodLook(); if (Date.now() - LOOK.born > 1500) markLook(); };
addEventListener("lp-change", () => setTimeout(applyLookDoc, 50));
setTimeout(applyLookDoc, 800);
const _renderLook = render;
render = function(){ _renderLook(); try { applyLookDoc(); } catch(e){} };

/* ===== Glass: how see-through, and its colour ===== */
const GLASS_TINTS = [["teal","Forest teal","#0e2834","#f4fbf8"],["green","Moss green","#10291b","#f1f8ec"],["night","Midnight blue","#121a36","#eef1fb"],["plum","Plum","#28142e","#f8eef6"],["bark","Warm bark","#2c2015","#fbf4ea"],["mist","Misty grey","#1d2629","#f4f6f6"],["frost","Frosted white","#ffffff","#ffffff"],["frostgrey","Frosted grey","#a9b4b8","#e3e8ea"]];
const FROST = {frost:.34, frostgrey:.5};
function isDarkNow(){ const th = document.documentElement.dataset.theme; return th ? th === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; }
function applyGlass(){
  const r = document.documentElement, a = Number(lsGet("lp-glass","")), t = lsGet("lp-tint","");
  if (!a && !t){ r.classList.remove("glass-custom","glass-frost"); ["--surface","--g-bar","--g-tint"].forEach(v => r.style.removeProperty(v)); return; }
  const tk = t || "teal", tint = (GLASS_TINTS.find(x => x[0] === tk) || GLASS_TINTS[0])[isDarkNow() ? 2 : 3], frost = isDarkNow() && FROST[tk];
  const pct = frost ? Math.round((a || 74) * frost) : (a || 74);
  r.classList.add("glass-custom"); r.classList.toggle("glass-frost", !!frost);
  r.style.setProperty("--g-tint", tint);
  r.style.setProperty("--surface", "color-mix(in srgb, "+tint+" "+pct+"%, transparent)");
  r.style.setProperty("--g-bar", Math.min(98, pct + (frost ? 6 : 12)) + "%");
}
applyGlass();
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyGlass);
const _applyThemeGlass = applyTheme;
applyTheme = function(){ _applyThemeGlass(); applyGlass(); };
function glassCard(){
  const a = Number(lsGet("lp-glass","")) || 74, t = lsGet("lp-tint","teal") || "teal";
  const lbl = h("span",{class:"small muted"}, a < 55 ? "Very see-through" : a < 75 ? "See-through" : a < 90 ? "Frosted" : "Almost solid");
  return h("div",{class:"card"}, h("h2",null,"Glass"),
    h("div",{class:"small muted"},"How much of the forest shows through the cards and bars, and what colour the glass is."),
    h("label",{class:"field"}, h("span",null,"See-through ↔ Solid"),
      h("input",{type:"range",min:"40",max:"98",step:"2",value:String(a),class:"glass-range","aria-label":"Glass solidity",oninput:e=>{ lsSet("lp-glass", e.target.value); applyGlass(); const v = Number(e.target.value); lbl.textContent = v < 55 ? "Very see-through" : v < 75 ? "See-through" : v < 90 ? "Frosted" : "Almost solid"; },onchange:()=>markLook()}), lbl),
    h("div",{class:"tint-grid"}, GLASS_TINTS.map(([k, l, d, li]) => h("button",{type:"button",class:"tint-opt","aria-pressed":String(t === k),onclick:()=>{ lsSet("lp-tint", k); applyGlass(); markLook(); render(); }},
      h("span",{class:"tint-sw",style:"background:"+(isDarkNow() ? d : li)}), h("span",null,l)))),
    h("button",{type:"button",class:"btn ghost small",onclick:()=>{ try { localStorage.removeItem("lp-glass"); localStorage.removeItem("lp-tint"); } catch(e){} applyGlass(); markLook(); render(); }},"Back to the usual glass"));
}
const _viewSettingsGlass = viewSettings;
viewSettings = function(){ const out = _viewSettingsGlass(); out.splice(2, 0, glassCard()); return out; };
VIEWS.settings = viewSettings;
// Glass settings travel with the other look settings
const _lookNowG = lookNow;
lookNow = function(){ return {..._lookNowG(), glass:lsGet("lp-glass",""), tint:lsGet("lp-tint","")}; };
const _applyLookDocG = applyLookDoc;
applyLookDoc = function(){
  const d = items.get("look"), fresh = d && d._t && d._t > Number(lsGet("lp-look-at","0"));
  _applyLookDocG();
  if (fresh && ("glass" in d || "tint" in d)){ lsSet("lp-glass", d.glass || ""); lsSet("lp-tint", d.tint || ""); if (!d.glass) try { localStorage.removeItem("lp-glass"); } catch(e){} if (!d.tint) try { localStorage.removeItem("lp-tint"); } catch(e){} applyGlass(); }
};

/* ===== Firefly burst when you tick something off ===== */
function fireflies(x, y, color){
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 14; i++){
    const s = h("span",{class:"ffly","aria-hidden":"true"}), ang = Math.random() * Math.PI * 2, dist = 26 + Math.random() * 46;
    s.style.left = x + "px"; s.style.top = y + "px"; s.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px"); s.style.setProperty("--dy", (Math.sin(ang) * dist - 18).toFixed(1) + "px");
    s.style.setProperty("--fc", color); s.style.animationDelay = (Math.random() * 120) + "ms";
    document.body.append(s); setTimeout(() => s.remove(), 1300);
  }
}
document.addEventListener("change", e => {
  const el = e.target; if (!(el instanceof HTMLInputElement) || el.type !== "checkbox" || !el.checked) return;
  if (el.closest("#dlg-form") || !el.closest(".item, .care-chip, label.item")) return;
  const r = el.getBoundingClientRect(), col = getComputedStyle(el).getPropertyValue("--sec").trim() || "#ffd27a";
  fireflies(r.left + r.width / 2, r.top + r.height / 2, col);
}, true);


/* ===== Shake the phone to open search ===== */
const shakeOn = () => lsGet("lp-shake","1") === "1";
(function(){
  let last = 0, hits = 0, firstHit = 0;
  addEventListener("devicemotion", e => {
    if (!shakeOn() || document.hidden || $("#dlg").open) return;
    const g = e.accelerationIncludingGravity || e.acceleration; if (!g) return;
    const m = Math.sqrt((g.x||0)**2 + (g.y||0)**2 + (g.z||0)**2), now = Date.now();
    if (m < 24) return;
    if (now - firstHit > 900){ firstHit = now; hits = 0; }
    hits++;
    if (hits >= 3 && now - last > 2000){ last = now; hits = 0; try { navigator.vibrate && navigator.vibrate(30); } catch(err){} openSearch(); }
  });
})();
const _viewSettingsShake = viewSettings;
viewSettings = function(){
  const out = _viewSettingsShake();
  out.splice(3, 0, h("div",{class:"card"}, h("label",{class:"item",style:"border:0;padding:0"},
    h("input",{type:"checkbox",class:"check",checked:shakeOn(),onchange:e=>lsSet("lp-shake", e.target.checked ? "1" : "0")}),
    h("div",{class:"grow"}, h("div",{class:"t"},"Shake to search"), h("div",{class:"small muted"},"Give your phone a quick shake from anywhere in the app to open search.")))));
  return out;
};
VIEWS.settings = viewSettings;

/* ===== Swipe a task: right to finish, left to move it to tomorrow ===== */
function markSwipeTasks(root){
  root.querySelectorAll('.item input.check[aria-label^="Done: "]').forEach(cb => {
    if (cb.checked) return; const it = cb.closest(".item"); if (!it || it.dataset.swipe) return;
    it.dataset.swipe = "task"; it.dataset.title = cb.getAttribute("aria-label").slice(6);
  });
}
const _enhanceSwipe = enhanceView;
enhanceView = function(root){ _enhanceSwipe(root); try { markSwipeTasks(root); } catch(e){} };
(function(){
  let it = null, sx = 0, sy = 0, dx = 0, locked = null;
  addEventListener("touchstart", e => { const el = e.target.closest && e.target.closest('.item[data-swipe="task"]'); if (!el || e.target.closest("input,button,a")) { it = null; return; }
    it = el; sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; locked = null; it.style.transition = "none"; }, {passive:true});
  addEventListener("touchmove", e => { if (!it) return; const x = e.touches[0].clientX - sx, y = e.touches[0].clientY - sy;
    if (locked === null && (Math.abs(x) > 8 || Math.abs(y) > 8)) locked = Math.abs(x) > Math.abs(y) ? "x" : "y";
    if (locked !== "x") return; dx = x; it.style.transform = "translateX("+dx+"px)";
    it.classList.toggle("sw-done", dx > 70); it.classList.toggle("sw-later", dx < -70); }, {passive:true});
  addEventListener("touchend", async () => { if (!it) return; const el = it; it = null; el.style.transition = "transform .25s ease"; 
    const title = el.dataset.title, task = all("task").find(t => !t.done && t.title === title);
    if (locked === "x" && dx > 90 && task){ el.style.transform = "translateX(110%)"; chime(); buzz([10,40,14]); fireflies(el.getBoundingClientRect().left + 40, el.getBoundingClientRect().top + 20, "#8fe0a0");
      setTimeout(() => put(task.id, {...task, done:true, doneAt:todayStr()}), 180); return; }
    if (locked === "x" && dx < -90 && task){ el.style.transform = "translateX(-110%)"; buzz(10); const before = task.due || "";
      setTimeout(async () => { await put(task.id, {...task, due:addDays(todayStr(), 1)}); toast("Moved to tomorrow", async () => { await put(task.id, {...items.get(task.id), due:before}); }); }, 180); return; }
    el.style.transform = ""; el.classList.remove("sw-done","sw-later"); });
})();

/* ===== Gentle nature sounds when you tick something off ===== */
const soundOn = () => lsGet("lp-sound","1") === "1";
let ACX = null;
function chime(){
  if (!soundOn()) return;
  try {
    ACX = ACX || new (window.AudioContext || window.webkitAudioContext)(); const ctx = ACX, t0 = ctx.currentTime;
    const note = (f, start, dur, vol, type) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0+start); g.gain.exponentialRampToValueAtTime(vol, t0+start+0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0+start+dur);
      o.connect(g).connect(ctx.destination); o.start(t0+start); o.stop(t0+start+dur+0.05); return o; };
    // a soft wind-chime pair, then a tiny bird chirp
    note(1318.5, 0, 1.2, 0.06); note(1760, 0.09, 1.1, 0.045); note(2637, 0.18, 0.8, 0.018);
    const b = note(3200, 0.32, 0.12, 0.02, "triangle"); b.frequency.setValueAtTime(3200, t0+0.32); b.frequency.exponentialRampToValueAtTime(4400, t0+0.42);
    const b2 = note(3400, 0.47, 0.1, 0.016, "triangle"); b2.frequency.setValueAtTime(3400, t0+0.47); b2.frequency.exponentialRampToValueAtTime(4600, t0+0.55);
  } catch(e){}
}
document.addEventListener("change", e => {
  const el = e.target; if (!(el instanceof HTMLInputElement) || el.type !== "checkbox" || !el.checked) return;
  if (el.closest("#dlg-form") || !el.closest(".item, .care-chip, label.item")) return; chime();
}, true);

/* ===== Voice: a small mic button next to + ===== */
const _renderMic = render;
render = function(){ _renderMic();
  if (!SR || $("#voice-fab")) return;
  document.body.append(h("button",{id:"voice-fab",type:"button",class:"voice-fab","aria-label":"Add by voice",title:"Say it, e.g. “Dentist Friday at 10”",onclick:startVoice,html:SVG(I_MIC)}));
};

/* ===== Build your own Today: choose which cards show and their order ===== */
const TODAY_LABELS = {hero:"Greeting and weather", rings:"Progress rings", countdowns:"Countdowns", care:"Water and walk", attn:"Needs attention", install:"Install the app", tiles:"Tiles", hub:"Weekly check-in", checkin:"How are you today", go:"Quick buttons", idea:"Lienke idea of the week", lesson:"2-minute lesson", tip:"Tip of the day"};
function todayKey(el){
  if (!(el instanceof Element)) return null; const c = el.classList;
  const map = [["hero","hero"],["rings-card","rings"],["countdowns","countdowns"],["care-strip","care"],["attn","attn"],["install","install"],["tiles","tiles"],["tiles-edit","tiles"],["hub","hub"],["checkin-row","checkin"],["go-row","go"],["idea-card","idea"],["lesson-card","lesson"],["tip","tip"]];
  for (const [cl, k] of map) if (c.contains(cl)) return k;
  const hd = el.querySelector("h2,h3"); return hd && hd.textContent.trim() ? "h:"+hd.textContent.trim().slice(0,40) : null;
}
const todayLayoutId = () => "todaylayout-" + (typeof simpleToday === "function" && simpleToday() ? "simple" : "full");
const _viewTodayLayout = viewToday;
viewToday = function(){
  const out = _viewTodayLayout(); if (!Array.isArray(out)) return out;
  const flat = out.flat(Infinity).filter(Boolean), pref = items.get(todayLayoutId()) || {}, order = pref.order || [];
  const keyed = flat.map((el, i) => ({el, i, k:todayKey(el)}));
  const hidden = tidyHidden(pref, keyed);
  let res = keyed.filter(x => x.k ? !hidden.includes(x.k) : !pref.tidy);
  if (order.length){ const pos = k => { const j = order.indexOf(k); return j < 0 ? 500 : j; }; res = res.slice().sort((a, b) => (a.k && b.k ? (pos(a.k) - pos(b.k)) : 0) || (a.i - b.i)); }
  const list = res.map(x => x.el);
  list.push(h("div",{class:"row",style:"justify-content:center;gap:8px;flex-wrap:wrap"}, h("button",{type:"button",class:"btn ghost small today-arrange",onclick:()=>arrangeToday(keyed)},"✎ Choose what's on Today"),
    pref.tidy ? h("button",{type:"button",class:"btn ghost small",onclick:()=>put(todayLayoutId(), {kind:"todaylayout", order, hidden:[], tidy:false})},"Show everything") : null));
  return list;
};
VIEWS.today = viewToday;
// Tidier Today: only Today, Tomorrow and doses until you choose more
const TIDY_KEEP = ["h:Today", "h:Tomorrow", "h:Today's doses"];
function tidyHidden(pref, keyed){ return pref.tidy ? keyed.filter(x => x.k && !TIDY_KEEP.includes(x.k)).map(x => x.k) : (pref.hidden || []); }
setTimeout(() => { if (lsGet("lp-tidy-init","0") === "1") return; lsSet("lp-tidy-init","1");
  ["simple","full"].forEach(m => { const id = "todaylayout-" + m, d = items.get(id) || {}; put(id, {kind:"todaylayout", order:d.order || [], hidden:d.hidden || [], tidy:true}); }); }, 1500);
function arrangeToday(keyed){
  const pref = items.get(todayLayoutId()) || {}, hidden = tidyHidden(pref, keyed), order = pref.order || [];
  const seen = new Set(), rows = [];
  const add = k => { if (!k || seen.has(k)) return; seen.add(k); rows.push({k, label: TODAY_LABELS[k] || k.replace(/^h:/,""), on:!hidden.includes(k)}); };
  order.forEach(k => { if (keyed.some(x => x.k === k) || hidden.includes(k)) add(k); }); keyed.forEach(x => add(x.k)); hidden.forEach(add);
  arrangeList("Choose what's on Today", "Untick cards you don't want, and move the rest with the arrows. Nothing is deleted.", rows, {hide:true},
    rws => put(todayLayoutId(), {kind:"todaylayout", order:rws.map(r => r.k), hidden:rws.filter(r => r.on === false).map(r => r.k), tidy:false}),
    () => put(todayLayoutId(), {kind:"todaylayout", order:[], hidden:[]}));
}
const _viewSettingsSound = viewSettings;
viewSettings = function(){
  const out = _viewSettingsSound();
  out.splice(3, 0, h("div",{class:"card"}, h("label",{class:"item",style:"border:0;padding:0"},
    h("input",{type:"checkbox",class:"check",checked:soundOn(),onchange:e=>{ lsSet("lp-sound", e.target.checked ? "1" : "0"); if (e.target.checked) chime(); }}),
    h("div",{class:"grow"}, h("div",{class:"t"},"Nature sounds"), h("div",{class:"small muted"},"A soft wind chime and bird chirp when you tick something off.")))));
  return out;
};
VIEWS.settings = viewSettings;

/* ===== Navigation polish (v48) ===== */
function navOpt(k){ return lsGet("lp-" + k, "1") === "1"; }
function buzz(ms){ try { if (navOpt("haptic") && navigator.vibrate) navigator.vibrate(ms || 8); } catch(e){} }
function applyNavOpts(){ const r = document.documentElement; r.classList.toggle("nav-pill", navOpt("pill")); r.classList.toggle("autohide", lsGet("lp-autohide","0") === "1"); }
applyNavOpts();
// Soft taps on buttons, tabs and ticks
addEventListener("click", e => { if (e.target.closest && e.target.closest("nav.tabs a,.fab,.voice-fab,.subtabs button,.subtabs a,.filters button,button.chip,.btn,button")) buzz(6); }, true);
addEventListener("change", e => { if (e.target.matches && e.target.matches("input.check") && e.target.checked) buzz([10,40,14]); }, true);
// Hide bar on scroll down, show on scroll up; shrink the big title
{ let lastY = scrollY, acc = 0, ticking = false;
  addEventListener("scroll", () => { if (ticking) return; ticking = true; requestAnimationFrame(() => {
    const y = scrollY, r = document.documentElement, d = y - lastY; lastY = y; ticking = false;
    r.classList.toggle("scrolled", y > 36);
    if (y < 60) { r.classList.remove("nav-away"); acc = 0; return; }
    acc = (d > 0) === (acc > 0) ? acc + d : d;
    if (acc > 24) r.classList.add("nav-away"); else if (acc < -12) r.classList.remove("nav-away");
    if (innerHeight + y >= document.documentElement.scrollHeight - 4) r.classList.remove("nav-away");
  }); }, {passive:true});
  addEventListener("hashchange", () => document.documentElement.classList.remove("nav-away", "scrolled"));
}
// Swipe in from the left edge to go back (on pages that aren't on the bar)
{ let on = false, sx = 0, sy = 0, dx = 0, bub = null;
  const isSub = () => !barOrder().includes(current()) && current() !== "today";
  addEventListener("touchstart", e => { const t = e.touches[0]; on = false;
    if (e.touches.length !== 1 || t.clientX > 26 || $("#dlg").open || !isSub()) return;
    on = true; sx = t.clientX; sy = t.clientY; dx = 0;
    bub = bub || document.body.appendChild(h("div",{class:"edge-back","aria-hidden":"true"},"‹"));
    bub.style.top = (t.clientY - 22) + "px"; bub.style.transition = "none"; }, {passive:true, capture:true});
  addEventListener("touchmove", e => { if (!on) return; const t = e.touches[0]; dx = t.clientX - sx;
    if (Math.abs(t.clientY - sy) > 60 && dx < 40) { on = false; bub.style.transform = ""; return; }
    const p = Math.min(1, Math.max(0, dx / 90)); bub.style.transform = `translateX(${p * 64}px) scale(${.6 + p * .4})`; bub.style.opacity = p;
    bub.classList.toggle("ready", p >= 1); }, {passive:true, capture:true});
  addEventListener("touchend", () => { if (!on) return; on = false; bub.style.transition = ""; bub.style.transform = ""; bub.style.opacity = 0;
    if (dx >= 90){ buzz(10); goBack(); } }, {passive:true, capture:true});
  window.__edgeBack = () => on;
}
// Drag a pop-up form down by its top to close it
{ const dlg = $("#dlg"), sheet = $("#dlg-form"); let y0 = null, dy = 0;
  dlg.addEventListener("touchstart", e => { const r = sheet.getBoundingClientRect(), t = e.touches[0];
    y0 = (t.clientY - r.top < 40 && sheet.scrollTop <= 0 && innerWidth < 620) ? t.clientY : null; dy = 0; if (y0 !== null) sheet.style.transition = "none"; }, {passive:true});
  dlg.addEventListener("touchmove", e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = `translateY(${dy}px)`; }, {passive:true});
  dlg.addEventListener("touchend", () => { if (y0 === null) return; y0 = null; sheet.style.transition = ""; sheet.style.transform = "";
    if (dy > 110){ buzz(8); dlg.close(); } });
}
// Settings: navigation switches
const _viewSettingsNav = viewSettings;
viewSettings = function(){
  const out = _viewSettingsNav();
  const sw = (k, t, d, after) => h("label",{class:"item"}, h("input",{type:"checkbox",class:"check",checked:navOpt(k),onchange:e=>{ lsSet("lp-" + k, e.target.checked ? "1" : "0"); applyNavOpts(); after && after(); }}),
    h("div",{class:"grow"}, h("div",{class:"t"}, t), h("div",{class:"small muted"}, d)));
  out.splice(3, 0, h("div",{class:"card"}, h("h2",{}, "Getting around"),
    sw("pill", "Floating bottom bar", "The bottom bar floats as a soft rounded pill."),
    h("label",{class:"item"}, h("input",{type:"checkbox",class:"check",checked:lsGet("lp-autohide","0") === "1",onchange:e=>{ lsSet("lp-autohide", e.target.checked ? "1" : "0"); applyNavOpts(); }}), h("div",{class:"grow"}, h("div",{class:"t"},"Hide the bottom bar while scrolling"), h("div",{class:"small muted"},"Off: the bottom bar always stays in place."))),
    sw("haptic", "Soft taps", "A tiny buzz when you tap, tick or swipe (Android).")));
  return out;
};
VIEWS.settings = viewSettings;

/* ===== Pantry (v49) ===== */
const PANTRY_STAPLES = ["salt","pepper","oil","water","sugar"];
const pantryList = () => ((items.get("pantry") || {}).list || []);
const pantryNorm = t => String(t || "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
const pantryStem = w => w.replace(/(oes|ies)$/, m => m === "ies" ? "y" : "o").replace(/([^s])s$/, "$1");
async function pantryAdd(names){
  const l = pantryList().slice(), have = new Set(l.map(x => pantryNorm(x.t)));
  names.map(n => String(n).trim()).filter(Boolean).forEach(n => { if (!have.has(pantryNorm(n))){ have.add(pantryNorm(n)); l.push({t:n}); } });
  await put("pantry", {kind:"pantry", list:l});
}
function pantryHas(ing, keys){
  const words = pantryNorm(ing).split(" ").map(pantryStem);
  return keys.some(k => k.length && k.every(w => words.includes(w)));
}
function pantryMatches(){
  const keys = pantryList().map(x => pantryNorm(x.t).split(" ").filter(w => w.length > 2 && !/^(tin|tins|tinned|canned|pack|bag|box|jar|fresh|frozen|large|small|of|and)$/.test(w)).map(pantryStem));
  const staple = i => { const w = pantryNorm(i).split(" ").map(pantryStem); return w.length && w.every(x => PANTRY_STAPLES.includes(x) || ["a","half","little","some","to","taste","splash","pinch","tbsp","tsp","cup","of","and","boiling","cold","warm","hot"].includes(x)); };
  const all_ = [];
  COOK.forEach(r => all_.push({name:r.name, who:"", ing:r.ing, steps:r.steps || []}));
  all("recipe").forEach(r => all_.push({name:r.title, who:"", ing:String(r.ingredients || "").split(/\n|,/).map(x => x.trim()).filter(Boolean), steps:r.steps ? [r.steps] : []}));
  RECIPES.concat(all("kidrecipe")).filter(r => r && r.name && r.ing).forEach(r => all_.push({name:r.name, who:profile().childName || "Lienke", ing:r.ing, steps:r.steps || []}));
  return all_.filter(r => r.ing.length).map(r => {
    const need = r.ing.filter(i => !staple(i)); const missing = need.filter(i => !pantryHas(i, keys));
    return {...r, need:need.length, have:need.length - missing.length, missing};
  }).filter(r => r.need && r.have > 0 && (r.missing.length <= 2 || r.have / r.need >= .6)).sort((a, b) => a.missing.length - b.missing.length || b.have - a.have);
}
function pantryCards(){
  const list = pantryList();
  const inp = h("input",{type:"text",placeholder:"e.g. rice, eggs, tinned tomatoes",style:"flex:1;min-width:0"});
  const save = l => put("pantry", {kind:"pantry", list:l});
  const toShop = async names => { const shop = items.get("shopping") || {list:[]}; const have = new Set((shop.list || []).map(x => x.t.toLowerCase()));
    await put("shopping", {kind:"shopping", list:(shop.list || []).concat(names.filter(n => !have.has(n.toLowerCase())).map(t => ({t, done:false})))}); };
  const pantry = h("div",{class:"card c-cooking"},
    sectionHead("My pantry", list.length ? h("span",{class:"chip"}, list.length + " items") : null),
    h("div",{class:"small muted"},"What's in your cupboards and fridge. I'll show you what you can cook with it. Add several at once with commas."),
    h("form",{class:"row",onsubmit:async e => { e.preventDefault(); const v = inp.value.split(/,|\n/).map(x => x.trim()).filter(Boolean); if (v.length){ await pantryAdd(v); buzz(8); } inp.value = ""; }}, inp, h("button",{class:"btn primary",type:"submit"},"Add")),
    list.length ? h("div",{class:"pantry-chips"}, list.map((x, i) => h("span",{class:"pchip"},
      h("span",null, x.t),
      h("button",{type:"button",class:"pchip-x",title:"Used up: move to the shopping list","aria-label":"Used up "+x.t,onclick:async()=>{ const l = list.slice(); l.splice(i, 1); await save(l); await toShop([x.t]); toast(x.t + " is on the shopping list", async () => { await save(list); }); }},"↻"),
      h("button",{type:"button",class:"pchip-x",title:"Remove","aria-label":"Remove "+x.t,onclick:async()=>{ const l = list.slice(); l.splice(i, 1); await save(l); toast("Removed " + x.t, () => save(list)); }},"×"))))
      : h("div",{class:"empty"},"Your pantry is empty. Add what you have, or tick things on the shopping list and tap “Into pantry”."),
    list.length ? h("div",{class:"small muted"},"↻ means used up: it goes onto the shopping list. × just removes it.") : null);
  const m = list.length ? pantryMatches() : [];
  const can = h("div",{class:"card c-cooking"}, sectionHead("What can I make?"),
    !list.length ? h("div",{class:"small muted"},"Add a few things to your pantry first.")
    : !m.length ? h("div",{class:"small muted"},"Nothing matches yet. Add a few more pantry items, like onions, eggs, rice or tinned tomatoes.")
    : h("div",{class:"list"}, m.slice(0, 12).map(r => h("details",{class:"item pmatch"},
        h("summary",null, h("div",{class:"grow"}, h("div",{class:"t"}, r.name, r.who ? h("span",{class:"chip",style:"margin-left:6px"}, "for " + r.who) : null),
          h("div",{class:"small " + (r.missing.length ? "muted" : "ok-text")}, r.missing.length ? "You have " + r.have + " of " + r.need + ". Missing: " + r.missing.join(", ") : "You have everything 🎉")),
          h("span",{class:"pm-ring",style:"--p:" + Math.round(r.have / r.need * 100)}, Math.round(r.have / r.need * 100) + "%")),
        h("div",{class:"pm-body"},
          h("div",{class:"eyebrow"},"You need"), h("ul",{class:"small",style:"margin:0;padding-left:20px"}, r.ing.map(i => h("li",{class:r.missing.includes(i) ? "pm-miss" : ""}, i))),
          r.steps.length ? [h("div",{class:"eyebrow"},"Steps"), h("ol",{class:"small",style:"margin:0;padding-left:20px"}, r.steps.map(s => h("li",null, s)))] : null,
          r.missing.length ? h("div",null, h("button",{class:"btn small",type:"button",onclick:async()=>{ await toShop(r.missing); toast("Missing items added to the shopping list"); }},"+ Add missing to shopping list")) : null)))));
  return [can, pantry];
}

/* ===== Breathing room and colour per page (v49) ===== */
function applyLookOpts(){ const r = document.documentElement; r.classList.toggle("sticky-head", lsGet("lp-stickyhead","0") === "1"); r.classList.toggle("airy", lsGet("lp-airy","1") === "1"); r.classList.toggle("pagecol", lsGet("lp-pagecol","1") === "1"); }
applyLookOpts();
const _viewSettingsAiry = viewSettings;
viewSettings = function(){
  const out = _viewSettingsAiry();
  const card = out.find(n => n instanceof Element && headOf(n) === "Getting around");
  const sw = (k, t, d) => h("label",{class:"item"}, h("input",{type:"checkbox",class:"check",checked:lsGet("lp-" + k,"1") === "1",onchange:e=>{ lsSet("lp-" + k, e.target.checked ? "1" : "0"); applyLookOpts(); }}),
    h("div",{class:"grow"}, h("div",{class:"t"}, t), h("div",{class:"small muted"}, d)));
  const extra = [sw("airy","More breathing room","Softer cards with fewer lines and more space."), sw("pagecol","Colour per page","Each section tints the bar and buttons in its own colour."),
    h("label",{class:"item"}, h("input",{type:"checkbox",class:"check",checked:lsGet("lp-stickyhead","0") === "1",onchange:e=>{ lsSet("lp-stickyhead", e.target.checked ? "1" : "0"); applyLookOpts(); }}),
      h("div",{class:"grow"}, h("div",{class:"t"},"Keep the page title at the top"), h("div",{class:"small muted"},"Off: the title scrolls away with the page.")))];
  if (card) card.append(...extra); else out.splice(3, 0, h("div",{class:"card"}, ...extra));
  return out;
};
VIEWS.settings = viewSettings;

/* ===== Birthdays from Google Calendar (v49) ===== */
async function importGBirthdays(){
  if (!gId()){ toast("Connect Google first under Backup."); return; }
  const t = todayStr(), end = addDays(t, 366);
  const base = "https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&maxResults=2500&orderBy=startTime"
    + "&timeMin=" + encodeURIComponent(t + "T00:00:00Z") + "&timeMax=" + encodeURIComponent(end + "T00:00:00Z");
  let evs = [];
  try {
    for (const q of ["&q=birthday", "&eventTypes=birthday", "&q=verjaar"]){
      try { const r = await gFetch(base + q); const j = await r.json(); evs = evs.concat(j.items || []); } catch(e){ if (e.message === "expired") throw e; }
    }
  } catch(e){ toast("Couldn't reach Google Calendar. Try again."); return; }
  const childBday = profile().childDob ? profile().childDob.slice(5) : "";
  const have = all("event").filter(x => x.cat === "Birthday" || x.yearly);
  const norm = s => String(s || "").toLowerCase().replace(/[’'`]s\b|birthday|verjaarsdag|happy|[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  const seen = new Set(); let added = 0, skipped = 0;
  for (const e of evs){
    if (e.status === "cancelled") continue;
    const key = e.recurringEventId || e.id; if (seen.has(key)) continue; seen.add(key);
    const date = (e.start && (e.start.date || (e.start.dateTime || "").slice(0, 10))) || ""; if (!date) continue;
    const isB = e.eventType === "birthday" || /birthday|verjaar/i.test(e.summary || ""); if (!isB) continue;
    let title = String(e.summary || "").trim();
    if (/^happy birthday!?$/i.test(title) && e.eventType === "birthday") title = "My birthday";
    if (childBday && date.slice(5) === childBday && e.eventType === "birthday" && /lienke|prinses/i.test(title)) { skipped++; continue; }
    const id = "gbday-" + key.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 60);
    if (items.get(id) || have.some(x => x.date && x.date.slice(5) === date.slice(5) && (norm(x.title) === norm(title) || norm(x.title).includes(norm(title)) || norm(title).includes(norm(x.title))))) { skipped++; continue; }
    await put(id, {kind:"event", title, cat:"Birthday", date, yearly:true, gcal:"added", from:"google"}); added++;
  }
  toast(added ? "Added " + added + " birthday" + (added === 1 ? "" : "s") + (skipped ? " (" + skipped + " were already here)" : "") : "No new birthdays found" + (skipped ? ", " + skipped + " already here" : ""));
}
const _viewCalendarB = viewCalendar;
viewCalendar = function(){
  const out = _viewCalendarB(); if (!Array.isArray(out)) return out;
  const n = all("event").filter(x => x.from === "google" && x.cat === "Birthday").length;
  out.push(h("div",{class:"card c-calendar"}, h("div",{class:"row between",style:"gap:12px;align-items:center"},
    h("div",{class:"grow"}, h("div",{class:"t"},"🎂 Birthdays from Google Calendar"), h("div",{class:"small muted"}, n ? n + " brought in. Tap again any time to pick up new ones." : "Bring in all the birthdays you already have in Google Calendar.")),
    h("button",{class:"btn",type:"button",onclick:async e => { e.target.disabled = true; e.target.textContent = "Looking…"; await importGBirthdays(); }}, n ? "Check again" : "Bring them in"))));
  return out;
};
VIEWS.calendar = viewCalendar;

/* ===== Keep reminding me until the dose is ticked (v51) ===== */
const NAG_OFFSETS = [0, 15, 30, 45, 60, 90, 120];
const nagDoc = () => items.get("nag") || null;
const mySlots = () => [...new Set(doseMeds().filter(m => m.who === "me").flatMap(m => medTimes(m)))];
const myNames = () => doseMeds().filter(m => m.who === "me").map(m => m.name).join(" and ") || "your medicine";
const addMin = (t, n) => { const [a, b] = t.split(":").map(Number), m = (a * 60 + b + n) % 1440; return pad(Math.floor(m / 60)) + ":" + pad(m % 60); };
function slotTicked(date, slot){ const tk = dosesFor(date); const ms = doseMeds().filter(m => m.who === "me" && medTimes(m).includes(slot)); return ms.length && ms.every(m => tk[m.id + "_" + slot]); }
async function gCreateDaily(title, time, notes){
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Johannesburg", d = todayStr();
  const body = { summary:title, description:notes, start:{dateTime:d + "T" + time + ":00", timeZone:tz}, end:{dateTime:d + "T" + addMin(time, 5) + ":00", timeZone:tz},
    recurrence:["RRULE:FREQ=DAILY"], reminders:{useDefault:false, overrides:[{method:"popup", minutes:0}]}, transparency:"transparent" };
  if (addMin(time, 5) < time) body.end.dateTime = addDays(d, 1) + "T" + addMin(time, 5) + ":00";
  const r = await gFetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body)});
  return (await r.json()).id;
}
async function nagRemoveAll(){
  const n = nagDoc(); if (!n || !n.ids) return;
  for (const id of Object.values(n.ids).flat()) { try { await gFetch("https://www.googleapis.com/calendar/v3/calendars/primary/events/" + encodeURIComponent(id), {method:"DELETE"}); } catch(e){ if (e.message === "expired") throw e; } }
}
async function setupNag(){
  if (!gOn() || !gId()){ toast("Connect Google first (More → Backup), then come back here."); location.hash = "#backup"; return; }
  const n = nagDoc() || {}, slots = mySlots(); if (!slots.length){ toast("Add your medicine under Medical first, with morning and night doses."); return; }
  const fields = slots.map(s => ({k:s, l:s + " dose time", t:"time", def:(n.times || {})[s] || (s === "Morning" ? "07:00" : "19:00")}));
  openForm("Keep reminding me", fields, null, async o => {
    toast("Setting up your reminders…");
    try {
      await nagRemoveAll();
      const ids = {}, times = {}, names = myNames();
      for (const s of slots){ const t = o[s] || (s === "Morning" ? "07:00" : "19:00"); times[s] = t; ids[s] = [];
        for (const off of NAG_OFFSETS){
          const title = off === 0 ? "💊 Take " + names + " (" + s.toLowerCase() + ")" : "💊 Still not ticked: " + names + " (" + s.toLowerCase() + ")";
          ids[s].push(await gCreateDaily(title, addMin(t, off), "Take your " + s.toLowerCase() + " dose, then tick it off in Life Planner: " + location.origin + location.pathname + "#today\nOnce it's ticked, the rest of today's nudges disappear."));
        } }
      await put("nag", {kind:"nag", on:true, times, ids, offsets:NAG_OFFSETS});
      toast("Done. You'll be reminded every 15 to 30 minutes until you tick it.");
    } catch(e){ toast("Google Calendar didn't accept it. Check you're connected under Backup, then try again."); }
  });
  const hd = $("#dlg-form h2"); if (hd) hd.after(h("div",{class:"small muted"}, "Your phone will ping you at the dose time, then again after 15, 30, 45 and 60 minutes, then at 1½ and 2 hours. As soon as you tick the dose in this app, the rest of that day's pings are cancelled. The reminders come from Google Calendar, so they work even when this app is closed."));
}
async function stopNag(){ try { await nagRemoveAll(); } catch(e){} await put("nag", {kind:"nag", on:false}); toast("Dose nudges switched off"); }
// When a slot is ticked, cancel the rest of today's pings for it
async function nagCancelToday(slot){
  const n = nagDoc(); if (!n || !n.on || !n.ids || !n.ids[slot] || !gOn() || !gId()) return false;
  const d = todayStr(), mark = "nagdone-" + d, doneDoc = items.get(mark) || {kind:"nagdone", date:d, slots:{}};
  if (doneDoc.slots && doneDoc.slots[slot]) return true;
  const from = new Date(d + "T00:00:00").toISOString(), to = new Date(addDays(d, 1) + "T00:00:00").toISOString();
  try {
    for (const id of n.ids[slot]){
      const r = await gFetch("https://www.googleapis.com/calendar/v3/calendars/primary/events/" + encodeURIComponent(id) + "/instances?timeMin=" + encodeURIComponent(from) + "&timeMax=" + encodeURIComponent(to));
      const j = await r.json();
      for (const ins of (j.items || [])) if (ins.status !== "cancelled") await gFetch("https://www.googleapis.com/calendar/v3/calendars/primary/events/" + encodeURIComponent(ins.id), {method:"DELETE"});
    }
    await put(mark, {...doneDoc, slots:{...(doneDoc.slots || {}), [slot]:true}});
    return true;
  } catch(e){ return false; }
}
const _toggleDoseNag = toggleDose;
toggleDose = async function(date, key, on){
  await _toggleDoseNag(date, key, on);
  if (!on || date !== todayStr()) return;
  const slot = key.split("_").pop();
  if (slotTicked(date, slot) && await nagCancelToday(slot)) toast("Well done 💚 The rest of today's " + slot.toLowerCase() + " reminders are cancelled.");
};
// Catch ticks made on another device (after sync)
let nagSweepAt = 0;
function nagSweep(){
  if (Date.now() - nagSweepAt < 60000) return; nagSweepAt = Date.now();
  const n = nagDoc(); if (!n || !n.on || !gOn() || !gId() || !G.token) return;
  const d = todayStr(); mySlots().forEach(s => { if (slotTicked(d, s) && !((items.get("nagdone-" + d) || {}).slots || {})[s]) nagCancelToday(s); });
}
// While the app is open: a gentle buzz and chime every 10 minutes for an overdue dose
let nagLocalAt = 0;
setInterval(() => {
  try {
    const n = nagDoc(), d = todayStr(), now = new Date(), hm = pad(now.getHours()) + ":" + pad(now.getMinutes());
    const times = (n && n.times) || {Morning:"07:00", Night:"19:00"};
    const due = mySlots().filter(s => times[s] && hm >= times[s] && hm <= addMin(times[s], 180) && !slotTicked(d, s));
    nagSweep();
    if (!due.length || Date.now() - nagLocalAt < 10 * 60000 || document.hidden) return;
    nagLocalAt = Date.now(); buzz([200, 100, 200]); if (soundOn()) chime();
    toast("💊 Time for your " + due[0].toLowerCase() + " " + myNames() + ". Tick it on Today when done.");
  } catch(e){}
}, 30000);
// Today's doses card: setup button / status
const _dosesCardNag = dosesCard;
dosesCard = function(){
  const c = _dosesCardNag(); if (!c) return c;
  const n = nagDoc(), head = c.querySelector(".chip.acc, .btn.ghost");
  const ctl = n && n.on
    ? h("button",{class:"chip acc",type:"button",title:"Change or switch off",onclick:()=>openForm("Dose nudges", [], null, async()=>{}, h("div",{class:"row"}, h("button",{type:"button",class:"btn",onclick:()=>{ $("#dlg").close(); setupNag(); }},"Change times"), h("button",{type:"button",class:"btn danger",onclick:()=>{ $("#dlg").close(); stopNag(); }},"Switch off")))},"🔔 Nudges on")
    : h("button",{class:"btn ghost",type:"button",onclick:setupNag},"🔔 Keep reminding me");
  if (head) head.replaceWith(ctl); else c.prepend(ctl);
  return c;
};

/* ===== Background picture syncs through Google Drive (v59) ===== */
const BGF = "life-planner-bg.jpg";
const BGSYNC = { busy:false, quiet:false };
async function bgDriveFind(){ const r = await gFetch("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id)&q="+encodeURIComponent("name='"+BGF+"'")); const j = await r.json(); return (j.files||[])[0] || null; }
async function shrinkPic(blob, max){
  try { const bmp = await createImageBitmap(blob); const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(res => c.toBlob(b => res(b || blob), "image/jpeg", .85)); } catch(e){ return blob; }
}
async function bgPushToDrive(blob){
  if (!syncReady() || !hasToken()) return false;
  const f = await bgDriveFind();
  if (!blob){ if (f) await gFetch("https://www.googleapis.com/drive/v3/files/"+f.id, {method:"DELETE"}); return true; }
  const small = await shrinkPic(blob, 2000), form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(f ? {} : {name:BGF, parents:["appDataFolder"]})], {type:"application/json"}));
  form.append("file", small);
  await gFetch("https://www.googleapis.com/upload/drive/v3/files"+(f ? "/"+f.id : "")+"?uploadType=multipart", {method: f ? "PATCH" : "POST", body:form});
  return true;
}
async function bgPullFromDrive(){
  const d = items.get("bgphoto"); if (!d || !d._t || BGSYNC.busy) return;
  if (d._t <= Number(lsGet("lp-bgphoto-at","0")) || !syncReady() || !hasToken()) return;
  BGSYNC.busy = true;
  try {
    if (d.has){ const f = await bgDriveFind(); if (!f) return; const b = await (await gFetch("https://www.googleapis.com/drive/v3/files/"+f.id+"?alt=media")).blob();
      await LP_FILES.put("bg-photo", b); BGSYNC.quiet = true; LP_SCENE.setPhoto(b); }
    else { await LP_FILES.put("bg-photo", null).catch(() => {}); BGSYNC.quiet = true; LP_SCENE.setPhoto(null); }
    lsSet("lp-bgphoto-at", String(d._t));
  } catch(e){} finally { BGSYNC.quiet = false; BGSYNC.busy = false; }
}
async function bgShare(blob){
  await put("bgphoto", {kind:"bgphoto", has:!!blob});
  setTimeout(() => { const d = items.get("bgphoto"); if (d && d._t) lsSet("lp-bgphoto-at", String(d._t)); }, 50);
  try { if (!hasToken()) await gToken(); if (await bgPushToDrive(blob)) toast(blob ? "Background saved. It will show on your other devices after they sync." : "Background removed on all devices"); }
  catch(e){ toast("Background set here. It couldn't reach Google Drive yet, so tap sync later."); lsSet("lp-bg-pending", "1"); }
}
setTimeout(() => {
  if (!window.LP_SCENE) return;
  const _setPhoto = LP_SCENE.setPhoto;
  LP_SCENE.setPhoto = function(b){ _setPhoto(b); if (!BGSYNC.quiet && syncReady()) bgShare(b || null); };
}, 0);
const _renderBg = render;
render = function(){ _renderBg(); setTimeout(() => { bgPullFromDrive();
  if (!items.get("bgphoto") && hasToken() && LP_SCENE.bg() === "own" && lsGet("lp-bg-first","0") !== "1") { lsSet("lp-bg-first","1"); LP_FILES.get("bg-photo").then(b => { if (b) bgShare(b); }).catch(() => {}); }
  if (lsGet("lp-bg-pending","0") === "1" && hasToken()) { lsSet("lp-bg-pending","0"); LP_FILES.get("bg-photo").then(b => bgPushToDrive(b || null)).catch(() => {}); } }, 300); };

/* ===== Title bar fades out instead of scrolling with the page (v61) ===== */
{ let tick = false;
  const fade = () => { tick = false; const hd = $("header.top"); if (!hd) return; const o = 1;
    hd.style.opacity = o.toFixed(2); document.documentElement.classList.toggle("head-gone", o < .05); };
  addEventListener("scroll", () => { if (!tick){ tick = true; requestAnimationFrame(fade); } }, {passive:true});
  addEventListener("hashchange", () => setTimeout(fade, 50));
}


/* ===== Tips tucked behind a small 💡 button (v62) ===== */
function tuckTips(root){
  root.querySelectorAll(".tip:not([data-tucked])").forEach(t => {
    t.dataset.tucked = "1"; t.hidden = true;
    const b = h("button",{type:"button",class:"tip-pill","aria-expanded":"false"},"💡 Tip");
    b.onclick = () => { const open = t.hidden; t.hidden = !open; b.setAttribute("aria-expanded", String(open)); b.textContent = open ? "💡 Hide tip" : "💡 Tip"; };
    t.before(b);
  });
}
const _enhanceTips = enhanceView;
enhanceView = function(root){ _enhanceTips(root); try { tuckTips(root); } catch(e){} };


/* ===== Pantry gets its own page in Food (v68) ===== */
const PANTRY_QUICK = ["Rice","Pasta","Eggs","Milk","Bread","Butter","Cheese","Onions","Potatoes","Carrots","Tinned tomatoes","Chicken","Mince","Oats","Bananas","Flour","Maize meal","Frozen veg","Stock cubes","Garlic"];
function pantryQuickCard(){
  const have = new Set(pantryList().map(x => pantryNorm(x.t)));
  return h("div",{class:"card c-cooking"}, sectionHead("Quick add"),
    h("div",{class:"small muted"},"Tap what you have. Tap again to take it off."),
    h("div",{class:"pantry-chips"}, PANTRY_QUICK.map(n => { const on = have.has(pantryNorm(n));
      return h("button",{type:"button",class:"pchip pq"+(on ? " on" : ""),"aria-pressed":String(on),onclick:async()=>{
        if (on){ await put("pantry", {kind:"pantry", list:pantryList().filter(x => pantryNorm(x.t) !== pantryNorm(n))}); }
        else await pantryAdd([n]);
      }}, (on ? "✓ " : "+ ") + n); })));
}
function viewPantry(){
  const [can, pantry] = pantryCards();
  return [pantry, pantryQuickCard(), can, h("div",{class:"row",style:"gap:8px;flex-wrap:wrap"},
    h("a",{class:"btn ghost small",href:"#meals"},"🛒 Shopping list"), h("a",{class:"btn ghost small",href:"#cooking"},"📖 All recipes"))];
}
VIEWS.pantry = viewPantry; TITLES.pantry = "Pantry"; UNDER_MORE.push("pantry"); SEC.pantry = "cooking";

/* ===== v75: one Lienke card. The photo card already shows her age, so drop the separate Age card ===== */
const _viewDaughterOne = viewDaughter;
viewDaughter = function(){
  const out = _viewDaughterOne();
  if (!Array.isArray(out) || !out.some(x => x && x.classList && x.classList.contains("kid-hero"))) return out;
  return out.filter(x => !(x && x.querySelector && x.classList.contains("card") && (x.querySelector(".eyebrow")||{}).textContent === "Age"));
};
VIEWS.daughter = viewDaughter;

/* ===== v78: compare an item at Pick n Pay, Woolworths, Checkers and Spar ===== */
const CMP_SHOPS = [
  ["Pick n Pay", q => "https://www.pnp.co.za/search/"+encodeURIComponent(q)],
  ["Woolworths", q => "https://www.woolworths.co.za/browse?searchterm="+encodeURIComponent(q)],
  ["Checkers", q => "https://www.checkers.co.za/search?q="+encodeURIComponent(q)],
  ["Spar specials", () => "https://www.spar.co.za/"]
];
function compareItem(t){
  const q = String(t).replace(/^\s*[\d.,]+\s*(g|kg|ml|l|x)?\s+/i,"").replace(/\(.*?\)/g,"").trim() || t;
  const f = $("#dlg-form"); f.onsubmit = e => e.preventDefault();
  f.replaceChildren(h("h2",null,"Compare: "+q),
    h("p",{class:"muted small"},"Opens the shop's own page with today's price and specials. Spar has no online search, so that opens their specials."),
    h("div",{class:"list"}, CMP_SHOPS.map(([n, u]) => h("a",{class:"item",href:u(q),target:"_blank",rel:"noopener"}, h("div",{class:"grow t"}, n), h("span",{class:"muted"},"↗")))),
    h("p",{class:"muted small"},"Tip: when you see a good price, add it under Prices so the app remembers where it's cheapest."),
    h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{type:"button",class:"btn",onclick:()=>$("#dlg").close()},"Close")));
  $("#dlg").showModal();
}
const _viewMealsCmp = viewMeals;
viewMeals = function(){
  const out = _viewMealsCmp(); if (!Array.isArray(out)) return out;
  const list = (items.get("shopping") || {}).list || [];
  const card = out.flat(Infinity).find(n => n instanceof Element && headOf(n).includes("Shopping list"));
  if (card) card.querySelectorAll(".list > .item").forEach((r, i) => { if (list[i] && !list[i].done) r.append(h("button",{type:"button",class:"btn ghost small cmp-btn",title:"Compare prices",onclick:()=>compareItem(list[i].t)},"Compare")); });
  return out;
};
VIEWS.meals = viewMeals;

/* ===== v79: "Take a photo" next to every file picker in forms (opens the camera on the phone) ===== */
const _openFormCam = openForm;
openForm = function(title, fields, init, onSave, extra){
  const r = _openFormCam(title, fields, init, onSave, extra);
  try {
    const fi = $("#dlg-form") && $("#dlg-form").querySelector('input[type="file"]:not([multiple])');
    if (fi && !fi.dataset.cam){
      fi.dataset.cam = "1";
      const cam = h("input",{type:"file",accept:"image/*",capture:"environment",hidden:true,onchange:()=>{
        const f = cam.files && cam.files[0]; if (!f) return;
        try { const dt = new DataTransfer(); dt.items.add(new File([f], f.name || ("photo-"+todayStr()+".jpg"), {type:f.type || "image/jpeg"})); fi.files = dt.files; fi.dispatchEvent(new Event("change",{bubbles:true})); toast("Photo added"); } catch(e){ toast("Couldn't use that photo. Try choosing it as a file."); } }});
      fi.after(h("label",{class:"btn ghost small cam-btn"}, cam, "📷 Take a photo"));
    }
  } catch(e){}
  return r;
};

/* ===== v80: Simple layout (on by default, switch off in Settings) =====
   One round button instead of two, no loose text floating between cards,
   milestone tips behind a tap, calendar shows the next 12 months first. */
const simpleOn = () => lsGet("lp-simple","1") === "1";
const applySimple = () => document.documentElement.classList.toggle("lp-simple", simpleOn());
applySimple();
const _quickAddSimple = quickAdd;
quickAdd = function(){
  _quickAddSimple();
  if (!simpleOn() || typeof startVoice !== "function" || !(window.SpeechRecognition || window.webkitSpeechRecognition)) return;
  const g = $("#dlg-form .qa-grid"); if (!g) return;
  g.append(h("button",{type:"button",class:"qa c-today",onclick:()=>{ $("#dlg").close(); setTimeout(startVoice, 50); }}, h("span",{class:"ico orb small",html:SVG(I_MIC)}), h("span",null,"Say it")));
};
const _viewCalSimple = viewCalendar;
viewCalendar = function(){
  const out = _viewCalSimple(); if (!simpleOn() || !Array.isArray(out)) return out;
  const lim = addMonthsStr(todayStr(), 12), later = [], keep = [];
  const flat = out.flat(Infinity);
  for (const n of flat){
    const eb = n instanceof Element && n.classList.contains("card") && n.querySelector(":scope > .eyebrow");
    let far = false;
    if (eb){ const t = eb.textContent.trim().match(/^([A-Za-z]{3})\w*\s+(\d{4})/); if (t){ const mi = MON.findIndex(x => x.slice(0,3).toLowerCase() === t[1].toLowerCase()); if (mi >= 0){ const ym = t[2]+"-"+String(mi+1).padStart(2,"0"); far = ym > lim.slice(0,7); } } }
    (far ? later : keep).push(n);
  }
  if (later.length){ const tip = keep.findIndex(n => n instanceof Element && (n.classList.contains("tip") || n.classList.contains("tip-pill")));
    const d = h("details",{class:"later-block"}, h("summary",null,"Later dates ("+later.reduce((s, c) => s + c.querySelectorAll(".item").length, 0)+")"), later);
    keep.splice(tip >= 0 ? tip : keep.length, 0, d); }
  return keep;
};
VIEWS.calendar = viewCalendar;
const _enhanceSimple = enhanceView;
enhanceView = function(root){
  _enhanceSimple(root);
  if (!simpleOn() || current() !== "daughter") return;
  root.querySelectorAll('.item .small[style*="margin-top:4px"]').forEach(tp => {
    if (tp.dataset.tucked) return; tp.dataset.tucked = "1"; tp.hidden = true;
    const b = h("button",{type:"button",class:"tip-link",onclick:()=>{ tp.hidden = !tp.hidden; b.textContent = tp.hidden ? "💡 Tip" : "Hide tip"; }},"💡 Tip");
    tp.before(b);
  });
};
const _viewSettingsSimple = viewSettings;
viewSettings = function(){
  const out = _viewSettingsSimple(), on = simpleOn();
  out.splice(0, 0, h("div",{class:"card"}, h("h2",null,"Simple layout"),
    h("div",{class:"small muted"},"Fewer floating buttons and less text on each page. Switch off to go back to how it was."),
    h("div",{class:"filters"}, [["1","On"],["0","Off"]].map(([k, l]) => h("button",{type:"button","aria-pressed":String((on ? "1" : "0") === k),onclick:()=>{ lsSet("lp-simple", k); applySimple(); render(); }}, l)))));
  return out;
};
VIEWS.settings = viewSettings;

/* ===== v81: Simple layout extras: empty meal week in one line, no Set PIN in Money's title bar ===== */
const _viewMoneySimple = viewMoney;
viewMoney = function(){
  const out = _viewMoneySimple();
  if (simpleOn()) { const ha = $("#hdr-action"); const b = ha && [...ha.querySelectorAll("button")].find(x => /Set PIN/.test(x.textContent)); if (b) b.remove();
    const lk = ha && [...ha.querySelectorAll("button")].find(x => /🔒 Lock$/.test(x.textContent.trim())); if (lk) { lk.textContent = "🔒"; lk.setAttribute("aria-label","Lock Money now"); } }
  return out;
};
VIEWS.money = viewMoney;
const _enhanceMealSimple = enhanceView;
enhanceView = function(root){
  _enhanceMealSimple(root);
  if (!simpleOn() || current() !== "meals") return;
  const list = [...root.querySelectorAll(".card > .list")].find(l => l.querySelector(":scope > .item > .datebox"));
  if (!list || list.dataset.simple) return;
  const rows = [...list.children].filter(c => c.classList.contains("item"));
  if (rows.length !== 7 || !rows.every(r => /No dinner planned/.test(r.textContent))) return;
  list.dataset.simple = "1"; list.hidden = true;
  const line = h("div",{class:"row between meal-empty"}, h("div",{class:"muted"},"Nothing planned this week."),
    h("button",{type:"button",class:"btn primary small",onclick:()=>{ list.hidden = false; line.remove(); }},"Plan"));
  list.before(line);
};

/* ===== v83: Back button on every page except Today ===== */
const _renderBackAll = render;
render = function(){
  _renderBackAll();
  const v = current(), hdr = $("header.top"); if (!hdr) return;
  let back = $("#back-btn");
  if (v === "today"){ if (back) back.hidden = true; return; }
  if (!back){ back = h("button",{id:"back-btn",type:"button",class:"btn ghost icon-btn back-btn","aria-label":"Back",html:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'}); hdr.prepend(back); }
  back.onclick = () => goBack(); back.hidden = false;
};

/* ===== v84: Calm look (try it): fewer icons, no tips, more breathing room ===== */
if (/[?&]calm=1/.test(location.search)) lsSet("lp-calm","1");
const calmOn = () => lsGet("lp-calm","1") === "1";
const applyCalm = () => document.documentElement.classList.toggle("lp-calm", calmOn());
applyCalm();
const _viewSettingsCalm = viewSettings;
viewSettings = function(){
  const out = _viewSettingsCalm(), on = calmOn();
  out.splice(0, 0, h("div",{class:"card"}, h("h2",null,"Calm look"),
    h("div",{class:"small muted"},"Fewer icons, no tips, more space. Try it and switch back any time."),
    h("div",{class:"filters"}, [["1","On"],["0","Off"]].map(([k, l]) => h("button",{type:"button","aria-pressed":String((on ? "1" : "0") === k),onclick:()=>{ lsSet("lp-calm", k); applyCalm(); render(); }}, l)))));
  return out;
};
VIEWS.settings = viewSettings;

/* ===== v86: empty spots show one short line and one button ===== */
const _enhanceEmpty = enhanceView;
enhanceView = function(root){
  _enhanceEmpty(root);
  if (!simpleOn()) return;
  const add = [...document.querySelectorAll("#hdr-action button, section.view .card > .row button, section.view > .row button")].find(b => /^\s*\+?\s*Add\b/i.test(b.textContent) || /^\+ /.test(b.textContent.trim()));
  root.querySelectorAll(".empty").forEach(e => {
    if (e.dataset.simple || e.closest(".item")) return; e.dataset.simple = "1";
    const txt = e.textContent.trim(); if (!txt) return;
    const first = (txt.match(/^.*?[.!?](\s|$)/) || [txt])[0].trim();
    const cardAdd = e.closest(".card") && [...e.closest(".card").querySelectorAll("button")].find(b => b !== e && /^\s*\+/.test(b.textContent));
    const target = cardAdd || add;
    e.classList.add("empty-simple"); e.title = txt;
    e.replaceChildren(h("span",null, first.length > 90 ? first.slice(0, 88) + "…" : first),
      target && !e.querySelector("button") ? h("button",{type:"button",class:"btn primary small",onclick:()=>target.click()}, "＋ Add") : null);
  });
};

/* ===== v87: Food made simpler (preview: ?foodhub=1 or Settings) =====
   One Food page with big tiles, and Shopping & prices on its own page. */
if (/[?&]foodhub=1/.test(location.search)) lsSet("lp-foodhub","1");
const foodHubOn = () => lsGet("lp-foodhub","1") === "1";
const isShopCard = n => n instanceof Element && /Shopping list|Prices/.test(headOf(n));
function viewShop(){
  const prev = foodHubOn(); lsSet("lp-foodhub","0");
  let out; try { out = viewMeals(); } finally { lsSet("lp-foodhub", prev ? "1" : "0"); }
  $("#hdr-action") && $("#hdr-action").replaceChildren();
  const keep = (Array.isArray(out) ? out.flat(Infinity) : []).filter(isShopCard);
  return keep.length ? keep : [h("div",{class:"card"}, h("div",{class:"empty"},"Your shopping list will show here."))];
}
VIEWS.shop = viewShop; TITLES.shop = "Shopping"; UNDER_MORE.push("shop"); SEC.shop = "cooking";
const _viewMealsHub = viewMeals;
viewMeals = function(){
  const out = _viewMealsHub(); if (!foodHubOn() || !Array.isArray(out)) return out;
  const n = ((items.get("shopping") || {}).list || []).filter(x => !x.done).length;
  return out.flat(Infinity).filter(x => !isShopCard(x)).concat([h("a",{href:"#shop",class:"card shop-link c-cooking"}, h("div",{class:"grow"}, h("div",{class:"t"},"🛒 Shopping list"), h("div",{class:"small muted"}, n ? n+" to buy" : "Empty")), h("span",{class:"attn-go"},"›"))]);
};
VIEWS.meals = viewMeals;
function viewFood(){
  const t = todayStr(), ws = weekStart(t), plan = (items.get("meals-"+ws) || {days:{}}).days || {}, tonight = (plan[t] || {}).dinner;
  const n = ((items.get("shopping") || {}).list || []).filter(x => !x.done).length;
  const kid = profile().childName || "Lienke";
  const tile = (href, emoji, title, sub, sec) => h("a",{href,class:"food-tile c-"+(sec||"cooking"),onclick: href === "#daughter" ? () => lsSet("lp-sub-daughter","food") : null},
    h("span",{class:"food-emo"}, emoji), h("span",{class:"food-t"}, title), h("span",{class:"food-s"}, sub));
  return [
    h("div",{class:"food-grid"},
      tile("#meals","🗓️","This week", tonight ? "Tonight: "+tonight : "Plan your meals"),
      tile("#shop","🛒","Shopping", n ? n+" to buy · compare prices" : "List and prices"),
      tile("#pantry","🥫","Pantry","What I have"),
      tile("#cooking","🍳","Recipes","Cook and learn"),
      tile("#daughter","🧸",kid+"'s food","Toddler meals","lienke"))
  ];
}
VIEWS.food = viewFood; TITLES.food = "Food"; UNDER_MORE.push("food"); SEC.food = "cooking";
const _viewMoreHub = viewMore;
viewMore = function(){
  const out = _viewMoreHub(); if (!foodHubOn() || !Array.isArray(out)) return out;
  const g = out.find(c => c instanceof Element && /Food/.test((c.querySelector(".eyebrow")||{}).textContent || ""));
  if (g){ const list = g.querySelector(".list");
    list.replaceChildren(h("a",{href:"#food",class:"item more-row c-cooking"}, icon("cooking","orb small"), h("div",{class:"grow"}, h("div",{class:"t"},"Food"), h("div",{class:"small muted"},"Meals, shopping, pantry, recipes")), h("span",{class:"attn-go","aria-hidden":"true"},"›"))); }
  return out;
};
VIEWS.more = viewMore;
const _viewSettingsHub = viewSettings;
viewSettings = function(){
  const out = _viewSettingsHub(), on = foodHubOn();
  out.splice(0, 0, h("div",{class:"card"}, h("h2",null,"Food in one place"),
    h("div",{class:"small muted"},"One Food page with big buttons, and Shopping on its own page."),
    h("div",{class:"filters"}, [["1","On"],["0","Off"]].map(([k, l]) => h("button",{type:"button","aria-pressed":String((on ? "1" : "0") === k),onclick:()=>{ lsSet("lp-foodhub", k); render(); }}, l)))));
  return out;
};
VIEWS.settings = viewSettings;

/* v87: remember which page is open, for page-only styles */
const _renderPg = render;
render = function(){ _renderPg(); document.documentElement.dataset.page = current(); };

/* ===== v89: Press and hold an item for Edit / Delete ===== */
(() => {
  let tm = null, sx = 0, sy = 0, fired = false;
  const editOf = it => [...it.querySelectorAll(":scope > button, :scope > .row > button, :scope button")].find(b => /^\s*Edit\s*$/.test(b.textContent));
  function sheet(it){
    const ed = editOf(it), chk = it.querySelector(':scope > input.check'), title = (it.querySelector(".t") || it).textContent.trim().slice(0, 60);
    const f = $("#dlg-form"); f.onsubmit = e => e.preventDefault();
    const go = fn => { $("#dlg").close(); setTimeout(fn, 60); };
    f.replaceChildren(h("h2",null,title),
      h("div",{class:"hold-list"},
        chk ? h("button",{type:"button",class:"btn",onclick:()=>go(()=>chk.click())}, chk.checked ? "↺ Not done" : "✓ Done") : null,
        it.dataset.swipe === "task" ? h("button",{type:"button",class:"btn",onclick:()=>go(()=>snoozeTask(it.dataset.title))},"💤 Tomorrow") : null,
        h("button",{type:"button",class:"btn",onclick:()=>go(()=>ed.click())},"✎ Edit"),
        h("button",{type:"button",class:"btn danger",onclick:()=>go(()=>{ ed.click(); setTimeout(() => { const d = [...document.querySelectorAll("#dlg .btn.danger")].find(b => /Delete|Remove/i.test(b.textContent)); if (d) d.click(); else { $("#dlg").close(); toast("Open Edit to remove this one."); } }, 120); })},"🗑 Delete"),
        h("button",{type:"button",class:"btn ghost",onclick:()=>$("#dlg").close()},"Cancel")));
    $("#dlg").showModal(); buzz && buzz(12);
  }
  addEventListener("pointerdown", e => {
    const it = e.target.closest && e.target.closest("section.view .list > .item");
    if (!it || e.target.closest("button,input,a,select,textarea,label") || !editOf(it)) return;
    sx = e.clientX; sy = e.clientY; fired = false; clearTimeout(tm);
    tm = setTimeout(() => { fired = true; sheet(it); }, 550);
  });
  addEventListener("pointermove", e => { if (tm && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) { clearTimeout(tm); tm = null; } });
  ["pointerup","pointercancel"].forEach(ev => addEventListener(ev, () => { clearTimeout(tm); tm = null; }));
  addEventListener("click", e => { if (fired){ fired = false; e.preventDefault(); e.stopPropagation(); } }, true);
  addEventListener("contextmenu", e => { if (e.target.closest && e.target.closest("section.view .list > .item")) e.preventDefault(); });
})();

/* ===== v89: Tap a photo to see it full screen (pinch or double-tap to zoom) ===== */
function photoFull(src){
  const img = h("img",{src,alt:""}); let z = false;
  const ov = h("div",{class:"photo-full",role:"dialog","aria-label":"Photo"}, img, h("button",{type:"button",class:"pf-close","aria-label":"Close"},"✕"));
  img.addEventListener("dblclick", e => { e.stopPropagation(); z = !z; img.classList.toggle("zoom", z); });
  ov.addEventListener("click", e => { if (e.target === img) return; ov.remove(); });
  document.body.append(ov);
}
addEventListener("click", e => {
  const img = e.target.closest && e.target.closest(".att-view img, .mem-pic img, .food-pic.big img, .car-photo img");
  if (!img) return; e.preventDefault(); e.stopPropagation(); photoFull(img.src);
}, true);

/* ===== v89: Pull down at the top to refresh and sync ===== */
(() => {
  let y0 = null, pulled = 0; const tip = h("div",{class:"ptr"},"↓ Pull to refresh"); document.body.append(tip);
  addEventListener("touchstart", e => { y0 = (window.scrollY <= 0 && !document.querySelector("dialog[open]") && !document.querySelector(".photo-full")) ? e.touches[0].clientY : null; pulled = 0; }, {passive:true});
  addEventListener("touchmove", e => { if (y0 === null) return; pulled = e.touches[0].clientY - y0; if (pulled > 20){ tip.classList.add("on"); tip.style.transform = "translate(-50%,"+Math.min(pulled/2, 60)+"px)"; tip.textContent = pulled > 110 ? "↻ Let go to refresh" : "↓ Pull to refresh"; } }, {passive:true});
  addEventListener("touchend", () => { if (y0 === null) return; y0 = null; tip.classList.remove("on"); tip.style.transform = "";
    if (pulled > 110){ render(); try { if (typeof gSync === "function" && syncReady() && hasToken()) gSync(true); else toast("Refreshed"); } catch(e){ toast("Refreshed"); } } });
})();

/* ===== v89 previews: overdue at the top (lp-overdue), Saved sign (lp-saved) ===== */
if (/[?&]overdue=1/.test(location.search)) lsSet("lp-overdue","1");
if (/[?&]saved=1/.test(location.search)) lsSet("lp-saved","1");
const _renderOverdue = render;
render = function(){
  _renderOverdue();
  if (lsGet("lp-overdue","1") !== "1") return;
  const run = () => { const root = $("#main"); if (!root) return; root.querySelectorAll(".list").forEach(l => {
    const late = [...l.children].filter(it => it.classList.contains("item") && !it.classList.contains("is-late") && !it.classList.contains("done") && /Overdue|days? ago|\bLate\b|Missed/i.test(it.textContent));
    late.reverse().forEach(it => { it.classList.add("is-late"); l.prepend(it); });
  }); };
  run(); setTimeout(run, 60); setTimeout(run, 400);
};
{ const chip = h("div",{class:"saved-chip"},"Saved ✓"); document.body.append(chip); let t = null;
  const _putSaved = put;
  put = async function(id, data){ const r = await _putSaved(id, data);
    if (lsGet("lp-saved","1") === "1" && r !== false){ chip.textContent = (typeof gOn === "function" && gOn()) ? "Saved ✓ · backing up" : "Saved ✓"; chip.classList.add("on"); clearTimeout(t); t = setTimeout(() => chip.classList.remove("on"), 1800); }
    return r; }; }

/* ===== v90: snooze a task to tomorrow, share the shopping list on WhatsApp ===== */
async function snoozeTask(title){
  const t = all("task").find(x => x.title === title && !x.done); if (!t) { toast("Couldn't find that task."); return; }
  const {id, ...rest} = t; await put(id, {...rest, due:addDays(todayStr(), 1)}); toast("Moved to tomorrow");
}
function shareShopWA(){
  const list = ((items.get("shopping") || {}).list || []).filter(x => !x.done).map(x => "• " + x.t);
  if (!list.length){ toast("The list is empty."); return; }
  window.open("https://wa.me/?text=" + encodeURIComponent("Shopping list\n" + list.join("\n")), "_blank");
}
const _viewShopWA = viewShop;
viewShop = function(){
  const out = _viewShopWA();
  const card = out.find(n => n instanceof Element && /Shopping list/.test(headOf(n)));
  if (card && ((items.get("shopping") || {}).list || []).some(x => !x.done)) card.append(h("button",{type:"button",class:"btn ghost wa-btn",onclick:shareShopWA},"💬 Share on WhatsApp"));
  return out;
};
VIEWS.shop = viewShop;

/* ===== v91: Car fuel log ===== */
const fuelFor = id => all("fuel").filter(f => (f.carId || "car") === id).sort((a,b) => (b.date||"").localeCompare(a.date||"") || (Number(b.km)||0) - (Number(a.km)||0));
const rands = n => "R" + (Math.round((Number(n)||0)*100)/100).toLocaleString("en-ZA",{minimumFractionDigits:0,maximumFractionDigits:2});
function editFuel(f){
  openForm(f ? "Edit fill-up" : "Fill-up", [
    {k:"date",l:"Date",t:"date",req:true,def:todayStr()},
    {k:"litres",l:"Litres",t:"number",req:true,min:0,step:"0.01",ph:"e.g. 40"},
    {k:"cost",l:"Cost (R)",t:"number",req:true,min:0,step:"0.01",ph:"e.g. 900"},
    {k:"km",l:"Odometer (km), optional",t:"number",min:0,help:"Add it each time and I'll work out how far you go per litre."},
    {k:"money",l:"Also add to Money spending (Transport and petrol)",t:"check",def:!f}
  ], f, async o => {
    const want = o.money; delete o.money; const carId = f ? f.carId : activeCar();
    await put(f ? f.id : "fuel-"+uid(), {...(f||{}), ...o, carId, kind:"fuel"});
    if (want) await put("txn-"+uid(), {kind:"txn", type:"out", cat:"Transport and petrol", amount:o.cost, date:o.date, note:"Fuel, "+o.litres+" L"});
    toast("Fill-up saved");
  }, f ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(f.id);}},"Delete") : null);
}
function fuelCard(){
  const list = fuelFor(activeCar()), mk = todayStr().slice(0,7);
  const month = list.filter(f => (f.date||"").slice(0,7) === mk), spent = month.reduce((s,f) => s + (Number(f.cost)||0), 0);
  const withKm = list.filter(f => Number(f.km) > 0).sort((a,b) => Number(a.km) - Number(b.km));
  let kpl = null; if (withKm.length >= 2){ const a = withKm[withKm.length-2], b = withKm[withKm.length-1]; const d = Number(b.km) - Number(a.km); if (d > 0 && Number(b.litres) > 0) kpl = d / Number(b.litres); }
  const last = list[0], ppl = last && Number(last.litres) > 0 ? Number(last.cost) / Number(last.litres) : null;
  const card = h("div",{class:"card c-car"},
    sectionHead("Fuel", h("button",{type:"button",class:"btn primary small",onclick:()=>editFuel(null)},"+ Fill-up")),
    list.length ? h("div",{class:"fuel-stats"},
      h("div",null, h("b",null, rands(spent)), h("span",null,"this month")),
      h("div",null, h("b",null, ppl ? rands(ppl) : "–"), h("span",null,"per litre")),
      h("div",null, h("b",null, kpl ? kpl.toFixed(1) : "–"), h("span",null,"km per litre"))) : null,
    list.length ? h("div",{class:"list"}, list.slice(0,5).map(f => h("div",{class:"item"},
      h("div",{class:"datebox"}, h("b",null, parse(f.date).getDate()), h("span",null, MON[parse(f.date).getMonth()])),
      h("div",{class:"grow"}, h("div",{class:"t"}, rands(f.cost)+" · "+f.litres+" L"), f.km ? h("div",{class:"small muted"}, Number(f.km).toLocaleString("en-ZA")+" km") : null),
      h("button",{type:"button",class:"btn ghost small",onclick:()=>editFuel(f)},"Edit"))))
      : h("div",{class:"empty"},"Log each fill-up to see what fuel costs you."));
  card.dataset.tab = "overview";
  return card;
}
const _viewCarFuel = viewCar;
viewCar = function(){
  const out = _viewCarFuel(); if (!Array.isArray(out)) return out;
  if ((lsGet("lp-sub-car","overview") || "overview") !== "overview") return out;
  const i = out.findIndex(n => n instanceof Element && /Next service|NEXT SERVICE/i.test(headOf(n)));
  out.splice(i >= 0 ? i + 1 : out.length, 0, fuelCard()); return out;
};
VIEWS.car = viewCar;
Object.assign(KIND_PAGE, {fuel:"car"}); Object.assign(KIND_LABEL, {fuel:"Fuel"});

/* ===== v91: Monthly review ===== */
function monthReview(mk){
  const [y, m] = mk.split("-").map(Number), days = new Date(y, m, 0).getDate(), t = todayStr();
  const meds = doseMeds(), per = meds.reduce((s, md) => s + medTimes(md).length, 0);
  let dDays = 0, dFull = 0;
  for (let d = 1; d <= days; d++){ const ds = mk+"-"+String(d).padStart(2,"0"); if (ds > t) break; dDays++; if (per && Object.keys(dosesFor(ds)).length >= per) dFull++; }
  const mm = moneyMonth(mk), topCats = Object.entries(mm.spent).sort((a,b) => b[1]-a[1]).slice(0,3);
  const seiz = all("seizure").filter(s => (s.date||"").startsWith(mk)).length;
  const miles = all("mile").filter(x => (x.date||"").startsWith(mk));
  const fuel = all("fuel").filter(f => (f.date||"").startsWith(mk)).reduce((s,f) => s + (Number(f.cost)||0), 0);
  const checks = all("health").filter(x => (x.date||"").startsWith(mk)).length;
  return {dDays, dFull, per, mm, topCats, seiz, miles, fuel, checks};
}
function viewReview(){
  const cur = todayStr().slice(0,7), mk = ui.revMonth || cur, r = monthReview(mk);
  const [y, m] = mk.split("-").map(Number), label = new Date(y, m-1, 1).toLocaleDateString("en-ZA",{month:"long",year:"numeric"});
  const shift = n => { const d = new Date(y, m-1+n, 1); const k = d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"); if (k > cur) return; ui.revMonth = k; saveUi(); render(); };
  const nm = profile().childName || "Lienke";
  const row = (emo, big, small, sec) => h("div",{class:"item rev-row c-"+sec}, h("span",{class:"rev-emo"}, emo), h("div",{class:"grow"}, h("div",{class:"t"}, big), small ? h("div",{class:"small muted"}, small) : null));
  return [
    h("div",{class:"row between"}, h("button",{class:"btn",type:"button","aria-label":"Previous month",onclick:()=>shift(-1)},"‹"), h("h2",null,label), h("button",{class:"btn",type:"button","aria-label":"Next month",disabled:mk >= cur,onclick:()=>shift(1)},"›")),
    h("div",{class:"card c-week"}, h("div",{class:"list"},
      r.per ? row("💊", r.dFull+" of "+r.dDays+" days", "all meds ticked", "medical") : null,
      row("🌿", r.seiz ? r.seiz+" seizure"+(r.seiz>1?"s":"") : "No seizures logged", null, "medical"),
      row("💛", r.checks+" check-in"+(r.checks===1?"":"s"), "how you felt", "medical"),
      row("💰", rands(r.mm.out)+" spent", r.topCats.length ? "Most on "+r.topCats.map(([c, v]) => c+" "+rands(v)).join(", ") : "No spending logged", "money"),
      r.fuel ? row("⛽", rands(r.fuel)+" on fuel", null, "car") : null,
      row("🧸", r.miles.length ? r.miles.length+" new milestone"+(r.miles.length>1?"s":"")+" for "+nm : "No new milestones ticked", null, "lienke")))
  ];
}
VIEWS.review = viewReview; TITLES.review = "Monthly review"; UNDER_MORE.push("review"); SEC.review = "week";
const _viewTodayReview = viewToday;
viewToday = function(){
  const out = _viewTodayReview(); if (!Array.isArray(out)) return out;
  const d = Number(todayStr().slice(8,10));
  if (d <= 3){ const t = new Date(); t.setDate(0); const nmMonth = t.toLocaleDateString("en-ZA",{month:"long"});
    out.splice(1, 0, h("a",{href:"#review",class:"card shop-link c-week",onclick:()=>{ ui.revMonth = t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0"); saveUi(); }}, h("span",{class:"rev-emo"},"🌙"), h("div",{class:"grow"}, h("div",{class:"t"},"Your "+nmMonth+" review is ready"), h("div",{class:"small muted"},"Meds, money and "+(profile().childName||"Lienke")+" at a glance")), h("span",{class:"attn-go"},"›"))); }
  return out;
};
VIEWS.today = viewToday;

/* ===== v92: Move (exercise): log activity, weekly goal, short home workouts ===== */
const MOVE_TYPES = [["🚶","Walk"],["🐕","Walk with Zubi"],["🧘","Stretch or yoga"],["💪","Home workout"],["💃","Dance"],["🚲","Cycle"],["✨","Other"]];
const WORKOUTS = [
  {name:"Gentle 10", mins:10, steps:[["March on the spot",60],["Arm circles",45],["Wall push-ups",45],["Rest",20],["Chair squats",45],["Side steps",60],["Rest",20],["Calf raises",45],["Slow march",60],["Stretch arms and legs",120]]},
  {name:"Strong 10", mins:10, steps:[["Warm up: march",60],["Squats",45],["Rest",15],["Knee push-ups",40],["Rest",15],["Lunges (hold a chair)",45],["Rest",15],["Glute bridges",45],["Rest",15],["Plank on knees",30],["Rest",15],["Squats again",45],["Cool down stretch",120]]},
  {name:"Stretch 5", mins:5, steps:[["Neck rolls, slowly",40],["Shoulder rolls",40],["Reach up tall",30],["Side bends",40],["Hamstring stretch",50],["Hip circles",40],["Deep breaths",60]]}
];
const moveCfg = () => items.get("movecfg") || {goal:150};
const wkStart = s => weekStart(s);
function moveMinutes(fromS, toS){
  let m = all("move").filter(x => x.date >= fromS && x.date <= toS).reduce((s, x) => s + (Number(x.mins)||0), 0);
  for (let d = fromS; d <= toS; d = addDays(d, 1)){ const c = items.get("care-"+d); if (c && c.walk && !all("move").some(x => x.date === d && /Walk/.test(x.type||""))) m += 10; }
  return m;
}
function moveStreak(goal){
  let n = 0, ws = addDays(wkStart(todayStr()), -7);
  while (n < 52 && moveMinutes(ws, addDays(ws, 6)) >= goal){ n++; ws = addDays(ws, -7); }
  if (moveMinutes(wkStart(todayStr()), todayStr()) >= goal) n++;
  return n;
}
function logMove(x, preset){
  openForm(x ? "Edit activity" : "I moved", [
    {k:"type",l:"What",t:"select",opts:MOVE_TYPES.map(t => t[1]),def:preset || "Walk"},
    {k:"mins",l:"Minutes",t:"number",req:true,min:1,def:preset && /Home workout|Stretch/.test(preset) ? 10 : 20},
    {k:"date",l:"Date",t:"date",req:true,def:todayStr()},
    {k:"feel",l:"How did it feel?",t:"select",opts:["","Easy","Good","Hard"]}
  ], x, async o => { await put(x ? x.id : "move-"+uid(), {...(x||{}), ...o, kind:"move"}); if (!x) celebrate("Nice, "+o.mins+" minutes!"); }, x ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(x.id);}},"Delete") : null);
}
function runWorkout(w){
  let i = 0, left = w.steps[0][1], tm = null, paused = false;
  const f = $("#dlg-form"); f.onsubmit = e => e.preventDefault();
  const name = h("div",{class:"wo-step"}), clock = h("div",{class:"wo-clock"}), next = h("div",{class:"small muted"}), bar = h("div",{class:"wo-bar"}, h("i"));
  const pauseBtn = h("button",{type:"button",class:"btn",onclick:()=>{ paused = !paused; pauseBtn.textContent = paused ? "▶ Go" : "⏸ Pause"; }},"⏸ Pause");
  const stop = () => { clearInterval(tm); };
  const draw = () => { const [n, s] = w.steps[i]; name.textContent = n; clock.textContent = Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
    next.textContent = w.steps[i+1] ? "Next: "+w.steps[i+1][0] : "Last one!"; bar.firstChild.style.width = ((i)/w.steps.length*100)+"%"; };
  const finish = async () => { stop(); $("#dlg").close(); await put("move-"+uid(), {kind:"move", type: /Stretch/.test(w.name) ? "Stretch or yoga" : "Home workout", mins:w.mins, date:todayStr(), feel:""}); celebrate("Workout done! "+w.mins+" minutes logged."); };
  f.replaceChildren(h("h2",null,w.name), bar, name, clock, next,
    h("p",{class:"small muted"},"Go at your own pace. Stop if you feel dizzy or unwell, and keep water nearby."),
    h("div",{class:"row",style:"justify-content:space-between;flex-wrap:wrap;gap:6px"},
      h("button",{type:"button",class:"btn ghost",onclick:()=>{ stop(); $("#dlg").close(); }},"Stop"),
      h("div",{class:"row",style:"gap:6px"}, pauseBtn, h("button",{type:"button",class:"btn",onclick:()=>{ left = 0; }},"Skip ›"))));
  draw(); $("#dlg").showModal(); $("#dlg").addEventListener("close", stop, {once:true});
  tm = setInterval(() => { if (paused) return; left--; if (left <= 0){ i++; buzz(40); if (i >= w.steps.length) { finish(); return; } left = w.steps[i][1]; try { chime && chime(); } catch(e){} } draw(); }, 1000);
}
function viewMove(){
  const t = todayStr(), ws = wkStart(t), cfg = moveCfg(), goal = Number(cfg.goal) || 150;
  const week = moveMinutes(ws, t), pct = Math.min(100, Math.round(week / goal * 100)), streak = moveStreak(goal);
  $("#hdr-action").append(h("button",{type:"button",class:"btn primary",onclick:()=>logMove(null)},"+ Log"));
  const recent = all("move").sort((a,b) => (b.date||"").localeCompare(a.date||"")).slice(0, 8);
  const emo = ty => (MOVE_TYPES.find(x => x[1] === ty) || ["✨"])[0];
  const days = [0,1,2,3,4,5,6].map(i => addDays(ws, i));
  return [
    h("div",{class:"card c-move move-hero"},
      h("div",{class:"row between"}, h("div",null, h("div",{class:"eyebrow"},"This week"), h("div",{class:"move-big"}, week+" min"), h("div",{class:"small muted"},"Goal "+goal+" min"+(streak ? " · 🔥 "+streak+" week"+(streak>1?"s":"")+" in a row" : ""))),
        h("button",{type:"button",class:"btn ghost small",onclick:()=>openForm("Weekly goal",[{k:"goal",l:"Minutes a week",t:"number",min:10,req:true,help:"150 minutes a week (about 20 a day) is a healthy goal. Start smaller if you like."}], {goal}, async o => put("movecfg",{...cfg, goal:Number(o.goal), kind:"movecfg"}))},"Goal")),
      h("div",{class:"move-bar"}, h("i",{style:"width:"+pct+"%"})),
      h("div",{class:"move-days"}, days.map(d => { const m = moveMinutes(d, d); return h("div",{class:"md"+(m ? " on" : "")+(d === t ? " today" : "")}, h("span",null, DAY[parse(d).getDay()].slice(0,1)), h("b",null, m ? m : "·")); }))),
    h("div",{class:"card c-move"}, sectionHead("Quick log"),
      h("div",{class:"move-quick"}, MOVE_TYPES.slice(0,6).map(([e, n]) => h("button",{type:"button",class:"btn ghost",onclick:()=>logMove(null, n)}, e+" "+n)))),
    h("div",{class:"card c-move"}, sectionHead("Home workouts"),
      h("div",{class:"list"}, WORKOUTS.map(w => h("div",{class:"item"}, h("div",{class:"grow"}, h("div",{class:"t"}, w.name), h("div",{class:"small muted"}, w.mins+" minutes · no equipment")), h("button",{type:"button",class:"btn primary small",onclick:()=>runWorkout(w)},"▶ Start"))))),
    h("div",{class:"card c-move"}, sectionHead("Recent"),
      recent.length ? h("div",{class:"list"}, recent.map(x => h("div",{class:"item"}, h("span",{class:"rev-emo"}, emo(x.type)), h("div",{class:"grow"}, h("div",{class:"t"}, x.type+" · "+x.mins+" min"), h("div",{class:"small muted"}, nice(x.date)+(x.feel ? " · "+x.feel : ""))), h("button",{type:"button",class:"btn ghost small",onclick:()=>logMove(x)},"Edit"))))
        : h("div",{class:"empty"},"Log your first walk or workout.")),
    h("div",{class:"card c-move small"}, "🛟 Move safely: exercise with someone nearby when you can, never swim alone, drink water, and rest if you're tired or after a seizure.")
  ];
}
VIEWS.move = viewMove; TITLES.move = "Move"; UNDER_MORE.push("move"); SEC.move = "move";
Object.assign(KIND_PAGE, {move:"move"}); Object.assign(KIND_LABEL, {move:"Activity"});

/* ===== v93: Mind: breathing, short meditations, brain-rewiring practices ===== */
const MEDITATIONS = [
  {name:"Calm in 3", mins:3, steps:[["Sit comfortably. Let your shoulders drop.",20],["Breathe in gently through your nose…",20],["…and out slowly. No need to force it.",20],["Notice where your body touches the chair.",30],["If your mind wanders, that's fine. Come back to the breath.",40],["Notice three sounds around you.",30],["One more slow breath. Open your eyes when ready.",20]]},
  {name:"Body scan", mins:6, steps:[["Lie or sit comfortably and close your eyes.",30],["Notice your feet. Let them soften.",40],["Your legs and hips. Let them be heavy.",40],["Your tummy. Let it rise and fall on its own.",40],["Your chest and shoulders. Let them drop.",40],["Your arms and hands. Loosen your fingers.",40],["Your jaw, cheeks and forehead. Unclench.",40],["Feel your whole body at once, resting.",50],["Take a gentle breath and slowly come back.",20]]},
  {name:"Sleep wind-down", mins:8, steps:[["Lie down. Phone on silent and face down.",30],["Breathe slowly. Let the out-breath be a little longer.",60],["Think of one good moment from today.",60],["Let it go. Tomorrow can wait.",40],["Relax your face, then your shoulders.",60],["Picture a calm place: a forest, the sea, a garden.",90],["Notice the colours, the sounds, the air.",90],["Stay here as long as you like.",50]]}
];
const BRAIN = [
  {k:"grat", emo:"🙏", name:"Three good things", sub:"Trains your brain to notice the good", fields:[{k:"a",l:"Good thing 1",req:true},{k:"b",l:"Good thing 2"},{k:"c",l:"Good thing 3"}]},
  {k:"reframe", emo:"🔄", name:"Reframe a thought", sub:"Swap a harsh thought for a fairer one", fields:[{k:"a",l:"The thought that's bothering me",t:"textarea",req:true},{k:"b",l:"What would I say to a friend who thought this?",t:"textarea"},{k:"c",l:"A kinder, fairer way to see it",t:"textarea"}]},
  {k:"win", emo:"🏆", name:"Today's small win", sub:"Small wins build confidence", fields:[{k:"a",l:"Something I did today, however small",req:true}]},
  {k:"kind", emo:"💗", name:"Be kind to yourself", sub:"Self-compassion lowers stress", fields:[{k:"a",l:"What's hard right now?",t:"textarea",req:true},{k:"b",l:"A kind thing I can tell myself",t:"textarea"}]},
  {k:"ground", emo:"🌿", name:"5-4-3-2-1 grounding", sub:"For anxious moments", fields:[{k:"a",l:"5 things I can see"},{k:"b",l:"4 things I can feel"},{k:"c",l:"3 things I can hear"},{k:"d",l:"2 things I can smell"},{k:"e",l:"1 thing I can taste"}]}
];
function runGuided(title, steps, onDone){
  let i = 0, left = steps[0][1], tm = null, paused = false;
  const f = $("#dlg-form"); f.onsubmit = e => e.preventDefault();
  const txt = h("div",{class:"g-text"}), bar = h("div",{class:"wo-bar"}, h("i")), clock = h("div",{class:"small muted",style:"text-align:center"});
  const pauseBtn = h("button",{type:"button",class:"btn",onclick:()=>{ paused = !paused; pauseBtn.textContent = paused ? "▶ Go" : "⏸ Pause"; }},"⏸ Pause");
  const stop = () => clearInterval(tm);
  const draw = () => { txt.textContent = steps[i][0]; bar.firstChild.style.width = (i/steps.length*100)+"%"; clock.textContent = (i+1)+" of "+steps.length; };
  f.replaceChildren(h("h2",null,title), bar, h("div",{class:"g-orb"}), txt, clock,
    h("div",{class:"row",style:"justify-content:space-between;margin-top:10px"}, h("button",{type:"button",class:"btn ghost",onclick:()=>{ stop(); $("#dlg").close(); }},"Stop"),
      h("div",{class:"row",style:"gap:6px"}, pauseBtn, h("button",{type:"button",class:"btn",onclick:()=>{ left = 0; }},"Next ›"))));
  draw(); $("#dlg").showModal(); $("#dlg").addEventListener("close", stop, {once:true});
  tm = setInterval(() => { if (paused) return; left--; if (left <= 0){ i++; if (i >= steps.length){ stop(); $("#dlg").close(); onDone && onDone(); return; } left = steps[i][1]; try { chime(); } catch(e){} } draw(); }, 1000);
}
function runBreath(mins){
  const f = $("#dlg-form"); f.onsubmit = e => e.preventDefault();
  const orb = h("div",{class:"b-orb"}), word = h("div",{class:"b-word"},"Ready"); let tm = null, t0 = Date.now(), total = mins*60;
  const phases = [["Breathe in",4],["Hold",2],["Breathe out",6]], cycle = 12;
  const left = h("div",{class:"small muted",style:"text-align:center"});
  const tick = () => { const s = (Date.now() - t0)/1000; if (s >= total){ clearInterval(tm); $("#dlg").close(); put("mind-"+uid(), {kind:"mind", type:"breath", mins, date:todayStr()}); celebrate("Lovely. "+mins+" calm minutes."); return; }
    let c = s % cycle, k = 0; while (c >= phases[k][1]){ c -= phases[k][1]; k++; }
    word.textContent = phases[k][0]; orb.className = "b-orb " + (k === 0 ? "in" : k === 1 ? "hold" : "out");
    const r = Math.ceil(total - s); left.textContent = Math.floor(r/60)+":"+String(r%60).padStart(2,"0")+" left"; };
  f.replaceChildren(h("h2",null,"Breathe"), h("div",{class:"b-wrap"}, orb, word), left,
    h("p",{class:"small muted"},"Breathe gently and slowly. Don't force big breaths: with epilepsy, fast or very deep breathing can make some people feel unwell."),
    h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{type:"button",class:"btn",onclick:()=>{ clearInterval(tm); $("#dlg").close(); }},"Stop")));
  $("#dlg").showModal(); $("#dlg").addEventListener("close", () => clearInterval(tm), {once:true});
  tick(); tm = setInterval(tick, 250);
}
function doBrain(b, x){
  openForm(b.emo+" "+b.name, b.fields, x, async o => { await put(x ? x.id : "mind-"+uid(), {...(x||{}), ...o, kind:"mind", type:b.k, date:(x && x.date) || todayStr()}); if (!x) celebrate("Done. Your brain thanks you."); },
    x ? h("button",{type:"button",class:"btn danger",onclick:()=>{$("#dlg").close();del(x.id);}},"Delete") : null);
}
function mindStreak(){ let n = 0, d = todayStr(); const has = s => all("mind").some(x => x.date === s); if (!has(d)) d = addDays(d, -1); while (n < 365 && has(d)){ n++; d = addDays(d, -1); } return n; }
function viewMind(){
  const t = todayStr(), today = all("mind").filter(x => x.date === t), streak = mindStreak();
  const recent = all("mind").filter(x => x.type !== "breath" && x.type !== "med").sort((a,b) => (b.date||"").localeCompare(a.date||"")).slice(0, 6);
  const bOf = k => BRAIN.find(b => b.k === k);
  return [
    h("div",{class:"card c-mind"}, h("div",{class:"eyebrow"},"Today"),
      h("div",{class:"move-big"}, today.length ? today.length+" done" : "A quiet minute?"),
      h("div",{class:"small muted"}, streak ? "🔥 "+streak+" day"+(streak>1?"s":"")+" in a row" : "One small practice a day builds the habit.")),
    h("div",{class:"card c-mind"}, sectionHead("Breathe"),
      h("div",{class:"move-quick"}, [1,3,5].map(m => h("button",{type:"button",class:"btn ghost",onclick:()=>runBreath(m)}, "🌬️ "+m+" min")))),
    h("div",{class:"card c-mind"}, sectionHead("Meditate"),
      h("div",{class:"list"}, MEDITATIONS.map(m => h("div",{class:"item"}, h("div",{class:"grow"}, h("div",{class:"t"}, m.name), h("div",{class:"small muted"}, m.mins+" minutes · guided")),
        h("button",{type:"button",class:"btn primary small",onclick:()=>runGuided(m.name, m.steps, () => { put("mind-"+uid(), {kind:"mind", type:"med", name:m.name, mins:m.mins, date:todayStr()}); celebrate("Well done. "+m.mins+" minutes for you."); })},"▶ Start"))))),
    h("div",{class:"card c-mind"}, sectionHead("Rewire your brain"),
      h("div",{class:"list"}, BRAIN.map(b => h("button",{type:"button",class:"item brain-row",onclick:()=>doBrain(b)}, h("span",{class:"rev-emo"}, b.emo), h("div",{class:"grow"}, h("div",{class:"t"}, b.name), h("div",{class:"small muted"}, b.sub)), today.some(x => x.type === b.k) ? h("span",{class:"chip ok"},"✓ today") : h("span",{class:"attn-go"},"›"))))),
    recent.length ? h("div",{class:"card c-mind"}, sectionHead("Your notes"),
      h("div",{class:"list"}, recent.map(x => { const b = bOf(x.type) || {emo:"✨", name:"Note", fields:[]}; return h("div",{class:"item"}, h("span",{class:"rev-emo"}, b.emo), h("div",{class:"grow"}, h("div",{class:"t"}, x.a || b.name), h("div",{class:"small muted"}, b.name+" · "+nice(x.date))), h("button",{type:"button",class:"btn ghost small",onclick:()=>doBrain(b, x)},"Open")); }))) : null
  ];
}
VIEWS.mind = viewMind; TITLES.mind = "Mind"; UNDER_MORE.push("mind"); SEC.mind = "mind";
Object.assign(KIND_PAGE, {mind:"mind"}); Object.assign(KIND_LABEL, {mind:"Mind"});

/* ===== v95: Daily news (written each morning into news.json) ===== */
const NEWS = { data:null, loading:false, err:false };
async function loadNews(force){
  if (NEWS.loading || (NEWS.data && !force)) return; NEWS.loading = true;
  try { const r = await fetch("news.json?d="+todayStr(), {cache:"no-cache"}); NEWS.data = await r.json(); NEWS.err = false; lsSet("lp-news-cache", JSON.stringify(NEWS.data)); }
  catch(e){ NEWS.err = true; try { NEWS.data = JSON.parse(lsGet("lp-news-cache","null")); } catch(x){} }
  NEWS.loading = false; if (["news","today"].includes(current())) render();
}
const newsSeen = () => lsGet("lp-news-seen","");
/* v102: a picture on every story. If the picture can't load, a soft tile with the section's emoji shows instead. */
function newsPic(src, emoji, extra){
  const box = h("div",{class:"news-pic"+(extra||"")}, h("span",{class:"news-emo"}, emoji || "📰"));
  if (src) box.append(h("img",{src, alt:"", loading:"lazy", decoding:"async", referrerpolicy:"no-referrer",
    onload:e => e.target.classList.add("ok"), onerror:e => e.target.remove()}));
  return box;
}
function viewNews(){
  loadNews();
  const d = NEWS.data;
  if (!d) return [h("div",{class:"card c-news"}, h("div",{class:"empty"}, NEWS.err ? "Couldn't load the news. Check your internet and pull down to try again." : "Loading today's news…"))];
  lsSet("lp-news-seen", d.date);
  const old = d.date < todayStr();
  return [
    h("div",{class:"card c-news"}, h("div",{class:"eyebrow"}, nice(d.date)+(old ? " · today's update comes soon" : "")), h("div",{class:"news-intro"}, d.intro)),
    ...(d.sections || []).map(sec => h("div",{class:"card c-news"}, sectionHead(sec.emoji+" "+sec.title),
      h("div",{class:"list"}, (sec.items || []).map((it, i) => h("a",{class:"item news-item"+(i ? " news-row" : " news-lead"),href:it.url,target:"_blank",rel:"noopener"},
        newsPic(it.img, sec.emoji, i ? "" : " big"),
        h("div",{class:"grow"}, h("div",{class:"t"}, it.h), h("div",{class:"small news-s"}, it.s), h("div",{class:"small muted"}, it.src+" ↗"))))))),
    h("div",{class:"small muted",style:"text-align:center;padding:4px 10px"},"A fresh update arrives every morning by 6:30. Tap a story to read the full article.")
  ];
}
VIEWS.news = viewNews; TITLES.news = "News"; UNDER_MORE.push("news"); SEC.news = "news";
const _viewTodayNews = viewToday;
viewToday = function(){
  const out = _viewTodayNews(); if (!Array.isArray(out)) return out; loadNews();
  const d = NEWS.data; if (!d || newsSeen() === d.date) return out;
  const ai = ((d.sections || []).find(s => /AI/.test(s.title)) || {items:[]}).items[0];
  out.splice(1, 0, h("a",{href:"#news",class:"card shop-link c-news"}, newsPic(ai && ai.img, "📰", " today"), h("div",{class:"grow"}, h("div",{class:"t"},"Today's news"), h("div",{class:"small muted"}, ai ? "AI: "+ai.h : d.intro)), h("span",{class:"attn-go"},"›")));
  return out;
};
VIEWS.today = viewToday;

/* ---------- Delete any built-in recipe (hidden list syncs as doc "hiddenrec") ---------- */
const COOK_ALL = COOK.slice(), RECIPES_ALL = RECIPES.slice();
function recHidden(){ return new Set(((items.get("hiddenrec")||{}).list)||[]); }
function applyHiddenRecipes(){ const hid = recHidden(); COOK.splice(0, COOK.length, ...COOK_ALL.filter(r => !hid.has(r.name))); RECIPES.splice(0, RECIPES.length, ...RECIPES_ALL.filter(r => !hid.has(r.name))); }
const _renderHid = render;
render = function(){ try { applyHiddenRecipes(); } catch(e){} return _renderHid.apply(this, arguments); };
async function setHiddenRecipes(list){ await put("hiddenrec", {kind:"hiddenrec", list}); }
async function hideRecipe(name){
  const hid = recHidden(); hid.add(name); await setHiddenRecipes([...hid]);
  toast("Recipe deleted. Bring it back at the bottom of Cooking.");
}
async function unhideRecipe(name){ const hid = recHidden(); hid.delete(name); await setHiddenRecipes([...hid]); toast("Recipe is back"); }
function deletedRecipesCard(){
  const hid = recHidden();
  const gone = COOK_ALL.concat(RECIPES_ALL).filter(r => hid.has(r.name));
  if (!gone.length) return null;
  return h("details",{class:"card","data-tab":"recipes"},
    h("summary",{class:"rsum",style:"justify-content:space-between"}, h("h2",null,"Deleted recipes"), h("span",{class:"chip"}, String(gone.length))),
    h("div",{class:"list"}, gone.map(r => h("div",{class:"item"}, h("div",{class:"grow"}, h("div",{class:"t"}, r.name)),
      h("button",{class:"btn small",type:"button",onclick:()=>unhideRecipe(r.name)},"Bring back")))));
}

/* ===== v107: Ask Claude ===== */
// Free way: opens Claude (app or claude.ai) with the question filled in.
// Optional: answers right inside the app with El's own Anthropic key (pay per use, key stays on this device).
const ASK = { draft:"", busy:false, err:"", chat:null };
const ASK_IDEAS = ["What can I cook tonight with chicken and rice?", "How do I get my toddler to sleep through the night?", "Help me write a polite message to the school", "Give me 3 ways to save money this month"];
const askKey = () => lsGet("lp-claude-key", "");
function askChat(){ if (!ASK.chat){ try { ASK.chat = JSON.parse(lsGet("lp-ask-chat","[]")); } catch(e){ ASK.chat = []; } } return ASK.chat; }
function askSaveChat(){ lsSet("lp-ask-chat", JSON.stringify(askChat().slice(-30))); }
function askRecent(){ try { return JSON.parse(lsGet("lp-ask-recent","[]")); } catch(e){ return []; } }
function askRemember(q){ const r = askRecent().filter(x => x !== q); r.unshift(q); lsSet("lp-ask-recent", JSON.stringify(r.slice(0, 6))); }
function askOpenClaude(q){
  q = (q || "").trim(); if (!q){ toast("Type your question first."); return; }
  askRemember(q); ASK.draft = "";
  window.open("https://claude.ai/new?q=" + encodeURIComponent(q), "_blank", "noopener");
  render();
}
async function askCopy(q){ try { await navigator.clipboard.writeText(q); toast("Copied. Paste it into Claude."); } catch(e){ toast("Couldn't copy on this device."); } }
const ASK_SYSTEM = "You are Claude, answering inside El's Life Planner app on their phone. El lives in South Africa: use Rand, local shops and South African context where it helps. El is a parent of a toddler (Lienke) and has a dog (Zubi). Keep answers short, warm and in plain everyday English: a few short paragraphs or a short list. No headings or tables. For health or medicine questions, give helpful general information and say when to check with a doctor or pharmacist.";
async function askInApp(q){
  q = (q || "").trim(); if (!q || ASK.busy) return;
  const chat = askChat();
  chat.push({role:"user", text:q, at:Date.now()}); askSaveChat();
  ASK.draft = ""; ASK.busy = true; ASK.err = ""; render();
  let mod;
  try {
    mod = await import("https://esm.sh/@anthropic-ai/sdk@1.18.0");
    const Anthropic = mod.default;
    const client = new Anthropic({ apiKey: askKey(), dangerouslyAllowBrowser: true });
    const messages = chat.slice(-12).map(m => ({ role: m.role, content: m.text }));
    while (messages.length && messages[0].role !== "user") messages.shift();
    const r = await client.beta.messages.create({
      model: "claude-opus-5-5", max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
      output_config: { effort: "low" },
      system: ASK_SYSTEM, messages
    });
    if (r.stop_reason === "refusal") throw { kind: "refusal" };
    const text = r.content.filter(b => b.type === "text").map(b => b.text).join("\n").trim();
    chat.push({role:"assistant", text: text || "(No answer came back. Try asking another way.)", at:Date.now()}); askSaveChat();
  } catch(e){
    const A = mod && mod.default;
    chat.pop(); askSaveChat(); ASK.draft = q;
    if (e && e.kind === "refusal") ASK.err = "Claude couldn't answer that one here. Try the free way below.";
    else if (A && e instanceof A.AuthenticationError) ASK.err = "That key didn't work. Check it in 'Answers right here' below.";
    else if (A && e instanceof A.PermissionDeniedError) ASK.err = "Your key isn't allowed to do this. Make a new key and paste it below.";
    else if (A && e instanceof A.RateLimitError) ASK.err = "Too many questions at once. Wait a minute and try again.";
    else if (A && e instanceof A.BadRequestError && /credit|balance|billing/i.test(e.message || "")) ASK.err = "Your Claude credit has run out. Top up on the Claude Console (Billing).";
    else if (A && e instanceof A.APIConnectionError) ASK.err = "No internet right now. Try again when you're connected.";
    else if (!A) ASK.err = "No internet right now. Try again when you're connected.";
    else ASK.err = "Something went wrong (" + ((e && e.message) || "unknown") + "). Try again, or use the free way below.";
  }
  ASK.busy = false;
  if (current() === "ask") render();
}
function askAnswerView(text){
  return text.split(/\n{2,}/).map(p => h("p",{class:"ask-p"}, p.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#+\s*/gm, "").replace(/^\s*[-*]\s+/gm, "• ")));
}
function askKeyCard(){
  const has = !!askKey();
  const inp = h("input",{type:"password",placeholder:"Paste your key (starts with sk-ant-)",autocomplete:"off",spellcheck:"false"});
  return h("details",{class:"card c-ask"},
    h("summary",{class:"rsum",style:"justify-content:space-between"}, h("h2",null,"Answers right here"), h("span",{class:"chip"+(has?" ok":"")}, has ? "✓ On" : "Optional")),
    h("div",{class:"small muted"}, "Want Claude to answer inside this page instead of opening the Claude app? That needs a Claude key. It costs money per question: usually well under R1 each, paid from credit you buy first (from about $5, roughly R90). It is separate from any Claude subscription. Skip this if the free way works for you."),
    has ? h("div",{class:"row"},
        h("span",{class:"small"},"✓ Your key is saved on this device only."),
        h("button",{type:"button",class:"btn ghost small",onclick:()=>{ try { localStorage.removeItem("lp-claude-key"); } catch(e){} toast("Key removed. Questions open Claude again."); render(); }},"Remove key"))
      : [h("ol",{class:"small ask-steps"},
          h("li",null,"Tap ", h("a",{href:"https://platform.claude.com/settings/billing",target:"_blank",rel:"noopener"},"Claude Console billing"), " and sign in (or sign up with your email)."),
          h("li",null,"Tap Buy credits and add $5."),
          h("li",null,"Tap ", h("a",{href:"https://platform.claude.com/settings/keys",target:"_blank",rel:"noopener"},"API keys"), ", then Create key. Name it Life Planner."),
          h("li",null,"Tap Copy, come back here and paste it below.")),
        inp,
        h("div",{class:"row"}, h("button",{type:"button",class:"btn primary small",onclick:()=>{ const v = inp.value.trim(); if (!/^sk-ant-/.test(v)){ toast("That doesn't look like a Claude key. It starts with sk-ant-"); return; } lsSet("lp-claude-key", v); toast("Saved. Claude will now answer right here."); render(); }},"Save key")),
        h("div",{class:"small muted"},"The key stays on this phone or computer only. It is not synced or backed up, so add it on each device you use.")]);
}
function viewAsk(){
  const inApp = !!askKey(), chat = inApp ? askChat() : [], recent = askRecent();
  const ta = h("textarea",{rows:"3",class:"ask-box",placeholder:"Ask me anything…","aria-label":"Your question",oninput:e=>{ ASK.draft = e.target.value; }});
  ta.value = ASK.draft;
  const go = () => inApp ? askInApp(ta.value) : askOpenClaude(ta.value);
  ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer:coarse)").matches){ e.preventDefault(); go(); } });
  const out = [];
  if (inApp && chat.length) out.push(h("div",{class:"card c-ask ask-chat"},
    chat.map(m => m.role === "user" ? h("div",{class:"ask-q"}, m.text) : h("div",{class:"ask-a"}, askAnswerView(m.text))),
    ASK.busy ? h("div",{class:"ask-a ask-wait"},"✨ Thinking…") : null,
    h("div",{class:"row",style:"justify-content:flex-end"}, h("button",{type:"button",class:"btn ghost small",onclick:()=>{ ASK.chat = []; askSaveChat(); render(); }},"Start fresh"))));
  out.push(h("div",{class:"card c-ask"},
    !chat.length ? h("div",{class:"ask-hello"},"Hi El. What would you like to ask?") : null,
    ta,
    ASK.err ? h("div",{class:"banner small"}, ASK.err) : null,
    h("div",{class:"row"},
      h("button",{type:"button",class:"btn primary",disabled:ASK.busy||null,onclick:go}, inApp ? (ASK.busy ? "Asking…" : "✨ Ask") : "✨ Ask Claude"),
      !inApp ? h("button",{type:"button",class:"btn ghost small",onclick:()=>askCopy(ta.value)},"Copy") : null),
    h("div",{class:"small muted"}, inApp ? "Claude answers right here." : "Opens Claude with your question filled in. Tap send there. Free with your Claude account."),
    !chat.length ? h("div",{class:"filters"}, ASK_IDEAS.map(q => h("button",{type:"button",onclick:()=>{ ASK.draft = q; render(); }}, q))) : null));
  if (!inApp && recent.length) out.push(h("div",{class:"card c-ask"}, sectionHead("Asked before"),
    h("div",{class:"list"}, recent.map(q => h("div",{class:"item"}, h("div",{class:"grow t"}, q), h("button",{type:"button",class:"btn ghost small",onclick:()=>askOpenClaude(q)},"Ask again"))))));
  out.push(askKeyCard());
  return out;
}
ICON.ask = '<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H10l-4 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M12 8.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>';
VIEWS.ask = viewAsk; TITLES.ask = "Ask Claude"; UNDER_MORE.push("ask"); SEC.ask = "ask";
GO_DEFAULT.unshift("ask"); GO_POOL.unshift("ask");
const _viewTodayAsk = viewToday;
viewToday = function(){
  const out = _viewTodayAsk(); if (!Array.isArray(out) || lsGet("lp-ask-today","1") === "0") return out;
  out.splice(Math.min(1, out.length), 0, h("a",{href:"#ask",class:"card shop-link c-ask"}, icon("ask","orb small"), h("div",{class:"grow"}, h("div",{class:"t"},"Ask Claude"), h("div",{class:"small muted"},"Ask me anything")), h("span",{class:"attn-go"},"›")));
  return out;
};
VIEWS.today = viewToday;

import re, json
src = open('planner-source.html').read()
theme = open('theme.css').read(); extra = open('theme-extra.css').read(); shim = open('shim.js').read()
s = src
def rep(a, b, count=1):
    global s
    n = s.count(a)
    assert n == count, (n, a[:80])
    s = s.replace(a, b)
# fonts + title
s = re.sub(r'<link rel="stylesheet" href="https://fonts.googleapis.com/css2[^"]*">',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700&display=swap">', s)
rep("<title>El's Life Planner</title>", "")
# tokens
a = s.index(':root{'); b = s.index('*{box-sizing')
s = s[:a] + theme + s[b:]
rep('</style>', extra + '</style>')
# scene
flies = ''.join(f'<i class="fly" style="left:{l}%;top:{t}%;--d:{d}s;--dl:{dl}s;--x:{x}px;--y:{y}px"></i>' for l,t,d,dl,x,y in
  [(8,62,13,0,40,-70),(18,40,17,3,-30,-50),(27,75,15,6,25,-90),(38,55,19,1,-40,-60),(52,68,14,8,35,-80),(61,35,18,4,-25,-40),(70,80,16,2,30,-70),(78,50,20,7,-35,-65),(86,70,13,5,20,-55),(93,45,17,9,-20,-75),(45,88,15,10,30,-100),(12,85,18,11,-25,-80)])
scene = ('<div class="scene" aria-hidden="true"><div class="sun"></div>'
  '<svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMax slice">'
  '<path fill="var(--hill-1)" d="M0 300 C200 240 360 260 520 230 C700 200 860 250 1000 215 C1100 195 1160 205 1200 200 V500 H0Z"/>'
  '<g fill="var(--tree)" opacity=".55"><path d="M120 300 l28-90 28 90z M150 300 l22-70 22 70z M960 260 l30-100 30 100z M1000 262 l22-72 22 72z M640 250 l24-80 24 80z"/></g>'
  '<path fill="var(--hill-2)" d="M0 370 C180 320 330 350 480 320 C650 290 800 340 960 310 C1080 290 1150 300 1200 295 V500 H0Z"/>'
  '<path fill="var(--hill-3)" d="M0 440 C220 400 380 430 600 405 C820 380 980 420 1200 395 V500 H0Z"/>'
  '</svg>' + flies + '</div>')
rep('<nav class="tabs"', scene + '\n<nav class="tabs"')
# greeting style
rep('h("div",{class:"muted"}, (hr<12?"Good morning"', 'h("div",{class:"greet"}, (hr<12?"Good morning"')
# file links
s = re.sub(r'h\("a",\{class:"file small",href:"/_blob/"\+(\w)\.assetId,target:"_blank",rel:"noopener"\}',
           r'h("a",{class:"file small",href:"#",onclick:e=>openFile(e,\1.assetId)}', s)
assert '/_blob/' not in s
# Claude-only wording
rep('Open this page inside Claude while signed in.', 'Reload the app and try again.')
rep('"Pin this page in Claude or save the link on your home screen, so you can open it in two taps. Show your family how to find it too."', '"Show your family where this is: Today, the red Seizure card button. It works without internet."')
rep('notes:"Open El\'s Life Planner → More → Weekly check-in: https://claude.ai/artifact/RwLVu3yFqxpf5UdouHkDc2"', 'notes:"Open Life Planner → More → Weekly check-in."')
rep('h("div",{class:"row"}, have, askBtn),', 'window.LOCAL_APP ? null : h("div",{class:"row"}, have, askBtn),')
for msg in ['"Added to Google Calendar with reminders"', '"Daily alarms set in Google Calendar"', '"Sunday 18:00 reminder added to Google Calendar"', '"Service reminder added to Google Calendar"', '"Renewal reminder added 3 weeks before expiry"']:
    rep(msg, '"Google Calendar opened. Tap Save there."')
rep('"Reminders set in Google Calendar: a week before, a day before and on "+nice(i.due)+"."', '"Google Calendar opened for "+nice(i.due)+". Tap Save there."')
# dose alarms: one gesture per event
rep('    const r2 = r1.ok ? await addToGoogle(', '    if (r1.ok && window.LOCAL_APP){ await put("settings", {...(items.get("settings")||{}), kind:"settings", doseAlarms:{morning:o.morning, night:o.night}}); toastBtn("Morning alarm opened. Save it, then add the night one.", "Night alarm", () => addToGoogle({title:"Take "+names+" (night)", date:start, time:o.night||"19:00", notes:"Tick it off in Life Planner.", reminders:[0], rrule:"RRULE:FREQ=DAILY"})); return; }\n    const r2 = r1.ok ? await addToGoogle(')
# backup view + helpers
helpers = r'''
function toastBtn(msg, label, fn){
  document.querySelectorAll(".toast").forEach(t=>t.remove());
  const t = h("div",{class:"toast",role:"status"}, msg, h("button",{type:"button",onclick:()=>{t.remove();fn();}},label));
  document.body.append(t); setTimeout(()=>t.remove(), 15000);
}
async function openFile(e, id){
  e.preventDefault();
  const w = window.open("", "_blank");
  try { const b = await LP_FILES.get(id); if (!b) throw 0; const u = URL.createObjectURL(b); if (w) w.location = u; else location.href = u; }
  catch(err){ if (w) w.close(); toast("That file isn't on this device."); }
}
function viewBackup(){
  const n = items.size;
  const status = h("div",{class:"muted small"});
  const file = h("input",{id:"restore-file",type:"file",accept:"application/json,.json"});
  const confirmRow = h("div",{class:"banner",hidden:true});
  file.onchange = async () => {
    const f = file.files && file.files[0]; if (!f) return;
    let obj; try { obj = JSON.parse(await f.text()); } catch(e){ toast("That isn't a planner backup file."); return; }
    confirmRow.hidden = false;
    confirmRow.replaceChildren("Restore this backup from "+(obj.exported ? niceY(obj.exported.slice(0,10)) : "an unknown date")+"? It replaces everything on this device. ",
      h("button",{class:"btn primary small",type:"button",onclick:async()=>{ try { await LP_IMPORT(obj); toast("Backup restored"); confirmRow.hidden = true; } catch(e){ toast("Couldn't restore that file."); } }},"Restore"),
      " ", h("button",{class:"btn small",type:"button",onclick:()=>{confirmRow.hidden = true; file.value="";}},"Cancel"));
  };
  return [
    h("div",{class:"card"},
      h("h2",null,"Back up your planner"),
      h("div",null,"Everything is saved on this phone only. If the phone is lost or the app is deleted, it's gone. Save a backup every week or two and keep it in Google Drive or email it to yourself."),
      h("div",{class:"muted small"}, n+" items saved on this device."),
      h("div",null, h("button",{class:"btn primary",type:"button",onclick:async()=>{
        status.textContent = "Preparing backup…";
        const obj = await LP_EXPORT(); const blob = new Blob([JSON.stringify(obj)],{type:"application/json"});
        const a = h("a",{href:URL.createObjectURL(blob),download:"life-planner-backup-"+todayStr()+".json"}); document.body.append(a); a.click(); a.remove();
        await put("settings", {...(items.get("settings")||{}), kind:"settings", lastBackup:todayStr()});
        status.textContent = "Backup saved to your Downloads.";
      }},"Save backup")), status,
      (items.get("settings")||{}).lastBackup ? h("div",{class:"small"},"Last backup: "+niceY(items.get("settings").lastBackup)) : null),
    h("div",{class:"card"},
      h("h2",null,"Restore from a backup"),
      h("label",{class:"field",for:"restore-file"}, h("span",null,"Choose a backup file"), file),
      confirmRow)
  ];
}
'''
rep('function todayMoney(){', helpers + 'function todayMoney(){')
rep('const VIEWS = {', 'const VIEWS = { backup:viewBackup,')
rep('const TITLES = {', 'const TITLES = { backup:"Backup",')
rep('const UNDER_MORE = ["daughter",', 'const UNDER_MORE = ["backup","daughter",')
rep('''  {v:"emergency", name:"Seizure card", sub:"Show this to someone in an emergency"}''', '''  {v:"emergency", name:"Seizure card", sub:"Show this to someone in an emergency"},
  {v:"backup", name:"Backup", sub:"Save or restore everything on this phone"}''')
# head + shim + sw
head = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Life Planner</title>
<meta name="description" content="El's planner for meds, health, calendar, tasks, Lienke, Zubi, money, car and cooking.">
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#e9f1e7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0b1914" media="(prefers-color-scheme: dark)">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/icon-192.png">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}[hidden]{display:none!important}img{max-width:100%}</style>
'''
s = s.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
i = s.index('<nav') if False else s.index('<div class="scene"')
s = head + s[:i] + '</head>\n<body>\n' + s[i:]
rep('<script>\n"use strict";', '<script>\n' + shim + '</script>\n<script>\n"use strict";')
s = s.rstrip() + '''
<script>if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(()=>{}));</script>
</body>
</html>
'''
open('../index.html','w').write(s)
print("built", len(s))

import re, json
src = open('planner-source.html').read()
import sections
theme = open('theme2.css').read() + sections.css(); extra = open('theme2-extra.css').read() + open('ux.css').read() + open('episode-voice.css').read() + open('cover.css').read() + open('weather.css').read() + open('picks.css').read() + open('magic.css').read() + open('forest.css').read() + open('critters.css').read() + open('wonder.css').read() + open('supper.css').read() + open('fun.css').read(); shim = open('shim.js').read(); scene_js = open('skyfx.js').read() + open('scene.js').read(); art = open('art.js').read(); extras = open('extras.js').read(); features = open('features.js').read() + '\n' + open('looks.js').read() + '\n' + open('v109.js').read() + '\n' + open('steppics.js').read() + '\n' + open('swaps.js').read() + '\n' + open('story.js').read() + '\n' + open('woodart.js').read() + '\n' + open('ux.js').read() + '\n' + open('rash.js').read() + '\n' + open('episode-voice.js').read() + '\n' + open('dosetimes.js').read() + '\n' + open('cover.js').read() + '\n' + open('allgo.js').read() + '\n' + open('weather.js').read() + '\n' + open('picks.js').read() + '\n' + open('plants.js').read() + '\n' + open('moon.js').read() + '\n' + open('magic.js').read() + '\n' + open('moveall.js').read() + '\n' + open('forest.js').read() + '\n' + open('critters.js').read() + '\n' + open('wonder.js').read() + '\n' + open('supper.js').read() + '\n' + open('fun.js').read()
s = src
def rep(a, b, count=1):
    global s
    n = s.count(a)
    assert n == count, (n, a[:80])
    s = s.replace(a, b)
# fonts + title
s = re.sub(r'<link rel="stylesheet" href="https://fonts.googleapis.com/css2[^"]*">',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700&display=swap" media="print" onload="this.media=\'all\'"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>', s)
rep("<title>El's Life Planner</title>", "")
# tokens
a = s.index(':root{'); b = s.index('*{box-sizing')
s = s[:a] + theme + s[b:]
rep('</style>', extra + '</style>')
# scene
scene = '<canvas id="scene" aria-hidden="true"></canvas>'
rep('<nav class="tabs"', scene + '\n<nav class="tabs"')
# greeting style
rep('h("div",{class:"muted"}, (hr<12?"Good morning"', 'h("div",{class:"greet"}, (hr<12?"Good morning"')
# file links
s = re.sub(r'h\("a",\{class:"file small",href:"/_blob/"\+(\w)\.assetId,target:"_blank",rel:"noopener"\}',
           r'h("a",{class:"file small",href:"#","data-asset":\1.assetId,"data-name":\1.assetName||"",onclick:e=>openFile(e,\1.assetId)}', s)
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
rep('function todayMoney(){', helpers + art + extras + 'function todayMoney(){')
rep('const VIEWS = {', 'const VIEWS = { backup:viewBackup,')
rep('const TITLES = {', 'const TITLES = { backup:"Backup",')
rep('const UNDER_MORE = ["daughter",', 'const UNDER_MORE = ["backup","daughter",')
rep('''  {v:"emergency", name:"Seizure card", sub:"Show this to someone in an emergency"}''', '''  {v:"emergency", name:"Seizure card", sub:"Show this to someone in an emergency"},
  {v:"backup", name:"Backup", sub:"Save or restore everything on this phone"}''')
rep('/* ---------- boot ---------- */', features + '\n/* ---------- boot ---------- */')
# head + shim + sw
head = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Life Planner</title>
<meta name="description" content="El's planner for meds, health, calendar, tasks, Lienke, Zubi, money, car and cooking.">
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#dcefd2" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#05141c" media="(prefers-color-scheme: dark)">
<link rel="icon" href="icons/lotus-192.png">
<link rel="apple-touch-icon" href="icons/lotus-192.png">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}[hidden]{display:none!important}img{max-width:100%}</style>
'''
s = s.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
i = s.index('<canvas id="scene"')
s = head + s[:i] + '</head>\n<body>\n' + s[i:]
rep('<script>\n"use strict";', '<script>\n' + shim + '</script>\n<script>\n' + scene_js + '</script>\n<script>\n"use strict";')
s = s.rstrip() + '''
<script>if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(()=>{}));</script>
</body>
</html>
'''
import time
ver = time.strftime("%Y%m%d%H%M%S")
s = s.replace("__APP_VERSION__", ver)
open('../version.txt','w').write(ver)
open('../index.html','w').write(s)
print("built", len(s), ver)

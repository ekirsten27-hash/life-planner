"""Build the clean 'Life Planner for everyone' preview from the built index.html.

Takes El's personal content out (names, medicines, pet, video stills) and adds a
first-use setup. Output goes to ../mockups/for-everyone/ so El's own app is not touched.
Its data is kept apart from El's app (own localStorage prefix, own IndexedDB names,
own cache), even though both live on the same website.

Run after build.py:  cd src && python3 build.py && python3 build_public.py
"""
import re, os, shutil, json

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'mockups', 'for-everyone')
s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()

def rep(a, b, count=None):
    global s
    n = s.count(a)
    assert n >= 1 and (count is None or n == count), (n, a[:80])
    s = s.replace(a, b)

def sub(pat, b, min_n=1):
    global s
    s, n = re.subn(pat, b, s)
    assert n >= min_n, (n, pat)

# ---------- keep this preview's data apart from El's app (same website) ----------
prelude = r'''<script>
/* Life Planner for everyone: own storage space, so it never sees or changes another planner on this site */
(function(){ var P = "lpe:", S = Storage.prototype, g = S.getItem, st = S.setItem, rm = S.removeItem, k = S.key;
  S.getItem = function(x){ return g.call(this, P + x); };
  S.setItem = function(x, v){ return st.call(this, P + x, v); };
  S.removeItem = function(x){ return rm.call(this, P + x); };
  window.LS_KEYS = function(){ var out = []; for (var i = 0; i < localStorage.length; i++){ var kk = k.call(localStorage, i); if (kk && kk.indexOf(P) === 0) out.push(kk.slice(P.length)); } return out; };
})();
</script>
'''
rep('<meta charset="utf-8">\n', '<meta charset="utf-8">\n' + prelude, 1)
rep('Object.keys(localStorage)', 'LS_KEYS()')
rep('"lp-files"', '"lpe-files"')
rep('"lp-inbox"', '"lpe-inbox"')

# ---------- El ----------
rep('<meta name="description" content="El\'s planner for meds, health, calendar, tasks, Lienke, Zubi, money, car and cooking.">',
    '<meta name="description" content="A calm planner for meds, health, calendar, tasks, kids, pets, money, car and cooking.">', 1)
rep("El's Life Planner", "Life Planner")
rep('lsGet("lp-myname","El")', 'lsGet("lp-myname","")')
rep('+", El.")', '+(ME() ? ", "+ME() : "")+".")')
rep('+", El")', '+(ME() ? ", "+ME() : ""))')
rep('"Info for family, from El ("', '"Info for family"+(ME() ? ", from "+ME() : "")+" ("')
rep("<p class=\"m\">From El · '", "<p class=\"m\">'+(ME() ? 'From '+esc(ME())+' · ' : '')+''")
rep('"Seizure report for El, "', '"Seizure report"+(ME() ? " for "+ME() : "")+", "')
# greetLine adds ", " even with no name
rep('+ ", " + lsGet("lp-myname","")', '+ (ME() ? ", " + ME() : "")')

# ---------- medicines ----------
rep('including your Epitec', 'including your own medicine')
sub(r'\bEpitec\b', 'your medicine')
sub(r'epitec\|', '', 0)
rep('"Vetmedin timing", "Vetmedin works best', '"Pet medicine timing", "Some pet medicines work best')
sub(r'for Vetmedin\b', 'for their medicine', 0)
sub(r'\|vetmedin', '', 0)
sub(r'\bVetmedin\b', 'their medicine', 0)
# El's own car seed (first service date for the white car)
rep('/white/i.test(carLabel(cid))', 'false')
# El's nickname for her daughter in the birthday import
sub(r'\|prinses', '', 0)

# ---------- the child ----------
rep('"Medical","Lienke","Zubi"', '"Medical","Kids","Pets"')
sub(r'cat:"Lienke"', 'cat:"Kids"')
sub(r'cat === "Lienke"', 'cat === "Kids"')
sub(r'value === "Lienke"', 'value === "Kids"', 0)
sub(r'value:"Lienke"', 'value:"Kids"', 0)
sub(r'(\[)"Lienke",(/)', r'\1"Kids",\2', 0)   # spending / search classifiers
sub(r'viewZubi', 'viewMyPet')
sub(r'(?<=[{,] )Zubi:', 'Pets:', 2)
rep('the weekly Lienke idea', 'the weekly idea for your little one')
rep('For Lienke: ', 'For little ones: ')
sub(r'(\[)"Zubi",(/)', r'\1"Pets",\2', 0)
sub(r'\|\|\s*"Lienke"', '|| KIDN()')
rep('s.value = "Lienke"', 's.value = "Kids"', 1)
rep('{v:"daughter", name:"Lienke",', '{v:"daughter", get name(){ return KIDN(); },', 1)
rep('{v:"zubi", name:"Zubi",', '{v:"zubi", get name(){ return PETN(); },', 1)
rep('const WISH_FOR = ["Me","Lienke"', 'const WISH_FOR = ["Me","Kids"', 1)
sub(r'"Lienke"', 'KIDN()', 0)
sub(r'(?<=[".!?] )Lienke\b', 'Your little one', 0)
sub(r'(?<=")Lienke\b', 'Your little one', 0)
sub(r'(?<=>)Lienke\b', 'Your little one', 0)
sub(r'\bLienke\b', 'your little one', 0)
sub(r'lienke', 'kiddo')

# ---------- the pet ----------
rep('"+ Add a dog"', '"+ Add a pet"', 1)
rep('"Add a dog"', '"Add a pet"', 1)
rep('"Remove this dog"', '"Remove this pet"', 1)
rep('? "Dogs" :', '? "Pets" :', 1)
rep('"New dog"', '"New pet"', 1)
rep('"the dogs"', '"your pets"')
sub(r'\|\|\s*"Zubi"', '|| PETN()')
sub(r'zubi:"Zubi"', 'mypet:"Pet"', 0)
sub(r'"Zubi"', '"Pets"', 0)
sub(r'(?<=[".!?] )Zubi\b', 'Your pet', 0)
sub(r'(?<=")Zubi\b', 'Your pet', 0)
sub(r'(?<=>)Zubi\b', 'Your pet', 0)
sub(r'\bZubi\b', 'your pet', 0)
sub(r'zubi', 'mypet')

# ---------- storybook look: El's video stills are not shipped; use the woodland art instead ----------
rep('const STORY_BUILTIN = k => "icons/story/"+k+".jpg";',
    'const STORY_BUILTIN = k => ({bg:"icons/bg/creek-wide.jpg", today:"icons/art/today.jpg", medical:"icons/art/medical.jpg", cooking:"icons/art/food.jpg", other:"icons/art/week.jpg"})[k] || "icons/art/week.jpg";', 1)
assert 'icons/story' not in s

# ---------- helpers + first-use setup ----------
helpers = r'''
function ME(){ try { return (localStorage.getItem("lp-myname") || "").trim(); } catch(e){ return ""; } }
function KIDN(){ try { return (items.get("profile") || {}).childName || "Little one"; } catch(e){ return "Little one"; } }
function PETN(){ try { return (items.get("pet") || {}).name || "My pet"; } catch(e){ return "My pet"; } }
'''
rep('/* ---------- boot ---------- */', helpers + '/* ---------- boot ---------- */', 1)

welcome = r'''
<style>
html.no-kid a[href="#daughter"], html.no-pet a[href="#mypet"]{display:none!important}
#lpe-welcome{position:fixed;inset:0;z-index:9999;overflow:auto;background:rgba(4,14,18,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:flex-start;justify-content:center;padding:28px 14px}
#lpe-welcome .card{max-width:460px;width:100%;margin:0}
#lpe-welcome h1{font-size:1.9rem;margin:.1em 0 .2em}
#lpe-welcome .q{margin-top:14px;font-weight:700}
#lpe-welcome .opt{display:flex;gap:8px;align-items:center;margin:6px 0}
#lpe-welcome .opt input{width:auto}
#lpe-welcome .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
</style>
<script>
(function(){
  function flags(){ var d = document.documentElement; d.classList.toggle("no-kid", localStorage.getItem("lpe-nokid") === "1"); d.classList.toggle("no-pet", localStorage.getItem("lpe-nopet") === "1"); }
  flags();
  function el(t, a, kids){ var e = document.createElement(t); for (var k in (a||{})) e.setAttribute(k, a[k]); (kids||[]).forEach(function(c){ e.append(c); }); return e; }
  function field(label, inp){ return el("label", {class:"field"}, [el("span", null, [label]), inp]); }
  function show(){
    if (document.getElementById("lpe-welcome")) return;
    var p = (typeof items !== "undefined" && items.get("profile")) || {}, pet = (typeof items !== "undefined" && items.get("pet")) || {};
    var name = el("input", {type:"text", autocomplete:"given-name", placeholder:"First name"}); name.value = ME();
    var kidYes = el("input", {type:"radio", name:"kid", value:"1"}), kidNo = el("input", {type:"radio", name:"kid", value:"0"});
    var kidName = el("input", {type:"text", placeholder:"Their name"}), kidDob = el("input", {type:"date"});
    kidName.value = p.childName || ""; kidDob.value = p.childDob || "";
    var petYes = el("input", {type:"radio", name:"pet", value:"1"}), petNo = el("input", {type:"radio", name:"pet", value:"0"});
    var petName = el("input", {type:"text", placeholder:"Pet's name"}); petName.value = pet.name || "";
    (localStorage.getItem("lpe-nokid") === "1" ? kidNo : kidYes).checked = true;
    (localStorage.getItem("lpe-nopet") === "1" ? petNo : petYes).checked = true;
    var kidBox = el("div", {class:"two"}, [field("Name", kidName), field("Birthday", kidDob)]);
    var petBox = el("div", null, [field("Name", petName)]);
    function sync(){ kidBox.hidden = !kidYes.checked; petBox.hidden = !petYes.checked; }
    [kidYes, kidNo, petYes, petNo].forEach(function(r){ r.onchange = sync; }); sync();
    var go = el("button", {type:"button", class:"btn primary"}, ["Start my planner"]);
    var skip = el("button", {type:"button", class:"btn"}, ["Skip for now"]);
    var card = el("div", {class:"card"}, [
      el("div", {class:"muted small"}, ["Welcome"]),
      el("h1", null, ["Life Planner"]),
      el("div", null, ["Meds, health, calendar, tasks, money, car and cooking in one calm place. Everything you add stays on this phone."]),
      el("div", {class:"q"}, ["What should we call you?"]), field("Your name", name),
      el("div", {class:"q"}, ["Do you have a little one?"]),
      el("label", {class:"opt"}, [kidYes, "Yes"]), el("label", {class:"opt"}, [kidNo, "No, hide the kids page"]), kidBox,
      el("div", {class:"q"}, ["Do you have a pet?"]),
      el("label", {class:"opt"}, [petYes, "Yes"]), el("label", {class:"opt"}, [petNo, "No, hide the pet page"]), petBox,
      el("div", {class:"muted small", style:"margin-top:12px"}, ["You can add your medicines, bills and car from their pages. Change these answers any time in Settings."]),
      el("div", {class:"row", style:"margin-top:14px;gap:8px;display:flex;flex-wrap:wrap"}, [go, skip])
    ]);
    var wrap = el("div", {id:"lpe-welcome", role:"dialog", "aria-modal":"true", "aria-label":"Set up Life Planner"}, [card]);
    function done(){ localStorage.setItem("lpe-setup", "1"); wrap.remove(); flags(); location.replace(location.pathname + "#today"); location.reload(); }
    skip.onclick = done;
    go.onclick = async function(){
      localStorage.setItem("lp-myname", name.value.trim());
      localStorage.setItem("lpe-nokid", kidNo.checked ? "1" : "0");
      localStorage.setItem("lpe-nopet", petNo.checked ? "1" : "0");
      try {
        if (kidYes.checked) await put("profile", Object.assign({}, items.get("profile") || {}, {kind:"profile", childName:kidName.value.trim(), childDob:kidDob.value}));
        if (petYes.checked) await put("pet", Object.assign({}, items.get("pet") || {}, {kind:"pet", name:petName.value.trim()}));
      } catch(e){}
      done();
    };
    document.body.append(wrap);
  }
  window.lpeWelcome = show;
  function start(){
    var want = /[?&]welcome=1/.test(location.search) || localStorage.getItem("lpe-setup") !== "1";
    if (!want) return;
    if (typeof items === "undefined" || !document.querySelector("section.view")) return setTimeout(start, 200);
    show();
  }
  addEventListener("load", function(){ setTimeout(start, 300); });
  // labels built before the names were loaded: swap in the real names
  var nameQueued = false;
  function fixNames(){ nameQueued = false; var kid = KIDN(), pet = PETN(); if (kid === "Little one" && pet === "My pet") return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n, todo = [];
    while ((n = w.nextNode())){ var v = n.nodeValue.trim(); if ((v === "Little one" && kid !== v) || (v === "My pet" && pet !== v)) todo.push(n); }
    todo.forEach(function(x){ x.nodeValue = x.nodeValue.trim() === "Little one" ? kid : pet; }); }
  new MutationObserver(function(){ if (!nameQueued){ nameQueued = true; requestAnimationFrame(fixNames); } }).observe(document.documentElement, {childList:true, subtree:true, characterData:false});
  // "Your details" button in Settings
  new MutationObserver(function(){
    var v = document.querySelector("section.view");
    if (!v || location.hash.indexOf("settings") < 0 || v.querySelector(".lpe-details")) return;
    var b = el("button", {type:"button", class:"btn"}, ["Change"]); b.onclick = show;
    v.prepend(el("div", {class:"card lpe-details"}, [el("h2", null, ["Your details"]), el("div", {class:"muted small"}, ["Your name, little one and pet."]), b]));
  }).observe(document.documentElement, {childList:true, subtree:true});
})();
</script>
'''
# the preview has its own service worker (own cache), not El's
sub(r'navigator\.serviceWorker\.register\("sw\.js"\)', 'navigator.serviceWorker.register("sw.js")', 1)
rep('</body>\n</html>', welcome + '</body>\n</html>', 1)

# notes in the code that mention El
sub(r"El's own ", '', 0)
sub(r"El's ", 'the ', 0)
sub(r'\bEl\b(?![-\w])', 'the user', 0)

# ---------- checks: nothing personal left ----------
for bad in ['Lienke', 'lienke', 'Zubi', 'zubi', 'Epitec', 'epitec', 'Vetmedin', 'prinses', "El's", ', El', 'icons/story', 'RwLVu3yFqxpf5UdouHkDc2']:
    assert bad not in s, bad

os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(s)

# version file so the 'Update now' check works here too
shutil.copy(os.path.join(ROOT, 'version.txt'), os.path.join(OUT, 'version.txt'))
shutil.copy(os.path.join(ROOT, 'news.json'), os.path.join(OUT, 'news.json'))

# service worker: own cache, own share-inbox names, never deletes another planner's cache
sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
sw = re.sub(r'const CACHE = "life-planner-v(\d+)";', r'const CACHE = "lpe-v\1";', sw)
sw = sw.replace('ks.filter(k => k !== CACHE)', 'ks.filter(k => k.startsWith("lpe-") && k !== CACHE)')
sw = sw.replace('"lp-inbox"', '"lpe-inbox"').replace('"lp-files"', '"lpe-files"')
assert 'lpe-v' in sw and 'startsWith("lpe-")' in sw
open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf-8').write(sw)

man = json.load(open(os.path.join(ROOT, 'manifest.webmanifest')))
man['name'] = 'Life Planner'
man['description'] = 'Meds, health, calendar, tasks, kids, pets, money, car and cooking in one calm place.'
man.pop('shortcuts', None)
json.dump(man, open(os.path.join(OUT, 'manifest.webmanifest'), 'w'), indent=2)

# pictures: flower icon, woodland backgrounds and animal art (El's video stills are left out)
icons = os.path.join(OUT, 'icons')
for sub_dir in ['art', 'bg', 'critters', 'fun']:
    d = os.path.join(icons, sub_dir); os.makedirs(d, exist_ok=True)
    for f in os.listdir(os.path.join(ROOT, 'icons', sub_dir)):
        shutil.copy(os.path.join(ROOT, 'icons', sub_dir, f), os.path.join(d, f.replace('zubi', 'mypet')))
for f in ['flower-192.png', 'flower-512.png', 'icon-192.png', 'icon-512.png']:
    shutil.copy(os.path.join(ROOT, 'icons', f), os.path.join(icons, f))
print('built for-everyone', len(s))

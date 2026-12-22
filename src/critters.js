/* ===== Hidden creatures (22 Dec) =====
   Now and then a woodland animal peeks out from behind a card. Tap it and it joins the
   Creature book (#critters). Everything moves slowly and nothing flashes. The animals are
   cut from the app's own header pictures: icons/critters/<key>.webp (peeking) and
   <key>-pic.jpg (in the book). Finds are saved as kind "critter", id critter-<key>. */
ICON.critters = '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5V20"/>';
// when: "" any time, "day" early risers (5:00 to 11:00), "night" after dark (17:00 to 5:00)
const CRITTERS = [
  {k:"fox", name:"Rusty", what:"fox", when:"", say:"Foxes can hear a mouse rustling under the snow."},
  {k:"bunny", name:"Clover", what:"bunny", when:"", say:"When rabbits are happy they leap and twist in the air. It's called a binky."},
  {k:"hedgehog", name:"Bramble", what:"hedgehog", when:"night", say:"A hedgehog wears thousands of spines, and still has a soft, furry tummy."},
  {k:"fawn", name:"Fern", what:"fawn", when:"day", say:"A fawn's white spots help it hide in dappled light. They fade as it grows up."},
  {k:"owl", name:"Juniper", what:"owl", when:"night", say:"The famous \"twit-twoo\" is often two tawny owls calling to each other."},
  {k:"squirrel", name:"Hazel", what:"squirrel", when:"", say:"A red squirrel's ear tufts grow longest in winter."},
  {k:"robin", name:"Posy", what:"robin", when:"day", say:"Robins sing nearly all year round, even in winter."},
  {k:"hare", name:"Thistle", what:"hare", when:"day", say:"Hares rest in a little dip in the grass, called a form."},
  {k:"ermine", name:"Snowdrop", what:"ermine", when:"", say:"This white coat is for winter. In summer it turns brown."},
  {k:"chipmunk", name:"Acorn", what:"chipmunk", when:"", say:"Chipmunks carry their food home in stretchy cheek pouches."},
  {k:"badger", name:"Moss", what:"badger", when:"night", say:"Badgers keep a tidy home and bring in fresh, dry bedding."},
  {k:"raccoon", name:"Pip", what:"raccoon", when:"night", say:"Raccoons learn about the world with their very clever front paws."},
  {k:"marten", name:"Maple", what:"pine marten", when:"night", say:"Every pine marten has its own pattern on its creamy bib."}
];
const CR_HINT = {"":"Could pop up any time", day:"An early riser", night:"Comes out after dark"};
const CR_STAY = 15000, CR_GAP = 10 * 60000;   // how long one stays, and the shortest wait between two
const crOn = () => lsGet("lp-critters", "1") === "1";
const crGet = c => items.get("critter-" + c.k);
const crFound = () => CRITTERS.filter(crGet);
const crState = () => { try { return JSON.parse(lsGet("lp-critter-seen", "null")) || {}; } catch(e){ return {}; } };
const crStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const crPic = (c, ext) => "icons/critters/" + c.k + (ext || ".webp");
let crNow = null, crTimer = null;

function crPick(){
  const hr = new Date().getHours(), last = crState().last, awake = c => !c.when || (c.when === "day" ? hr >= 5 && hr < 11 : hr >= 17 || hr < 5);
  const bag = CRITTERS.filter(c => awake(c) && c.k !== last).flatMap(c => crGet(c) ? [c] : [c, c, c, c]);   // new faces come more often
  return bag[Math.floor(Math.random() * bag.length)];
}
// Never while something needs El's attention, and never on the medical pages
function crQuiet(){
  const a = document.activeElement, v = current();
  return !crOn() || !loaded || document.hidden || crNow || ARRMODE || ["critters","medical","seizures","emergency","passwords","inbox"].includes(v)
    || document.querySelector("dialog[open],.ep-voice,.toast,.focus-live,[data-wonder]") || (a && a.matches("input,textarea,select"));
}
/* A free spot: behind the top edge of a card, where the animal covers no buttons and, if possible, no words.
   Otherwise behind the bottom bar (phone) or the bottom of the window (computer). */
function crSpot(w, ht){
  const H = innerHeight, W = document.documentElement.clientWidth, nav = $("nav.tabs").getBoundingClientRect(), low = nav.top > H / 2 ? nav.top : H, spots = [], words = [];
  const walk = document.createTreeWalker($("section.view"), NodeFilter.SHOW_TEXT), rg = document.createRange();
  while (walk.nextNode()) if (walk.currentNode.data.trim()){ rg.selectNodeContents(walk.currentNode); for (const q of rg.getClientRects()) if (q.bottom > 0 && q.top < H) words.push(q); }
  const onWords = (x, y) => words.some(q => q.left < x + w && q.right > x && q.top < y && q.bottom > y - ht * .85);
  const busy = (x, y) => { for (let i = 0; i <= 4; i++) for (let j = 0; j <= 3; j++){ const el = document.elementFromPoint(x + w * i / 4, y - ht * (j + .1) / 3.2); if (!el || el.closest("a,button,input,select,label,[role=button],nav,.fab,.toast")) return true; } return false; };
  document.querySelectorAll("section.view .card").forEach(card => {
    if (card.parentElement.closest(".card")) return;
    const r = card.getBoundingClientRect(); if (r.width < w + 60 || r.top < ht + 90 || r.top > low - 70) return;
    for (const f of [.1, .36, .62, .88]){ const x = r.left + 18 + (r.width - 36 - w) * f; if (!busy(x, r.top)) spots.push({x, y:r.top, card, words:onWords(x, r.top)}); }
  });
  for (const f of [.14, .3, .46, .62, .78]){ const x = (W - w) * f; if (!busy(x, low - 2)) spots.push({x, y:low, card:null, words:onWords(x, low)}); }
  const clear = spots.filter(s => !s.words), from = clear.length ? clear : spots;   // cover words only when there is no other place
  return from.length ? from[Math.floor(Math.random() * from.length)] : null;
}
async function crShow(c){
  const img = h("img",{src:crPic(c), alt:"", draggable:"false"});
  try { await img.decode(); } catch(e){ return false; }   // not on this device yet (offline)
  if (crQuiet()) return false;
  const base = innerWidth >= 820 ? 132 : 104, ratio = img.naturalWidth / img.naturalHeight, w = Math.round(Math.min(base * 1.25, base * Math.sqrt(ratio))), ht = Math.round(w / ratio);
  const s = crSpot(w, ht); if (!s) return false;
  const win = h("div",{class:"critter-win" + (s.card ? "" : " fixed") + (crStill() ? " still" : ""), style:"width:" + w + "px;height:" + ht + "px;left:" + Math.round(s.x + (s.card ? scrollX : 0)) + "px;top:" + Math.round(s.y - ht + (s.card ? scrollY : 0)) + "px"},
    h("button",{type:"button",class:"critter","aria-label":"A " + c.what + " is peeking out. Tap to say hello.",onclick:()=>crCatch(c)}, img));
  document.body.append(win);
  const me = crNow = {c, win, card:s.card, y:s.card ? s.card.getBoundingClientRect().top + scrollY : 0, at:Date.now()};
  win.offsetWidth; win.classList.add("up");
  lsSet("lp-critter-seen", JSON.stringify({at:Date.now(), day:todayStr(), last:c.k}));
  me.watch = setInterval(() => {   // slip away if the page changes underneath, or when it is time
    if (Date.now() - me.at > CR_STAY || (me.card && (!me.card.isConnected || Math.abs(me.card.getBoundingClientRect().top + scrollY - me.y) > 3))) crHide();
  }, 250);
  return true;
}
function crHide(){
  const me = crNow; if (!me || me.gone) return; me.gone = true; clearInterval(me.watch);
  const lost = me.card && !me.card.isConnected; me.win.classList.add(lost ? "fade" : "down"); me.win.classList.remove("up");
  setTimeout(() => { me.win.remove(); if (crNow === me) crNow = null; }, lost ? 700 : 2100);
  if (lost && !me.hit && !document.hidden && Date.now() - me.at < 8000) crTry(true);   // the page redrew before El could see, so come back soon
}
async function crCatch(c){
  const me = crNow; if (!me || me.gone || me.hit) return; me.hit = true; buzz(12);
  const old = crGet(c), now = Date.now();
  const ok = await put("critter-" + c.k, {kind:"critter", first:old ? old.first : now, last:now, n:(old ? old.n || 1 : 0) + 1});
  if (!ok){ me.hit = false; return; }
  crHide();
  if (old) toast(c.name + " the " + c.what + " came to say hello again.");
  else setTimeout(() => { if (!$("#dlg").open) crOpen(c, true); }, 500);
}
function crTry(sure){
  clearTimeout(crTimer);
  const s = crState(), first = s.day !== todayStr(), wait = CR_GAP - (Date.now() - (s.at || 0));
  // one for certain each day, then sometimes
  const go = async () => {
    if (!crOn()) return;
    if (crQuiet()){ crTimer = setTimeout(go, 15000); return; }
    const c = crPick(); if (!c || !await crShow(c)){ crTimer = setTimeout(go, 20000); return; }
    crLater();
  };
  if (first || sure) crTimer = setTimeout(go, 6000 + Math.random() * 6000);
  else if (Math.random() < .5) crTimer = setTimeout(go, Math.max(wait, 9000 + Math.random() * 15000));
  else crLater();
}
const crLater = () => { clearTimeout(crTimer); crTimer = setTimeout(() => crTry(), CR_GAP + Math.random() * CR_GAP); };
document.addEventListener("visibilitychange", () => { if (document.hidden){ clearTimeout(crTimer); crHide(); } else crTry(); });
addEventListener("hashchange", crHide);
crTry();

/* ---------- The little book ---------- */
// closing a dialog steps back in the history first, so wait for that before opening the page
function crToBook(tries){
  setTimeout(() => { if (history.state && history.state.dlg && (tries || 0) < 20) crToBook((tries || 0) + 1); else location.hash = "critters"; }, 60);
}
function crOpen(c, isNew){
  const f = $("#dlg-form"), x = crGet(c), n = crFound().length, close = () => $("#dlg").close(), full = isNew && n === CRITTERS.length;
  f.replaceChildren(...[h("div",{class:"critter-big"}, h("img",{src:crPic(c, "-pic.jpg"), alt:c.name + " the " + c.what, width:"400", height:"400"})),
    h("h2",{style:"text-align:center"}, isNew ? "You found " + c.name + "!" : c.name + " the " + c.what),
    h("div",{class:"critter-say"}, c.say),
    h("div",{class:"small muted",style:"text-align:center"}, isNew ? (full ? "That's everyone! Your book is full, and they'll all keep visiting." : n + " of " + CRITTERS.length + " in your creature book")
      : "Found on " + niceY(ymd(new Date(x.first))) + (x.n > 1 ? " · " + x.n + " visits" : "")),
    h("div",{class:"row",style:"justify-content:center;gap:8px"}, isNew ? h("button",{type:"button",class:"btn",onclick:()=>{ close(); crToBook(); }},"Open my book") : null, h("button",{type:"button",class:"btn primary",onclick:close}, isNew ? "Lovely" : "Close"))].filter(Boolean));
  f.onsubmit = e => e.preventDefault(); $("#dlg").showModal();
}
function crSwitch(){
  return h("label",{class:"item",style:"border:0;padding:0"},
    h("input",{type:"checkbox",class:"check",checked:crOn(),onchange:e=>{ lsSet("lp-critters", e.target.checked ? "1" : "0"); if (e.target.checked) crTry(true); else { clearTimeout(crTimer); crHide(); } }}),
    h("div",{class:"grow"}, h("div",{class:"t"},"Let creatures visit"), h("div",{class:"small muted"},"They peek out slowly now and then. Never on Medical.")));
}
function viewCritters(){
  const n = crFound().length;
  return [
    h("div",{class:"card c-critters"}, h("h2",null, n === CRITTERS.length ? "Everyone is here" : n ? n + " of " + CRITTERS.length + " found" : "Who lives in your forest?"),
      h("div",{class:"muted"}, n === CRITTERS.length ? "Your book is full. They'll still come and say hello." : "Watch for someone peeking out while you use the app. Tap them before they slip away."),
      h("div",{class:"critter-grid"}, CRITTERS.map(c => crGet(c)
        ? h("button",{type:"button",class:"critter-tile",onclick:()=>crOpen(c)}, h("span",{class:"critter-face"}, h("img",{src:crPic(c, "-pic.jpg"), alt:"", loading:"lazy", decoding:"async"})), h("b",null, c.name), h("span",{class:"small muted"}, c.what))
        : h("div",{class:"critter-tile"}, h("span",{class:"critter-face hid"}, h("img",{src:crPic(c), alt:"", loading:"lazy", decoding:"async"})), h("b",{"aria-label":"Not found yet"},"?"), h("span",{class:"small muted"}, CR_HINT[c.when]))))),
    h("div",{class:"card c-critters"}, crSwitch())
  ];
}
VIEWS.critters = viewCritters; TITLES.critters = "Creature book"; SEC.critters = "critters"; UNDER_MORE.push("critters");
MORE.push({v:"critters", name:"Creature book", sub:"Woodland friends you've found"});
if (!GO_DEFAULT.includes("critters")) GO_DEFAULT.push("critters");
if (!GO_POOL.includes("critters")) GO_POOL.push("critters");
try {   // devices with their own saved bubbles get this one once
  if (lsGet("lp-go-critters", "0") !== "1"){
    const saved = JSON.parse(lsGet("lp-go", "null"));
    if (Array.isArray(saved) && !saved.includes("critters")) lsSet("lp-go", JSON.stringify(saved.concat("critters")));
    lsSet("lp-go-critters", "1");
  }
} catch(e){}
{
  const _viewSettingsCr = viewSettings;
  viewSettings = function(){
    const out = _viewSettingsCr(); if (Array.isArray(out)) out.push(h("div",{class:"card"}, h("h2",null,"Hidden creatures"), crSwitch()));
    return out;
  };
  VIEWS.settings = viewSettings;
  SET_GROUPS[0][1].push("Hidden creatures");
}

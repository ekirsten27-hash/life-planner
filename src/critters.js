/* ===== Hidden creatures (22 Dec) =====
   Now and then a small woodland animal pops up behind a tile and hops into it. Tap it and it joins the
   Creature book (#critters). Everything moves slowly and nothing flashes. The animals are
   cut from the app's own header pictures: icons/critters/<key>-small.webp (visiting), <key>.webp (shadow in the book) and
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
const CR_FLAT = ["bunny","squirrel","marten","raccoon","fawn"];   // drawn without feet, so these rise inside the tile and never hop
const crOn = () => lsGet("lp-critters", "1") === "1";
const crGet = c => items.get("critter-" + c.k);
const crFound = () => CRITTERS.filter(crGet);
const crStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const crPic = (c, ext) => "icons/critters/" + c.k + (ext || ".webp");
let crNow = null, crTimer = null, crLast = "";

function crPick(){
  const hr = new Date().getHours(), awake = c => !c.when || (c.when === "day" ? hr >= 5 && hr < 11 : hr >= 17 || hr < 5);
  const bag = CRITTERS.filter(c => awake(c) && c.k !== crLast).flatMap(c => crGet(c) ? [c] : [c, c, c, c]);   // new faces come more often
  return bag[Math.floor(Math.random() * bag.length)];
}
// Never while something needs El's attention, and never on the medical pages
function crQuiet(){
  const a = document.activeElement, v = current();
  return !crOn() || !loaded || document.hidden || crNow || ARRMODE || ["critters","medical","seizures","emergency","passwords","inbox"].includes(v)
    || document.querySelector("html.hold-moving,dialog[open],.ep-voice,.toast,.focus-live,[data-wonder]") || (a && a.matches("input,textarea,select"));
}
/* One visit: a small animal pops up behind a tile, hops down into it, sits a while and sinks away.
   It only lands where it covers no words, icons or buttons. Taps and drags go through to the tile,
   except a tap right on the animal. */
const crBox = el => { const r = el.getBoundingClientRect(); return {l:r.left, r:r.right, t:r.top, b:r.bottom}; };
const crHits = (list, l, t, w, ht) => list.some(q => q.l < l + w && q.r > l && q.t < t + ht && q.b > t);
function crSpot(w, ht){
  const view = $("section.view"), H = innerHeight, nav = crBox($("nav.tabs")), low = nav.t > H / 2 ? nav.t : H, high = nav.t > H / 2 ? 0 : nav.b, words = [];
  if (!view) return null;
  const walk = document.createTreeWalker(view, NodeFilter.SHOW_TEXT), rg = document.createRange();
  while (walk.nextNode()) if (walk.currentNode.data.trim()){ rg.selectNodeContents(walk.currentNode); for (const q of rg.getClientRects()) if (q.bottom > 0 && q.top < H) words.push({l:q.left - 2, r:q.right + 2, t:q.top + 3, b:q.bottom - 3}); }
  const solid = [...view.querySelectorAll(".ico,button,input,select,textarea,img,canvas,video"), ...document.querySelectorAll(".fab,.saved-chip.on")].map(crBox).filter(q => q.r > q.l && q.b > 0 && q.t < H), block = words.concat(solid), spots = [];
  const tiles = [...view.querySelectorAll(".go-row > a.go")], cards = [...view.querySelectorAll(".card")].filter(c => !c.parentElement.closest(".card"));
  for (const host of tiles.concat(cards)){
    const r = crBox(host), wide = r.r - r.l; if (wide < w * 2 + 12 || r.b - r.t < ht + 8 || r.t < high + ht + 6 || r.b > low - 4) continue;
    for (const side of [0, 1]){
      const x = side ? r.r - w - 4 : r.l + 4; if (crHits(block, x, r.b - ht, w, ht)) continue;
      const step = Math.min(wide - w - 8, w * 1.5) * (side ? -1 : 1), up = x + step;
      spots.push({host, x, up, top:r.t, bottom:r.b - 1, tile:tiles.includes(host), clear:!crHits(block, up, r.t - ht, w, ht) && !crHits(solid, Math.min(x, up), r.t - 12, Math.abs(step) + w, 14)});
    }
  }
  // the Home tiles first, and a place where even the peek covers nothing if there is one
  const own = spots.filter(s => s.tile), pool = own.length ? own : spots, clear = pool.filter(s => s.clear), from = clear.length ? clear : pool;
  return from.length ? from[Math.floor(Math.random() * from.length)] : null;
}
async function crShow(c){
  const img = h("img",{src:crPic(c, "-small.webp"), alt:"", draggable:"false"});
  try { await img.decode(); } catch(e){ return false; }   // not on this device yet (offline)
  if (crQuiet()) return false;
  const size = innerWidth >= 820 ? 46 : 37, ratio = img.naturalWidth / img.naturalHeight, fit = k => [Math.round(size * k * Math.sqrt(ratio)), Math.round(size * k / Math.sqrt(ratio))];
  // a little smaller when the free corners are tight
  let w, ht, s = null; for (const k of [1, .88, .78]){ [w, ht] = fit(k); if (s = crSpot(w, ht)) break; }
  if (!s) return false;
  const deep = Math.round(s.bottom - s.top), still = crStill(), put2 = (x, y) => h("div",{class:"lil-box",style:"left:" + Math.round(x - s.up) + "px;top:" + (y - ht - 4) + "px;width:" + w + "px;height:" + (ht + 4) + "px"});
  const behind = put2(s.up, 0), inside = put2(s.x, deep), win = h("div",{class:"critter-win lil","aria-hidden":"true",style:"left:" + Math.round(s.up + scrollX) + "px;top:" + Math.round(s.top + scrollY) + "px"}, behind, inside);
  img.style.width = w + "px"; img.style.height = ht + "px";
  const me = crNow = {c, win, img, card:s.host, y:s.top + scrollY, at:Date.now()}; crLast = c.k;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const move = (frames, ms, ease) => { const a = img.animate(frames, {duration:ms, easing:ease || "cubic-bezier(.4,0,.3,1)", fill:"forwards"}); return a.finished.catch(() => {}); };
  const y = n => ({transform:"translateY(" + n + "%)"}), DOWN = 112;
  me.sink = () => me.landed && !still ? move([y(0), y(DOWN)], 1800) : win.animate([{opacity:1}, {opacity:0}], {duration:700, fill:"forwards"}).finished.catch(() => {});
  (still ? inside : behind).append(img); if (!still) img.style.transform = "translateY(" + DOWN + "%)";
  document.body.append(win);
  me.watch = setInterval(() => {   // slip away if the page changes underneath or a tile is being moved
    if (ARRMODE || document.documentElement.classList.contains("hold-moving") || !s.host.isConnected || Math.abs(s.host.getBoundingClientRect().top + scrollY - me.y) > 3) crHide(true);
  }, 200);
  (async () => {
    const off = () => me.gone;
    if (still) await win.animate([{opacity:0}, {opacity:1}], {duration:1400}).finished.catch(() => {});
    else {
      await move([y(DOWN), y(38)], 1700); await wait(1300); if (off()) return;   // two eyes first
      if (CR_FLAT.includes(c.k)){
        await move([y(38), y(DOWN)], 1100); if (off()) return;
        inside.append(img); await wait(350); await move([y(DOWN), y(0)], 1700);
      } else {
        await move([y(38), y(0)], 1000); await wait(600); if (off()) return;
        behind.style.overflow = "visible";
        const dx = Math.round(s.x) - Math.round(s.up), frames = Array.from({length:21}, (_, i) => { const q = i / 20, lift = 13; return {transform:"translate(" + (dx * q).toFixed(1) + "px," + (deep * q * q - lift * 4 * q * (1 - q)).toFixed(1) + "px)"}; });
        await move(frames, 1300, "cubic-bezier(.45,.05,.55,.95)"); if (off()) return;
        inside.append(img); img.getAnimations().forEach(a => a.cancel()); img.style.transform = "";
      }
    }
    if (off()) return; me.landed = true; await wait(12000); if (!off()) crHide();
  })();
  return true;
}
async function crHide(lost){
  const me = crNow; if (!me || me.gone) return; me.gone = true; clearInterval(me.watch);
  if (lost === true) me.landed = false;
  await me.sink(); me.win.remove(); if (crNow === me) crNow = null;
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
addEventListener("click", e => {
  const me = crNow; if (!me || me.gone || ARRMODE || !e.isTrusted || !e.clientX) return;
  const r = crBox(me.img), box = crBox(me.img.parentElement), pad = 5, clip = me.img.parentElement.style.overflow !== "visible", b = clip ? Math.min(r.b, box.b) : r.b;
  if (r.t >= b || e.clientX < r.l - pad || e.clientX > r.r + pad || e.clientY < r.t - pad || e.clientY > b + 1) return;
  e.preventDefault(); e.stopImmediatePropagation(); crCatch(me.c);
}, true);
// Home has company more often than the other pages
function crNext(soon, again){
  clearTimeout(crTimer);
  const home = current() === "today", ms = again ? 2500 : soon ? 4000 + Math.random() * 3000 : home ? 22000 + Math.random() * 20000 : 45000 + Math.random() * 45000;
  crTimer = setTimeout(async () => {
    if (!crOn()) return;
    const c = crQuiet() ? null : crPick(), ok = c && await crShow(c);
    if (ok) crNext(); else if (!document.hidden) crNext(true, true);
  }, ms);
}
document.addEventListener("visibilitychange", () => { if (document.hidden){ clearTimeout(crTimer); crHide(true); } else crNext(true); });
addEventListener("hashchange", () => { crHide(true); crNext(current() === "today"); });
crNext(true);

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
    h("input",{type:"checkbox",class:"check",checked:crOn(),onchange:e=>{ lsSet("lp-critters", e.target.checked ? "1" : "0"); if (e.target.checked) crNext(true); else { clearTimeout(crTimer); crHide(); } }}),
    h("div",{class:"grow"}, h("div",{class:"t"},"Let creatures visit"), h("div",{class:"small muted"},"Small animals pop up and hop into your tiles. Never on Medical.")));
}
function viewCritters(){
  const n = crFound().length;
  return [
    h("div",{class:"card c-critters"}, h("h2",null, n === CRITTERS.length ? "Everyone is here" : n ? n + " of " + CRITTERS.length + " found" : "Who lives in your forest?"),
      h("div",{class:"muted"}, n === CRITTERS.length ? "Your book is full. They'll still come and say hello." : "Watch for someone small popping up behind a tile. Tap them before they slip away."),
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

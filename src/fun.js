/* ===== Cooking pot, forest road and owl post (22 Dec): ideas 115 to 117 =====
   Same rules as wonder.js: slow, soft, never flashing, and all of it obeys "Stop all movement". */

/* ---------- 115: ingredients drop into a bubbling pot as you tick them off in cook mode ---------- */
const FOOD = "apple banana beans bread broccoli butter carrot cheese chicken chocolate corn egg fish flour garlic greens herbs honey lemon meat milk mince mushroom oil onion pasta peas pepper potato pouch rice sausage spice sugar tin tomato water".split(" ");
// Checked in this order. What has been matched is taken out, so "chicken spice" is not also a chicken.
const FOOD_WORDS = [
  ["pouch", /custard powder|baking powder|bicarb\w*|cornflour|(soup|sauce|gravy) powder|gelatine|yeast/],
  ["honey", /honey( or sweet chilli sauce)?|syrup|jam\b|chutney/],
  ["tin", /\btins?\b[^,(]*|\btinned [a-z ]+|tomato (paste|puree|sauce|pasta sauce)|pasta sauce|(barbecue|bbq) sauce|baked beans|chickpeas?|coconut milk|pesto|hummus/],
  ["spice", /[a-z-]+( or [a-z-]+)? spice|(curry|chilli|mustard) powder|curry|paprika|cumin|cinnamon|nutmeg|turmeric|masala|stock cubes?( \([^)]*\))?|bouillon|vanilla|salt\b(?! soy)|black pepper|(?<=salt.{0,14})pepper|^pepper$|seasoning/],
  ["milk", /buttermilk|cream of|milk|yogh?urt|(sour |fresh |plain )?cream\b(?! cheese)|mayonnaise|mayo\b/],
  ["cheese", /cheese|cheddar|parmesan|mozzarella|feta|ricotta/],
  ["sugar", /sugar/],
  ["beans", /green beans|beans\b|lentils?/],
  ["butter", /peanut butter|\bbutter\b|margarine/],
  ["potato", /potato(es)?|butternut|pumpkin|\bmash\b|chips\b/],
  ["bread", /bread\w*|toast|burger rolls?|rolls?\b|tortillas?|wraps?|pita|roti|naan|taco shells?|pizza bases?|crackers|rice cakes?|pastry/],
  ["fish", /fish|hake|tuna|salmon|trout|pilchards?|prawns?/],
  ["mince", /mince/],
  ["sausage", /sausages?|boerewors|vienn?as?|chorizo/],
  ["chicken", /chicken|turkey|drumsticks?/],
  ["meat", /beef|steaks?|lamb|pork|bacon|\bham\b|ribs?\b|chops?\b|mutton|knuckles?|\bmeat\b/],
  ["egg", /\beggs?\b(?! noodle)/],
  ["pasta", /pasta|spaghetti|penne|fusilli|macaroni|fettuccine|linguine|tagliatelle|farfalle|lasagne|tortellini|noodles?/],
  ["rice", /rice\b|risotto|couscous/],
  ["flour", /flour|oats|maize meal|maltabella|weet-?bix|cornflakes|semolina/],
  ["chocolate", /chocolate|cocoa/],
  ["mushroom", /mushrooms?/],
  ["onion", /onions?|leeks?/],
  ["garlic", /garlic|ginger/],
  ["carrot", /carrots?/],
  ["broccoli", /broccoli|cauliflower/],
  ["corn", /sweetcorn|corn\b/],
  ["peas", /\bpeas\b/],
  ["pepper", /\bpeppers?\b|chilli/],
  ["tomato", /tomato(es)?/],
  ["herbs", /oregano|rosemary|parsley|basil|thyme|coriander|herbs?/],
  ["greens", /spinach|lettuce|salad|cucumber|courgettes?|cabbage|kale|avocado|celery|\bveg\b/],
  ["lemon", /lemon|lime\b|orange/],
  ["banana", /bananas?/],
  ["apple", /apples?|pears?|fruit|berries|berry|\w+berries|mango|pawpaw|peach|grapes|raisins/],
  ["oil", /\boil\b|vinegar|soy sauce/],
  ["water", /\bwater\b/]
];
function foodOf(text){
  let s = String(text).toLowerCase().replace(/\((or |from |optional|about |to |fresh |bread aisle)[^)]*\)/g, " ").replace(/ in water\b.*/, " ")
    .replace(/(beef|chicken|pork|lamb)( or chicken)? (mince|sausage|stock)/, "$3").replace(/\S*( \S+)? (soup|sauce) powder/, " soup powder").replace(/butter chicken spice/, "curry")
    .replace(/(salt|oil)(,? and some|,| and)? pepper\b/, "$1").replace(/low-salt|pineapple/, "") + " ";
  s = s.trim(); const hit = [];
  for (const [k, re] of FOOD_WORDS){ const m = s.match(re); if (!m) continue; if (!hit.some(x => x.k === k)) hit.push({k, at:m.index}); s = s.slice(0, m.index) + "~".repeat(m[0].length) + s.slice(m.index + m[0].length); }
  const out = hit.sort((a, b) => a.at - b.at).map(x => x.k).slice(0, 2);
  return out.length ? out : ["pouch"];
}
const potFood = k => { const n = FOOD.indexOf(k); return h("i",{class:"food-pic3",style:"--c:" + n % 8 + ";--r:" + Math.floor(n / 8)}); };
// Places in the soup, as % of the pot picture: x, and the height of the waterline there
const POT_SPOTS = [[50,31],[38,29],[62,29],[44,35.5],[57,35.5],[32,31.5],[68,31.5],[50,25.5],[40,24.5],[60,24.5]];
function cookPot(ing, got){
  if (!wonderOn("pot") || !ing.length) return null;
  const pot = h("div",{class:"pot","aria-hidden":"true"}, h("i",{class:"pot-fire"}), h("img",{src:"icons/fun/pot.webp",alt:""}), h("img",{class:"pot-lip",src:"icons/fun/pot.webp",alt:""}),
    [[38,30,0],[60,33,1.5],[52,24,3]].map(([x, y, d]) => h("i",{class:"pot-bub",style:`left:${x}%;top:${y}%;animation-delay:${d}s`})),
    [[24,0],[42,4]].map(([x, d]) => h("i",{class:"pot-steam",style:`left:${x}%;animation-delay:${d}s`})));
  const say = h("div",{class:"pot-say","aria-live":"polite"}), spots = POT_SPOTS.map(() => null); let n = 0;
  const leave = i => { const s = spots[i]; if (!s) return; spots[i] = null; s.el.classList.add("out"); setTimeout(() => s.el.remove(), isStill() ? 0 : 520); };
  const add = (x, drop) => foodOf(x).forEach((k, j) => {
    let i = spots.indexOf(null);
    if (i < 0){ i = spots.reduce((a, s, q) => s.n < spots[a].n ? q : a, 0); leave(i); }   // a full pot: the oldest one sinks
    const [px, py] = POT_SPOTS[i], turn = (n * 47) % 50 - 25;
    const el = h("span",{class:"pot-item" + (drop ? " drop" : ""),style:`left:${px}%;top:${py}%;--s:24%;--a:${turn}deg;--d:${(n % 5) * .9}s;z-index:${Math.round(py)}`}, potFood(k));
    spots[i] = {x, el, n:n++}; pot.append(el);
    if (drop){ if (j) el.firstChild.style.animationDelay = ".35s,1.65s";
      const ring = h("i",{class:"pot-ring",style:`left:${px}%;top:${py}%`}); pot.append(ring); setTimeout(() => ring.remove(), 3200); }
  });
  const tell = () => { say.textContent = got.size >= new Set(ing).size ? "Everything's in. Time to cook!" : got.size ? "" : "Tick things off and they drop into the pot."; };
  ing.forEach(x => { if (got.has(x)) add(x, false); }); tell();
  return {pot, say, show(on){ pot.hidden = say.hidden = !on; },
    set(x, on){ if (on) add(x, !isStill()); else spots.forEach((s, i) => { if (s && s.x === x) leave(i); }); tell(); }};
}

/* ---------- 116: a little car drives through the forest towards its next service ---------- */
const ROAD_A = [16.12, 77.8], ROAD_B = [84.99, 91.4], ROAD_FRAMES = 100;   // how many wheel pictures fit in the whole road
const ROAD_COLOURS = [["white",/white|wit\b|cream|ivory|pearl/],["silver",/silver|gr[ea]y|grys|silwer|charcoal/],["black",/black|swart/],["red",/red\b|rooi|maroon|burgundy/],["blue",/blue|blou|navy|turquoise|teal/],["yellow",/yellow|geel|gold|beige/],["orange",/orange|oranje|bronze|copper|brown|bruin/],["green",/green|groen|olive/]];
const roadColour = (c, name) => { for (const s of [c.colour, name]) for (const [k, re] of ROAD_COLOURS) if (re.test(String(s || "").toLowerCase())) return k; return "green"; };
const roadTime = n => n > 60 ? Math.round(n / 30.44) + " months" : n > 20 ? Math.round(n / 7) + " weeks" : n === 1 ? "1 day" : n + " days";
// 0 = just serviced, 1 = service due now. null = nothing to go by yet
function roadPlace(){
  const { c, svcDate, svcKm } = carInfo(), days = svcDate ? diffDays(todayStr(), svcDate) : null, km = svcKm && c.km ? svcKm - c.km : null;
  if (days === null && km === null) return {at:null};
  const cap = v => Math.max(0, Math.min(1, v));
  const at = Math.max(days === null ? 0 : cap(1 - days / ((c.svcMonths || 12) * 30.44)), km === null ? 0 : cap(1 - km / (c.svcKm || 15000)));
  return {at, days, km, due:(days !== null && days <= 0) || (km !== null && km <= 0)};
}
let roadRun = null;   // {id, from, to, t0}: kept outside the card, so a redraw doesn't start the drive again
function roadCard(){
  const id = activeCar(), p = roadPlace(), name = carLabel(id), fmt = n => Number(n).toLocaleString("en-ZA").replace(/[,\u00a0]/g, " ");
  const car = h("div",{class:"road-car",style:`background-image:url(icons/fun/car-${roadColour(items.get(id) || {}, name)}.webp)`});
  const put = q => { car.style.left = (ROAD_A[0] + (ROAD_B[0] - ROAD_A[0]) * q).toFixed(2) + "%"; car.style.top = (ROAD_A[1] + (ROAD_B[1] - ROAD_A[1]) * q).toFixed(2) + "%"; car.style.backgroundPosition = Math.floor(q * ROAD_FRAMES) % 5 * 25 + "% 0"; };
  const to = p.at || 0;
  if (!roadRun || roadRun.id !== id) roadRun = {id, from:0, to, t0:null};
  else if (roadRun.to !== to) roadRun = {id, from:roadRun.to, to, t0:null};
  const run = roadRun, len = Math.abs(run.to - run.from), ms = 1800 + len * 6500;
  if (isStill() || len < .004){ run.from = run.to; put(run.to); }
  else {
    put(run.from);
    requestAnimationFrame(function step(now){
      if (run !== roadRun || (run.t0 !== null && !car.isConnected)) return;
      if (!car.isConnected){ if (current() === "car") requestAnimationFrame(step); return; }
      if (run.t0 === null) run.t0 = now + 500;
      const q = isStill() ? 1 : Math.max(0, Math.min(1, (now - run.t0) / ms)), e = q * q * (3 - 2 * q);
      put(run.from + (run.to - run.from) * e);
      if (q < 1) requestAnimationFrame(step); else run.from = run.to;
    });
  }
  const left = [p.km > 0 ? fmt(p.km) + " km" : null, p.days > 0 ? roadTime(p.days) : null].filter(Boolean).join(" or ");
  const [t, d] = p.at === null ? ["The road is waiting", "Log the last service and your car can set off."]
    : p.due ? ["Time for a service", name + " has reached the end of the road."]
    : ["Next service in " + left, p.km > 0 && p.days > 0 ? "Whichever comes first." : ""];
  const card = h("div",{class:"card road-card"}, h("div",{class:"road",role:"img","aria-label":"A little car on a forest road. " + t}, car), h("div",{class:"road-txt"}, h("div",{class:"t"}, t), d ? h("div",{class:"small muted"}, d) : null));
  card.dataset.tab = "overview";
  return card;
}
{
  // Goes in before the page is split into tabs, so it belongs to the Overview tab
  const _viewCarRoad = viewCar;
  viewCar = function(){
    const out = _viewCarRoad(); if (!Array.isArray(out) || !wonderOn("road") || !items.get(activeCar())) return out;
    if (lsGet("lp-sub-car", "overview") !== "overview") return out;
    const flat = out.flat(Infinity).filter(Boolean), at = flat.findIndex(e => e instanceof Element && e.classList.contains("card"));
    flat.splice(at < 0 ? flat.length : at, 0, roadCard());
    return flat;
  };
  VIEWS.car = viewCar;
}

/* ---------- 117: an owl brings your reminders as tiny letters ----------
   Only shows what is already in the calendar. It never ticks, moves or changes anything,
   and the medicine reminders work on their own, exactly as before. */
const OWL_KEY = "h:Owl post", OWL_MAX = 5;
const OWL_CATS = {
  Meds:["medical", "Best to order it before the box runs low."], Birthday:["calendar", "A message or a small surprise would make their day."], Car:["car", "A little care keeps the wheels turning."],
  Appointment:["calendar", "I'll keep a branch warm for you."], Task:["tasks", "One small step, whenever you're ready."], Vaccination:["daughter", "A brave little arm deserves a cuddle afterwards."],
  School:["daughter", "Worth a look before the day comes."], Important:["calendar", "I thought you'd like to know."], Money:["money", "A quick look now saves a worry later."], Zubi:["zubi", "Somebody's tail will wag."]
};
const owlRead = () => { try { return JSON.parse(lsGet("lp-owl-read", "[]")) || []; } catch(e){ return []; } };
const owlDone = id => lsSet("lp-owl-read", JSON.stringify(owlRead().filter(x => x !== id && x.split("|")[1] >= todayStr()).concat(id).slice(-300)));
function owlLetters(){
  const t = todayStr(), read = new Set(owlRead()), out = [];
  for (const x of timeline()){
    const n = x.date ? diffDays(t, x.date) : -1; if (n < 0 || n > 7 || (x.cat === "Task" && n > 1)) continue;
    const id = [String(x.title || "").replace(/\|/g, "/"), x.date, n === 0 ? "day" : n === 1 ? "eve" : "week"].join("|");
    if (!read.has(id) && !out.some(l => l.id === id)) out.push({id, n, x});
  }
  return out;
}
const owlWhen = l => (l.n === 0 ? "Today" : l.n === 1 ? "Tomorrow" : nice(l.x.date)) + (l.x.time ? " at " + l.x.time : "");
function owlOpen(l){
  const [page, line] = OWL_CATS[l.x.cat] || ["calendar", "I thought you'd like to know."], dlg = $("#dlg"), f = $("#dlg-form");
  owlDone(l.id); document.querySelectorAll(".owl-fly").forEach(e => e.remove());
  f.replaceChildren(h("div",{class:"owl-letter"}, h("div",{class:"hoo"},"Hoo-hoo!"), h("b",null, l.x.title), h("div",{class:"when"}, owlWhen(l)), h("div",{class:"kind"}, line), h("div",{class:"sign"},"Juniper, your owl")),
    h("div",{class:"row",style:"justify-content:center"},
      h("button",{type:"button",class:"btn",onclick:()=>{ dlg.close(); location.hash = "#" + page; }},"Show me"),
      h("button",{type:"submit",class:"btn primary"},"Thank you")));
  f.onsubmit = e => { e.preventDefault(); dlg.close(); };
  dlg.addEventListener("close", () => { if (current() === "today") render(); }, {once:true});
  dlg.showModal();
}
function owlCard(post){
  const more = post.length - OWL_MAX;
  return h("div",{class:"card owl-post"},
    h("div",{class:"owl-top"}, h("h2",null,"Owl post"), h("div",null, post.length === 1 ? "One letter for you" : post.length + " letters for you")),
    h("div",{class:"owl-mail"}, post.slice(0, OWL_MAX).map(l => h("button",{type:"button",class:"owl-env","aria-label":"Open the letter for " + owlWhen(l),onclick:()=>owlOpen(l)}, h("img",{src:"icons/fun/letter.webp",alt:"",width:"360",height:"250"}), l.n === 0 ? "Today" : l.n === 1 ? "Tomorrow" : nice(l.x.date))),
      more > 0 ? h("div",{class:"owl-more small muted"}, "and " + more + " more") : null));
}
if (!TIDY_KEEP.includes(OWL_KEY)) TIDY_KEEP.push(OWL_KEY);
{
  const _viewTodayOwl = viewToday;
  viewToday = function(){
    const out = _viewTodayOwl(); if (!Array.isArray(out)) return out;
    const flat = out.flat(Infinity).filter(Boolean), pref = items.get(todayLayoutId()) || {};
    if (!wonderOn("owl") || (!pref.tidy && (pref.hidden || []).includes(OWL_KEY))) return flat;
    const post = owlLetters(); if (!post.length) return flat;
    // after the important things, never above the doses
    const first = ["hero", "attn", "h:Today's doses", "h:Today", "h:Tomorrow"];
    let at = -1; flat.forEach((el, i) => { if (el.id === "today-doses" || first.includes(todayKey2(el))) at = i; });
    flat.splice(at + 1, 0, owlCard(post));
    return flat;
  };
  VIEWS.today = viewToday;
}
async function owlFly(){
  if (isStill() || current() !== "today" || document.querySelector(".owl-fly")) return false;
  const pic = new Image(); pic.src = "icons/fun/owl.webp"; try { await pic.decode(); } catch(e){ return false; }
  if (isStill() || current() !== "today" || document.querySelector(".owl-fly")) return false;
  const w = innerWidth >= 820 ? 240 : 170, bird = h("span"), post = owlLetters();
  const b = h("button",{type:"button",class:"wonder owl-fly","data-wonder":"owl","aria-label":"Owl post has arrived",style:"width:" + w + "px;opacity:0",onclick:()=>{ if (post.length) owlOpen(post[0]); }}, bird);
  document.body.append(b);
  const card = () => $(".owl-post"), c0 = card(); if (c0) c0.classList.add("owl-wait");
  const r = c0 && c0.getBoundingClientRect(), H = innerHeight;
  // Comes in from the left, slows down over the card, then goes up and away to the right
  const mx = r ? r.left + r.width * .5 - w / 2 : innerWidth / 2 - w / 2, my = Math.max(H * .16, Math.min(H * .58, r ? r.top + r.height * .22 : H * .3)), T = 9500;
  const P = [[-w * 1.1, H * .1], [mx * .3 - w * .2, my + H * .05], [mx, my]], Q = [[mx, my], [mx + (innerWidth - mx) * .55, my - H * .03], [innerWidth + w * .1, H * .04]];
  const bez = (p, t) => [0, 1].map(i => (1 - t) * (1 - t) * p[0][i] + 2 * (1 - t) * t * p[1][i] + t * t * p[2][i]);
  let ms = 0, last = performance.now(), landed = false;
  const land = () => { landed = true; const c = card(); if (c){ c.classList.remove("owl-wait"); c.classList.add("owl-land"); } };
  requestAnimationFrame(function step(now){
    if (!b.isConnected){ if (!landed) land(); return; }
    ms += Math.min(60, Math.max(0, now - last)); last = now; const q = ms / T;
    if (q >= 1 || current() !== "today"){ b.remove(); return; }
    if (q >= .47 && !landed) land();
    const [x, y] = q < .5 ? bez(P, 1 - (1 - q * 2) * (1 - q * 2)) : bez(Q, (q * 2 - 1) * (q * 2 - 1)), f = Math.floor(ms / 125) % 12;
    b.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)"; b.style.opacity = Math.min(1, q / .12, (1 - q) / .14).toFixed(3);
    bird.style.backgroundPosition = f % 4 * 100 / 3 + "% " + Math.floor(f / 4) * 50 + "%";
    requestAnimationFrame(step);
  });
  return true;
}
// Once a day, on Home, when there is something to bring
setInterval(() => {
  if (current() !== "car") roadRun = null;   // the car sets off again next time the page is opened
  if (document.hidden || !loaded || Date.now() - wonderSince < 6000) return;
  const t = todayStr();
  if (current() === "today" && wonderOn("owl") && !isStill() && lsGet("lp-owl-day", "") !== t && wonderQuiet() && $(".owl-post")){ lsSet("lp-owl-day", t); owlFly(); }
}, 1700);


/* ===== Supper helper and "Help, it went wrong!" (22 Dec 2026, ideas 127 and 129) =====
   Supper helper: time + energy + what's in the house -> one dish. Works on the COOK recipes
   (and El's own recipes when there is no rush). Answers are kept for the day in lp-supper.
   Help: quick fixes, from the Cooking and Food pages and from inside Cook mode. */

/* ---------- Which recipe line needs which bubble ---------- */
const SUP_HOUSE = [
  ["chicken","Chicken"], ["mince","Mince"], ["beef","Steak or beef"], ["saus","Sausages or wors"], ["bacon","Bacon or ham"],
  ["lamb","Lamb"], ["fish","Fish"], ["tuna","Tinned fish"], ["beans","Beans or chickpeas"],
  ["pasta","Pasta or noodles"], ["rice","Rice"], ["potato","Potatoes"], ["bread","Bread or wraps"], ["egg","Eggs"], ["cheese","Cheese"],
  ["milk","Milk"], ["cream","Cream"], ["onion","Onions"], ["tomtin","Tinned tomatoes"], ["mush","Mushrooms"], ["pepper","Peppers"], ["carrot","Carrots"],
  ["butternut","Butternut"], ["broc","Broccoli"], ["spinach","Spinach"], ["frozveg","Frozen veg"], ["chips","Oven chips"]
];
const SUP_LABEL = Object.fromEntries(SUP_HOUSE);
const SUP_MAIN = new Set(["chicken","mince","beef","saus","bacon","lamb","fish","tuna","beans"]);
const SUP_BASE = new Set(["pasta","rice","potato","bread"]);
// First match wins. null = a small thing that has no bubble (spice, sauce, stock).
const SUP_RULES = [
  [/chopped tomatoes|tinned tomatoes/, "tomtin"],
  [/tuna|pilchard|sardine/, "tuna"],
  [/kidney beans|chickpea|baked beans|lentil/, "beans"],
  [/spice|powder|stock|soup|sauce|pesto|paste|mayo|yoghurt|coconut|breadcrumb|pizza base|pastry/, null],
  [/\bchips\b/, "chips"],
  [/chicken/, "chicken"], [/mince/, "mince"], [/\bsteak|stewing meat|\bbeef/, "beef"], [/sausage|wors|vienna|russian/, "saus"], [/bacon|\bham\b/, "bacon"],
  [/\blamb/, "lamb"], [/\bfish\b|hake|salmon|trout/, "fish"],
  [/pasta|spaghetti|penne|macaroni|noodle|fusilli|fettuccine|farfalle|tortellini|linguine|tagliatelle|lasagne/, "pasta"],
  [/\bbread\b|burger rolls|\brolls\b|wraps|tortilla|pita/, "bread"],
  [/potato/, "potato"], [/\brice\b/, "rice"], [/\beggs?\b/, "egg"], [/cheese|cheddar|mozzarella|parmesan/, "cheese"],
  [/\bcream\b/, "cream"], [/\bmilk\b/, "milk"], [/\bonions?\b/, "onion"], [/mushroom/, "mush"],
  [/(red|green|yellow) peppers?|\bpeppers\b/, "pepper"], [/carrot/, "carrot"], [/butternut/, "butternut"], [/broccoli/, "broc"], [/spinach/, "spinach"],
  [/frozen (peas|veg|corn)|stir-fry veg|sweetcorn|\bpeas\b/, "frozveg"]
];
const supRule = t => { const s = String(t || "").toLowerCase(); const r = SUP_RULES.find(x => x[0].test(s)); return r ? r[1] : undefined; };
const SUP_STAPLE = /^(oil|salt|pepper|water|sugar|butter|pinch|\d+ tbsp (olive )?oil\b|½ tsp (salt|sugar)|1 tsp salt|¾ cup sugar|1(\.5)? litres? water|\d* ?cup water)/i;
const SUP_OPT = /to serve|optional|^toppings|^lettuce/i;

/* ---------- How long and how much work ----------
   Work: 1 = hardly any, 2 = a bit of cooking, 3 = many steps. New recipes get a guess from their steps. */
const SUP_WORK = {
  garlicspag:1, pesto:1, toastie:1, potatoes:1, pizza:1, broccolipasta:1, tomatopasta:1, chickpea:1, salmon:1, tacos:1, stirfry:1,
  tray:1, wors:1, honeychick:1, tortsalad:1, tunabake:1, chicksalad:1,
  lasagne:3, pie:3, alaking:3, meatballs:3, chickbake:3, chickmac:3, fishcakes:3, bangers:3, lambcurry:3, chickbacon:3, burgers:2
};
const SUP_MINS = { potatoes:20 }; // the microwave way
const SUP_TIP = { potatoes:"Bake them in the microwave (step 3) to have them ready this fast. In the oven they take about an hour." };
function supMins(r){
  if (SUP_MINS[r.k]) return SUP_MINS[r.k];
  const frac = {"½":.5, "¼":.25, "¾":.75}; let m = 0;
  String(r.time || "").replace(/(\d+)?([½¼¾])?\s*(hours?|min)/g, (x, n, f, u) => { m += ((+n || 0) + (frac[f] || 0)) * (u[0] === "h" ? 60 : 1); return x; });
  if (/cooling/.test(r.time || "")) m += 15;
  return m || null;
}
const supWork = r => SUP_WORK[r.k] || (r.steps.length >= 7 ? 3 : r.steps.length <= 3 && r.ing.length <= 6 ? 1 : 2);

const SUP_TIME = [["15","About 15 min",20],["30","About 30 min",35],["45","About 45 min",50],["any","No rush",9999]];
const SUP_ENERGY = [["1","I'm tired"],["2","I'm okay"],["3","Lots of energy"]];

function supState(){
  let s = null; try { s = JSON.parse(lsGet("lp-supper", "null")); } catch(e){}
  if (s && s.date === todayStr() && Array.isArray(s.house)) return s;
  // A new day: keep the usual time and energy, and start from what the pantry says
  const house = [...new Set(pantryList().map(x => supRule(x.t)).filter(Boolean))];
  return {date:todayStr(), time:(s && s.time) || "30", energy:(s && s.energy) || "1", house};
}
const supSave = s => lsSet("lp-supper", JSON.stringify(s));

// Best dish first. relaxed = nothing fits the time and energy, so these are the nearest.
function supPicks(s){
  const house = new Set(s.house), asked = house.size > 0;
  const other = pantryList().filter(x => !supRule(x.t)).map(x => pantryNorm(x.t).split(" ").filter(w => w.length > 2).map(pantryStem)).filter(k => k.length);
  const cap = SUP_TIME.find(t => t[0] === s.time)[2], en = +s.energy;
  const pool = COOK.filter(r => r.group !== "Sweet treats").map(r => ({r, name:r.name, mins:supMins(r), work:supWork(r), ing:r.ing}));
  if (s.time === "any") all("recipe").forEach(r => { const ing = String(r.ingredients || "").split(/\n|,/).map(x => x.trim()).filter(Boolean);
    if (r.title && ing.length) pool.push({r, name:r.title, mins:null, work:2, ing, own:true}); });
  const recent = {}; COOK.forEach(r => { const c = items.get("cook-" + r.k); if (c && c.date) recent[r.name] = c.date; });
  const week = addDays(todayStr(), -7);
  pool.forEach(p => {
    p.have = []; p.check = []; let sc = 0, mainMiss = false, mainHave = false;
    p.ing.forEach(line => {
      if (SUP_STAPLE.test(line)) return;
      const c = supRule(line), opt = SUP_OPT.test(line);
      const got = c ? house.has(c) : pantryHas(line, other);
      if (got){ if (c && !p.have.includes(c)) p.have.push(c); if (c && SUP_MAIN.has(c)) mainHave = true; sc -= .6; return; }
      p.check.push(line);
      if (c && SUP_MAIN.has(c) && !opt) mainMiss = true;
      sc += opt ? .3 : SUP_BASE.has(c) ? 1.5 : c ? 1 : /spice|powder|stock|garlic|herb|cumin|flour|honey|soy|lemon|parsley/i.test(line) ? .4 : 1;
    });
    if (!asked) sc = 0;
    else { if (mainMiss) sc += 4; if (mainHave) sc -= 2; }
    if (recent[p.name] && recent[p.name] >= week) sc += 3;
    if (en === 3 && p.work === 1) sc += 1;
    p.over = Math.max(0, (p.mins || 0) - cap) / 10 + Math.max(0, p.work - en) * 2;
    p.score = sc + Math.random() * .8;
  });
  const fit = pool.filter(p => !p.over).sort((a, b) => a.score - b.score);
  return fit.length ? {list:fit, relaxed:false} : {list:pool.sort((a, b) => a.over - b.over || a.score - b.score), relaxed:true};
}

const supAnd = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];

function supperHelper(){
  const s = supState(), dlg = $("#dlg"), f = $("#dlg-form");
  let picks = null, at = 0;
  const pills = (list, isOn, tap) => h("div",{class:"filters sup-pills"}, list.map(([k, l]) =>
    h("button",{type:"button","aria-pressed":String(isOn(k)),onclick:e => { tap(k); [...e.currentTarget.parentElement.children].forEach((b, i) => b.setAttribute("aria-pressed", String(isOn(list[i][0])))); supSave(s); }}, l)));
  const ask = () => {
    f.replaceChildren(h("h2",null,"What's for supper?"),
      h("div",{class:"sup-q"},"How much time do you have?"), pills(SUP_TIME, k => s.time === k, k => { s.time = k; }),
      h("div",{class:"sup-q"},"How do you feel?"), pills(SUP_ENERGY, k => s.energy === k, k => { s.energy = k; }),
      h("div",{class:"sup-q"},"What's in the house?", h("span",{class:"small muted"}, pantryList().length ? "I ticked what's in your pantry. Tap to change." : "Tap what you have, or leave it empty.")),
      pills(SUP_HOUSE, k => s.house.includes(k), k => { s.house = s.house.includes(k) ? s.house.filter(x => x !== k) : s.house.concat(k); }),
      h("div",{class:"sup-foot"}, h("button",{type:"button",class:"btn",onclick:() => dlg.close()},"Close"),
        h("button",{type:"button",class:"btn primary sup-go",onclick:() => { supSave(s); picks = supPicks(s); at = 0; show(); }},"Pick my supper")));
    f.scrollTop = dlg.scrollTop = 0;
  };
  const show = () => {
    const p = picks.list[at];
    if (!p){ f.replaceChildren(h("h2",null,"No recipes left"), h("p",null,"All the recipes are hidden. Bring some back on the Cooking page."), h("button",{type:"button",class:"btn",onclick:() => dlg.close()},"Close")); return; }
    const uses = p.have.map(k => SUP_LABEL[k].toLowerCase());
    const facts = [p.mins ? (p.r.k === "potatoes" ? "20 min in the microwave" : p.r.time) : null, p.own ? "Your own recipe" : ["","Hardly any work","A bit of cooking","A few more steps"][p.work], p.r.serves ? "Serves " + p.r.serves : null].filter(Boolean);
    const day = todayStr(), ws = weekStart(day), cur = items.get("meals-" + ws) || {kind:"meals", week:ws, days:{}}, now = ((cur.days || {})[day] || {}).dinner;
    f.replaceChildren(...[
      h("div",{class:"small muted"}, picks.relaxed ? "Nothing fits that time and energy. This is the closest:" : at ? "Or how about:" : "Tonight, make:"),
      h("h2",{class:"sup-name"}, p.name),
      foodPic(p.name, true),
      h("div",{class:"sup-facts"}, facts.map(x => h("span",{class:"chip"}, x))),
      SUP_TIP[p.r.k] ? h("div",{class:"small"}, SUP_TIP[p.r.k]) : null,
      uses.length ? h("div",null, "Uses your " + supAnd(uses) + ".") : null,
      p.check.length ? h("div",{class:"sup-check"}, h("b",null, s.house.length ? "Check you also have" : "You need"), h("ul",null, p.check.map(x => h("li",null, x))),
        h("button",{type:"button",class:"btn small",onclick:async e => { const b = e.currentTarget; const shop = items.get("shopping") || {list:[]}, list = shop.list || [], have = new Set(list.map(x => x.t.toLowerCase()));
          b.disabled = true; await put("shopping", {...shop, kind:"shopping", list:list.concat(p.check.filter(x => !have.has(x.toLowerCase())).map(t => ({t, done:false})))}); b.textContent = "✓ On your shopping list"; }},"Add these to my shopping list"))
        : h("div",{class:"ok-text"},"You have everything."),
      h("div",{class:"sup-more"},
        h("button",{type:"button",class:"btn small",onclick:() => ask()},"‹ Change my answers"),
        now === p.name ? h("span",{class:"small muted"},"✓ On tonight's plan")
          : h("button",{type:"button",class:"btn small",onclick:async e => { const b = e.currentTarget; b.disabled = true;
              await put("meals-" + ws, {...cur, kind:"meals", week:ws, days:{...(cur.days || {}), [day]:{...((cur.days || {})[day] || {}), dinner:p.name}}}); b.textContent = "✓ On tonight's plan"; }}, now ? "Swap tonight's plan to this" : "Put on tonight's plan")),
      h("div",{class:"sup-foot"},
        picks.list.length > 1 ? h("button",{type:"button",class:"btn",onclick:() => { at = (at + 1) % picks.list.length; show(); }},"Something else") : null,
        h("button",{type:"button",class:"btn primary sup-go",onclick:() => { dlg.classList.remove("sup-dlg"); cookMode(p.r); }},"Let's cook it"))].filter(Boolean));
    f.scrollTop = dlg.scrollTop = 0;
  };
  supOpen(dlg); ask(); dlg.showModal();
}
function supOpen(dlg){
  dlg.classList.add("sup-dlg");
  dlg.addEventListener("close", () => dlg.classList.remove("sup-dlg"), {once:true});
}

/* ---------- Help, it went wrong! ----------
   pic = STEP_PHOTO key or a dish name in PHOTOS. on = steps where this is likely.
   Fire and burn advice checked 22 Dec 2026: london-fire.gov.uk (pan fires), netcare.co.za (burns), westerncape.gov.za (numbers). */
const FIXES = [
  {k:"salty", t:"Too salty", pic:"potStove", on:/salt|stock cube|soup powder|soy|bacon|season/i,
    now:["Stop adding salt, stock or soy sauce.","Make more of it: stir in a little water, tinned tomatoes, cream or extra veg. Taste, then add more if you need to.","A small squeeze of lemon helps to hide the salt.","Serve it with plain rice, potatoes, pasta or bread."],
    next:"Stock cubes, soup powder, soy sauce and bacon are already salty. Taste first and add salt right at the end.", kid:"Very salty food isn't good for toddlers, so give {kid} something else tonight."},
  {k:"runny", t:"Sauce too runny", pic:"tomato", on:/simmer|sauce|cream|tomato|water|milk/i,
    now:["Take the lid off and let it bubble gently for 5 to 10 minutes. Stir now and then.","Still thin? Mix 1 tablespoon of Maizena with 2 tablespoons of cold water in a cup until smooth.","Stir that into the pot and let it bubble for 1 to 2 minutes. It thickens fast."],
    next:"Add water or milk a little at a time. Sauces also get thicker as they cool."},
  {k:"burntpot", t:"Burnt at the bottom", pic:"sauceDish", on:/simmer|stew|low heat|rice|brown|fry/i,
    now:["Take the pot off the heat. Don't stir and don't scrape the bottom.","Spoon the good food from the top into a clean pot. Leave the burnt layer behind.","Taste it. If it tastes fine, carry on cooking on low.","If it all tastes burnt, it can't be saved. Make toast and be kind to yourself."],
    next:"Use a lower heat and stir right down to the bottom every few minutes."},
  {k:"raw", t:"Meat still raw inside", pic:"chickenPan", on:/chicken|mince|sausage|wors|meatball|patties|pork|fish/i,
    now:["Don't taste it yet. Put it back on a medium-low heat.","Cut thick pieces in half so they cook faster.","Add a splash of water, put the lid on and cook for 5 more minutes.","Cut the thickest piece open. Chicken, mince, pork and sausages are done when there's no pink and the juices run clear."],
    next:"Cut pieces the same size, and don't crowd the pan. Wash the knife and board that touched raw meat with hot, soapy water."},
  {k:"dry", t:"Meat dry or tough", pic:"steak", on:/chicken|steak|chops|beef|lamb|meat/i,
    now:["Dry chicken or chops: slice thinly and stir through a warm sauce or gravy.","Tough stew: it needs more time, not less. Add half a cup of water, put the lid on and cook on low for 30 more minutes. Then test it again."],
    next:"Take chicken off as soon as there's no pink left, and let meat rest for 5 minutes before you cut it."},
  {k:"rice", t:"Rice hard or mushy", pic:"rice", on:/rice/i,
    now:["Still hard: add a quarter cup of hot water, put the lid on and cook on low for 5 more minutes.","Wet or mushy: take the lid off and leave it on the lowest heat for a few minutes to dry out. Don't stir.","Burnt at the bottom: spoon out the top and leave the rest."],
    next:"Use 1 cup of rice to 2 cups of water, lid on, low heat, 15 minutes. Don't lift the lid."},
  {k:"pasta", t:"Pasta stuck or too soft", pic:"pastaPot", on:/pasta|spaghetti|penne|macaroni|noodles|tortellini/i,
    now:["Stuck together: pour hot water over it in the colander and pull it apart with a fork. Then mix it with the sauce straight away.","Too soft: drain it now. Fry it for 2 minutes in a hot pan with a little oil, or bake it with sauce and cheese.","Still hard: boil it for 2 more minutes and taste again."],
    next:"Use a big pot with lots of water, stir in the first minute, and taste it 2 minutes before the packet says."},
  {k:"split", t:"Creamy sauce went grainy", pic:"Chicken alfredo", on:/cream|cheese|milk/i,
    now:["Take the pan off the heat straight away.","Add a small splash of warm water or cold cream and whisk hard until it's smoother.","Still grainy? It just looks different. If the cream was fresh, it's safe to eat."],
    next:"Turn the heat to low before you add cream or cheese, and don't let it boil."},
  {k:"lumps", t:"Lumps in the sauce", pic:"whiteSauce", on:/flour|whisk|powder|sauce/i,
    now:["Take it off the heat and whisk hard for a minute.","Still lumpy? Pour it through a sieve and press the smooth part through with a spoon.","Put it back on low and stir until it's hot."],
    next:"Mix powder or flour with a little cold milk first, then add the rest slowly while you stir."},
  {k:"thick", t:"Too thick", pic:"mash", on:/thick|mash|cheese sauce|sauce|stew/i,
    now:["Turn the heat to low.","Stir in a small splash of water, milk or pasta water.","Keep going, one splash at a time, until it looks right. Then taste it."],
    next:"Keep a cup of the pasta water before you drain it. It loosens any pasta sauce."},
  {k:"spicy", t:"Too spicy", pic:"curry", on:/spice|curry|chilli|peri-peri|cajun/i,
    now:["Stir in cream, plain yoghurt or coconut milk, a spoon at a time.","Or make more of it: add tinned tomatoes or potatoes.","A pinch of sugar helps too.","Serve it with rice, and yoghurt on the side."],
    next:"Start with half the spice. You can always add more.", kid:"Give {kid} plain rice and veg tonight."},
  {k:"bland", t:"Tastes of nothing", pic:"vegPan", on:/season|serve|soup|simmer/i,
    now:["Add a small pinch of salt, stir and taste. Do that once more if it needs it.","Then try a squeeze of lemon or a tiny splash of vinegar. It wakes food up.","Grated cheese, garlic, herbs or pepper on top also help."],
    next:"Fry the onion until it's golden, and fry spices for a minute before you add anything wet."},
  {k:"sweetsour", t:"Too sweet or too sour", pic:"Creamy tomato pasta", on:/honey|sugar|lemon|tomato|vinegar/i,
    now:["Too sweet: add a squeeze of lemon or a tiny splash of vinegar. Taste.","Too sour: stir in half a teaspoon of sugar, or a splash of cream. Taste."],
    next:"Tinned tomatoes are often sour. A small pinch of sugar in the sauce fixes that."},
  {k:"stick", t:"Sticking to the pan", pic:"pancake", on:/fry|pan|pancake|batter|flip|golden/i,
    now:["Leave it for one more minute. Food lets go of the pan when it's browned.","Turn the heat down a little and add a teaspoon of oil at the edge.","Slide a flat spatula under it gently. Don't pull."],
    next:"Let the pan and oil get warm before the food goes in, and pat meat or fish dry first."},
  {k:"outburnt", t:"Brown outside, raw inside", pic:"casserole", on:/bake|roast|oven|grill|patties|sausage/i,
    now:["In a pan: turn the heat right down, put a lid on and cook 5 to 10 more minutes. Or finish it in the oven at 180°C.","In the oven: cover the top loosely with foil, turn the heat down by 20°C and bake 10 more minutes.","Test the middle before you serve it."],
    next:"Use a medium heat for thick pieces, and bake in the middle of the oven."},
  {k:"cake", t:"Cake raw or sunk in the middle", pic:"One-bowl banana bread", on:/loaf|cake|muffin|knife comes out/i,
    now:["Raw: put it back in the oven with foil over the top. Check every 10 minutes, until a knife comes out clean.","Sunk but cooked: cut out the middle and fill it with fruit, custard or ice cream."],
    next:"Don't open the oven in the first 30 minutes, and stop mixing as soon as the flour disappears."}
];
const FIX_NOW = {
  fire:["Turn off the heat, but only if you can reach it safely.","Never throw water on it. Burning oil explodes when water hits it.","Don't move the pan.","Take {kid} and get out. Close the kitchen door behind you.","Phone 112 from your cellphone, or 10177 from a landline."],
  burn:["Hold the burn under cool running water for 20 minutes.","Take off rings or anything tight before it swells.","Cover it loosely with cling film.","Don't use ice, butter, oil or toothpaste, and don't pop blisters.","See a doctor for a big, deep or blistered burn, a burn on the face or hands, or any burn on {kid}."]
};
const fixKid = t => t.replace(/\{kid\}/g, () => profile().childName || "Lienke");
function fixPic(f, big){
  const st = STEP_PHOTO[f.pic], id = st ? st[0] : PHOTOS[f.pic], box = h("span",{class:"fix-pic" + (big ? " big" : "")});
  if (id){ const img = h("img",{alt:"", loading:"lazy", decoding:"async"}); img.onerror = () => { box.hidden = true; };
    img.src = "https://images.unsplash.com/photo-" + id + "?w=" + (big ? 720 : 360) + "&q=70&auto=format&fit=crop"; box.append(img); }
  return box;
}
// Fills `box` with the list of problems, or one fix. step = the step El is on, in Cook mode.
function fixPanel(box, onBack, backLabel, step){
  const top = () => { let n = box; while (n && n !== document.body){ n.scrollTop = 0; n = n.parentElement; } };
  const tile = f => h("button",{type:"button",class:"fix-tile",onclick:() => one(f)}, fixPic(f), h("span",null, f.t));
  const list = () => {
    const likely = step ? FIXES.filter(f => f.on.test(step)).slice(0, 4) : [], rest = FIXES.filter(f => !likely.includes(f));
    box.replaceChildren(...[h("div",{class:"fix-head"}, h("button",{type:"button",class:"btn",onclick:onBack}, backLabel)),
      h("h2",null,"What went wrong?"),
      h("button",{type:"button",class:"fix-danger",onclick:danger}, h("b",null,"Fire, or I burnt myself"), h("span",{"aria-hidden":"true"},"›")),
      likely.length ? h("div",{class:"sup-q"},"Likely at this step") : null, likely.length ? h("div",{class:"fix-grid"}, likely.map(tile)) : null,
      likely.length ? h("div",{class:"sup-q"},"Something else") : null, h("div",{class:"fix-grid"}, rest.map(tile))].filter(Boolean));
    top();
  };
  const head = () => h("div",{class:"fix-head"}, h("button",{type:"button",class:"btn",onclick:onBack}, backLabel), h("button",{type:"button",class:"btn",onclick:list},"All problems"));
  const steps = l => h("ol",{class:"fix-steps"}, l.map(x => h("li",null, fixKid(x))));
  const one = f => {
    box.replaceChildren(...[head(), h("h2",null, f.t), fixPic(f, true), steps(f.now),
      f.kid ? h("div",{class:"fix-note"}, fixKid(f.kid)) : null,
      h("div",{class:"fix-note"}, h("b",null,"Next time: "), f.next)].filter(Boolean));
    top();
  };
  const danger = () => {
    box.replaceChildren(head(), h("h2",null,"A pan is on fire"), steps(FIX_NOW.fire), h("a",{class:"btn danger fix-call",href:"tel:112"},"Call 112"),
      h("h2",null,"I burnt myself"), steps(FIX_NOW.burn));
    top();
  };
  list();
}
function cookingHelp(){
  const dlg = $("#dlg"), box = h("div",{class:"fix-box"});
  $("#dlg-form").replaceChildren(box); supOpen(dlg);
  fixPanel(box, () => dlg.close(), "Close"); dlg.showModal();
}

/* ---------- Inside Cook mode ----------
   The help opens over the step, so the place in the recipe and the timers stay as they are.
   The phone's back button closes the help first, not the recipe. */
{ const dlg = $("#dlg"), _show = dlg.showModal; dlg.showModal = function(){ if (!dlg.open) return _show.call(dlg); }; }
const _cookModeHelp = cookMode;
cookMode = function(r){
  _cookModeHelp(r); if (!r) return;
  const dlg = $("#dlg"), f = $("#dlg-form"), body = f.querySelector(".cm-body"), row = f.querySelector(".cm-add-timer"); if (!body || !row) return;
  const box = h("div",{class:"fix-box cm-help",hidden:true});
  const shut = byBack => { if (!NAV.over) return; NAV.over = null; f.classList.remove("helping"); box.hidden = true; box.replaceChildren(); if (!byBack){ NAV.ignorePop = true; history.back(); } };
  const open = () => {
    const st = body.querySelector(".cm-step"); f.classList.add("helping"); box.hidden = false;
    fixPanel(box, () => shut(), "‹ Back to my cooking", st ? st.textContent : "");
    try { history.pushState({lp:NAV.depth, dlg:1}, ""); } catch(e){}
    NAV.over = shut;
  };
  body.after(box);
  row.append(h("button",{type:"button",class:"btn small cm-sos",onclick:open},"Help, it went wrong!"));
  const esc = e => { if (NAV.over){ e.preventDefault(); shut(); } };
  dlg.addEventListener("cancel", esc);
  dlg.addEventListener("close", () => { dlg.removeEventListener("cancel", esc); NAV.over = null; f.classList.remove("helping"); }, {once:true});
};

/* ---------- Where to find them: top of Cooking (Recipes) and Food ---------- */
function supperCard(){
  return h("div",{class:"card c-cooking sup-card"},
    h("button",{type:"button",class:"btn primary",onclick:supperHelper}, h("b",null,"What's for supper?"), h("span",null,"I'll pick one dish for you")),
    h("button",{type:"button",class:"btn",onclick:cookingHelp}, h("b",null,"Help, it went wrong!"), h("span",null,"Too salty, burnt, runny")));
}
const _viewCookingSup = viewCooking;
viewCooking = function(){
  const out = _viewCookingSup(); if (!Array.isArray(out)) return out;
  const flat = out.flat(Infinity).filter(Boolean), i = flat.findIndex(n => n instanceof Element && n.classList.contains("subtabs"));
  if (lsGet("lp-sub-cooking", "recipes") === "recipes") flat.splice(i + 1, 0, supperCard());
  return flat;
};
VIEWS.cooking = viewCooking;
const _viewFoodSup = VIEWS.food;
VIEWS.food = viewFood = function(){ const out = _viewFoodSup(); return Array.isArray(out) ? [supperCard()].concat(out) : out; };

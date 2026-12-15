/* ---------- Ingredient swaps: "Don't have it? Use this instead" ----------
   SWAPS: built-in swaps. m = words that find it in a recipe's ingredient line (first match wins,
   so specific ones come first). Own swaps are synced docs kind "swap" {have, use}. */
const SWAPS = [
  {k:"bbq", have:"Barbecue sauce", m:/barbecue sauce|bbq sauce/i, use:["½ cup tomato sauce + 2 tbsp honey + 1 tbsp soy or Worcestershire sauce."]},
  {k:"tuna", have:"Tinned tuna", m:/\btuna\b/i, use:["A tin of pilchards (take out the big bones).","Cooked chicken, shredded."]},
  {k:"pilchards", have:"Pilchards", m:/pilchard/i, use:["Tinned tuna or salmon, drained."]},
  {k:"fish", have:"That fish (hake, salmon, trout)", m:/hake|salmon|trout|fish fillet|fillets/i, use:["Any firm fish fillet: hake, kingklip, salmon or trout. Thin fillets cook a few minutes quicker.","Frozen fish fillets, thawed in the fridge."]},
  {k:"sausage", have:"Sausages or boerewors", m:/sausage|boerewors|\bwors\b/i, use:["Boerewors and sausages swap for each other.","Viennas or Russians (they only need heating through)."]},
  {k:"stewmeat", have:"Stewing meat or knuckles", m:/stewing|knuckles|rib portions|\bribs?\b|chops|steaks?/i, use:["Any cut for stewing: beef, lamb or pork. Bone-in cuts take a little longer.","Chicken thighs (cut the time in half)."]},
  {k:"beans", have:"That tin of beans", m:/kidney beans|chickpeas|butter beans|\bbeans\b|lentils/i, use:["Any tinned beans: kidney, butter, chickpeas, lentils or baked beans (rinsed)."]},
  {k:"potato", have:"Potatoes", m:/potato/i, use:["Sweet potato or butternut (cooks a little quicker).","For mash: instant mash from a packet."]},
  {k:"cherrytom", have:"Cherry tomatoes", m:/cherry tomato/i, use:["Ordinary tomatoes, chopped into small pieces."]},
  {k:"spice", have:"That spice (paprika, cumin, chilli, taco spice)", m:/paprika|cumin|chilli|taco spice|braai spice|spice/i, use:["Braai spice or a mild masala.","Mild chilli powder and paprika swap for each other. Leave chilli out for Lienke."]},
  {k:"bread", have:"Bread or rolls", m:/\bbread\b|\brolls?\b|pizza bases?|pita/i, use:["Any bread, rolls, pita or wraps.","For pizza bases: wraps or pita, baked only 6 to 8 minutes."]},
  {k:"cheesesauce", have:"Cheese sauce powder", m:/cheese sauce powder|cheese sauce/i, use:["Make a quick white sauce: melt 2 tbsp butter, stir in 2 tbsp flour for 1 minute, slowly whisk in 2 cups milk until thick, then stir in 1 cup grated cheese."]},
  {k:"soup", have:"Packet soup or sauce powder (mushroom, chicken, white onion)", m:/soup powder|sauce powder|packet soup|white onion soup/i, use:["The quick white sauce above (butter, flour, milk) plus 1 crumbled stock cube for flavour.","Fry a few chopped mushrooms or an onion in the butter first to get the same taste."]},
  {k:"pastasauce", have:"Jar of tomato pasta sauce", m:/pasta sauce|tomato pasta sauce|jar.*tomato/i, use:["1 tin chopped tomatoes + 1 tbsp tomato paste + a pinch of sugar + ½ tsp mixed herbs. Simmer 10 minutes."]},
  {k:"tomatopaste", have:"Tomato paste", m:/tomato paste|tomato puree/i, use:["2 tbsp tomato sauce (ketchup) for every 1 tbsp paste. It's sweeter, so skip any sugar.","Or simmer the tin of tomatoes 5 to 10 minutes longer so it thickens."]},
  {k:"tintom", have:"Tin of chopped tomatoes", m:/tin(ned)? (of )?(chopped )?tomato|chopped tomatoes|tomatoes, tinned/i, use:["4 ripe fresh tomatoes, grated or chopped, plus a splash of water.","A jar of tomato pasta sauce (leave out any extra herbs)."]},
  {k:"cream", have:"Cream", m:/\bcream\b(?! cheese)|fresh cream|cooking cream/i, use:["Milk + 1 tbsp butter per cup. A bit thinner, so simmer a few minutes longer.","Plain yoghurt or sour cream, stirred in at the end off the heat so it doesn't split.","Cream cheese mixed with a little milk until smooth."]},
  {k:"creamcheese", have:"Cream cheese", m:/cream cheese/i, use:["Smooth cottage cheese.","Thick plain yoghurt in sauces, added at the end."]},
  {k:"sourcream", have:"Sour cream", m:/sour cream/i, use:["Plain yoghurt.","Cream with a squeeze of lemon juice, left 5 minutes."]},
  {k:"yoghurt", have:"Plain yoghurt", m:/yoghurt|yogurt/i, use:["Maas (amasi).","Sour cream.","For toddlers: mashed banana or avo in place of yoghurt in dips."]},
  {k:"buttermilk", have:"Buttermilk", m:/buttermilk/i, use:["1 cup milk + 1 tbsp lemon juice or white vinegar. Leave 5 minutes.","Maas (amasi)."]},
  {k:"coconut", have:"Coconut milk", m:/coconut milk|coconut cream/i, use:["Cream or full-cream milk (a bit less coconut taste).","Plain yoghurt stirred in at the end off the heat."]},
  {k:"milk", have:"Milk", m:/\bmilk\b/i, use:["Long-life milk works the same.","Milk powder mixed with water as the tin says.","In savoury sauces: half water, half cream."]},
  {k:"butter", have:"Butter", m:/\bbutter\b(?!nut|milk)/i, use:["Margarine (Rama, Flora), same amount.","Oil for frying: about ¾ of the amount. In baking use margarine, not oil."]},
  {k:"oil", have:"Oil", m:/\boil\b/i, use:["Butter or margarine. Add a little oil if you have some, so the butter doesn't burn."]},
  {k:"parmesan", have:"Parmesan", m:/parmesan/i, use:["Strong (mature) cheddar, grated very finely.","Pecorino or any hard cheese."]},
  {k:"mozz", have:"Mozzarella", m:/mozzarella/i, use:["Cheddar or gouda, grated."]},
  {k:"cheddar", have:"Cheddar / grated cheese", m:/cheddar|grated cheese|\bcheese\b/i, use:["Gouda, mozzarella, or any cheese that melts.","A mix of whatever bits of cheese are in the fridge."]},
  {k:"egg", have:"Egg", m:/\beggs?\b/i, use:["In baking (banana bread, muffins): ½ mashed ripe banana per egg.","To bind meatballs or fishcakes: 2 extra tbsp breadcrumbs + 1 tbsp milk.","In batter: 3 tbsp water + 1 tsp oil + ½ tsp baking powder per egg."]},
  {k:"crumbs", have:"Breadcrumbs", m:/breadcrumb|crumbs/i, use:["Toast 2 slices of bread and crush them.","Crushed Provitas, Salticrax or cornflakes.","Rolled oats."]},
  {k:"selfraise", have:"Self-raising flour", m:/self[- ]raising/i, use:["1 cup cake flour + 2 tsp baking powder + a pinch of salt."]},
  {k:"bp", have:"Baking powder", m:/baking powder/i, use:["¼ tsp bicarbonate of soda + ½ tsp lemon juice or vinegar for every 1 tsp."]},
  {k:"bicarb", have:"Bicarbonate of soda", m:/bicarb/i, use:["3 times as much baking powder (1 tsp bicarb = 3 tsp baking powder)."]},
  {k:"flour", have:"Cake flour (to thicken)", m:/cake flour|\bflour\b/i, use:["To thicken a sauce: half as much Maizena (cornflour), mixed with a little cold water first.","For coating meat: Maizena or a packet of soup powder."]},
  {k:"garlic", have:"Garlic", m:/garlic/i, use:["½ tsp garlic from a jar per clove.","⅛ tsp garlic powder per clove.","Or just leave it out."]},
  {k:"onion", have:"Onion", m:/\bonions?\b/i, use:["1 tsp onion powder or 2 tbsp dried onion flakes per onion.","Spring onions or a leek."]},
  {k:"stock", have:"Stock cube", m:/stock cube|stock|fondor/i, use:["1 tsp Fondor or Aromat per cup of water.","1 tsp soy sauce + a pinch of salt per cup of water.","For Lienke: leave it out and add herbs."]},
  {k:"soy", have:"Soy sauce", m:/soy sauce|\bsoy\b/i, use:["Worcestershire sauce (use half as much).","A crumbled stock cube in a little water."]},
  {k:"honey", have:"Honey", m:/\bhoney\b/i, use:["Golden syrup, same amount.","Brown sugar with a splash of water."]},
  {k:"brownsugar", have:"Brown sugar", m:/brown sugar|treacle sugar/i, use:["White sugar + 1 tsp golden syrup per cup."]},
  {k:"lemon", have:"Lemon juice", m:/lemon/i, use:["White vinegar, half the amount.","Lime juice."]},
  {k:"pesto", have:"Basil pesto", m:/pesto/i, use:["3 tbsp olive oil + 1 tsp garlic + 2 tbsp grated cheese + 1 tsp dried basil.","Garlic butter: melted butter and garlic."]},
  {k:"curry", have:"Curry powder", m:/curry powder|masala|curry paste/i, use:["Mild masala.","1 tsp turmeric + 1 tsp ground cumin + 1 tsp ground coriander + a pinch of chilli."]},
  {k:"herbs", have:"Herbs (fresh or dried)", m:/herbs|oregano|basil|parsley|thyme|rosemary/i, use:["1 tsp dried herbs for every 1 tbsp fresh.","Any other dried herb you have, or mixed herbs."]},
  {k:"mince", have:"Beef mince", m:/\bmince\b/i, use:["Chicken or pork mince.","Soya mince (follow the packet).","1 tin lentils (drained) for every 250 g mince."]},
  {k:"chicken", have:"Chicken breasts", m:/chicken breast|chicken fillet|\bchicken\b/i, use:["Chicken thighs, cut up (cook 2 to 3 minutes longer).","Leftover roast chicken, added at the end just to heat through."]},
  {k:"bacon", have:"Bacon", m:/\bbacon\b/i, use:["Ham, cut in strips.","Viennas or Russians, sliced."]},
  {k:"spinach", have:"Spinach", m:/spinach/i, use:["Frozen spinach, squeezed dry.","Swiss chard (the big-leaf 'spinach' in SA shops), chopped."]},
  {k:"mushroom", have:"Mushrooms", m:/mushroom/i, use:["Tinned mushrooms, drained.","Leave them out and add extra onion or peas."]},
  {k:"rice", have:"Rice", m:/\brice\b/i, use:["Couscous (just add boiling water, 5 minutes).","Pasta or mashed potato."]},
  {k:"lasagne", have:"Lasagne sheets", m:/lasagne sheets|lasagna sheets/i, use:["Wraps (tortillas), cut to fit the dish.","Cooked short pasta: mix it with the mince and top with cheese sauce."]},
  {k:"pasta", have:"That pasta shape", m:/\bpasta\b|spaghetti|penne|macaroni|farfalle|tagliatelle|tortellini|noodles/i, use:["Any pasta works. Cook it for the time on its own packet."]},
  {k:"wraps", have:"Wraps", m:/\bwraps?\b|tortilla|taco shells?/i, use:["Pita bread or roti.","Soft bread rolls."]},
  {k:"pastry", have:"Puff pastry", m:/pastry/i, use:["Mashed potato on top, like a cottage pie.","Toast slices, buttered, laid on top and baked."]},
  {k:"mayo", have:"Mayonnaise", m:/mayo/i, use:["Plain yoghurt + a squeeze of lemon + a pinch of salt."]},
  {k:"vanilla", have:"Vanilla essence", m:/vanilla/i, use:["Leave it out, or add ½ tsp cinnamon."]},
  {k:"veg", have:"Fresh vegetables", m:/\bveg\b|carrots?|peas|pepper|broccoli|butternut|courgette|sweetcorn/i, use:["Frozen mixed veg or frozen peas, straight from the freezer.","Tinned sweetcorn or peas, drained."]}
];
function mySwaps(){ return all("swap").sort((a,b) => String(a.have).localeCompare(String(b.have))); }
// The swap for one ingredient line (own swaps win)
function swapFor(line){
  const s = String(line || "").toLowerCase();
  for (const o of mySwaps()){ const w = String(o.have || "").toLowerCase().trim(); if (w && s.includes(w)) return {have:o.have, use:[o.use], own:true}; }
  // ignore words in brackets such as "(optional)" or "(or 2 tsp from a jar)"
  const core = s.replace(/\([^)]*\)/g, "");
  return SWAPS.find(x => x.m.test(core)) || null;
}
function swapBox(sw){
  return h("div",{class:"swap-box"}, h("div",{class:"swap-h"}, "Instead of " + sw.have.toLowerCase().replace(/ \(.*\)$/, "") + ", use:"),
    h("ul",null, sw.use.map(u => h("li",null,u))));
}
// One ingredient line with a ↔ Swap button
function ingLi(line){
  const sw = swapFor(line);
  if (!sw) return h("li",null,line);
  const li = h("li",{class:"ing-li"}, h("span",null,line), " ");
  const b = h("button",{type:"button",class:"swap-btn","aria-expanded":"false",onclick:e=>{ e.preventDefault(); e.stopPropagation();
    const open = li.querySelector(".swap-box"); if (open){ open.remove(); b.setAttribute("aria-expanded","false"); return; }
    li.append(swapBox(sw)); b.setAttribute("aria-expanded","true"); }}, "↔ Swap");
  li.insertBefore(b, li.lastChild.nextSibling); return li;
}
function swapCards(){
  const q = (window.__swapQ || "").toLowerCase().trim();
  const listBox = h("div",{class:"list swap-list"});
  const draw = () => {
    const qq = (window.__swapQ || "").toLowerCase().trim();
    const mine = mySwaps().filter(o => !qq || (o.have + " " + o.use).toLowerCase().includes(qq));
    const built = SWAPS.filter(x => !qq || (x.have + " " + x.use.join(" ")).toLowerCase().includes(qq));
    listBox.replaceChildren(
      ...mine.map(o => h("details",{class:"item swap-item c-cooking",style:"display:block"},
        h("summary",null, h("b",null,"No " + o.have + "?"), h("span",{class:"chip cat",style:"margin-left:8px"},"Mine")),
        h("div",{class:"swap-box"}, h("ul",null,h("li",null,o.use))),
        h("div",{class:"row"}, h("button",{type:"button",class:"btn ghost small danger",onclick:()=>del(o.id)},"Delete")))),
      ...built.map(x => h("details",{class:"item swap-item c-cooking",style:"display:block"},
        h("summary",null, h("b",null,"No " + x.have.replace(/ \(.*\)$/, "").toLowerCase().replace(/^./, c => c.toUpperCase()) + "?")),
        h("div",{class:"swap-box"}, h("ul",null, x.use.map(u => h("li",null,u)))))),
      (!mine.length && !built.length) ? h("div",{class:"muted small"},"No swap for that yet. Add your own below.") : null);
  };
  const search = h("input",{type:"search",placeholder:"What don't you have? e.g. cream",value:window.__swapQ || "",oninput:e=>{ window.__swapQ = e.target.value; draw(); }});
  draw();
  const have = h("input",{placeholder:"I don't have… (e.g. feta)"}), use = h("input",{placeholder:"Use this instead… (e.g. crumbled cheddar)"});
  const add = h("form",{class:"swap-add",onsubmit:async e=>{ e.preventDefault(); const a = have.value.trim(), b = use.value.trim(); if (!a || !b){ toast("Fill in both boxes"); return; }
    await put("swap-" + Date.now().toString(36), {kind:"swap", have:a, use:b}); toast("Swap saved"); }},
    have, use, h("button",{type:"submit",class:"btn primary"},"Save my swap"));
  const c1 = h("div",{class:"card c-cooking","data-tab":"swaps"}, h("h2",null,"Ingredient swaps"),
    h("p",{class:"muted small",style:"margin-top:0"},"Don't have something? Find what to use instead. In every recipe, tap ↔ Swap next to an ingredient."),
    search, listBox);
  const c2 = h("div",{class:"card c-cooking","data-tab":"swaps"}, h("h2",null,"Add your own swap"),
    h("p",{class:"muted small",style:"margin-top:0"},"Your swaps also show next to that ingredient in recipes."), add);
  return [c1, c2];
}

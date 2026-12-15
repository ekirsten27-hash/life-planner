/* ---------- A real photo for every cooking step ----------
   Each step is matched to a kind of cooking action (frying onion, browning mince, layering
   lasagne sheets…) and shows a real photo of that action. Steps about serving, resting or
   cooling show the finished dish. Unsplash photo ids, picked by their descriptions. */
const STEP_PHOTO = {
  oven:      ["1623114112815-74a4b9fe505d", "Heat the oven"],
  intoOven:  ["1575219799974-8c4264b905f8", "Into the oven"],
  casserole: ["1634870487473-15874d3a0f35", "Baking in the oven"],
  lasBake:   ["1792354382800-ddef537c5da7", "Lasagne baking"],
  lasSheets: ["1792354266105-0741a7095826", "Lasagne sheets"],
  sauceOnTop:["1792354318843-20bb6a6a665f", "White sauce on top"],
  whiteSauce:["1771905782192-bf8358926386", "Whisk the sauce"],
  chopOnion: ["1760445529170-73a54a6961d5", "Chop the onion"],
  chop:      ["1514986888952-8cd320577b68", "Chop"],
  fryOnion:  ["1710235951341-97d07721170b", "Fry the onion"],
  meatPan:   ["1717322738687-237189b80ac9", "Brown the meat"],
  tomato:    ["1752627559682-9b7f0f0ded4e", "Tomato sauce"],
  sauceDish: ["1715733593146-93c3461765b8", "Meat sauce"],
  potStove:  ["1722380195960-c87161dc74da", "Simmer in the pot"],
  curry:     ["1786114621205-f749474d9f2c", "Curry"],
  pasta:     ["1576698961197-48ba14d8265c", "Cook the pasta"],
  pastaPot:  ["1602738111450-ca565706aab5", "Cooked pasta"],
  rice:      ["1577110058859-74547db40bc0", "Rice"],
  potBoil:   ["1651959642943-22431d6f7267", "Boil the potatoes"],
  mash:      ["1707616954324-99c89a78a20d", "Mash"],
  peel:      ["1767121947913-a310610e8f2c", "Peel"],
  whiskEgg:  ["1771795533816-d2da398b1e9f", "Whisk the eggs"],
  mixBowl:   ["1675179181660-b60e72317c9a", "Mix in a bowl"],
  flour:     ["1760445528355-19c965df8d4d", "Flour"],
  grate:     ["1760445528698-a507aa8219cc", "Cheese on top"],
  pizzaSauce:["1776136737895-ba24b7554cb4", "Spread the sauce"],
  pizzaCheese:["1785063501133-2d044e5831b8", "Add the cheese"],
  chickenPan:["1764212942831-a0119af98d0c", "Fry the chicken"],
  steak:     ["1708414768203-b8745ab86d86", "Steak in the pan"],
  vegPan:    ["1751151497813-1280d81b5312", "Veg in the pan"],
  wok:       ["1464500650248-1a4b45debb9f", "Stir-fry"],
  blender:   ["1622818426197-d54f85b88690", "Blend"],
  pour:      ["1775326726034-dd3d4cb0898a", "Pour"],
  pancake:   ["1723691802547-b79f65c16b5f", "In the pan"],
  toast:     ["1584776296944-ab6fb57b0bdd", "Toast"],
  bread:     ["1608266400306-3e699423dc53", "Bread"],
  fruit:     ["1652800592472-9b5598b3d3c3", "Cut the fruit"],
  banana:    ["1526364163643-89e30b8fcb70", "Banana"],
  muffinTin: ["1678283006889-ba46c514f39e", "Muffin tray"],
  tray:      ["1499889808931-317a0255c0e9", "Baking tray"],
  boiledEgg: ["1577111064880-4601019411fe", "Boiled egg"],
  microwave: ["1596552183299-000ef779e88d", "Microwave"],
  rawMeat:   ["1612078894671-f11ba41d713e", "Shape the meat"],
  fishOven:  ["1717465962264-517140fe69b1", "Fish in the oven"]
};
// First match wins. Each rule: [test on the step, photo key]. Recipe-specific rules come first.
const STEP_RULES = [
  [(s, n) => /lasagn/i.test(n) && /bake/i.test(s), "lasBake"],
  [(s, n) => /lasagn/i.test(n) && /^bottom|bottom of the/i.test(s), "sauceDish"],
  [(s, n) => /lasagn/i.test(n) && /^top|top layer|rest of the cheese sauce/i.test(s), "sauceOnTop"],
  [(s, n) => /lasagn/i.test(n) && /sheets/i.test(s), "lasSheets"],
  [(s, n) => /lasagn/i.test(n) && /grated cheese/i.test(s), "grate"],
  [(s, n) => /pizza/i.test(n) && /spread the sauce/i.test(s), "pizzaSauce"],
  [(s, n) => /pizza/i.test(n) && /cheese/i.test(s) && !/bake/i.test(s), "pizzaCheese"],
  [s => /^(heat|preheat) the oven[^.]*\.?$/i.test(s.trim()) || /^heat the oven[^.]*(and|\.)\s*(grease|line)/i.test(s), "oven"],
  [s => /\b(blend|blender)\b/i.test(s), "blender"],
  [s => /\bwok\b|stir-fry/i.test(s), "wok"],
  [s => /\bsteaks?\b/i.test(s) && /\b(pan|cook)/i.test(s), "steak"],
  [s => /\bfish\b|\bhake\b|fillet/i.test(s) && /\bbake\b/i.test(s), "fishOven"],
  [s => /muffin|mini muffin/i.test(s), "muffinTin"],
  [s => /lasagne sheets/i.test(s), "lasSheets"],
  [s => /\b(cheese sauce|white sauce)\b/i.test(s) && /\b(make|whisk|melt)/i.test(s), "whiteSauce"],
  [s => /melt the butter|melt butter/i.test(s) && /flour/i.test(s), "whiteSauce"],
  [s => /\bwhisk/i.test(s) && /\begg/i.test(s), "whiskEgg"],
  [s => /\bwhisk/i.test(s), "whiteSauce"],
  [s => /\bboil the egg|boil the eggs/i.test(s), "boiledEgg"],
  [s => /\bpancake|batter\b.*\b(pan|swirl|flip)|\bflip\b/i.test(s), "pancake"],
  [s => /microwave/i.test(s), "microwave"],
  [s => /^peel\b/i.test(s.trim()), "peel"],
  [s => /\b(mash|mashed)\b/i.test(s) && /banana/i.test(s), "banana"],
  [s => /\b(mash|mashed)\b/i.test(s) && /potato|mash the potatoes|and mash/i.test(s), "mash"],
  [s => /^mash\b|\bmash (it|or blend|a little)\b/i.test(s), "mash"],
  [s => /\b(boil|simmer)\b[^.]*\bpotato/i.test(s) && !/mince|lentil|chicken|tomato/i.test(s), "potBoil"],
  [s => /\b(cut|slice)\b[^.]*\b(fruit|apple|pear|banana|strawberr|mango)/i.test(s), "fruit"],
  [s => /^(chop|cut|slice|core|peel and cube|shred|dice)\b/i.test(s.trim()), "chop"],
  [s => /melt the butter/i.test(s) && !/flour|onion/i.test(s), "vegPan"],
  [s => /\b(cook|boil)\b[^.]*\b(pasta|spaghetti|macaroni|noodles|penne|tortellini|farfalle|fettuccine|fusilli|shells|linguine)\b(?! sauce)/i.test(s), "pasta"],
  [s => /\b(pasta|spaghetti|macaroni|noodles|penne|tortellini|farfalle|fettuccine|fusilli|shells|linguine)\b(?! sauce)/i.test(s), "pastaPot"],
  [s => /\b(start|cook) the rice|\bthe rice\b.*\b(water|milk|stir)/i.test(s), "rice"],
  [s => { const c = s.split(/[.,;]/)[0]; return /onion/i.test(c) && /\b(fry|soften|melt)/i.test(c); }, "fryOnion"],
  [s => /\bsteaks?\b/i.test(s), "steak"],
  [s => /maize meal|maltabella/i.test(s), "potStove"],
  [s => /^season the (chops|ribs|lamb|beef)/i.test(s.trim()), "rawMeat"],
  [s => /sauce powder|soup powder/i.test(s) && /\bmilk\b/i.test(s), "whiteSauce"],
  [s => /grill until golden/i.test(s), "casserole"],
  [s => /beaten egg/i.test(s), "whiskEgg"],
  [s => /\bmince\b/i.test(s) && /\b(brown|fry|add)\b/i.test(s), "meatPan"],
  [s => /^brown\b|\bbrown (them|it)\b/i.test(s), "meatPan"],
  [s => /\btray\b|spread out in one layer|baking paper/i.test(s) && !/\b(fry|pan)\b/i.test(s), "tray"],
  [s => /\bshape\b|\broll into\b/i.test(s) || (/\b(mince|meatballs?|patties)\b/i.test(s) && /\bmix\b/i.test(s)), "rawMeat"],
  [s => /\bchicken\b/i.test(s) && /\b(fry|pan|season|brown|cook until)\b/i.test(s), "chickenPan"],
  [s => /\b(beef|lamb|sausages?|chops|wors|meat)\b/i.test(s) && /\b(brown|fry|pan)\b/i.test(s), "meatPan"],
  [s => /curry/i.test(s), "curry"],
  [s => /\b(tomato|tomatoes|tomato paste|tomato sauce)\b/i.test(s) && /simmer|stir in|add/i.test(s), "tomato"],
  [s => /\bsauce\b/i.test(s) && /\bspread\b/i.test(s), "pizzaSauce"],
  [s => /\b(fish|fillet|hake|salmon)\b/i.test(s.split(/[.;]/)[0]) && !/grill until/i.test(s), "fishOven"],
  [s => /\b(grate|grated cheese|sprinkle[^.]*cheese|top with[^.]*cheese|cheese on top)\b/i.test(s), "grate"],
  [s => /fruit slices/i.test(s), "fruit"],
  [s => /\btoast|\bbread\b|sandwich|butter (one|each) side|\bslices\b|spatula/i.test(s.split(/[.;]/)[0]), "toast"],
  
  [s => /\b(flour|baking powder|bicarb)\b/i.test(s), "flour"],
  [s => /\b(simmer|boil)\b/i.test(s), "potStove"],
  [s => /\blid on|low heat|\bon low\b|warm the milk|heat the rest of the milk|keep adding water|cook another|while stirring/i.test(s), "potStove"],
  [s => /\bfry\b|\bpan\b/i.test(s) || (/\bgarlic\b/i.test(s) && !/^mix/i.test(s.trim())), "vegPan"],
  [s => /\bpour\b/i.test(s) && /\b(cup|mould|glass|milk)\b/i.test(s), "pour"],
  [s => /\b(bake|roast|grill)\b/i.test(s) && /\b(tray|tin)\b/i.test(s), "tray"],
  [s => /\b(bake|roast|oven)\b/i.test(s), "casserole"],
  [s => /^(stir in|add the spice)\b/i.test(s.trim()), "potStove"],
  [s => /\b(mix|stir|toss|whisk|combine|bowl)\b/i.test(s), "mixBowl"]
];
const STEP_DISH = /^(serve|eat|cool|rest|cut (it|them|into|hers)|halve|keep|freeze|chill|leftovers|no sugar|only give|the banana|pour into her|take hers)\b/i;
function stepPhotoKey(step, name){
  const s = String(step || "");
  if (STEP_DISH.test(s.trim())) return "dish";
  for (const [t, k] of STEP_RULES){ try { if (t(s, name || "")) return k; } catch(e){} }
  return "dish";
}
function stepPic(step, name, big){
  const k = stepPhotoKey(step, name);
  const box = h("div",{class:"step-pic" + (big ? " big" : "")});
  if (k === "dish"){
    const dp = foodPic(name, big); dp.classList.add("step-dish");
    box.append(dp, h("span",{class:"step-cap"}, "How it looks"));
    return box;
  }
  const [id, label] = STEP_PHOTO[k];
  const img = h("img",{alt:label, loading:"lazy", decoding:"async"});
  img.onerror = () => { const dp = foodPic(name, big); box.replaceChildren(dp, h("span",{class:"step-cap"}, "How it looks")); };
  img.src = "https://images.unsplash.com/photo-" + id + "?w=" + (big ? 720 : 360) + "&q=70&auto=format&fit=crop";
  box.append(img, h("span",{class:"step-cap"}, label));
  return box;
}
// Numbered steps, each with its picture
function stepList(r){
  const name = r.name || r.title || "";
  const steps = (Array.isArray(r.steps) ? r.steps : String(r.steps || "").split(/\n+/)).map(x => String(x).replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);
  return h("ol",{class:"step-list"}, steps.map((s, i) => h("li",{class:"step-row"},
    stepPic(s, name), h("div",{class:"step-txt"}, h("b",{class:"step-n"}, "Step " + (i + 1)), h("span",null, s)))));
}

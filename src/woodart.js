/* ===== Woodland art headers (15 Dec 2026) =====
   El's six woodland illustrations at the top of their matching sections.
   Wide: the square picture sits on the right, its dark left edge fading into
   a matching colour behind the heading. Narrow: heading on top, picture below. */
const WOOD_ART = {
  today:   {bg:"#0f1c1e", pos:"55% 40%"},
  calendar:{bg:"#1b291e", pos:"60% 40%", sub:"Appointments, birthdays and important days"},
  tasks:   {bg:"#242012", pos:"50% 72%", sub:"One small thing at a time"},
  daughter: {bg:"#1b2a22", pos:"68% 30%", sub:"School, health,\nmilestones and family"},
  money:    {bg:"#18231d", pos:"62% 32%", sub:"Budget, bills, savings"},
  mind:     {bg:"#172126", pos:"62% 38%", sub:"Breathe, meditate,\nrewire your brain"},
  medical:  {bg:"#17231f", pos:"58% 32%", sub:"Medicines, health\nand appointments"},
  zubi:     {bg:"#18231d", pos:"58% 32%", sub:"Vet, medicine, tips"},
  share:    {bg:"#17231f", pos:"50% 45%", sub:"Send info to family"},
  sell:     {bg:"#1a211c", pos:"62% 32%", sub:"To sell and wishlist"},
  car:      {bg:"#18231d", pos:"68% 28%", sub:"Services, licence, km"},
  documents:{bg:"#18211c", pos:"64% 36%", sub:"IDs, cards, papers"},
  passwords:{bg:"#18221d", pos:"58% 28%", sub:"Locked password\nvault"},
  food:     {bg:"#18231d", pos:"62% 32%", sub:"Meals, shopping,\npantry, recipes"},
  move:     {bg:"#18231d", pos:"70% 32%", sub:"Walks, workouts,\nweekly goal"},
  focus:    {bg:"#0b2b2c", pos:"60% 45%", sub:"Put your phone down\nand grow a plant"},
  vision:   {bg:"#0d2a29", pos:"70% 50%", sub:"Your dreams, in\nphotos and words"},
  critters: {bg:"#0b2b2c", pos:"72% 42%", sub:"Woodland friends\nyou've found"},
  week:     {bg:"#17211c", pos:"60% 30%", sub:"How last week went"},
  review:   {bg:"#141f22", pos:"60% 34%", sub:"How the month went"}
};
/* Round face icons for the More menu rows (pre-cropped to each animal's face) */
const WOOD_ICON = ["calendar","daughter","zubi","share","money","sell","car","documents","passwords","food","move","mind","focus","vision","critters","week","review"];
function applyWoodIcons(){
  document.querySelectorAll("a.more-row").forEach(a => {
    const k = (a.getAttribute("href") || "").slice(1), ico = a.querySelector(".ico");
    if (!WOOD_ICON.includes(k) || !ico || ico.dataset.art === k) return;
    ico.dataset.art = k; ico.classList.add("art-ico");
    ico.replaceChildren(h("img",{src:"icons/art/icon-"+k+".jpg",alt:"",width:"96",height:"96",decoding:"async"}));
  });
}
function applyWoodArt(){
  const v = current(), a = WOOD_ART[v], view = $("section.view");
  if (!a || !view) return;
  const sc = view.querySelector(".v-scene");
  if (!sc || sc.dataset.art === v) return;
  sc.dataset.art = v;
  sc.classList.add("art-head");
  sc.style.setProperty("--art-bg", a.bg);
  if (!sc.querySelector(".v-txt")){
    const nav = document.querySelector('nav.tabs a[href="#'+v+'"]');
    const ttl = (nav && nav.textContent) || ($("header.top h1") || {}).textContent || TITLES[v] || "";
    sc.append(h("div",{class:"v-txt"}, h("b",null, ttl.trim().replace(/-/g,"\u2011")), h("span",{style:"white-space:pre-line"}, a.sub)));
  }
  sc.append(h("img",{class:"art-img",src:"icons/art/"+v+".jpg",alt:"",loading:"eager",style:"object-position:"+a.pos}));
}
const _renderWood = render;
render = function(){ _renderWood(); applyWoodArt(); applyWoodIcons(); };
const _enhanceWood = enhanceView;
enhanceView = function(root){ _enhanceWood(root); applyWoodArt(); applyWoodIcons(); };

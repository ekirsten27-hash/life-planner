/* ===== Woodland art headers (15 Dec 2026) =====
   El's six woodland illustrations at the top of their matching sections.
   Wide: the square picture sits on the right, its dark left edge fading into
   a matching colour behind the heading. Narrow: heading on top, picture below. */
const WOOD_ART = {
  today:   {bg:"#0f1c1e", pos:"55% 40%"},
  calendar:{bg:"#1b291e", pos:"60% 40%", sub:"Appointments, birthdays and important days"},
  tasks:   {bg:"#242012", pos:"50% 72%", sub:"One small thing at a time"},
  daughter:{bg:"#1c2a21", pos:"55% 55%", sub:"School, health, milestones and family"},
  money:   {bg:"#191e17", pos:"70% 38%", sub:"Budget, bills and savings goals"},
  mind:    {bg:"#151d20", pos:"55% 72%", sub:"Breathe, meditate and reflect"}
};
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
    sc.append(h("div",{class:"v-txt"}, h("b",null, ttl.trim()), h("span",null, a.sub)));
  }
  sc.append(h("img",{class:"art-img",src:"icons/art/"+v+".jpg",alt:"",loading:"eager",style:"object-position:"+a.pos}));
}
const _renderWood = render;
render = function(){ _renderWood(); applyWoodArt(); };
const _enhanceWood = enhanceView;
enhanceView = function(root){ _enhanceWood(root); applyWoodArt(); };

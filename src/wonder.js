/* ===== More magical touches (22 Dec): ideas 107 to 111 =====
   Zubi trots by when the day is ticked off, fairy dust, a daily leaf, a wishing star and forest depth.
   El has epilepsy and gets nauseous, so everything is slow, fades in and out, and never flashes.
   "Stop all movement" (lp-still, see shim.js) switches off every moving thing in the app. */
const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wonderOn = k => lsGet("lp-" + k, "1") === "1";
const wonderHour = () => new Date().getHours();
// Nothing starts over an open form, the dark episode screen, move mode, or a visiting creature
const wonderQuiet = () => !document.hidden && !$("#dlg").open && !document.querySelector(".toast, .ep-voice, .critter-win, .wonder[data-wonder]") && !(typeof ARRMODE !== "undefined" && ARRMODE);
function whenQuiet(fn, tries){ if (wonderQuiet()) fn(); else if (tries > 0) setTimeout(() => whenQuiet(fn, tries - 1), 1500); }
// How far the tab bar reaches up from the bottom (0 on computers, where it is at the top)
function floorGap(){ const n = $("nav.tabs"), r = n && n.getBoundingClientRect(); return r && r.height && r.top > innerHeight / 2 ? innerHeight - r.top : 0; }
function setStill(on){
  lsSet("lp-still", on ? "1" : "0"); document.documentElement.classList.toggle("lp-still", on);
  if (on){ document.querySelectorAll(".trot, .dust, .wish-star, .confetti, .ffly").forEach(e => e.remove()); document.querySelectorAll(".day-leaf").forEach(e => { e.classList.remove("fall"); delete e.dataset.wonder; }); tiltReset(); }
  if (window.LP_SCENE && LP_SCENE.wake) LP_SCENE.wake();
  render();
  toast(on ? "All movement is off." : "The forest is moving again.");
}

/* ---------- 107: Zubi trots across when the day is ticked off ---------- */
const TROT_FRAMES = 16, TROT_STRIDE = .536;   // one full stride covers .536 of the dog's own width, so the paws don't slide
async function trot(){
  if (isStill() || document.querySelector(".trot")) return false;
  const pic = new Image(); pic.src = "icons/art/zubi-trot.webp";
  try { await pic.decode(); } catch(e){ return false; }
  if (document.querySelector(".trot")) return false;
  const w = innerWidth >= 820 ? 250 : 180, dog = h("div",{class:"trot-dog"}), box = h("div",{class:"wonder trot","aria-hidden":"true","data-wonder":"trot"}, dog);
  box.style.width = w + "px"; box.style.bottom = floorGap() + 6 + "px"; box.style.transform = "translateX(" + -w + "px)";
  document.body.append(box);
  const speed = w * .62, far = innerWidth + w * 1.1; let x = -w, last = performance.now(), shown = -1;
  requestAnimationFrame(function step(now){
    if (!box.isConnected) return;
    x += speed * Math.min(.05, Math.max(0, now - last) / 1000); last = now;
    if (x > far){ box.remove(); return; }
    const f = Math.floor(((x + w) / (w * TROT_STRIDE) % 1) * TROT_FRAMES);
    if (f !== shown){ shown = f; dog.style.backgroundPosition = (f % 4) * 100 / 3 + "% " + Math.floor(f / 4) * 100 / 3 + "%"; }
    box.style.transform = "translateX(" + x.toFixed(1) + "px)";
    requestAnimationFrame(step);
  });
  return true;
}
// Ticked off = every dose taken and nothing due today still open
function dayTicked(){
  const t = todayStr(), taken = dosesFor(t);
  return doseMeds().every(m => medTimes(m).every(s => taken[m.id + "_" + s])) && !all("task").some(x => !x.done && x.due === t);
}
{
  const _putTrot = put;
  put = async function(id, data){
    const before = items.get(id) || null, r = await _putTrot(id, data);
    try {
      const t = todayStr(), n = d => Object.keys((d && d.taken) || {}).length;
      const dose = data && data.kind === "doses" && data.date === t && n(data) > n(before);
      const task = data && data.kind === "task" && data.done && !(before && before.done) && ((data.due && data.due <= t) || !all("task").some(x => !x.done && x.id !== id));
      // the list updates just after saving, and the sparkle goes first
      if (r && (dose || task) && wonderOn("trot") && lsGet("lp-trot-day", "") !== t) setTimeout(() => {
        if (lsGet("lp-trot-day", "") === t || !dayTicked()) return;
        whenQuiet(async () => { if (lsGet("lp-trot-day", "") !== t && dayTicked() && await trot()) lsSet("lp-trot-day", t); }, 40);
      }, 2200);
    } catch(e){}
    return r;
  };
}

/* ---------- 108: fairy dust follows your finger ---------- */
(function(){
  let cv = null, c = null, bits = [], lx = null, ly = 0, lastAt = 0, spots = null, D = 1;
  function spot(rgb){ const s = document.createElement("canvas"); s.width = s.height = 48; const g = s.getContext("2d"), r = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    r.addColorStop(0, "rgba(255,252,238,.95)"); r.addColorStop(.16, "rgba(" + rgb + ",.8)"); r.addColorStop(.5, "rgba(" + rgb + ",.18)"); r.addColorStop(1, "rgba(" + rgb + ",0)"); g.fillStyle = r; g.fillRect(0, 0, 48, 48); return s; }
  function open(){
    spots = spots || ["255,214,130", "255,236,190", "170,240,215", "255,190,220"].map(spot);
    cv = h("canvas",{class:"wonder dust","aria-hidden":"true"}); D = Math.min(1.5, devicePixelRatio || 1); cv.width = innerWidth * D; cv.height = innerHeight * D; c = cv.getContext("2d"); document.body.append(cv); requestAnimationFrame(step);
  }
  function move(x, y, target){
    if (!wonderOn("dust") || isStill() || $("#dlg").open || document.querySelector(".ep-voice") || (typeof ARRMODE !== "undefined" && ARRMODE) || (target && target.closest && target.closest("input,textarea,select"))){ lx = null; return; }
    const now = performance.now(); if (lx === null || now - lastAt > 400){ lx = x; ly = y; lastAt = now; return; }
    lastAt = now; const d = Math.hypot(x - lx, y - ly); if (d < 13) return;
    const n = Math.min(3, Math.floor(d / 13));
    for (let i = 1; i <= n && bits.length < 45; i++) bits.push({x:lx + (x - lx) * i / n + (Math.random() - .5) * 14, y:ly + (y - ly) * i / n + (Math.random() - .5) * 14, vx:(Math.random() - .5) * 10, vy:6 + Math.random() * 12, s:9 + Math.random() * 14, b:now, l:1100 + Math.random() * 900, k:Math.floor(Math.random() * 4)});
    lx = x; ly = y; if (!cv && bits.length) open();
  }
  function step(now){
    if (!cv) return;
    bits = bits.filter(p => now - p.b < p.l);
    if (!bits.length || !cv.isConnected){ cv.remove(); cv = null; bits = []; return; }
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight); c.globalCompositeOperation = "lighter";
    for (const p of bits){ const q = Math.max(0, now - p.b) / p.l, s = p.s * (1 - q * .4), t = q * p.l / 1000; c.globalAlpha = Math.min(1, q / .18) * (1 - q); c.drawImage(spots[p.k], p.x + p.vx * t - s, p.y + p.vy * t - s, s * 2, s * 2); }
    requestAnimationFrame(step);
  }
  const o = {passive:true};
  addEventListener("touchstart", e => { lx = null; }, o);
  addEventListener("touchmove", e => { const t = e.touches[0]; if (t && e.touches.length === 1) move(t.clientX, t.clientY, e.target); }, o);
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") move(e.clientX, e.clientY, e.target); }, o);
})();

/* ---------- 109: one leaf a day, with a kind message ---------- */
const LEAF_SAY = [
  "You are doing better than you think.", "Small steps still take you through the forest.", "Rest is part of growing.", "You don't have to do it all today.", "Someone is glad you are here.",
  "Be as gentle with yourself as you are with others.", "One good thing is enough for today.", "Slow is still moving.", "You have come through every hard day so far.", "Let today be simple.",
  "Your best changes from day to day, and that's fine.", "The little things you do matter.", "Take a breath. There is time.", "You are allowed to begin again.", "Even the tallest tree started small.",
  "It's fine to ask for help.", "You bring warmth wherever you go.", "Some days, showing up is the win.", "Be proud of something small today.", "Quiet days count too.",
  "You are more than your to-do list.", "Good things are growing, even where you can't see them.", "You are loved on the messy days too.", "Leave a little room for joy.", "The sun finds its way through the leaves.",
  "Do the next kind thing.", "You can put it down for a while.", "Your ideas are worth making.", "A soft heart is a strong one.", "Notice one beautiful thing today.",
  "You are allowed to change your mind.", "Nobody blooms all year round.", "You make ordinary days special.", "Tomorrow can wait until tomorrow.", "Trust how far you've come.",
  "Drink some water, stretch, and smile at something.", "What you made today is enough.", "Hold on to what makes you feel light.", "You are somebody's favourite person.", "There is no rush here.",
  "Let something be easy today.", "Your story still has lovely pages to come.", "You can be both tired and amazing.", "Courage can be very quiet.", "Say something kind to yourself.",
  "The path shows itself as you walk.", "You have a gift for noticing beauty.", "Every leaf falls in its own time.", "You did something right today.", "Home is wherever you are loved.",
  "It's fine to say no.", "A little progress is still progress.", "You are braver than you feel.", "May today surprise you kindly.", "Look how much you carry, and how gently.",
  "The forest is quiet, and so may you be.", "Someone smiles when they think of you.", "Today is a fresh page.", "You are exactly enough."
];
const leafDay = () => Math.round(Date.UTC(...todayStr().split("-").map((n, i) => i === 1 ? n - 1 : +n)) / 864e5);
const leafPic = () => h("span",{class:"leaf-pic",style:"--n:" + leafDay() % 5,"aria-hidden":"true"});
let leafFell = "";
function leafShow(force){
  const t = todayStr(), old = $(".day-leaf");
  if (!force && (!wonderOn("leaf") || lsGet("lp-leaf-read", "") === t || current() !== "today" || document.querySelector(".ep-voice"))){ if (old) old.remove(); return; }
  if (old){ old.style.bottom = floorGap() + 4 + "px"; if (!force) return; old.remove(); }
  const fall = !isStill() && (force || leafFell !== t);
  if (fall && !force && !wonderQuiet()) return;   // tried again on the next tick
  leafFell = t;
  const b = h("button",{type:"button",class:"wonder day-leaf" + (fall ? " fall" : ""),"aria-label":"Today's leaf: a kind message",onclick:leafOpen}, leafPic());
  if (fall){ b.dataset.wonder = "leaf"; setTimeout(() => { b.classList.remove("fall"); delete b.dataset.wonder; }, 11200); }
  b.style.bottom = floorGap() + 4 + "px"; document.body.append(b);
}
function leafOpen(){
  const say = LEAF_SAY[leafDay() % LEAF_SAY.length], f = $("#dlg-form");
  lsSet("lp-leaf-read", todayStr()); document.querySelectorAll(".day-leaf").forEach(e => e.remove());
  f.replaceChildren(h("div",{class:"leaf-card"}, leafPic(), h("div",{class:"leaf-say"}, say),
    h("div",{class:"row",style:"justify-content:center"},
      h("button",{type:"button",class:"btn",onclick:async()=>{ $("#dlg").close(); if (await put("dream-leaf-" + todayStr(), {kind:"dream", note:say, at:Date.now()})) toastBtn("Kept on your vision board.", "See it", () => { location.hash = "#vision"; }); }},"Keep it"),
      h("button",{type:"submit",class:"btn primary"},"Thank you"))));
  f.onsubmit = e => { e.preventDefault(); $("#dlg").close(); }; $("#dlg").showModal();
}

/* ---------- 110: a wishing star in the evening ---------- */
const starNight = () => ymd(new Date(Date.now() - 6 * 36e5));   // the small hours still belong to last night
const starGet = () => { let s = {}; try { s = JSON.parse(lsGet("lp-star-seen", "{}")) || {}; } catch(e){} return s.night === starNight() ? s : {night:starNight(), n:0, at:0}; };
const starSet = s => lsSet("lp-star-seen", JSON.stringify(s));
function starFly(){
  if (isStill() || document.querySelector(".wish-star")) return;
  const W = innerWidth, top = innerHeight * .16, dip = Math.min(150, innerHeight * .2), T = 12000;
  const b = h("button",{type:"button",class:"wonder wish-star","data-wonder":"star","aria-label":"A shooting star. Tap to make a wish",onclick:()=>{ b.remove(); makeWish(); }}, h("i"), h("span",{class:"star-shape"}));
  document.body.append(b); let q = 0, last = performance.now();
  requestAnimationFrame(function step(now){
    if (!b.isConnected) return;
    q += Math.min(60, Math.max(0, now - last)) / T; last = now; if (q >= 1){ b.remove(); return; }
    const x = -60 + (W + 20) * q, y = top + dip * q * q;
    b.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    b.style.setProperty("--tail", (Math.atan2(2 * dip * q, W + 20) * 57.3).toFixed(1) + "deg");
    b.style.opacity = Math.min(1, q / .14, (1 - q) / .16).toFixed(3);
    requestAnimationFrame(step);
  });
}
function makeWish(){
  openForm("Make a wish", [{k:"note", l:"I wish for…", ph:"Close your eyes first", req:true}], null, async o => {
    if (!await put("dream-" + uid(), {kind:"dream", note:o.note, wish:true, at:Date.now()})) return;
    starSet({...starGet(), made:true});
    if (current() === "vision") toast("Your wish is on your board."); else toastBtn("Your wish is on your vision board.", "See it", () => { location.hash = "#vision"; });
  });
}
{
  const _viewVisionWish = viewVision;
  viewVision = function(){ return _viewVisionWish().concat(h("button",{type:"button",class:"btn wish-btn","data-k":"make-wish",onclick:makeWish}, h("span",{class:"star-shape","aria-hidden":"true"}), "Make a wish")); };
  VIEWS.vision = viewVision;
}
const wonderSince = Date.now();
setInterval(() => {
  if (document.hidden || !loaded || Date.now() - wonderSince < 3000) return;
  leafShow();
  const hr = wonderHour(), s = starGet();
  if ((hr >= 17 || hr < 5) && wonderOn("star") && !isStill() && current() === "today" && !s.made && s.n < 3 && Date.now() - wonderSince > 25000 && Date.now() - s.at > 240000 && wonderQuiet()){
    starSet({...s, n:s.n + 1, at:Date.now()}); starFly();
  }
}, 2000);

/* ---------- 111: the forest shifts a little as you tilt your phone ----------
   At most 9 pixels, heavily smoothed and speed-limited, and it settles back to the middle by itself. */
let tiltReset = () => {};
(function(){
  let want = null, rest = null, x = 0, y = 0, raf = 0, last = 0;
  const on = () => wonderOn("tilt") && !isStill() && !document.hidden && !document.querySelector(".ep-voice");
  const lim = (v, m) => Math.max(-m, Math.min(m, v));
  const soft = v => Math.abs(v) < .03 ? 0 : v - Math.sign(v) * .03;   // ignore a trembling hand
  function paint(){
    const s = $("#scene"), a = $(".v-scene.art-head .art-img"), z = x || y;
    if (s) s.style.transform = z ? "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px) scale(1.055)" : "";
    if (a) a.style.transform = z ? "translate(" + (-x * .45).toFixed(2) + "px," + (-y * .45).toFixed(2) + "px) scale(1.05)" : "";
    window.LP_TILT = z ? {x:x * .9, y:y * .9} : null;   // scene.js moves the floating lights a little further than the trees
  }
  tiltReset = () => { cancelAnimationFrame(raf); raf = 0; want = rest = null; x = y = 0; paint(); };
  function step(now){
    raf = 0; if (!on() || !want){ tiltReset(); return; }
    const dt = Math.min(.05, Math.max(0, now - last) / 1000); last = now;
    rest.x += (want.x - rest.x) * dt / 6; rest.y += (want.y - rest.y) * dt / 6;
    const tx = lim(soft(want.x - rest.x) * 26, 9), ty = lim(soft(want.y - rest.y) * 22, 9), k = 1 - Math.exp(-dt / .5), m = 11 * dt;
    // never exactly 0, so the picture keeps its slight zoom and doesn't jump
    x = (x + lim((tx - x) * k, m)) || .001; y = (y + lim((ty - y) * k, m)) || .001; paint();
    raf = requestAnimationFrame(step);
  }
  addEventListener("deviceorientation", e => {
    if (e.beta == null || e.gamma == null || !on()) return;
    if (((screen.orientation && screen.orientation.angle) || 0) % 180){ if (want) tiltReset(); return; }
    // the direction of gravity, which stays smooth however the phone is held
    const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180; want = {x:Math.cos(b) * Math.sin(g), y:Math.cos(b) * Math.cos(g)};
    if (!rest) rest = {...want};
    if (!raf){ last = performance.now(); raf = requestAnimationFrame(step); }
  });
})();

/* ---------- Switches: Settings, and one big one in the + menu ---------- */
SET_GROUPS[0][1].unshift("Magic and movement");
{
  const _viewSettingsWonder = viewSettings;
  viewSettings = function(){
    const out = _viewSettingsWonder(), still = lsGet("lp-still", "0") === "1";
    const row = (k, t, d, see) => h("div",{class:"item wonder-row"}, h("label",{class:"row grow",style:"flex-wrap:nowrap"},
      h("input",{type:"checkbox",class:"check",checked:wonderOn(k),onchange:e=>{ lsSet("lp-" + k, e.target.checked ? "1" : "0"); if (k === "tilt"){ tiltReset(); try { if (e.target.checked && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission(); } catch(x){} } if (k === "leaf") leafShow(); }}),
      h("div",{class:"grow"}, h("div",{class:"t"}, t), h("div",{class:"small muted"}, d))),
      see ? h("button",{type:"button",class:"btn small",onclick:()=>{ if (isStill()) toast("Movement is off. Switch it on first."); else if (document.querySelector("[data-wonder]")) toast("One at a time. Wait for this one to finish."); else see(); }},"See it") : null);
    out.unshift(h("div",{class:"card"}, h("h2",null,"Magic and movement"), h("div",{class:"list"},
      h("label",{class:"item"}, h("input",{type:"checkbox",class:"check",checked:still,onchange:e=>setStill(e.target.checked)}), h("div",{class:"grow"}, h("div",{class:"t"},"Stop all movement"), h("div",{class:"small muted"},"Makes the whole app still. Also in the + menu."))),
      row("trot", petName("pet") + " trots by", "When today's doses and tasks are all ticked.", trot),
      row("dust", "Fairy dust", "Follows your finger."),
      row("leaf", "Daily leaf", "One a day on Home, with a kind message.", () => leafShow(true)),
      row("star", "Wishing star", "Crosses Home in the evening. Tap it to make a wish.", starFly),
      row("tilt", "Forest depth", "The forest shifts as you tilt your phone."))));
    return out;
  };
  VIEWS.settings = viewSettings;
  const _quickAddStill = quickAdd;
  quickAdd = function(){
    _quickAddStill(); const g = $("#dlg-form .qa-grid"); if (!g) return; const still = lsGet("lp-still", "0") === "1";
    g.append(h("button",{type:"button",class:"qa c-mind still-qa",onclick:()=>{ $("#dlg").close(); setStill(!still); }}, icon("mind","orb small"), h("span",null, still ? "Start movement" : "Stop all movement")));
  };
}

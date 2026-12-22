
/* ===== v96: clearer text, moving pictures, drag to rearrange, painted look ===== */
const lookName = () => lsGet("lp-look","forest") === "painted" ? "painted" : "forest";
const clearOn = () => lsGet("lp-clear","1") === "1";
const visOn = () => lsGet("lp-vis","1") === "1";
function applyLooks(){
  const r = document.documentElement;
  r.classList.toggle("lp-painted", lookName() === "painted");
  r.classList.toggle("lp-clear", clearOn());
  r.classList.toggle("lp-vis", visOn());
  const want = lookName() === "painted" ? "light" : "dark";
  if (r.dataset.theme !== want){ r.dataset.theme = want; if (window.LP_SCENE) try { LP_SCENE.refresh(); } catch(e){} }
  const m = document.querySelector('meta[name="theme-color"]'); if (m && lookName() === "painted") m.content = "#f3f0ff";
}
if (/[?&]look=painted/.test(location.search)) lsSet("lp-look","painted");
if (/[?&]look=forest/.test(location.search)) lsSet("lp-look","forest");
applyLooks();
applyTheme = function(){ applyLooks(); };


/* one picture per section (120 x 100 box, bottom centre is 0,0) */
const ACC = "var(--c-n,var(--sec-n))", CREAM = "#fff6e8", INK = "#3b2f4a";
const steamP = (x, y) => [0,1,2].map(i=>`<path class="v-steam" style="animation-delay:-${i}s" d="M${x-10+i*10} ${y} q-4 -9 3 -16" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`).join("");
const SUBJ = {
  today: `<rect x="-26" y="-34" width="52" height="34" rx="3" fill="${CREAM}"/><path d="M-32 -32 L0 -60 L32 -32z" fill="#ff8fa3"/><rect x="14" y="-58" width="8" height="16" fill="#c9705e"/>${steamP(18,-62)}<rect x="-8" y="-20" width="14" height="20" rx="2" fill="#a0603c"/><rect class="v-glow" x="12" y="-26" width="10" height="10" rx="1.5" fill="#ffd27a"/><rect class="v-glow" x="-22" y="-26" width="10" height="10" rx="1.5" fill="#ffd27a"/>`,
  medical: `<g class="v-beat"><path d="M0 -14 C-32 -36 -36 -66 -15 -70 C-5 -72 0 -64 0 -60 C0 -64 5 -72 15 -70 C36 -66 32 -36 0 -14Z" style="fill:${ACC}"/><path d="M-4 -56 h8 v10 h10 v8 h-10 v10 h-8 v-10 h-10 v-8 h10z" fill="#fff"/></g><g transform="translate(36 -18) rotate(-35)" class="v-bob"><rect x="-16" y="-7" width="32" height="14" rx="7" fill="#fff"/><path d="M0 -7 h9 a7 7 0 0 1 0 14 h-9z" style="fill:${ACC}"/></g><g transform="translate(-40 -8)"><rect x="-8" y="-24" width="16" height="24" rx="3" fill="#fff"/><rect x="-9" y="-29" width="18" height="7" rx="2" style="fill:${ACC}"/><rect x="-5" y="-17" width="10" height="7" rx="1" fill="#e6f7ef"/></g>`,
  lienke: `<g class="v-bob"><ellipse cx="0" cy="-20" rx="22" ry="20" fill="#d9a27a"/><ellipse cx="0" cy="-16" rx="12" ry="11" fill="#f3d2b6"/><circle cx="0" cy="-52" r="18" fill="#d9a27a"/><circle cx="-15" cy="-66" r="7" fill="#d9a27a"/><circle cx="15" cy="-66" r="7" fill="#d9a27a"/><circle cx="-15" cy="-66" r="3.5" fill="#f3b8c8"/><circle cx="15" cy="-66" r="3.5" fill="#f3b8c8"/><ellipse cx="0" cy="-46" rx="8" ry="6" fill="#f3d2b6"/><circle cx="0" cy="-48" r="2.5" fill="${INK}"/><circle cx="-6" cy="-55" r="2" fill="${INK}"/><circle cx="6" cy="-55" r="2" fill="${INK}"/><path d="M-6 -36 l6 4 l6 -4 l-6 -3z" style="fill:${ACC}"/></g><g transform="translate(-42 0)"><rect x="-10" y="-20" width="20" height="20" rx="3" fill="#8ab8ff"/><text x="0" y="-5" text-anchor="middle" font-size="14" font-weight="800" fill="#fff" font-family="sans-serif">A</text></g><g transform="translate(40 0)"><rect x="-10" y="-20" width="20" height="20" rx="3" fill="#ffd27a"/><text x="0" y="-5" text-anchor="middle" font-size="14" font-weight="800" fill="#fff" font-family="sans-serif">B</text></g>`,
  zubi: `<path class="v-wag" d="M22 -24 q18 -6 20 -24" stroke="#c98a4a" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="6" cy="-20" rx="22" ry="20" fill="#c98a4a"/><rect x="-6" y="-14" width="9" height="14" rx="4" fill="#b07436"/><rect x="10" y="-12" width="9" height="12" rx="4" fill="#b07436"/><g class="v-bob"><circle cx="-12" cy="-48" r="16" fill="#c98a4a"/><ellipse cx="-27" cy="-42" rx="9" ry="6" fill="#e0b07a"/><circle cx="-34" cy="-43" r="3" fill="${INK}"/><path d="M-6 -60 q10 4 8 22 q-8 -4 -8 -22z" fill="#8c5a2a"/><circle cx="-16" cy="-52" r="2.4" fill="${INK}"/><path d="M-24 -36 q4 3 8 0" stroke="${INK}" stroke-width="1.6" fill="none"/></g><rect x="-20" y="-34" width="22" height="5" rx="2.5" style="fill:${ACC}"/><g transform="translate(-48 -4) rotate(-15)"><rect x="-12" y="-3" width="24" height="6" rx="3" fill="#fff"/><circle cx="-12" cy="-4" r="4" fill="#fff"/><circle cx="-12" cy="4" r="4" fill="#fff"/><circle cx="12" cy="-4" r="4" fill="#fff"/><circle cx="12" cy="4" r="4" fill="#fff"/></g>`,
  money: `<ellipse cx="0" cy="-24" rx="30" ry="22" fill="#ffb3c7"/><circle cx="-28" cy="-26" r="9" fill="#ff9bb7"/><circle cx="-30" cy="-27" r="1.6" fill="${INK}"/><circle cx="-26" cy="-27" r="1.6" fill="${INK}"/><path d="M-10 -44 l6 -10 l6 10z" fill="#ff9bb7"/><circle cx="-12" cy="-32" r="2.4" fill="${INK}"/><rect x="-2" y="-46" width="14" height="3" rx="1.5" fill="${INK}" opacity=".6"/><rect x="-20" y="-6" width="8" height="8" rx="2" fill="#ff9bb7"/><rect x="12" y="-6" width="8" height="8" rx="2" fill="#ff9bb7"/><g class="v-drop"><circle cx="5" cy="-62" r="8" fill="#ffd65c"/><text x="5" y="-58.5" text-anchor="middle" font-size="10" font-weight="800" fill="#a87a12" font-family="sans-serif">R</text></g><g transform="translate(42 0)">${[0,1,2,3].map(i=>`<ellipse cx="0" cy="${-4-i*6}" rx="11" ry="4" fill="#ffd65c" stroke="#d9a62e" stroke-width="1"/>`).join("")}</g>`,
  car: `<g class="v-hopcar"><path d="M-44 -14 q2 -14 16 -16 l10 -16 q4 -5 12 -5 h24 q8 0 12 5 l12 16 q14 2 14 16 v6 h-100z" style="fill:${ACC}"/><path d="M-14 -30 l7 -12 h14 v12z M11 -30 v-12 h12 q3 0 5 3 l6 9z" fill="#dff3ff"/><rect x="-46" y="-10" width="104" height="6" rx="3" fill="#fff" opacity=".55"/><circle cx="-24" cy="-6" r="9" fill="${INK}"/><circle cx="-24" cy="-6" r="3.5" fill="#ccc"/><circle cx="34" cy="-6" r="9" fill="${INK}"/><circle cx="34" cy="-6" r="3.5" fill="#ccc"/><circle class="v-glow" cx="54" cy="-18" r="3" fill="#fff4b0"/></g>`,
  cooking: `<rect x="-30" y="-36" width="60" height="34" rx="8" style="fill:${ACC}"/><rect x="-40" y="-32" width="12" height="5" rx="2.5" style="fill:${ACC}"/><rect x="28" y="-32" width="12" height="5" rx="2.5" style="fill:${ACC}"/><g class="v-lid"><ellipse cx="0" cy="-37" rx="33" ry="5" fill="#fff"/><circle cx="0" cy="-44" r="4" fill="#fff"/></g>${steamP(0,-50)}<path d="M38 -4 l18 -46" stroke="#c98a4a" stroke-width="4" stroke-linecap="round"/><ellipse cx="57" cy="-54" rx="6" ry="9" fill="#c98a4a" transform="rotate(22 57 -54)"/><circle cx="-44" cy="-6" r="7" fill="#ff7a6b"/><path d="M-44 -13 q2 -4 5 -4" stroke="#5aa05a" stroke-width="2" fill="none"/>`,
  calendar: `<g class="v-bob"><rect x="-32" y="-64" width="64" height="60" rx="8" fill="#fff"/><rect x="-32" y="-64" width="64" height="18" rx="8" style="fill:${ACC}"/><rect x="-32" y="-52" width="64" height="6" style="fill:${ACC}"/><rect x="-18" y="-70" width="5" height="12" rx="2.5" fill="${INK}"/><rect x="13" y="-70" width="5" height="12" rx="2.5" fill="${INK}"/><text x="0" y="-16" text-anchor="middle" font-size="28" font-weight="800" fill="${INK}" font-family="sans-serif">${new Date().getDate()}</text></g><g class="v-tw"><circle cx="40" cy="-60" r="3" fill="#ffd65c"/></g>`,
  tasks: `<rect x="-30" y="-76" width="60" height="76" rx="7" fill="#c98a4a"/><rect x="-24" y="-68" width="48" height="64" rx="4" fill="#fff"/><rect x="-12" y="-80" width="24" height="10" rx="4" fill="${INK}"/>${[0,1,2].map(i=>`<path class="v-tick" style="animation-delay:${i*.6}s" d="M-17 ${-52+i*18} l4 4 l8 -9" stroke="${"var(--sec-n)"}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="0" y="${-53+i*18}" width="18" height="4" rx="2" fill="#d8d4e8"/>`).join("")}`,
  documents: `<path d="M-38 -6 v-50 q0 -4 4 -4 h20 l6 6 h40 q4 0 4 4 v44z" fill="#e0a94a"/><g class="v-bob"><rect x="-28" y="-66" width="44" height="50" rx="3" fill="#fff" transform="rotate(-8)"/><rect x="-22" y="-70" width="44" height="50" rx="3" fill="#f7f4ff"/>${[0,1,2,3].map(i=>`<rect x="-16" y="${-62+i*9}" width="${30-i*4}" height="3.5" rx="1.75" fill="#c9c2e8"/>`).join("")}</g><path d="M-42 -40 h86 l-6 40 h-74z" style="fill:${ACC}"/>`,
  passwords: `<path d="M-16 -42 v-12 a16 16 0 0 1 32 0 v12" stroke="#cfd6e6" stroke-width="7" fill="none"/><rect x="-26" y="-44" width="52" height="42" rx="8" style="fill:${ACC}"/><circle class="v-glow" cx="0" cy="-27" r="6" fill="#fff6c2"/><rect x="-2.5" y="-25" width="5" height="12" rx="2" fill="#fff6c2"/><g class="v-wag" transform="translate(40 -20)"><circle cx="0" cy="0" r="8" fill="none" stroke="#ffd65c" stroke-width="4"/><path d="M8 0 h18 v6 M20 0 v5" stroke="#ffd65c" stroke-width="4" fill="none"/></g>`,
  week: `<path d="M0 -10 q-26 -10 -50 -2 v-56 q24 -8 50 2z" fill="#fff"/><path d="M0 -10 q26 -10 50 -2 v-56 q-24 -8 -50 2z" fill="#f4efff"/><path d="M0 -66 v56" stroke="#d8d0f0" stroke-width="2"/>${[0,1,2,3].map(i=>`<path d="M-42 ${-54+i*10} q18 -5 34 0 M8 ${-54+i*10} q18 -5 34 0" stroke="#c9c2e8" stroke-width="2.5" fill="none"/>`).join("")}<path class="v-page" d="M0 -10 q20 -12 44 -6 v-54 q-24 -6 -44 4z" style="fill:${ACC}" opacity=".85"/>`,
  sell: `<path d="M-30 -52 h60 l6 52 h-72z" style="fill:${ACC}"/><path d="M-14 -52 v-8 a14 14 0 0 1 28 0 v8" stroke="#fff" stroke-width="4" fill="none"/><g class="v-wag" transform="translate(30 -40)"><path d="M0 0 l14 4 l12 18 l-12 10 l-14 -14z" fill="#fff6e8"/><circle cx="6" cy="6" r="2.5" style="fill:${ACC}"/><text x="14" y="24" font-size="9" font-weight="800" fill="${INK}" font-family="sans-serif" transform="rotate(40 14 24)">R</text></g>`,
  move: `<g class="v-jog"><circle cx="2" cy="-74" r="9" fill="${CREAM}"/><path d="M-6 -80 q8 -8 16 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/><g class="v-limb v-l1" style="transform-origin:0px -40px"><path d="M0 -40 l-6 18 l-10 14" stroke="${CREAM}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><g class="v-limb v-l2" style="transform-origin:0px -40px"><path d="M0 -40 l-6 18 l-10 14" stroke="${CREAM}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M-5 -42 l5 -24 h6 l4 24z" style="fill:${ACC}"/><g class="v-limb v-l2" style="transform-origin:2px -62px"><path d="M2 -62 l-8 12 l8 8" stroke="${CREAM}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><g class="v-limb v-l1" style="transform-origin:2px -62px"><path d="M2 -62 l-8 12 l8 8" stroke="${CREAM}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g><g transform="translate(40 -8)"><rect x="-6" y="-22" width="12" height="22" rx="4" fill="#bfe8ff"/><rect x="-4" y="-27" width="8" height="6" rx="2" style="fill:${ACC}"/></g>`,
  mind: `<circle class="v-glow" cx="0" cy="-50" r="44" fill="#fff6c2" opacity=".25"/><g class="v-breathe"><circle cx="0" cy="-70" r="11" fill="${CREAM}"/><path d="M-14 -56 q14 -6 28 0 l4 34 h-36z" style="fill:${ACC}"/><path d="M-14 -50 q-14 12 -6 24 M14 -50 q14 12 6 24" stroke="${CREAM}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-38 -10 q38 -24 76 0 q-38 14 -76 0z" style="fill:${ACC}"/></g><path d="M-52 -2 q-6 -16 6 -22 q8 12 -6 22z M52 -2 q6 -16 -6 -22 q-8 12 6 22z" fill="#9ee6b8" opacity=".8"/>`,
  news: `<g class="v-bob"><rect x="-40" y="-58" width="64" height="54" rx="4" fill="#fff"/><rect x="-34" y="-52" width="52" height="8" rx="2" fill="${INK}" opacity=".8"/>${[0,1,2].map(i=>`<rect x="-34" y="${-38+i*9}" width="${22}" height="4" rx="2" fill="#c9c2e8"/><rect x="-6" y="${-38+i*9}" width="24" height="4" rx="2" fill="#c9c2e8"/>`).join("")}</g><g transform="translate(36 0)"><rect x="-14" y="-38" width="28" height="24" rx="7" style="fill:${ACC}"/><circle class="v-blink" cx="-6" cy="-27" r="3.5" fill="#fff"/><circle class="v-blink" cx="6" cy="-27" r="3.5" fill="#fff"/><path d="M0 -38 v-8" stroke="${INK}" stroke-width="2.5"/><circle class="v-glow" cx="0" cy="-48" r="3.5" fill="#ff7a6b"/><rect x="-10" y="-14" width="20" height="14" rx="4" style="fill:${ACC}" opacity=".8"/></g>`,
  emergency: ``,
  settings: `<g class="v-spinS"><path d="M-6 -78 h12 l2 10 l8 4 l9 -6 l8 8 l-6 9 l4 8 l10 2 v12 l-10 2 l-4 8 l6 9 l-8 8 l-9 -6 l-8 4 l-2 10 h-12 l-2 -10 l-8 -4 l-9 6 l-8 -8 l6 -9 l-4 -8 l-10 -2 v-12 l10 -2 l4 -8 l-6 -9 l8 -8 l9 6 l8 -4z" style="fill:${ACC}"/><circle cx="0" cy="-42" r="12" fill="#fff"/></g>`,
  backup: `<g class="v-bob"><path d="M-30 -14 a16 16 0 0 1 2 -32 a22 22 0 0 1 42 -6 a16 16 0 0 1 16 38z" fill="#fff"/><path d="M0 -20 v-22 M-9 -33 l9 -9 l9 9" style="stroke:${ACC}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  share: `<g class="v-bob"><rect x="-34" y="-50" width="68" height="46" rx="6" fill="#fff"/><path d="M-34 -48 l34 26 l34 -26" stroke="#d8d0f0" stroke-width="3" fill="none"/><g class="v-beat"><path d="M18 -50 C8 -58 6 -70 14 -72 C18 -73 20 -70 20 -68 C20 -70 22 -73 26 -72 C34 -70 32 -58 22 -50Z" style="fill:${ACC}"/></g></g>`,
};
SUBJ.review = SUBJ.week; SUBJ.food = SUBJ.cooking;

/* --- picture scenes (drawn here, no outside images) --- */
let SCENE_N = 0;
function sceneSVG(kind, W, H, look){
  const id = "sc" + (++SCENE_N), painted = (look || lookName()) === "painted";
  const hill = (y, amp, fill, seed) => { let d = `M-40 ${H} L-40 ${y}`; for (let x = -40; x <= W + 40; x += 40) d += ` Q ${x+20} ${(y - amp*Math.sin((x+seed)/60) - amp*.5).toFixed(1)} ${x+40} ${(y - amp*Math.cos((x+seed)/90)*.6).toFixed(1)}`; return `<path d="${d} L${W+40} ${H} Z" style="fill:${fill}"/>`; };
  const pine = (x, y, s, fill) => `<g class="v-sway" style="animation-delay:-${(x%7)/2}s"><path d="M${x} ${y-44*s} l${9*s} ${14*s} l${-5*s} 0 l${10*s} ${13*s} l${-6*s} 0 l${11*s} ${15*s} l${-38*s} 0 l${11*s} ${-15*s} l${-6*s} 0 l${10*s} ${-13*s} l${-5*s} 0 z" style="fill:${fill}"/><rect x="${x-1.5*s}" y="${y-2*s}" width="${3*s}" height="${5*s}" style="fill:${fill}"/></g>`;
  const cloud = (x, y, s, d) => `<g class="v-drift" style="animation-duration:${d}s;animation-delay:-${(x*3)%d}s"><g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${painted?.95:.12}"><ellipse rx="34" ry="13"/><ellipse cx="-18" cy="-8" rx="18" ry="13"/><ellipse cx="12" cy="-11" rx="22" ry="17"/></g></g>`;
  const c = (p, base) => `color-mix(in srgb,var(--sec-n) ${p}%,${base})`;
  const sx = W - 70, sy = H * .3;
  const dark = "#04131b";
  const sky1 = painted ? c(14, "#ffc9a8") : c(30, "#071d28"), sky2 = painted ? c(14, "#cdb8ff") : c(10, "#0b2a36");
  const h1 = painted ? c(50, "#a99cf5") : c(36, dark), h2 = painted ? c(50, "#6d6fd8") : c(22, dark), h3 = painted ? c(45, "#3f4aa8") : c(12, "#020a10");
  let s = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${sky1}"/><stop offset="1" style="stop-color:${sky2}"/></linearGradient><radialGradient id="${id}g"><stop offset="0" stop-color="${painted?"#fff6cf":"#fff2c7"}" stop-opacity="${painted?.9:.5}"/><stop offset="1" stop-color="#fff2c7" stop-opacity="0"/></radialGradient></defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#${id})"/>`;
  if (painted) s += `<g class="v-spin" style="transform-origin:${sx}px ${sy}px" opacity=".22">${Array.from({length:12},(_,i)=>`<path d="M${sx} ${sy} l-6 -${H} l12 0z" fill="#fff" transform="rotate(${i*30} ${sx} ${sy})"/>`).join("")}</g>`;
  s += `<circle class="v-glow" cx="${sx}" cy="${sy}" r="${H*.35}" fill="url(#${id}g)"/><circle cx="${sx}" cy="${sy}" r="${painted?16:13}" fill="${painted?"#fff7d1":"#fff4d6"}"/>`;
  if (!painted) s += `<circle cx="${sx+6}" cy="${sy-4}" r="12" style="fill:${sky1}"/>`;
  if (!painted) for (let i = 0; i < 14; i++) s += `<circle class="v-tw" style="animation-delay:-${(i*.37).toFixed(2)}s" cx="${(i*67)%W}" cy="${(i*29)%(H*.55)+6}" r="${i%3?1:1.6}" fill="#fff"/>`;
  s += cloud(W*.15, H*.25, .8, 50) + cloud(W*.6, H*.15, .6, 64);
  if (painted) s += `<g class="v-fly" fill="none" stroke="#3b3569" stroke-width="1.6" stroke-linecap="round"><path d="M${W*.2} ${H*.4} q5 -5 10 0 q5 -5 10 0"/><path d="M${W*.27} ${H*.33} q3 -3 7 0 q3 -3 7 0"/></g>`;
  s += `<g class="v-par">${hill(H*.62, H*.09, h1, 10)}</g><g class="v-par v-p2">${hill(H*.74, H*.08, h2, 80)}`;
  for (const [x, sc] of [[W*.08,1.1],[W*.14,.8],[W*.88,1.2],[W*.94,.85],[W*.5,.7]]) s += pine(x, H*.8, sc * H/170, painted ? c(55,"#2a2370") : c(12,"#020c12"));
  s += `</g><g class="v-par v-p3">${hill(H*.88, H*.05, h3, 160)}`;
  for (let x = 6; x < W; x += 18) { const gh = 6 + (x*7)%7; s += `<path class="v-grass" style="animation-delay:-${((x%11)/4).toFixed(2)}s" d="M${x} ${H*.9} q2 ${-gh/2} ${x%2?3:-3} ${-gh} q1 ${gh/2} 3 ${gh}z" style="fill:${h3}"/>`; }
  s += `</g>`;
  if (!painted) for (const [x, sc] of [[W*.2,1],[W*.24,.7],[W*.72,.85]]) s += `<g class="v-bob" style="animation-delay:-${x%3}s"><rect x="${x-1.5*sc}" y="${H*.86-9*sc}" width="${3*sc}" height="${9*sc}" fill="#f3e1c4"/><path d="M${x-8*sc} ${H*.86-8*sc} q${8*sc} ${-12*sc} ${16*sc} 0z" fill="#ffb661"/><circle cx="${x}" cy="${H*.86-10*sc}" r="${12*sc}" fill="#ffb661" opacity=".18" class="v-glow"/></g>`;
  // each section's own picture, drawn in a 120 x 100 box, bottom centre at 0,0
  const sub = SUBJ[kind] || SUBJ.today;
  if (kind === "medical") s += `<ellipse cx="${W*.3}" cy="${H*.94}" rx="${W*.2}" ry="${H*.04}" fill="#bff0ff" opacity="${painted?.6:.25}"/>` + [0,1,2].map(i=>`<path class="v-shim" style="animation-delay:-${i*.8}s" d="M${W*.18+i*W*.08} ${H*.94} h${W*.05}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`).join("");
  if (kind === "move") s += `<path class="v-run" d="M0 ${H*.98} C${W*.25} ${H*.8} ${W*.45} ${H*.95} ${W*.62} ${H*.86}" stroke="#ff9f43" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  if (kind === "car") s += `<path d="M0 ${H*.95} H${W}" stroke="#fff" stroke-width="2" stroke-dasharray="10 10" opacity=".45"/>`;
  const sc = (H / 120) * (W < 200 ? 1.2 : 1), px = W >= 380 && H > 150 ? W*.74 : W*.62;
  if (kind === "car") s += `<g class="v-drive"><g transform="translate(0 ${H*.95}) scale(${(sc*.45).toFixed(3)})">${sub}</g></g>`;
  if (kind !== "today" && kind !== "car") s += `<g transform="translate(${px} ${H*.94}) scale(${sc.toFixed(3)})"><ellipse cx="0" cy="0" rx="46" ry="6" fill="#000" opacity=".18"/>${sub}</g>`;
  if (kind === "lienke" || kind === "zubi") s += butterfly(W*.3, H*.45);
  if (kind === "mind" || kind === "money") s += [0,1,2,3].map(i=>`<path class="v-tw" style="animation-delay:-${i*.6}s" d="M${W*.12+i*W*.12} ${H*.2+(i*29)%(H*.3)} l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2z" fill="#fff4c2"/>`).join("");
  if (kind === "calendar" || kind === "news") s += `<path class="v-shoot" d="M${W*.1} ${H*.1} l40 14" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
  if (kind === "today" && painted) s += butterfly(W*.62, H*.5);
  if (kind === "today" && painted) s += `<g class="v-float"><g class="v-bob"><path d="M${W*.3} ${H*.42} q-${H*.12} -2 -${H*.12} -${H*.14} a${H*.12} ${H*.12} 0 0 1 ${H*.24} 0 q0 ${H*.12} -${H*.12} ${H*.14}z" fill="#ff8fa3"/><rect x="${W*.3-4}" y="${H*.45}" width="8" height="6" rx="1.5" fill="#a0603c"/></g></g>`;
  for (let i = 0; i < 7; i++) s += `<circle class="v-ff" style="--fx:${(i%3-1)*12}px;--fy:${-6-(i%4)*5}px;animation-delay:-${(i*.6).toFixed(1)}s" cx="${W*.07+i*W*.14}" cy="${H*.6+(i*17)%(H*.25)}" r="${painted?2.2:2.6}" fill="${painted?"#fff":"#fff6a8"}"/>`;
  if (painted) for (let i = 0; i < 5; i++) s += `<path class="v-petal" style="--dx:${-30-(i*11)%40}px;--dy:${H+20}px;animation-duration:${7+(i*1.7)%5}s;animation-delay:-${(i*2.1)%8}s" d="M${W*.12+i*W*.2} -8 q4 -4 8 0 q-4 4 -8 0z" fill="#ffe3ee"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#${id}d)"/><linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="${painted?"#1b1640":"#000"}" stop-opacity="0"/><stop offset="1" stop-color="${painted?"#1b1640":"#000"}" stop-opacity="${painted?.35:.55}"/></linearGradient></svg>`;
  return s;
  function butterfly(x, y){ return `<g class="v-flutter"><g transform="translate(${x} ${y})"><ellipse class="v-wing" cx="-5" rx="6" ry="8" fill="#fff"/><ellipse class="v-wing v-wing2" cx="5" rx="6" ry="8" fill="#ffe27a"/><rect x="-1.2" y="-6" width="2.4" height="12" rx="1.2" fill="#5a2a4a"/></g></g>`; }
  function _steam(x, y){ return `<ellipse cx="${x}" cy="${y}" rx="26" ry="6" fill="#fff" opacity=".9"/><path d="M${x-22} ${y-2} q22 -28 44 0z" fill="#ffe2c8"/>` + [0,1,2].map(i=>`<path class="v-steam" style="animation-delay:-${i}s" d="M${x-10+i*10} ${y-20} q-4 -9 3 -16" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`).join(""); }
}
const SCENE_SKIP = ["more","settings","backup","search","emergency"];
function greetLine(){ const hr = new Date().getHours(); return (hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening") + ", " + lsGet("lp-myname","El"); }
function addScenes(){
  if (!visOn()) return;
  const v = current(), view = $("section.view"); if (!view || view.querySelector(".v-scene")) return;
  const kind = SUBJ[v] ? v : (SEC[v] || "today");
  if (v === "today"){
    const left = view.querySelectorAll(".card.c-today .item:not(.done)").length;
    const hero = h("div",{class:"v-scene v-hero","data-fixed":"1"}, h("div",{class:"v-txt"}, h("b",null, greetLine()), h("span",null, left ? left + (left === 1 ? " thing" : " things") + " left today" : nice(todayStr()))));
    hero.insertAdjacentHTML("afterbegin", sceneSVG("today", 400, 200));
    view.prepend(hero);
  } else if (!SCENE_SKIP.includes(v)){
    const b = h("div",{class:"v-scene v-strip","data-fixed":"1"}); b.innerHTML = sceneSVG(kind, 400, 130);
    const tabs = view.querySelector(":scope > .subtabs"); tabs ? tabs.after(b) : view.prepend(b);
  }

}

/* --- drag to rearrange --- */
let ARRMODE = false;
const ordKey = (scope) => "lp-ord:" + scope;
function ordItemKey(el, seen){
  let k = el.dataset.k || el.getAttribute("href") || el.dataset.v || "";
  if (!k){ const c = [...el.classList].find(x => x.startsWith("c-")) || el.className.split(" ")[0] || el.tagName; const t = (el.querySelector("h2,h3,.t,.eyebrow,b") || el).textContent.trim().slice(0, 30); k = c + "|" + t; }
  const n = (seen[k] = (seen[k] || 0) + 1); return n > 1 ? k + "#" + n : k;
}
function arrContainers(){
  const v = current(), view = $("section.view"), out = [];
  const sub = view && view.querySelector(":scope > .subtabs [aria-selected=true]");
  const page = v + (sub ? "/" + sub.textContent.trim() : "");
  if (view) out.push([view, page + ":main", el => !el.dataset.fixed && !el.classList.contains("subtabs") && !el.matches("script,style")]);
  if (view) view.querySelectorAll(".more-group .list, .tiles, .grid2, .card > .list").forEach((l, i) => {
    const name = (l.closest(".card")?.querySelector(".eyebrow,h2")?.textContent || l.className + i).trim().slice(0, 24);
    out.push([l, page + ":" + name, el => el.matches(".item,.tile,a,.card,div")]);
  });
  const st = view && view.querySelector(":scope > .subtabs"); if (st) out.push([st, v + ":subtabs", el => el.matches("button[role=tab]")]);
  const nav = $("#tabs"); if (nav) out.push([nav, "nav", el => el.matches("a[data-v]")]);
  return out;
}
function applyOrders(){
  for (const [box, scope, ok] of arrContainers()){
    let saved; try { saved = JSON.parse(lsGet(ordKey(scope), "null")); } catch(e){ saved = null; }
    if (!Array.isArray(saved) || !saved.length) continue;
    const kids = [...box.children].filter(ok); if (kids.length < 2) continue;
    const seen = {}, keyed = kids.map(el => [el, ordItemKey(el, seen)]);
    const slots = new Array(kids.length), known = [];
    keyed.forEach(([el, k], i) => { const at = saved.indexOf(k); if (at < 0) slots[i] = el; else known.push([at, el]); });
    known.sort((a, b) => a[0] - b[0]); let j = 0;
    for (let i = 0; i < slots.length; i++) if (!slots[i]) slots[i] = known[j++][1];
    const marker = document.createComment("o"); kids[0].before(marker);
    const frag = document.createDocumentFragment(); slots.forEach(el => frag.append(el));
    // keep non-sortable children where they were: put sorted run where the first sortable one was
    marker.replaceWith(frag);
  }
}
function saveOrder(box){
  const c = arrContainers().find(x => x[0] === box); if (!c) return;
  const seen = {}; lsSet(ordKey(c[1]), JSON.stringify([...box.children].filter(c[2]).map(el => ordItemKey(el, seen))));
  if (typeof showSaved === "function") try { showSaved(); } catch(e){}
}
function markArrange(){
  document.querySelectorAll(".arr-on").forEach(e => e.classList.remove("arr-on"));
  if (!ARRMODE) return;
  for (const [box, , ok] of arrContainers()) [...box.children].filter(ok).forEach(el => el.classList.add("arr-on"));
}
function setArrange(on){
  ARRMODE = on; document.documentElement.classList.toggle("arranging", on);
  let bar = $("#arr-bar");
  if (on && !bar){
    bar = h("div",{id:"arr-bar",role:"status"}, h("span",null,"Drag anything to move it"),
      h("button",{type:"button",class:"btn ghost small",onclick:()=>{ const v = current(); Object.keys(localStorage).filter(k => k.startsWith("lp-ord:" + v)).forEach(k => localStorage.removeItem(k)); if (v === "more") localStorage.removeItem("lp-more-layout"); render(); toast("Back to the normal order."); }},"Reset"),
      h("button",{type:"button",class:"btn primary small",onclick:()=>setArrange(false)},"Done"));
    document.body.append(bar);
  }
  if (!on && bar) bar.remove();
  markArrange();
  const b = $("#arr-btn"); if (b) b.setAttribute("aria-pressed", String(on));
}
(function dragging(){
  let drag = null;
  const block = e => { if (!ARRMODE || !e.target.closest || e.target.closest("#arr-bar,#arr-btn,.arr-x,#dlg")) return; e.preventDefault(); e.stopPropagation(); };
  addEventListener("click", block, true);
  addEventListener("contextmenu", block, true);
  addEventListener("pointerdown", e => {
    if (!ARRMODE || e.target.closest("#arr-bar,#arr-btn,.arr-x,#dlg")) return;
    const el = e.target.closest(".arr-on"); if (!el) return;
    e.preventDefault(); e.stopPropagation();
    // innermost sortable wins
    const box = el.parentElement;
    drag = {el, box, id:e.pointerId}; el.classList.add("arr-drag"); try { el.setPointerCapture(e.pointerId); } catch(x){}
    if (navigator.vibrate) try { navigator.vibrate(8); } catch(x){}
  }, true);
  addEventListener("pointermove", e => {
    if (!drag) return; e.preventDefault();
    if (e.clientY < 70) scrollBy(0, -12); else if (e.clientY > innerHeight - 110) scrollBy(0, 12);
    drag.el.style.pointerEvents = "none";
    const under = document.elementFromPoint(e.clientX, e.clientY); drag.el.style.pointerEvents = "";
    let t = under && under.closest(".arr-on"); while (t && t.parentElement !== drag.box) t = t.parentElement && t.parentElement.closest(".arr-on");
    if (!t && typeof moreDropTarget === "function"){
      const m = moreDropTarget(drag, e.clientX, e.clientY);
      if (m){ if (m.row){ const rr = m.row.getBoundingClientRect(); e.clientY < rr.top + rr.height / 2 ? m.row.before(drag.el) : m.row.after(drag.el); } else m.list.append(drag.el); drag.box = m.list; }
      return;
    }
    if (!t || t === drag.el) return;
    const r = t.getBoundingClientRect(), dr = drag.el.getBoundingClientRect();
    const sameRow = Math.abs(r.top - dr.top) < r.height / 2;
    const before = sameRow ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2;
    before ? t.before(drag.el) : t.after(drag.el);
  }, {capture:true, passive:false});
  const end = () => { if (!drag) return; drag.el.classList.remove("arr-drag"); saveOrder(drag.box); drag = null; };
  addEventListener("pointerup", end, true); addEventListener("pointercancel", end, true);
})();

const _renderLooks = render;
render = function(){
  _renderLooks();
  applyLooks();
  addScenes();
  applyOrders();
  const hdr = $("header.top");
  if (hdr && !$("#arr-btn")){
    const b = h("button",{id:"arr-btn",type:"button",class:"btn ghost icon-btn","aria-label":"Move things around","aria-pressed":"false",title:"Move things around",onclick:()=>setArrange(!ARRMODE),
      html:'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>'});
    hdr.append(b);
  }
  if (ARRMODE) markArrange();
};
const _enhanceLooks = enhanceView;
enhanceView = function(root){ _enhanceLooks(root); if (root === $("section.view")) { addScenes(); applyOrders(); if (ARRMODE) markArrange(); } };

const _viewSettingsLooks = viewSettings;
viewSettings = function(){
  const out = _viewSettingsLooks(), look = lookName();
  const pick = (k, label, sub, kind) => { const b = h("button",{type:"button",class:"look-pick"+(look === k ? " on" : ""),"aria-pressed":String(look === k),onclick:()=>{ lsSet("lp-look", k); applyLooks(); render(); }}, h("span",{class:"look-art"}), h("b",null,label), h("span",{class:"small"},sub));
    b.querySelector(".look-art").innerHTML = sceneSVG(kind, 160, 90, k); return b; };
  const onOff = (key, def) => { const on = lsGet(key, def) === "1"; return h("div",{class:"filters"}, [["1","On"],["0","Off"]].map(([k, l]) => h("button",{type:"button","aria-pressed":String((on ? "1" : "0") === k),onclick:()=>{ lsSet(key, k); applyLooks(); render(); }}, l))); };
  out.splice(0, 0,
    h("div",{class:"card"}, h("h2",null,"Look"), h("div",{class:"look-row"}, pick("forest","Forest","Glowing night forest","today"), pick("painted","Painted","Bright pastel pictures","lienke"))),
    h("div",{class:"card"}, h("h2",null,"Easier reading"), h("div",{class:"small muted"},"Bigger, clearer text and solid cards."), onOff("lp-clear","1")),
    h("div",{class:"card"}, h("h2",null,"Pictures and movement"), h("div",{class:"small muted"},"Little moving pictures at the top of each page."), onOff("lp-vis","1")),
    h("div",{class:"card"}, h("h2",null,"Move things around"), h("div",{class:"small muted"},"Tap ✥ at the top of any page, then drag cards, rows, tabs or the bottom bar. Tap Done when finished."),
      h("button",{type:"button",class:"btn",onclick:()=>{ Object.keys(localStorage).filter(k => k.startsWith("lp-ord:")).forEach(k => localStorage.removeItem(k)); toast("Everything is back in the normal order."); }},"Reset all to normal order")));
  return out;
};
VIEWS.settings = viewSettings;

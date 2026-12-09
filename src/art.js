/* Hand-drawn style food illustrations (SVG), so every recipe has a picture without needing photos. */
const FOODART = (() => {
  const bowl = (fill, tops, rim) => `<path d="M18 46 Q60 50 102 46 Q98 78 60 80 Q22 78 18 46Z" fill="${rim||"#f3ece0"}"/><ellipse cx="60" cy="46" rx="42" ry="10" fill="${fill}"/>` + (tops||[]).map((c,i)=>`<circle cx="${34+i*9%52}" cy="${43+(i*7%6)}" r="${3+(i%3)}" fill="${c}"/>`).join("") + `<path d="M24 58 Q60 64 96 58" stroke="rgba(0,0,0,.08)" stroke-width="3" fill="none"/>`;
  const plate = inner => `<ellipse cx="60" cy="56" rx="48" ry="18" fill="#f4efe6"/><ellipse cx="60" cy="54" rx="36" ry="12" fill="#fbf8f2"/>` + inner;
  const T = {
    stack:(a,b)=>plate([0,1,2].map(i=>`<ellipse cx="60" cy="${54-i*7}" rx="26" ry="8" fill="${a}"/><ellipse cx="60" cy="${52-i*7}" rx="24" ry="6" fill="${b}"/>`).join("")+`<circle cx="52" cy="36" r="4" fill="#fff6c9"/><circle cx="64" cy="35" r="4" fill="#fff6c9"/><path d="M58 30 q4-8 10-4" stroke="#7a4a1c" stroke-width="2" fill="none"/>`),
    bowl:(fill,...tops)=>bowl(fill,tops),
    fingers:(bread,top)=>plate([0,1,2,3].map(i=>`<rect x="${32+i*15}" y="${40+(i%2)*4}" width="11" height="24" rx="3" fill="${bread}" transform="rotate(${-8+i*5} ${37+i*15} 52)"/><rect x="${33+i*15}" y="${41+(i%2)*4}" width="9" height="8" rx="3" fill="${top}" transform="rotate(${-8+i*5} ${37+i*15} 52)"/>`).join("")),
    muffins:(c,s)=>plate([[44,50],[66,52],[56,40]].map(([x,y])=>`<path d="M${x-11} ${y} l3 12 h16 l3-12z" fill="#e9b46a"/><ellipse cx="${x}" cy="${y}" rx="13" ry="9" fill="${c}"/><circle cx="${x-4}" cy="${y-2}" r="2" fill="${s}"/><circle cx="${x+4}" cy="${y+1}" r="2" fill="${s}"/>`).join("")),
    pasta:(p,sauce)=>bowl(p,[])+[0,1,2,3,4].map(i=>`<path d="M${30+i*12} 44 q6-6 12 0 t12 0" stroke="rgba(170,110,30,.5)" stroke-width="3" fill="none"/>`).join("")+`<ellipse cx="60" cy="43" rx="18" ry="5" fill="${sauce}" opacity=".9"/>`,
    pieces:(...cs)=>plate(cs.map((c,i)=>`<rect x="${30+(i%4)*15}" y="${42+Math.floor(i/4)*10}" width="11" height="${i%2?8:11}" rx="3" fill="${c}"/>`).join("")),
    sticks:(a,b,dip)=>plate(`<ellipse cx="78" cy="52" rx="11" ry="6" fill="${dip}"/>`+[0,1,2,3,4].map(i=>`<rect x="${30+i*7}" y="38" width="5" height="24" rx="2.5" fill="${i%2?a:b}" transform="rotate(${-20+i*6} ${32+i*7} 50)"/>`).join("")),
    rounds:(a,b)=>plate([[44,52],[60,48],[76,53],[52,40],[68,39]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="${a}"/><circle cx="${x-2}" cy="${y-2}" r="3" fill="${b}"/>`).join("")),
    wedges:(a,b)=>plate([0,1,2,3].map(i=>`<path d="M60 50 l${Math.cos(i*1.57+.4)*24} ${Math.sin(i*1.57+.4)*12} l${Math.cos(i*1.57+1.4)*20} ${Math.sin(i*1.57+1.4)*10}z" fill="${a}" stroke="${b}" stroke-width="2"/>`).join("")),
    pie:(top,fill)=>`<rect x="22" y="40" width="76" height="34" rx="8" fill="#c9693a"/><rect x="26" y="38" width="68" height="16" rx="6" fill="${fill}"/>`+[0,1,2,3,4,5].map(i=>`<path d="M${30+i*11} 42 q5-9 10 0" fill="${top}"/>`).join(""),
    pot:(fill,...tops)=>`<rect x="24" y="40" width="72" height="34" rx="10" fill="#3d4a52"/><rect x="16" y="44" width="10" height="5" rx="2" fill="#3d4a52"/><rect x="94" y="44" width="10" height="5" rx="2" fill="#3d4a52"/><ellipse cx="60" cy="41" rx="34" ry="8" fill="${fill}"/>`+tops.map((c,i)=>`<circle cx="${38+i*9}" cy="${40+(i%2)*3}" r="3" fill="${c}"/>`).join("")+`<path d="M48 30 q4-6 0-12 M60 28 q4-6 0-12 M72 30 q4-6 0-12" stroke="rgba(255,255,255,.6)" stroke-width="2" fill="none"/>`,
    tray:(...cs)=>`<rect x="14" y="40" width="92" height="30" rx="6" fill="#59636b"/><rect x="18" y="38" width="84" height="26" rx="5" fill="#6d7880"/>`+cs.map((c,i)=>`<ellipse cx="${28+(i%5)*16}" cy="${46+Math.floor(i/5)*10}" rx="${i%3?6:9}" ry="5" fill="${c}"/>`).join(""),
    cup:(fill,top)=>`<path d="M40 30 h40 l-5 44 h-30z" fill="#f4efe6"/><ellipse cx="60" cy="31" rx="20" ry="5" fill="${fill}"/><circle cx="55" cy="30" r="3" fill="${top}"/><circle cx="64" cy="31" r="2.5" fill="${top}"/>`,
    drops:(a,b)=>`<rect x="20" y="36" width="80" height="40" rx="4" fill="#f7f2e4"/>`+[0,1,2,3,4,5,6,7].map(i=>`<circle cx="${32+(i%4)*18}" cy="${48+Math.floor(i/4)*14}" r="6" fill="${i%2?a:b}"/>`).join("")
  };
  const ART = {
    "Banana oat pancakes":["stack","#d99a45","#f0c27a"], "Creamy oats with fruit":["bowl","#efe1c6","#f6d36b","#7a3d6c","#f6d36b"], "Maltabella with banana":["bowl","#8a5a3c","#f6e7a1","#f6e7a1"],
    "Scrambled egg and toast fingers":["fingers","#d9a15a","#ffd84d"], "Yoghurt with grated apple":["cup","#fbf7ee","#a8d36b"], "French toast fingers":["fingers","#c9843e","#f1c27a"],
    "Cheesy veg muffins":["muffins","#f2c55c","#e0773a"], "Mini cheese and tomato toasties":["wedges","#e0a85a","#f5d35c"], "Tuna and sweetcorn pasta":["pasta","#f3d27a","#f7e9a8"],
    "Avocado and egg mash on toast":["fingers","#d9a15a","#9cc46a"], "Sweet potato and lentil mash":["bowl","#f29a4a","#e8c07a"], "Bean and cheese quesadilla":["wedges","#efd08f","#d9773a"],
    "Butternut and chicken mash":["bowl","#f5a54a","#f5e3c2","#f5e3c2"], "Mince and veg pasta":["pasta","#f0cf7a","#b5452e"], "Soft pap with tomato and onion gravy":["bowl","#f6f0e2","#d2502e","#d2502e"],
    "Fish fingers made at home":["pieces","#e3a24a","#e3a24a","#e3a24a","#9cc46a","#9cc46a","#e3a24a"], "Chicken and veg rice":["bowl","#fbf6ea","#7bbf55","#f08a3a","#e8c48a","#7bbf55"], "Cottage pie":["pie","#f4dc9e","#8a4b2c"],
    "Lentil and veg stew":["pot","#d9772f","#f2a85a","#7bbf55"], "Fruit and cheese plate":["pieces","#f6d36b","#f29a4a","#7a3d6c","#f7e7a5","#a8d36b","#f6d36b"], "Steamed veg sticks with hummus":["sticks","#f08a3a","#f5b04a","#e8cf9a"],
    "Rice cakes with peanut butter":["rounds","#f0dfb8","#b9773e"], "Frozen yoghurt drops":["drops","#f7c6d9","#fbf6ea"], "Mini corn fritters":["rounds","#efc24f","#9cc46a"],
    "One-pot spaghetti bolognese":["pasta","#f0cf7a","#a8382a"], "Chicken and veg tray bake":["tray","#c9843e","#f29a4a","#e8c48a","#c9843e","#9a4f9a","#f29a4a","#c9843e"],
    "Easy chicken curry":["pot","#e8952f","#f6e3b0","#f6e3b0"], "Vegetable soup":["bowl","#e9902f","#7bbf55"],
    "Creamy chicken pasta":["pasta","#f3e3b8","#f7f0dc"], "Chicken noodle stir-fry":["bowl","#e9c27a","#7bbf55","#f08a3a","#e8c48a","#d2502e"], "Boerewors and potato tray bake":["tray","#8a4b2c","#e8c48a","#d2502e","#e8c48a","#f29a4a","#8a4b2c","#e8c48a"],
    "Mild butter chicken":["pot","#e98a3a","#f6e3b0","#fbf6ea"], "Homemade beef burgers":["rounds","#d99a45","#7a3d2c"], "Cheesy tuna pasta bake":["pie","#f5d35c","#f3d27a"],
    "Creamy mushroom chicken":["bowl","#efe1c6","#b08a62","#e8c48a","#b08a62"], "Loaded baked potatoes":["rounds","#c9a06a","#f5d35c"], "Chicken wraps":["fingers","#efd08f","#7bbf55"],
    "Sticky honey soy drumsticks":["tray","#a8552a","#a8552a","#a8552a","#a8552a","#7bbf55","#a8552a"], "Savoury mince and rice":["bowl","#fbf6ea","#8a4b2c","#7bbf55","#f08a3a","#8a4b2c"], "One-bowl banana bread":["pie","#b9773e","#d99a45"], "Chicken à la king":["bowl","#fbf6ea","#f3e3b8","#7bbf55","#b08a62","#f3e3b8"]
  };
  const BG = ["#ffe8c7","#e3f4d9","#fde2ec","#e4ecff","#fff3c4"];
  return (name, sz) => {
    const a = ART[name] || ["bowl", "#e9c46a", "#7bbf55", "#f29a4a"];
    let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const bg = BG[h % BG.length];
    return `<svg viewBox="0 0 120 90" ${sz ? `width="${sz}" height="${Math.round(sz*.75)}"` : ""} role="img" aria-label="${String(name).replace(/[<>&"]/g,"")}"><rect width="120" height="90" rx="14" fill="${bg}"/><circle cx="96" cy="18" r="22" fill="#fff" opacity=".35"/>${T[a[0]](...a.slice(1))}</svg>`;
  };
})();

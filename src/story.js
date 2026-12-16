/* ===== Storybook look (15 Dec 2026) =====
   El's own 3D storybook pictures as the forest background and the page banners.
   The pictures stay on this device (LP_FILES keys story-*). "Original" puts the
   app back exactly as it was: look, mood and background are remembered. */
const STORY_SLOTS = [["bg","Forest background","Behind every page"],["today","Today banner","Top of Today"],["medical","Medical banner","Top of Medical"],["cooking","Cooking banner","Top of Cooking"],["other","Other pages","Banner on every other page"]];
const STORY_BUILTIN = k => "icons/story/"+k+".jpg";
const storyOn = () => lsGet("lp-story","0") === "1";
const storyUrls = {};
let storyReady = false;
async function storyLoad(){
  for (const [k] of STORY_SLOTS){
    let b = null; try { b = await LP_FILES.get("story-"+k); } catch(e){}
    if (storyUrls[k] && storyUrls[k].startsWith("blob:")) URL.revokeObjectURL(storyUrls[k]);
    storyUrls[k] = b ? URL.createObjectURL(b) : STORY_BUILTIN(k);
  }
  storyReady = true;
}
async function storyBg(){
  if (!storyOn() || !window.LP_SCENE) return;
  // your own storybook background wins; otherwise one of the woodland scenes
  let b = null; try { b = await LP_FILES.get("story-bg"); } catch(e){}
  if (b && storyOn()) LP_SCENE.setPhoto(b);
  else if (storyOn() && !LP_SCENE.wood[LP_SCENE.bg()]) LP_SCENE.setBg("wood");
}
// 16 Dec 2026: move everyone onto the new woodland scenes once (keeps a person's own photo)
setTimeout(async function woodOnce(){
  if (!window.LP_SCENE || !LP_SCENE.wood){ setTimeout(woodOnce, 300); return; }
  // 16 Dec (2nd): Storybook Creek everywhere becomes Woodland (Lantern on computers)
  if (lsGet("lp-woodbg","0") === "1"){ if (lsGet("lp-woodbg2","0") !== "1"){ lsSet("lp-woodbg2","1"); if (LP_SCENE.bg() === "creek") LP_SCENE.setBg("wood"); } return; }
  lsSet("lp-woodbg","1"); lsSet("lp-woodbg2","1");
  let own = null; try { own = await LP_FILES.get(storyOn() ? "story-bg" : "bg-photo"); } catch(e){}
  if (!LP_SCENE.wood[LP_SCENE.bg()] && !(LP_SCENE.bg() === "own" && own)) LP_SCENE.setBg("wood");
}, 700);
function applyStory(){
  const on = storyOn();
  document.documentElement.classList.toggle("story", on);
  const u = on ? (storyUrls[current()] || storyUrls.other || storyUrls.today) : null;
  document.querySelectorAll(".v-scene").forEach(s => {
    s.style.backgroundImage = u ? 'url("'+u+'")' : "";
    s.classList.toggle("story-pic", !!u);
  });
}
function setStory(on){
  if (on === storyOn()) return;
  if (on){
    lsSet("lp-story-prev", JSON.stringify({look:lsGet("lp-look","forest"), bg:lsGet("lp-bgtheme","wood")}));
    lsSet("lp-look","forest"); lsSet("lp-story","1");
    storyBg();
  } else {
    let prev = {}; try { prev = JSON.parse(lsGet("lp-story-prev","{}")) || {}; } catch(e){}
    lsSet("lp-story","0"); lsSet("lp-look", prev.look || "forest");
    if (window.LP_SCENE) LP_SCENE.setBg(prev.bg || "wood");
  }
  applyLooks(); render();
}
storyLoad().then(() => { applyStory(); setTimeout(storyBg, 400); });

const _renderStory = render;
render = function(){ _renderStory(); applyStory(); };
const _enhanceStory = enhanceView;
enhanceView = function(root){ _enhanceStory(root); applyStory(); };

const STORY_KEYS = STORY_SLOTS.map(x => x[0]);
async function storyPutMany(list){
  const files = [...list].sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric:true}));
  const used = new Set(), out = {};
  for (const f of files){ const m = /^(\d)/.exec(f.name || ""); const k = m && STORY_KEYS[Number(m[1]) - 1]; if (k && !used.has(k)){ out[k] = f; used.add(k); } }
  for (const f of files){ if (Object.values(out).includes(f)) continue; const k = STORY_KEYS.find(x => !used.has(x)); if (!k) break; out[k] = f; used.add(k); }
  for (const [k, f] of Object.entries(out)) await LP_FILES.put("story-"+k, f);
  await storyLoad(); if (!storyOn()) setStory(true); storyBg(); toast(Object.keys(out).length+" storybook pictures saved"); render();
}
function storyMultiInput(){
  const file = h("input",{type:"file",accept:"image/*",multiple:true,hidden:true});
  file.onchange = () => { if (file.files && file.files.length) storyPutMany(file.files); };
  return file;
}

const _viewSettingsStory = viewSettings;
viewSettings = function(){
  const out = _viewSettingsStory(), on = storyOn();
  // Storybook as a third choice in the Look card
  const row = out.map(n => n instanceof Element && n.querySelector(".look-row")).find(Boolean);
  if (row){
    row.classList.add("three");
    row.querySelectorAll(".look-pick").forEach(b => {
      if (on){ b.classList.remove("on"); b.setAttribute("aria-pressed","false"); }
      b.addEventListener("click", () => { if (!storyOn()) return;
        let prev = {}; try { prev = JSON.parse(lsGet("lp-story-prev","{}")) || {}; } catch(e){}
        lsSet("lp-story","0"); if (window.LP_SCENE) LP_SCENE.setBg(prev.bg || "wood"); applyLooks(); render(); });
    });
    const multi = storyMultiInput();
    const pick = h("button",{type:"button",class:"look-pick"+(on ? " on" : ""),"aria-pressed":String(on),onclick:()=>{
        setStory(true); }},
      h("span",{class:"look-art story-art"}), h("b",null,"Storybook"), h("span",{class:"small"},"Your 3D forest pictures"));
    const u = storyUrls.today || storyUrls.bg;
    if (u) pick.querySelector(".look-art").style.backgroundImage = 'url("'+u+'")';
    row.append(pick, multi);
  }
  const slot = ([k, label, sub]) => {
    const file = h("input",{type:"file",accept:"image/*",hidden:true});
    file.onchange = async () => {
      const f = file.files && file.files[0]; if (!f) return;
      await LP_FILES.put("story-"+k, f); await storyLoad();
      if (k === "bg") storyBg();
      toast(label+" saved"); render();
    };
    const u = storyUrls[k];
    return h("div",{class:"item story-slot"},
      h("div",{class:"story-thumb"+(k === "bg" ? " tall" : ""), style: u ? 'background-image:url("'+u+'")' : ""}, u ? null : "No picture"),
      h("div",{class:"grow"}, h("div",{class:"t"}, label), h("div",{class:"small muted"}, sub)),
      file,
      h("button",{class:"btn small",type:"button",onclick:()=>file.click()}, "Change"),
      u && u.startsWith("blob:") ? h("button",{class:"btn ghost small",type:"button","aria-label":"Use the built-in picture for "+label,onclick:async()=>{ await LP_FILES.put("story-"+k, null); await storyLoad(); render(); }},"✕") : null);
  };
  const card = h("div",{class:"card story-card"},
    h("h2",null,"Storybook pictures"),
    h("div",{class:"small muted"},"Storybook comes with its own pictures. You can swap any of them for your own; yours stay on this phone. To go back, pick Forest or Painted in Look above."),
    (() => { const m = storyMultiInput(); return h("div",null, m, h("button",{class:"btn primary small",type:"button",onclick:()=>m.click()},"Use my own pictures")); })(),
    h("div",{class:"list"}, STORY_SLOTS.map(slot)));
  if (on) out.splice(1, 0, card);
  return out;
};
VIEWS.settings = viewSettings;

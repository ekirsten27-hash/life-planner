/* ===== Storybook look (15 Dec 2026) =====
   El's own 3D storybook pictures as the forest background and the page banners.
   The pictures stay on this device (LP_FILES keys story-*). "Original" puts the
   app back exactly as it was: look, mood and background are remembered. */
const STORY_SLOTS = [["bg","Forest background","Behind every page"],["today","Today banner","Top of Today"],["medical","Medical banner","Top of Medical"],["cooking","Cooking banner","Top of Cooking"],["other","Other pages","Banner on every other page"]];
const storyOn = () => lsGet("lp-story","0") === "1";
const storyUrls = {};
let storyReady = false;
async function storyLoad(){
  for (const [k] of STORY_SLOTS){
    let b = null; try { b = await LP_FILES.get("story-"+k); } catch(e){}
    if (storyUrls[k]) URL.revokeObjectURL(storyUrls[k]);
    storyUrls[k] = b ? URL.createObjectURL(b) : null;
  }
  storyReady = true;
}
async function storyBg(){
  if (!storyOn() || !window.LP_SCENE) return;
  let b = null; try { b = await LP_FILES.get("story-bg"); } catch(e){}
  if (b) LP_SCENE.setPhoto(b);
}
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
    lsSet("lp-story-prev", JSON.stringify({look:lsGet("lp-look","forest"), bg:lsGet("lp-bgtheme","sunbeam")}));
    lsSet("lp-look","forest"); lsSet("lp-story","1");
    storyBg();
  } else {
    let prev = {}; try { prev = JSON.parse(lsGet("lp-story-prev","{}")) || {}; } catch(e){}
    lsSet("lp-story","0"); lsSet("lp-look", prev.look || "forest");
    if (window.LP_SCENE) LP_SCENE.setBg(prev.bg || "sunbeam");
  }
  applyLooks(); render();
}
storyLoad().then(() => { applyStory(); setTimeout(storyBg, 400); });

const _renderStory = render;
render = function(){ _renderStory(); applyStory(); };
const _enhanceStory = enhanceView;
enhanceView = function(root){ _enhanceStory(root); applyStory(); };

const _viewSettingsStory = viewSettings;
viewSettings = function(){
  const out = _viewSettingsStory(), on = storyOn();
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
      h("button",{class:"btn small",type:"button",onclick:()=>file.click()}, u ? "Change" : "Choose"),
      u ? h("button",{class:"btn ghost small",type:"button","aria-label":"Remove "+label,onclick:async()=>{ await LP_FILES.put("story-"+k, null); await storyLoad(); render(); }},"✕") : null);
  };
  const card = h("div",{class:"card story-card"},
    h("h2",null,"Storybook look"),
    h("div",{class:"small muted"},"Your own 3D storybook pictures behind the app and at the top of each page. Your colours and icons stay the same. Tap Original to go straight back to the look you had before."),
    h("div",{class:"filters"}, [[false,"Original"],[true,"Storybook"]].map(([v, l]) => h("button",{type:"button","aria-pressed":String(on === v),onclick:()=>setStory(v)}, l))),
    h("div",{class:"list"}, STORY_SLOTS.map(slot)));
  out.splice(1, 0, card);
  return out;
};
VIEWS.settings = viewSettings;

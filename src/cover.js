/* ===== Change the Today cover picture (17 Dec) =====
   A small "Change picture" button on the Today cover. Pick one of the woodland
   pictures or your own photo, and move it up or down. The choice is the synced
   doc "cover"; your own photo is on this device (LP_FILES "cover-today") and goes
   to your other devices through Google Drive when sync is set up. */
const COVER_PICS = ["today","calendar","tasks","daughter","medical","money","mind","zubi","food","move","car","documents","passwords","sell","share","week","review"];
const COVER_POS = [["Top","50% 12%"],["Middle","50% 50%"],["Bottom","50% 88%"]];
const COVER_F = "life-planner-cover.jpg";
let coverUrl = null, coverBusy = false;
const coverDoc = () => items.get("cover") || null;
async function coverLoadOwn(){
  let b = null; try { b = await LP_FILES.get("cover-today"); } catch(e){}
  if (coverUrl) URL.revokeObjectURL(coverUrl);
  coverUrl = b ? URL.createObjectURL(b) : null;
}
function coverSrcPos(){
  const d = coverDoc();
  if (!d || !d.pick) return null;
  if (d.pick === "own") return coverUrl ? {src:coverUrl, pos:d.pos || "50% 50%"} : null;
  const k = String(d.pick).replace(/^art:/, "");
  if (!COVER_PICS.includes(k)) return null;
  return {src:"icons/art/"+k+".jpg", pos:d.pos || (WOOD_ART[k] && WOOD_ART[k].pos) || "50% 50%"};
}
function applyCover(){
  if (current() !== "today") return;
  const sc = document.querySelector("section.view .v-scene.art-head"); if (!sc) return;
  const img = sc.querySelector(".art-img"); if (!img) return;
  if (!img.dataset.orig){ img.dataset.orig = img.getAttribute("src"); img.dataset.origPos = img.style.objectPosition || ""; }
  const c = coverSrcPos();
  const src = c ? c.src : img.dataset.orig, pos = c ? c.pos : img.dataset.origPos;
  if (img.getAttribute("src") !== src) img.setAttribute("src", src);
  img.style.objectPosition = pos;
  if (!sc.querySelector(".cover-btn"))
    sc.append(h("button",{type:"button",class:"cover-btn","aria-label":"Change the cover picture",onclick:e=>{ e.stopPropagation(); coverSheet(); }}, "🖼️ Change picture"));
}
async function coverSave(patch){
  const d = coverDoc() || {};
  await put("cover", {...d, kind:"cover", ...patch});
  applyCover();
}
// Own photo: shrink it, keep it on this device, share it through Drive when connected
async function coverUseOwn(file){
  const small = await shrinkPic(file, 1800);
  await LP_FILES.put("cover-today", small);
  await coverLoadOwn();
  const at = Date.now();
  lsSet("lp-cover-at", String(at));
  await coverSave({pick:"own", pos:"50% 50%", ownAt:at});
  toast("Cover picture saved");
  if (syncReady()) coverPush(small).catch(() => lsSet("lp-cover-pending","1"));
}
async function coverDriveFind(){ const r = await gFetch("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id)&q="+encodeURIComponent("name='"+COVER_F+"'")); const j = await r.json(); return (j.files||[])[0] || null; }
async function coverPush(blob){
  if (!syncReady()) return;
  if (!hasToken()) await gToken();
  const f = await coverDriveFind(), form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(f ? {} : {name:COVER_F, parents:["appDataFolder"]})], {type:"application/json"}));
  form.append("file", blob);
  await gFetch("https://www.googleapis.com/upload/drive/v3/files"+(f ? "/"+f.id : "")+"?uploadType=multipart", {method: f ? "PATCH" : "POST", body:form});
  lsSet("lp-cover-pending","0");
}
async function coverPull(){
  const d = coverDoc();
  if (coverBusy || !d || d.pick !== "own" || !d.ownAt || !syncReady() || !hasToken()) return;
  if (d.ownAt <= Number(lsGet("lp-cover-at","0"))) return;
  coverBusy = true;
  try {
    const f = await coverDriveFind(); if (!f) return;
    const b = await (await gFetch("https://www.googleapis.com/drive/v3/files/"+f.id+"?alt=media")).blob();
    await LP_FILES.put("cover-today", b); await coverLoadOwn();
    lsSet("lp-cover-at", String(d.ownAt)); applyCover();
  } catch(e){} finally { coverBusy = false; }
}
function coverSheet(){
  openForm("Today's cover picture", [], null, async () => {});
  const f = $("#dlg-form"), hd = f.querySelector("h2");
  f.querySelector('button[type="submit"]')?.remove();
  const cancel = [...f.querySelectorAll("button")].find(b => b.textContent === "Cancel"); if (cancel) cancel.textContent = "Done";
  const d = coverDoc() || {}, cur = d.pick || "art:today";
  const file = h("input",{type:"file",accept:"image/*",hidden:true});
  file.onchange = async () => { const x = file.files && file.files[0]; if (!x) return; $("#dlg").close(); await coverUseOwn(x); };
  const close = () => $("#dlg").close();
  const tile = (k) => h("button",{type:"button",class:"cover-pick"+(cur === "art:"+k ? " on" : ""),"aria-label":"Use the "+k+" picture","aria-pressed":String(cur === "art:"+k),
      onclick:async()=>{ close(); await coverSave({pick: k === "today" ? null : "art:"+k, pos:null}); toast(k === "today" ? "Back to the original picture" : "Cover picture changed"); }},
    h("img",{src:"icons/art/"+k+".jpg",alt:"",loading:"lazy",decoding:"async"}));
  const posRow = h("div",{class:"row",style:"gap:6px;flex-wrap:wrap;margin:4px 0 12px"},
    h("span",{class:"small muted",style:"align-self:center"},"Show more of the:"),
    COVER_POS.map(([l, p]) => h("button",{type:"button",class:"chip"+((d.pos || "") === p ? " acc" : ""),onclick:async()=>{ await coverSave({pos:p}); close(); }}, l)));
  hd.after(...[
    h("div",{class:"small muted",style:"margin-bottom:10px"},"Pick your own photo or one of the forest pictures. It changes straight away."),
    file,
    h("div",{class:"row",style:"gap:8px;flex-wrap:wrap;margin-bottom:12px"},
      h("button",{type:"button",class:"btn primary",onclick:()=>file.click()},"📷 Use my own photo"),
      cur !== "art:today" ? h("button",{type:"button",class:"btn ghost",onclick:async()=>{ close(); await coverSave({pick:null, pos:null}); toast("Back to the original picture"); }},"↺ Original picture") : null),
    coverSrcPos() ? posRow : null,
    h("div",{class:"cover-grid"}, COVER_PICS.map(tile))].filter(Boolean));
}
coverLoadOwn().then(() => { if (current() === "today") applyCover(); });
{
  const _renderCover = render;
  render = function(){ _renderCover(); applyCover();
    setTimeout(() => { coverPull();
      if (lsGet("lp-cover-pending","0") === "1" && hasToken()) LP_FILES.get("cover-today").then(b => b && coverPush(b)).catch(() => {}); }, 400); };
  const _enhanceCover = enhanceView;
  enhanceView = function(root){ _enhanceCover(root); applyCover(); };
}

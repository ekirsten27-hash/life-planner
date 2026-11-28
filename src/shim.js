/* Local storage layer: makes the planner run as its own app, with data kept on this device. */
window.LOCAL_APP = true;
(function(){
  const KEY = "lp-data-v1";
  let data = {}; try { data = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch(e){ data = {}; }
  const listeners = new Set();
  const snap = () => ({ docs: Object.entries(data).map(([id, d]) => ({ id, exists:true, data: () => d, metadata:{fromCache:false,hasPendingWrites:false} })), metadata:{fromCache:false,hasPendingWrites:false} });
  const emit = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch(e){ throw {code:"quota_exceeded"}; } const s = snap(); listeners.forEach(fn => fn(s)); };
  const clone = o => JSON.parse(JSON.stringify(o));
  const col = {
    doc: id => ({ id,
      set: async body => { const { id:_drop, ...rest } = body || {}; data[id] = clone(rest); emit(); },
      update: async body => { data[id] = {...(data[id]||{}), ...clone(body)}; emit(); },
      delete: async () => { delete data[id]; emit(); },
      get: async () => ({ id, exists: id in data, data: () => data[id] }) }),
    onSnapshot: (next) => { listeners.add(next); setTimeout(() => next(snap()), 0); return () => listeners.delete(next); }
  };
  const db = { collection: () => col, doc: p => col.doc(p.split("/").pop()) };

  /* Photos and PDFs live in IndexedDB on this device */
  const idb = () => new Promise((res, rej) => { const r = indexedDB.open("lp-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("files"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = async (mode, fn) => { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction("files", mode); const out = fn(t.objectStore("files")); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); };
  window.LP_FILES = {
    put: (id, blob) => tx("readwrite", s => s.put(blob, id)),
    get: id => tx("readonly", s => s.get(id)),
    all: async () => { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction("files"); const s = t.objectStore("files"); const out = {}; const c = s.openCursor(); c.onsuccess = () => { const cur = c.result; if (cur){ out[cur.key] = cur.value; cur.continue(); } else res(out); }; c.onerror = () => rej(c.error); }); }
  };
  const assets = { upload: async file => { const id = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2,6); await LP_FILES.put(id, file); return { id, url: "#" }; } };

  /* Google Calendar: open a pre-filled event in Google Calendar; the person taps Save */
  const gfmt = s => s.replace(/[-:]/g, "");
  const mcp = { callTool: async (server, tool, input) => {
    const p = new URLSearchParams({ action:"TEMPLATE", text:input.summary || "Reminder", dates: gfmt(input.startTime)+"/"+gfmt(input.endTime), details:(input.description || "").replace(/Added by El's Life Planner\.?/, "").trim(), ctz:"Africa/Johannesburg" });
    if (input.recurrenceData && input.recurrenceData[0]) p.set("recur", input.recurrenceData[0]);
    const w = window.open("https://calendar.google.com/calendar/render?" + p.toString(), "_blank");
    if (!w) throw { code:"tool_error", message:"Your phone blocked the pop-up. Tap the button again." };
    return { payload:{} };
  } };
  const user = { id: async () => "local" };
  window.claude = { use: async name => ({ db, user, assets, mcp })[name] || null };
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch(e){}
  window.LP_EXPORT = async () => { const files = await LP_FILES.all(); const enc = {}; for (const [k, b] of Object.entries(files)) if (b) enc[k] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); return { app:"life-planner", version:1, exported:new Date().toISOString(), data, files:enc }; };
  window.LP_IMPORT = async obj => { if (!obj || typeof obj.data !== "object") throw new Error("Not a planner backup"); for (const [k, u] of Object.entries(obj.files || {})) { const b = await (await fetch(u)).blob(); await LP_FILES.put(k, b); } data = obj.data; emit(); };
})();

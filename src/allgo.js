/* ===== Today: every category as a big tile (El, 17 Dec) ===== */
{
  const ALL_GO = ["daughter","money","meals","zubi","glance","sell",
    "medical","calendar","tasks","cooking","car","documents","passwords",
    "move","mind","week","review","news","share"];
  const extra = ALL_GO.filter(v => !GO_DEFAULT.includes(v));
  GO_DEFAULT.push(...extra);
  ALL_GO.forEach(v => { if (!GO_POOL.includes(v)) GO_POOL.push(v); });
  // Devices that already saved their own tile list get the missing categories once.
  try {
    if (localStorage.getItem("lp-go-all") !== "1"){
      const saved = JSON.parse(localStorage.getItem("lp-go") || "null");
      if (Array.isArray(saved)) localStorage.setItem("lp-go", JSON.stringify(saved.concat(ALL_GO.filter(v => !saved.includes(v)))));
      localStorage.setItem("lp-go-all", "1");
    }
  } catch(e){}
}

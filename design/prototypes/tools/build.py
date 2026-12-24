import json, sys, pathlib
from PIL import Image
from routes import *
# usage: build.py screens.json <dir light page PNGs @2x> <dir dark page PNGs @2x>
out = pathlib.Path(__file__).resolve().parent.parent
screens = json.load(open(sys.argv[1], encoding="utf-8"))
ids = {s["id"] for s in screens}
data, used = {}, set()
for s in screens:
    sid = s["id"]
    for theme, d in (("light", sys.argv[2]), ("dark", sys.argv[3])):
        im = Image.open(pathlib.Path(d) / (s["page"][:2] + ".png"))
        box = [s["x"]*2, s["y"]*2, (s["x"]+s["w"])*2, (s["y"]+s["h"])*2]
        (out/"img"/theme).mkdir(parents=True, exist_ok=True)
        im.crop(box).save(out/"img"/theme/f"{sid}.png", optimize=True)
    links = []
    desktop = sid.startswith(("WIN", "WEB-02"))
    for h in s["hs"]:
        l, k = h["l"], h["k"]
        t = ROUTES.get(sid, {}).get(l)
        if t: used.add((sid, l))
        if not t and k == "nav": t = (DESKTOP_NAV if desktop else GLOBAL_NAV).get(l)
        if not t and not (desktop and k == "icon"): t = GLOBAL.get(l)
        if t and t != sid: links.append({"r": h["r"], "to": t})
    if sid in ("MSG-01", "NOTE-01", "PRJ-01"):
        links.append({"r": [16, 44, 36, 36], "to": "NAV-01"})
    if sid in SHEETS:
        links.append({"r": [0, 0, 390, 280], "to": "back"})
    data[sid] = {"name": s["name"], "page": s["page"], "w": s["w"], "h": s["h"], "links": links}
bad = [(a, b, c) for a, m in ROUTES.items() for b, c in m.items()
       if (c not in ids and c != "back" and not c.startswith("theme:")) or (a, b) not in used]
assert not bad, f"routes without a hotspot or with unknown target: {bad}"
seen, todo = set(), ["ONB-01"]
while todo:
    i = todo.pop()
    if i in seen: continue
    seen.add(i); todo += [l["to"] for l in data[i]["links"] if l["to"] in ids]
(out/"data.js").write_text("const SCREENS=" + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")
print("screens", len(data), "links", sum(len(v["links"]) for v in data.values()), "reachable", len(seen))
print("unreachable", sorted(ids - seen))
print("dead ends", sorted(k for k, v in data.items() if not v["links"]))

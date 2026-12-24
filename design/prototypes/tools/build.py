import base64, json, os, re, shutil, subprocess, sys, pathlib
from routes import *
# usage: python build.py [vida.fig]  — усе за один запуск openpencil (одне читання .fig)
tools = pathlib.Path(__file__).resolve().parent
out = tools.parent
args = [a for a in sys.argv[1:] if not a.startswith("--")]
fig = pathlib.Path(args[0]) if args else out.parent / "screens" / "vida.fig"
steps = ("dump-screens", "sentinel-colors", "export-svg")  # порядок важливий: мітки кольорів перед експортом
code = "".join(f"const r{i}=await (async()=>{{\n{(tools / f'{n}.js').read_text(encoding='utf-8')}\n}})()\n" for i, n in enumerate(steps))
code += "return {screens:r0,tokens:r1,svg:r2}"
cli = os.environ.get("OPENPENCIL") or shutil.which("openpencil")
cmd = [cli] if cli else [shutil.which("npx"), "-y", "-p", "@open-pencil/cli@0.19.0", "openpencil"]
run = subprocess.run(cmd + ["eval", str(fig), "--stdin", "--json"], input=code.encode("utf-8"), capture_output=True)
assert run.returncode == 0, run.stderr.decode(errors="replace") + run.stdout.decode(errors="replace")[-2000:]
result = json.loads(run.stdout)
screens = result["screens"]
tokens = {hexa.upper(): name for name, hexa in result["tokens"]}
palettes = json.load(open(out.parent / "system" / "palettes.json", encoding="utf-8"))
def clean(svg, who):
    svg = svg[svg.index("<svg"):]
    for hexa, name in tokens.items():
        svg = re.sub(f'"{hexa}"', f'"var(--{name})"', svg, flags=re.I)
    assert not re.search('"#01[0-9A-F]{2}03"', svg, re.I), f"unmapped color in {who}"
    return svg
ids = {s["id"] for s in screens}
data, used, idle = {}, set(), []
for s in screens:
    sid = s["id"]
    svg = clean(result["svg"][sid], sid)
    links = []
    s["hs"].sort(key=lambda h: h["k"] != "msg")  # повідомлення під посиланнями всередині нього
    desktop = sid.startswith(("WIN", "WEB-02"))
    for h in s["hs"]:
        l, k = h["l"], h["k"]
        if k in ("input", "field", "area", "md"):
            links.append({"r": h["r"], "to": "", "k": k, "v": l}); continue
        t = ROUTES.get(sid, {}).get(l)
        if t: used.add((sid, l))
        if k == "fab": t = "sheet:" + l[4:]
        if k == "msg": t = "msg"
        if k == "more": t = "more"
        if not t and k == "nav": t = (DESKTOP_NAV if desktop else GLOBAL_NAV).get(l)
        if not t and not (desktop and k == "icon"): t = GLOBAL.get(l)
        i = next((n for n, g in enumerate(s["tg"]) if g["l"] == l), None) if k == "row" else None
        if i is not None and not t: t = "toggle"
        if not t and k not in ("msg", "icon", "seg", "nav"): idle.append(f"{sid}\t{k}\t{l}")
        if t and t != sid: links.append({"r": h["r"], "to": t, "k": k, **({"a": l} if t.startswith(("toast:","done:","undo:","confirm:")) else {}), **({} if i is None else {"t": i})})
    if sid in SHEETS:
        links.insert(0, {"r": [0, 0, 390, round(s.get("top") or 280)], "to": "back"})
    data[sid] = {"name": s["name"], "page": s["page"], "w": s["w"], "h": s["h"], "links": links, "states": STATES.get(sid, []), "svg": svg,
        # префікс id: вбудовані SVG не мають ділити clipPath з основним екраном
        "tg": [{**g, "svg": re.sub(r'(id="|url\(#|href="#)', rf'\g<1>t{n}-', clean(result["svg"]["alt " + g["alt"]], sid))} for n, g in enumerate(s["tg"])]}
tail = lambda c: (re.findall(r"(?:[>|])([A-Z]{3,4}-\d\d)$", c) or [c])[0]
bad = [(a, b, "target "+c) for a, m in ROUTES.items() for b, c in m.items() if c.startswith(("done:","undo:","confirm:")) and tail(c) != c and tail(c) not in ids]
bad += [(a, b, c) for a, m in ROUTES.items() for b, c in m.items()
       if (c not in ids and c != "back" and not c.startswith(("theme:", "palette:", "set:", "mark:", "unmark:", "sheet:", "toast:", "done:", "undo:", "confirm:"))) or (a, b) not in used]
bad += [(a, "STATES", c) for a, m in STATES.items() for c in [a, *m] if c not in ids]
for sid, d in data.items():  # накладка другого стану мусить збігатися з рядком за розміром
    for g in d["tg"]:
        w, h = (float(v) for v in re.search(r'<svg[^>]*?width="([\d.]+)"[^>]*?height="([\d.]+)"', g["svg"]).groups())
        assert abs(w - g["r"][2]) < 2 and abs(h - g["r"][3]) < 2, f"toggle overlay size differs on {sid} {g['l']}: {w}x{h} vs {g['r']}"
assert not bad, f"routes without a hotspot or with unknown target: {bad}"
seen, todo = set(), ["ONB-01"]
# цілі швидкого створення (меню «+») задані в template.html
while todo:
    i = todo.pop()
    if i in seen: continue
    seen.add(i); todo += [tail(l["to"]) for l in data[i]["links"] if tail(l["to"]) in ids] + data[i]["states"]
payload = "const PALETTES=" + json.dumps(palettes, ensure_ascii=False) + ";\nconst SCREENS=" + json.dumps(data, ensure_ascii=False) + ";"
html = (out/"tools"/"template.html").read_text(encoding="utf-8")
for font in (out/"fonts").glob("*.woff2"):
    html = html.replace(f"url(fonts/{font.name})", "url(data:font/woff2;base64," + base64.b64encode(font.read_bytes()).decode() + ")")
(out/"index.html").write_text(html.replace("/*DATA*/", payload.replace("</", "<\\/")), encoding="utf-8", newline="\n")
# coverage/screens.md: покажчик екранів; специфікації беруться з таблиць coverage.md
cov, spec = {}, None
for line in (out.parent / "coverage" / "coverage.md").read_text(encoding="utf-8").splitlines():
    m = re.match(r"## .*?`spec-vida-([a-z-]+)`", line)
    if m: spec = m[1]
    elif line.startswith("## "): spec = "persona-recovery" if "Підключення пристрою" in line else None
    elif spec and line.startswith("|"):
        for i in re.findall(r"[A-Z]{3,4}-\d\d(?!\d)", line):
            if i in ids and spec not in cov.setdefault(i, []): cov[i].append(spec)
rows = ["# Покажчик екранів", "", "Генерує `prototypes/tools/build.py`; руками не правити. Екран у прототипі: `prototypes/index.html#<ID>`. Специфікації — `materials/specs/spec-vida-<назва>`.", "",
        "| ID | Назва | Сторінка `vida.fig` | Специфікації |", "|---|---|---|---|"]
rows += [f"| {i} | {data[i]['name'].split(' ', 1)[-1]} | {data[i]['page']} | {', '.join(cov.get(i, [])) or '—'} |" for i in data]
(out.parent / "coverage" / "screens.md").write_text("\n".join(rows) + "\n", encoding="utf-8", newline="\n")
print("screens", len(data), "links", sum(len(v["links"]) for v in data.values()), "reachable", len(seen))
print("unreachable", sorted(ids - seen))
print("dead ends", sorted(k for k, v in data.items() if not any(l["to"] != "toggle" for l in v["links"])))
# --audit: елементи, схожі на натискні, але без переходу (інформаційні рядки теж сюди потрапляють)
if "--audit" in sys.argv: print(*sorted(set(idle)), sep="\n")

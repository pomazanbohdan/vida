"""Один вхід для роботи з макетами. usage: python design/tools/vida.py КОМАНДА …

  find ТЕКСТ            екрани, де є текст у назві чи на екрані
  show ID…              дерево шарів екрана та його маршрути
  icons [ЧАСТИНА]       назви значків
  run СКРИПТ.js …       виконати скрипти за порядком у спільному макеті, один бекап і запис
                        --dry  нічого не записувати   --force  копія редактора відрізняється
  route ID ['{json}']   показати або доповнити маршрути екрана (значення null прибирає)
  check                 зібрати прототип (екрани, досяжність) і git diff --check
  shot ID… [-o файл]    один PNG з кількох екранів
  renumber [--apply]    ID за порядком екранів у потоці (без --apply лише показати)
"""
import base64, json, os, pathlib, re, shutil, subprocess, sys, tempfile, time

TOOLS = pathlib.Path(__file__).resolve().parent
DESIGN = TOOLS.parent
ROOT = DESIGN.parent
FIG = DESIGN / "screens" / "vida.fig"
ROUTES = DESIGN / "prototypes" / "tools" / "routes.py"
MIRROR = pathlib.Path(os.environ.get("VIDA_FIG_MIRROR") or pathlib.Path.home() / "vida" / "vida.fig")
TMP = pathlib.Path(tempfile.gettempdir()) / "vida-tools"
sys.stdout.reconfigure(encoding="utf-8")


def pencil(code, out=None):
    cli = os.environ.get("OPENPENCIL") or shutil.which("openpencil")
    cmd = [cli] if cli else [shutil.which("npx"), "-y", "-p", "@open-pencil/cli@0.19.0", "openpencil"]
    cmd += ["eval", str(FIG), "--stdin", "--json"] + (["-o", str(out)] if out else [])
    run = subprocess.run(cmd, input=code.encode("utf-8"), capture_output=True)
    text = run.stdout.decode("utf-8", "replace")
    if run.returncode or (out and not out.exists()):
        sys.exit((text + run.stderr.decode("utf-8", "replace"))[-1500:])
    # після JSON CLI може дописати «Written to …» чи попередження
    start = min((i for i in (text.find(c) for c in '[{"') if i >= 0), default=0)
    return json.JSONDecoder().raw_decode(text[start:])[0]


def lib():
    return (TOOLS / "lib.js").read_text(encoding="utf-8")


def read(path):
    return path.read_text(encoding="utf-8") if path.suffix != ".py" else path.read_bytes().decode("utf-8")


def find(text):
    q = json.dumps(text.lower(), ensure_ascii=False)
    for line in pencil(lib() + f"""
return screens().flatMap(s=>{{const hit=[s.name,...texts(s).filter(t=>t.visible).map(t=>t.characters)].filter(x=>x.toLowerCase().includes({q}));
  return hit.length?[s.name+(hit[0]===s.name?'':'  ← '+[...new Set(hit)].slice(0,3).join(' | '))]:[]}})"""):
        print(line)


def show(ids):
    print("\n".join(pencil(lib() + f"""
const line=(n,d)=>{{if(!n.visible||n.type==='VECTOR')return [];
  const c=n.type==='INSTANCE'?n.mainComponent:null, set=c&&(c.parent.type==='COMPONENT_SET'?c.parent.name+' '+c.name.replace(/, Variant=\\d+/,''):c.name)
  const own='  '.repeat(d)+(n.type==='TEXT'?'"'+n.characters.slice(0,60)+'"':n.name+(c&&!set.startsWith('Icon/')?' <'+set+'>':''))
  if(c){{const t=texts(n).filter(t=>t.visible).map(t=>t.characters.slice(0,40));return [own+(t.length?' : '+t.join(' · '):'')]}}
  return [own,...(n.children||[]).flatMap(k=>line(k,d+1))]}}
return {json.dumps(ids)}.flatMap(id=>{{const s=F(id);return [s.name+'  ['+s.parent.name+']',...s.children.flatMap(k=>k.name==='Header'||k.name==='Dock'?line(k,1).slice(0,1):line(k,1))]}})""")))
    for i in ids:
        route(i)


def icons(part=""):
    names = pencil(lib() + "return [...new Set(LIB.findAll(x=>x.type==='COMPONENT'&&x.name.startsWith('Icon/')).map(x=>x.name.split(' ')[0].slice(5)))].sort()")
    print(" ".join(n for n in names if part in n))


def run(*args):
    flags = {arg for arg in args if arg.startswith("--")}
    scripts = [pathlib.Path(arg) for arg in args if arg not in flags]
    if not scripts or flags - {"--dry", "--force"}:
        sys.exit("run СКРИПТ.js … [--dry] [--force]")
    steps = []
    for path in scripts:
        label = json.dumps(path.name)
        steps.append(
            "try { __results.push(await (async()=>{\n" + path.read_text(encoding="utf-8") +
            "\n})() ?? null) } catch (err) { throw new Error(" + label + " + ': ' + String(err)) }"
        )
    code = "\n".join([lib(), "const __results=[]", *steps,
                      "return {result:__results.length===1?__results[0]:__results,over:finish()}"])
    mirror = MIRROR if MIRROR.exists() else None
    if mirror and mirror.read_bytes() != FIG.read_bytes() and "--force" not in flags:
        sys.exit(f"{mirror} відрізняється від {FIG}: перевірити, що там немає правок (--force, щоб перезаписати)")
    TMP.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=TMP) as staging:
        out = pathlib.Path(staging) / "out.fig"
        res = pencil(code, out)
        if res["result"] is not None:
            print(json.dumps(res["result"], ensure_ascii=False))
        if res["over"]:
            print("не вміщується:", ", ".join(res["over"]))
        if "--dry" in flags:
            return print("dry: не записано")
        backup = TMP / f"vida-{time.strftime('%Y%m%d-%H%M%S')}-{time.time_ns()}.fig"
        shutil.copy(FIG, backup)
        shutil.copy(out, FIG)
        if mirror:
            shutil.copy(out, mirror)
    print("записано; бекап", backup)


def route(sid, patch=None):
    s = read(ROUTES)
    m = re.search(rf'^"{re.escape(sid)}":(\{{.*?\}}),?(\r?)$', s, re.M)
    cur = json.loads(m[1]) if m else {}
    if patch is None:
        return print(sid, json.dumps(cur, ensure_ascii=False) if m else "— маршрутів немає")
    for k, v in json.loads(patch).items():
        cur.pop(k, None) if v is None else cur.__setitem__(k, v)
    line = f'"{sid}":' + json.dumps(cur, ensure_ascii=False, separators=(",", ":")) + ","
    nl = "\r\n" if "\r\n" in s else "\n"
    if m:
        s = s[: m.start()] + line + m[2] + s[m.end():]
    else:
        i = s.index("ROUTES")
        i = s.index("\n", i) + 1
        s = s[:i] + line + nl + s[i:]
    ROUTES.write_bytes(s.encode("utf-8"))
    print(line)


def check():
    proto = DESIGN / "prototypes"
    r = subprocess.run([sys.executable, "-B", "tools/build.py"], cwd=proto, capture_output=True, text=True, encoding="utf-8", errors="replace", env={**os.environ, "PYTHONIOENCODING": "utf-8"})
    print("\n".join(l for l in (r.stdout + r.stderr).splitlines() if "fonts." not in l)[-2500:])
    diff = subprocess.run(["git", "diff", "--check"], cwd=ROOT)
    sys.exit(r.returncode or diff.returncode)


def shot(*args):
    from PIL import Image
    out = TMP / "shot.png"
    args = list(args)
    if "-o" in args:
        i = args.index("-o")
        out = pathlib.Path(args[i + 1])
        del args[i: i + 2]
    pngs = pencil(lib() + f"""
const out=[]
for(const id of {json.dumps(args)}){{const r=await F(id).exportAsync({{format:'PNG'}});let s='';for(let i=0;i<r.length;i+=32768)s+=String.fromCharCode.apply(null,r.subarray(i,i+32768));out.push(btoa(s))}}
return out""")
    import io
    images = [Image.open(io.BytesIO(base64.b64decode(p))).convert("RGB").resize((390, 844)) for p in pngs]
    cols = min(len(images), 6)
    sheet = Image.new("RGB", (cols * 402 - 12, ((len(images) - 1) // cols + 1) * 856 - 12), "#888888")
    for n, im in enumerate(images):
        sheet.paste(im, (n % cols * 402, n // cols * 856))
    if len(images) > 3:
        sheet = sheet.resize((sheet.width * 3 // 5, sheet.height * 3 // 5))
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out)
    print(out)


def remap(s, mapping):
    """Усі заміни за один прохід, тому ланцюжки A→B→C не накладаються."""
    ids = "|".join(sorted(mapping, key=len, reverse=True))
    rx = re.compile(rf"([A-Z]{{3,4}})-\((\d\d(?:\|\d\d)+)\)|(?<![A-Za-z-])({ids})(?![0-9])")

    def sub(m):
        if m[3]:
            return mapping[m[3]]
        new = [mapping.get(f"{m[1]}-{n}", f"{m[1]}-{n}") for n in m[2].split("|")]  # /^MSG-(28|29)$/
        return f"{m[1]}-(" + "|".join(i.split("-")[1] for i in new) + ")"

    return rx.sub(sub, s)


def renumber(*flags):
    flows = pencil(lib() + "return PAGES.flatMap(p=>p.children.filter(c=>c.name.startsWith('Flow ')&&!c.name.includes('Desktop')&&!p.name.includes('Темна')).map(f=>f.children.filter(isScreen).map(s=>s.name.split(' ')[0])))")
    mapping, by_prefix = {}, {}
    for ids in flows:  # один префікс може мати кілька сторінок — нумерація наскрізна
        by_prefix.setdefault(ids[0].split("-")[0], []).extend(ids)
    for prefix, ids in by_prefix.items():
        mapping.update({old: f"{prefix}-{n:02d}" for n, old in enumerate(ids, 1)})
    assert len(set(mapping.values())) == len(mapping), "дубльовані ID"
    mapping = {a: b for a, b in mapping.items() if a != b}
    if not mapping:
        return print("порядок уже правильний")
    print(", ".join(f"{a}→{b}" for a, b in mapping.items()))
    span = re.compile(r"([A-Z]{3,4})-(\d\d)`?\s*(?:–|—|…|\.\.\.?)\s*`?(?:[A-Z]{3,4}-)?(\d\d)(?!\d)")
    files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard", "--", ".", ":!.claude", ":!.agents"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8").stdout.split("\n")
    for name in files:
        path = ROOT / name
        if not name or path.suffix not in (".md", ".py", ".js", ".html") or name.endswith(("prototypes/index.html", "coverage/screens.md")) or not path.is_file():
            continue
        s = path.read_bytes().decode("utf-8")
        for line_no, line in enumerate(s.split("\n"), 1):
            for m in span.finditer(line):
                new = [mapping.get(i, i) for i in (f"{m[1]}-{n:02d}" for n in range(int(m[2]), int(m[3]) + 1))]
                nums = sorted(int(i.split("-")[1]) for i in new)
                if nums != list(range(nums[0], nums[0] + len(nums))) or new[0] != min(new) or new[-1] != max(new):
                    print(f"ДІАПАЗОН РОЗІРВАНО, переписати вручну: {name}:{line_no} {m[0]} → {', '.join(new)}")
        t = remap(s, mapping)
        if t != s:
            print(("змінено " if "--apply" in flags else "зміниться ") + name)
            if "--apply" in flags:
                path.write_bytes(t.encode("utf-8"))
    if "--apply" not in flags:
        return print("нічого не записано; --apply, щоб виконати")
    script = TMP / "ren.js"
    TMP.mkdir(exist_ok=True)
    script.write_text(f"const M={json.dumps(mapping)}\nfor(const s of screens()){{const [id,...r]=s.name.split(' ');if(M[id])s.name=[M[id],...r].join(' ')}}", encoding="utf-8")
    run(str(script))


if __name__ == "__main__":
    cmds = {"find": find, "show": lambda *a: show(list(a)), "icons": icons, "run": run, "route": route, "check": check, "shot": shot, "renumber": renumber}
    if len(sys.argv) < 2 or sys.argv[1] not in cmds:
        sys.exit(__doc__)
    cmds[sys.argv[1]](*sys.argv[2:])

"""PNG усіх екранів за один запуск openpencil.

usage: python tools/export.py [номери сторінок…] [--out ТЕКА] [--app]
  python tools/export.py            усі сторінки з екранами з ../screens/vida.fig
  python tools/export.py 09 12      лише ці сторінки
  --app   брати документ, відкритий у редакторі (швидше; він має бути свіжим)
"""
import argparse, base64, json, os, pathlib, shutil, subprocess, tempfile

tools = pathlib.Path(__file__).resolve().parent
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("pages", nargs="*")
ap.add_argument("--out", type=pathlib.Path, default=pathlib.Path(tempfile.gettempdir()) / "vida-png")
ap.add_argument("--app", action="store_true")
a = ap.parse_args()

code = "const want=" + json.dumps(a.pages) + r"""
const out=[]
for(const p of figma.root.children){
  const num=p.name.split(' ')[0]
  if(!/^\d\d$/.test(num) || num==='00' || (want.length && !want.includes(num))) continue
  await figma.setCurrentPageAsync?.(p)
  for(const f of p.findAll(n=>n.type==='FRAME'&&/^[A-Z]+-\d+ /.test(n.name))){
    const r=await f.exportAsync({format:'PNG'}); let s=''
    for(let i=0;i<r.length;i+=32768) s+=String.fromCharCode.apply(null,r.subarray(i,i+32768))
    out.push([(p.name.includes('Темна')?'dark-':'')+f.name.split(' ')[0], btoa(s)])
  }
}
return out"""

cli = os.environ.get("OPENPENCIL") or shutil.which("openpencil")
cmd = [cli] if cli else [shutil.which("npx"), "-y", "-p", "@open-pencil/cli@0.19.0", "openpencil"]
fig = [] if a.app else [str(tools.parent.parent / "screens" / "vida.fig")]
run = subprocess.run(cmd + ["eval", *fig, "--stdin", "--json"], input=code.encode("utf-8"), capture_output=True)
assert run.returncode == 0, (run.stderr + run.stdout).decode(errors="replace")[-2000:]
images = json.loads(run.stdout)
assert images, f"жодного екрана для сторінок {a.pages or 'усіх'}"
a.out.mkdir(parents=True, exist_ok=True)
for name, data in images:
    (a.out / f"{name}.png").write_bytes(base64.b64decode(data))
print(len(images), "PNG ->", a.out)

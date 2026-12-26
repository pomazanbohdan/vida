async function main() {
  const out: [string, string, string][] = [];
  for (const p of figma.root.children) {
    if (p.name.startsWith("00")) continue;
    await figma.setCurrentPageAsync?.(p);
    for (const f of p.findAll(
      (n) => n.type === "FRAME" && /^[A-Z]+-\d+ /.test(n.name),
    )) {
      const bytes = await f.exportAsync({ format: "PNG" });
      let s = "";
      for (let i = 0; i < bytes.length; i += 32768)
        s += String.fromCharCode(...bytes.subarray(i, i + 32768));
      out.push([f.name, p.name, btoa(s)]);
    }
  }
  return out;
}

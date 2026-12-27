/** Семантичне дерево екранів для test-app: auto-layout, змінні кольорів, значки. */
async function main() {
  const api = figma as any;
  const color = (paints: any): string | undefined => {
    if (!Array.isArray(paints)) return undefined;
    const p = paints.find((x) => x.visible !== false && x.type === "SOLID");
    if (!p) return undefined;
    const bound = p.boundVariables?.color;
    if (bound) return `var(--${api.variables.getVariableById(bound.id).name})`;
    const c = p.color;
    return `rgb(${Math.round(c.r * 255)} ${Math.round(c.g * 255)} ${Math.round(c.b * 255)} / ${p.opacity ?? 1})`;
  };
  const icons: Record<string, string> = {};
  const iconNodes: [string, any][] = [];
  const main = (n: any) => (n.type === "INSTANCE" ? n.mainComponent : null);
  const walk = (n: any, origin: any): any => {
    if (n.visible === false) return null;
    const b = n.absoluteBoundingBox;
    const c = main(n);
    const out: any = {
      n: n.name,
      r: [b.x - origin.x, b.y - origin.y, b.width, b.height].map(Math.round),
    };
    if (c?.name.startsWith("Icon/")) {
      const icon = c.name.slice(5).split(" ")[0];
      if (!icons[icon]) {
        icons[icon] = "";
        iconNodes.push([icon, c]);
      }
      const vector = n.findOne((v: any) => v.type === "VECTOR");
      out.i = icon;
      out.c = color(vector?.strokes) ?? color(vector?.fills);
      return out;
    }
    // векторний малюнок, що не є значком бібліотеки, зберігається як значок
    if (n.children?.length && n.children.every((k: any) => k.type === "VECTOR")) {
      const key = `~${n.name}-${Math.round(b.width)}-${color(n.findOne((v: any) => v.type === "VECTOR")?.strokes) ?? ""}`;
      if (!icons[key]) {
        icons[key] = "";
        iconNodes.push([key, n]);
      }
      const vector = n.findOne((v: any) => v.type === "VECTOR");
      out.i = key;
      out.c = color(vector.strokes) ?? color(vector.fills);
      return out;
    }
    if (c)
      out.set =
        c.parent.type === "COMPONENT_SET" ? c.parent.name : c.name;
    out.sh = n.layoutSizingHorizontal;
    out.sv = n.layoutSizingVertical;
    // накладений вузол (рейка спільнот) не бере участі в розкладці батька
    if (n.layoutPositioning === "ABSOLUTE") out.abs = true;
    if (n.opacity < 1) out.o = n.opacity;
    if (n.type === "TEXT") {
      out.t = n.characters;
      out.fs = n.fontSize;
      out.fw = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 }[
        n.fontName.style as "Regular"
      ];
      out.c = color(n.fills);
      if (n.textAlignHorizontal !== "LEFT")
        out.ta = n.textAlignHorizontal.toLowerCase();
      return out;
    }
    if (n.type === "ELLIPSE") out.round = true;
    out.bg = color(n.fills);
    const border = color(n.strokes);
    if (border) out.bd = [border, n.strokeWeight];
    const radius = [
      n.topLeftRadius,
      n.topRightRadius,
      n.bottomRightRadius,
      n.bottomLeftRadius,
    ].map((v) => v ?? 0);
    if (radius.some(Boolean)) out.rad = radius;
    if (n.layoutMode && n.layoutMode !== "NONE") {
      out.d = n.layoutMode === "HORIZONTAL" ? "row" : "column";
      out.g = n.itemSpacing;
      out.p = [n.paddingTop, n.paddingRight, n.paddingBottom, n.paddingLeft];
      out.jc = n.primaryAxisAlignItems;
      out.ai = n.counterAxisAlignItems;
    }
    const kids = (n.children ?? [])
      .map((k: any) => walk(k, origin))
      .filter(Boolean);
    if (kids.length) out.ch = kids;
    return out;
  };
  const screens: any[] = [];
  for (const page of api.root.children) {
    if (!/^\d\d /.test(page.name) || /^00 |Темна/.test(page.name)) continue;
    for (const s of page.findAll(
      (n: any) => n.type === "FRAME" && /^[A-Z]+-\d+ /.test(n.name),
    ))
      screens.push({
        id: s.name.split(" ")[0],
        ...walk(s, s.absoluteBoundingBox),
      });
  }
  for (const [name, node] of iconNodes) {
    const svg = await node.exportAsync({ format: "SVG" });
    icons[name] =
      typeof svg === "string" ? svg : new TextDecoder().decode(svg);
  }
  return { screens, icons };
}

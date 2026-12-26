async function main() {
  const V = (figma as any).variables;
  const names: Record<string, string> = {};
  for (const v of V.getLocalVariables()) names[v.id] = v.name;
  const paint = (p: any): string =>
    p.boundVariables?.color?.id
      ? names[p.boundVariables.color.id]!
      : p.color
        ? "#" +
          [p.color.r, p.color.g, p.color.b]
            .map((c: number) =>
              Math.round(c * 255)
                .toString(16)
                .padStart(2, "0"),
            )
            .join("") +
          (p.opacity < 1 ? `@${p.opacity.toFixed(2)}` : "")
        : p.type;
  const paints = (list: any) =>
    Array.isArray(list)
      ? list
          .filter((p) => p.visible !== false)
          .map(paint)
          .join("+")
      : "mixed";
  const component = (n: any) => {
    const c = n.mainComponent;
    if (!c) return "";
    return c.parent?.type === "COMPONENT_SET"
      ? `${c.parent.name} ${c.name}`
      : c.name;
  };
  // рядок шару: назва чи текст, компонент, геометрія, заливка, обводка, скруглення, шрифт
  const line = (n: any, depth: number): string => {
    const head =
      n.type === "TEXT"
        ? JSON.stringify(n.characters)
        : n.name + (n.type === "INSTANCE" ? ` <${component(n)}>` : "");
    const style = [
      [n.x, n.y, n.width, n.height].map((v: number) => Math.round(v)).join(","),
      paints(n.fills),
      n.strokes?.length ? "s:" + paints(n.strokes) : "",
      typeof n.cornerRadius === "number" && n.cornerRadius
        ? "r:" + n.cornerRadius
        : "",
      n.type === "TEXT"
        ? `${String(n.fontSize)} ${n.fontName?.style ?? ""}`
        : "",
      n.opacity < 1 ? `o:${n.opacity.toFixed(2)}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    return "  ".repeat(depth) + (n.visible ? "" : "~") + head + " | " + style;
  };
  const lines = (n: any, depth: number): string[] =>
    n.type === "VECTOR"
      ? []
      : [
          line(n, depth),
          ...(n.children ?? []).flatMap((k: any) => lines(k, depth + 1)),
        ];
  const isScreen = (n: any) =>
    n.type === "FRAME" && /^[A-Z]+-\d+ /.test(n.name);
  const screens = figma.root.children
    .filter((p) => !p.name.startsWith("00"))
    .flatMap((p) =>
      p
        .findAll(isScreen)
        .map((s: any) => ({
          name: s.name,
          page: p.name,
          w: Math.round(s.width),
          h: Math.round(s.height),
          tree: [
            line(s, 0),
            ...(s.children ?? []).flatMap((k: any) => lines(k, 1)),
          ],
        })),
    );
  const library = figma.root.children
    .filter((p) => p.name.startsWith("00"))
    .flatMap((p) =>
      p
        .findAll((n: any) => n.type === "COMPONENT")
        .map((c: any) => ({
          name:
            c.parent?.type === "COMPONENT_SET"
              ? `${c.parent.name} ${c.name}`
              : c.name,
          tree: lines(c, 0),
        })),
    );
  const variables = V.getLocalVariables().map((v: any) => ({
    name: v.name,
    values: JSON.stringify(v.valuesByMode),
  }));
  return { screens, library, variables };
}

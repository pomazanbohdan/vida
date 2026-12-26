// .fig + переходи прототипу → test-app/src/generated. Запуск: bun run app:generate
import { join } from "node:path";
import { rm } from "node:fs/promises";
import { ROOT, FIG, pencil, prototype } from "./lib.ts";
import type { Node, Screen } from "../test-app/src/types.ts";

const OUT = join(ROOT, "test-app/src/generated");

export async function sourceHash(): Promise<string> {
  const h = new Bun.CryptoHasher("sha1");
  for (const f of [
    FIG,
    join(ROOT, "spec/nav.yaml"),
    join(ROOT, "tools/figma/extract.ts"),
    join(ROOT, "tools/generate.ts"),
  ])
    h.update(await Bun.file(f).bytes());
  return h.digest("hex").slice(0, 16);
}

/** Зона дотику вузла за тим самим правилом, що й у dump-screens.js. */
function zone([x, y, w, h]: number[], sw: number, sh: number): number[] {
  const W = Math.max(w!, 44);
  const H = Math.max(h!, 44);
  const X = Math.max(0, Math.min(x! - (W - w!) / 2, sw - W));
  const Y = Math.max(0, Math.min(y! - (H - h!) / 2, sh - H));
  return [X, Y, Math.min(W, sw - X), Math.min(H, sh - Y)];
}

async function main() {
  const source = await pencil<{
    screens: (Node & { id: string })[];
    icons: Record<string, string>;
  }>("extract.ts");
  const proto = await prototype();
  const byPrefix = new Map<string, Record<string, Screen>>();
  let attached = 0;
  let overlay = 0;
  // зразки перемикачів в обох станах: демо перемикає їх на місці
  const controls: Record<string, Node> = {};
  for (const node of source.screens) {
    const p = proto[node.id];
    if (!p) throw new Error(`${node.id} немає в прототипі`);
    const nameOf = (id: string) => proto[id]?.name ?? id;
    const screen: Screen = {
      ...node,
      name: p.name,
      states: p.states.map((id) => [id, nameOf(id)] as [string, string]),
      hot: [],
    };
    const toggles = (p as typeof p & { tg?: { kind: string; on: boolean; l: string }[] }).tg;
    const all: Node[] = [];
    const visit = (n: Node) => {
      all.push(n);
      if (/^Shad(Switch|Checkbox|Radio)\/(On|Off)$/.test(n.set ?? "")) controls[n.set!] ??= n;
      n.ch?.forEach(visit);
    };
    node.ch?.forEach(visit);
    for (const { r, ...link } of p.links) {
      if (link.to === "back" && r[0] === 0 && r[1] === 0 && r[2] === 390) {
        screen.backdrop = r[3];
        continue;
      }
      // найглибший вузол, зона якого збігається із зоною переходу
      const owner = all.findLast(
        (n) =>
          !n.l &&
          zone(n.r, p.w, p.h).every((v, i) => Math.abs(v - r[i]!) <= 2),
      );
      if (owner) {
        owner.l = link;
        const g = link.t === undefined ? undefined : toggles?.[link.t];
        if (g) Object.assign(owner, { role: g.kind, checked: g.on });
        // назва для читача екрана, коли на вузлі немає тексту
        owner.label =
          g?.l ??
          (link.to === "back" ? "Назад" : (link.a ?? proto[link.to]?.name));
        attached++;
      } else {
        screen.hot.push({ ...link, r });
        overlay++;
      }
    }
    const prefix = node.id.split("-")[0]!;
    byPrefix.set(prefix, { ...byPrefix.get(prefix), [node.id]: screen });
  }
  await rm(OUT, { recursive: true, force: true });
  for (const [prefix, screens] of byPrefix)
    await Bun.write(join(OUT, `screens/s-${prefix}.json`), JSON.stringify(screens));
  const prefixes = [...byPrefix.keys()].sort();
  await Bun.write(
    join(OUT, "index.ts"),
    `// Згенеровано \`bun run app:generate\`. Руками не правити.
import type { Screen } from "../types.ts";

export const meta = ${JSON.stringify({ source: await sourceHash(), screens: source.screens.length })};
export const load: Record<string, () => Promise<unknown>> = {
${prefixes.map((p) => `  ${p}: () => import("./screens/s-${p}.json"),`).join("\n")}
};
export type Screens = Record<string, Screen>;
`,
  );
  const icons = Object.fromEntries(
    Object.entries(source.icons).map(([name, svg]) => [
      name,
      svg
        .slice(svg.indexOf("<svg"))
        // тло фрейму малюнка не частина значка
        .replace(name.startsWith("~") ? /<rect[^>]*fill="#(?:fff|ffffff)"[^>]*\/>/gi : /$^/, "")
        .replace(/(stroke|fill)="#[0-9a-fA-F]{3,8}"/g, '$1="currentColor"')
        .replace(/(width|height)="[\d.]+"/g, (m, a) =>
          svg.indexOf(m) < svg.indexOf(">", svg.indexOf("<svg")) ? `${a}="100%"` : m,
        ),
    ]),
  );
  await Bun.write(join(OUT, "controls.json"), JSON.stringify(controls));
  await Bun.write(join(OUT, "icons.json"), JSON.stringify(icons));
  await Bun.write(
    join(OUT, "palettes.json"),
    await Bun.file(join(ROOT, "design/system/palettes.json")).text(),
  );
  console.log(
    "екранів", source.screens.length,
    "переходів на вузлах", attached,
    "прозорими зонами", overlay,
    "значків", Object.keys(icons).length,
  );
}

if (import.meta.main) await main();

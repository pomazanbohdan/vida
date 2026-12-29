import { join } from "node:path";
import { ROOT, pencil, prototype, screenKey } from "./lib.ts";

/** Еталон: шари з виглядом, бібліотека, змінні, переходи, стани, перемикачі, хеші PNG. */
interface Shot {
  key: string;
  name: string;
  page: string;
  w: number;
  h: number;
  tree: string[];
  links: string[];
  states: string[];
  toggles: string[];
  png: string;
}
const sha = (data: string | Uint8Array) =>
  new Bun.CryptoHasher("sha256").update(data).digest("hex").slice(0, 16);
async function capture(pngDir: string) {
  const dumped = await pencil<{
    screens: Omit<Shot, "key" | "links" | "states" | "toggles" | "png">[];
    library: { name: string; tree: string[] }[];
    variables: object[];
  }>("dump.ts");
  const images = new Map<string, string>();
  for (const [name, page, data] of await pencil<[string, string, string][]>(
    "png.ts",
  )) {
    const key = screenKey(name, page);
    const bytes = Buffer.from(data, "base64");
    await Bun.write(join(ROOT, pngDir, `${key}.png`), bytes);
    images.set(key, sha(bytes));
  }
  const proto = await prototype();
  const screens = dumped.screens
    .map((s) => {
      const key = screenKey(s.name, s.page);
      const p = proto[key] as
        | ((typeof proto)[string] & {
            tg?: {
              l: string;
              g: string;
              r: number[];
              kind: string;
              on: boolean;
              svg: string;
            }[];
          })
        | undefined;
      return {
        key,
        ...s,
        links: (p?.links ?? []).map(
          (l: any) =>
            `${l.k} [${l.r.join(",")}] ${l.a ? `${l.a} = ` : ""}${l.to}${l.v === undefined ? "" : ` v=${JSON.stringify(l.v)}`}${l.t === undefined ? "" : ` t=${l.t}`}`,
        ),
        states: p?.states ?? [],
        toggles: (p?.tg ?? []).map(
          (g) =>
            `${g.kind} ${g.on ? "on" : "off"} [${g.r.map(Math.round).join(",")}] ${g.l} ${sha(g.svg.replace(/t\d+-/g, ""))}`,
        ),
        png: images.get(key) ?? "",
      };
    })
    .sort((a, b) => a.key.localeCompare(b.key));
  const palettes = sha(
    (await Bun.file(join(ROOT, "design/system/palettes.json")).text()).replace(
      /\r/g,
      "",
    ),
  );
  const library = [
    ...dumped.library.map((c) => JSON.stringify(c)).sort(),
    ...dumped.variables.map((v) => JSON.stringify(v)),
    `palettes.json ${palettes}`,
  ];
  return { screens: screens.map((s) => JSON.stringify(s)), library };
}

if (import.meta.main) {
  const [mode, ...extra] = process.argv.slice(2);
  if (mode === "--help" || mode === "-h") {
    console.log(
      "Вивести JSON знімка OpenPencil без зміни еталонів. --snapshot пише PNG у build/verify, --capture у build/baseline. Для оновлення еталонів виконайте bun run baseline.",
    );
    process.exit(0);
  }
  if (extra.length || (mode !== "--snapshot" && mode !== "--capture"))
    process.exit(2);
  const data = await capture(
    mode === "--snapshot" ? "build/verify/png" : "build/baseline/png",
  );
  await Bun.write(Bun.stdout, JSON.stringify(data));
}

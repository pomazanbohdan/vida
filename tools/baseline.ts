import { join } from "node:path";
import { ROOT, pencil, prototype, screenKey } from "./lib.ts";

/** Еталон: шари з виглядом, бібліотека, змінні, переходи, стани, перемикачі, хеші PNG. */
export interface Shot {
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
export interface Baseline {
  screens: Shot[];
  library: string[];
  sources: string[];
}

const sha = (data: string | Uint8Array) =>
  new Bun.CryptoHasher("sha256").update(data).digest("hex").slice(0, 16);
export const paths = {
  screens: join(ROOT, "spec/baseline/screens.jsonl"),
  library: join(ROOT, "spec/baseline/library.jsonl"),
  sources: join(ROOT, "spec/baseline/sources.txt"),
};

export async function shots(): Promise<Shot[]> {
  return (await Bun.file(paths.screens).text())
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l) as Shot);
}

export function strings(items: unknown): items is string[] {
  return Array.isArray(items) && items.every((x) => typeof x === "string");
}

export async function inventory() {
  const data: unknown = await Bun.$`blood run vida.repo.main -- --json`
    .cwd(join(ROOT, "blood"))
    .json();
  if (
    !data ||
    typeof data !== "object" ||
    !("sources" in data) ||
    !strings(data.sources) ||
    !("missing" in data) ||
    !strings(data.missing)
  )
    throw new Error("Некоректний результат vida.repo");
  return { sources: data.sources, missing: data.missing };
}

export async function capture(
  pngDir = "build/baseline/png",
  knownSources?: string[],
): Promise<Baseline> {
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
  const sources = knownSources ?? (await inventory()).sources;
  return { screens, library, sources };
}

if (import.meta.main) {
  const b = await capture();
  await Bun.write(
    paths.screens,
    b.screens.map((s) => JSON.stringify(s)).join("\n") + "\n",
  );
  await Bun.write(paths.library, b.library.join("\n") + "\n");
  await Bun.write(paths.sources, b.sources.join("\n") + "\n");
  console.log(
    "screens",
    b.screens.length,
    "png",
    b.screens.filter((s) => s.png).length,
    "library",
    b.library.length,
    "sources",
    b.sources.length,
  );
}

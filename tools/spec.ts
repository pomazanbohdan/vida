import { join } from "node:path";
import { ROOT, prototype } from "./lib.ts";
import type { Shot } from "./baseline.ts";

export interface Rule {
  id: string;
  text: string;
  screens?: string[];
}
export interface Feature {
  id: string;
  title: string;
  status: string;
  screens?: Record<string, string[]>;
  rules: Rule[];
  cases?: string[];
  decisions?: string[];
  open?: string[];
  file: string;
}

export async function features(): Promise<Feature[]> {
  const out: Feature[] = [];
  for await (const file of new Bun.Glob("spec/features/*.yaml").scan(ROOT))
    out.push({
      ...(Bun.YAML.parse(await Bun.file(join(ROOT, file)).text()) as Omit<
        Feature,
        "file"
      >),
      file: file.replaceAll("\\", "/"),
    });
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

export async function shots(): Promise<Shot[]> {
  return (await Bun.file(join(ROOT, "spec/baseline/screens.jsonl")).text())
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l) as Shot);
}

export const screensOf = (f: Feature) => [
  ...new Set([
    ...Object.values(f.screens ?? {}).flat(),
    ...f.rules.flatMap((r) => r.screens ?? []),
  ]),
];

/** ID, видані хоч раз. Вилучений лишається в реєстрі й не видається вдруге. */
export interface Registry {
  issued: Record<string, number>;
  retired: string[];
}
export const registryPath = join(ROOT, "spec/screens.yaml");
export async function registry(): Promise<Registry> {
  const f = Bun.file(registryPath);
  return (await f.exists())
    ? (Bun.YAML.parse(await f.text()) as Registry)
    : { issued: {}, retired: [] };
}

/** Оновлює реєстр за екранами макета й підставляє максимуми в design/tools/lib.js. */
export async function syncIds(): Promise<Registry> {
  const reg = await registry();
  const present = new Set(Object.keys(await prototype()));
  const before: Record<string, number> = { ...reg.issued };
  for (const id of present) {
    const [prefix = "", n] = id.split("-");
    reg.issued[prefix] = Math.max(reg.issued[prefix] ?? 0, Number(n));
  }
  for (const [prefix, max] of Object.entries(before))
    for (let n = 1; n <= max; n++) {
      const id = `${prefix}-${String(n).padStart(2, "0")}`;
      if (!present.has(id) && !reg.retired.includes(id)) reg.retired.push(id);
    }
  // перший запуск: пропуски в нумерації теж вважаються вилученими
  for (const [prefix, max] of Object.entries(reg.issued))
    for (let n = 1; n <= max; n++) {
      const id = `${prefix}-${String(n).padStart(2, "0")}`;
      if (!present.has(id) && !reg.retired.includes(id)) reg.retired.push(id);
    }
  reg.retired.sort();
  const issued = Object.fromEntries(Object.entries(reg.issued).sort());
  await Bun.write(
    registryPath,
    `# Видані ID екранів. Пише \`bun run spec ids\`; номер не використовується вдруге.\nissued: ${JSON.stringify(issued)}\nretired: ${JSON.stringify(reg.retired)}\n`,
  );
  const lib = join(ROOT, "design/tools/lib.js");
  const source = await Bun.file(lib).text();
  const line = `const ISSUED=${JSON.stringify(issued)} // пише \`bun run spec ids\``;
  await Bun.write(
    lib,
    source.replace(/^const ISSUED=.*$/m, () => line),
  );
  return { issued, retired: reg.retired };
}

if (import.meta.main) {
  const [command, arg = ""] = process.argv.slice(2);
  const all = await features();
  const q = arg.toLowerCase();
  const print = (f: Feature, rules = f.rules) => {
    console.log(`\n${f.id} — ${f.title} [${f.status}] ${f.file}`);
    for (const r of rules)
      console.log(
        `  ${r.id}: ${r.text}${r.screens ? `  ← ${r.screens.join(", ")}` : ""}`,
      );
  };
  if (command === "find" && q) {
    for (const f of all) {
      const hit = f.rules.filter((r) =>
        `${r.id} ${r.text}`.toLowerCase().includes(q),
      );
      if (hit.length || `${f.id} ${f.title}`.toLowerCase().includes(q))
        print(f, hit.length ? hit : f.rules);
    }
    const found = (await shots()).filter(
      (s) =>
        !s.key.startsWith("dark-") &&
        (s.name + s.tree.join(" ")).toLowerCase().includes(q),
    );
    console.log(
      `\nекрани (${found.length}): ${found
        .slice(0, 30)
        .map((s) => s.name)
        .join(" · ")}`,
    );
  } else if (command === "show" && arg) {
    for (const f of all) {
      if (f.id === arg) {
        print(f);
        console.log(
          "  екрани:",
          JSON.stringify(f.screens ?? {}),
          "\n  кейси:",
          f.cases?.join(", ") ?? "—",
          "\n  рішення:",
          f.decisions?.join(", ") ?? "—",
          "\n  відкрите:",
          f.open?.join("; ") ?? "—",
        );
      } else if (f.rules.some((r) => r.id === arg))
        print(
          f,
          f.rules.filter((r) => r.id === arg),
        );
    }
  } else if (command === "screen" && arg) {
    for (const s of (await shots()).filter(
      (s) => s.key === arg.toUpperCase() || s.key === arg,
    ))
      console.log(
        `${s.name} [${s.page}]\n${s.tree.join("\n")}\nпереходи:\n  ${s.links.join("\n  ")}`,
      );
    for (const f of all)
      if (screensOf(f).includes(arg.toUpperCase()))
        print(
          f,
          f.rules.filter(
            (r) => !r.screens || r.screens.includes(arg.toUpperCase()),
          ),
        );
  } else if (command === "ids") {
    const reg = await syncIds();
    console.log(
      "префіксів",
      Object.keys(reg.issued).length,
      "вилучених",
      reg.retired.length,
    );
  } else
    console.log(
      "bun run spec find <слово> | show <функція|ID> | screen <ID> | ids",
    );
}

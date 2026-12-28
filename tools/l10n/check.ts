// Перевірка каталогів MF2 (docs/04-specifications/localization-system.md). Запуск: bun run l10n
import { join } from "node:path";
import { ROOT } from "../lib.ts";

export type Catalog = Record<string, { text: string; source?: string; state?: "machine" | "reviewed"; screens?: string[] }>;

export const hash = (s: string) => new Bun.CryptoHasher("sha1").update(s).digest("hex").slice(0, 6);

/** Підмножина MF2: простий рядок з {$x} або .input + .match з одним селектором. */
export function parse(text: string): { args: string[]; variants: string[] } {
  const args = new Set([...text.matchAll(/\{\$([\w-]+)/g)].map((m) => m[1] ?? ""));
  if (!text.startsWith(".")) {
    if (text.replace(/\{\$[\w-]+\}/g, "").match(/[{}]/)) throw new Error("зайві дужки");
    return { args: [...args].sort(), variants: [] };
  }
  // новий рядок усередині варіанта — частина тексту
  const lines = text.split(/\n(?=\.match |\S+ \{\{)/);
  const input = /^\.input \{\$([\w-]+) :(integer|string)\}$/.exec(lines[0] ?? "");
  if (!input || lines[1] !== `.match $${input[1]}`) throw new Error("очікується .input і .match того самого аргументу");
  const variants = lines.slice(2).map((l) => {
    const m = /^(zero|one|two|few|many|\*) \{\{([\s\S]*)\}\}$/.exec(l);
    // у тілі варіанта дужки бувають лише в {$аргументі}
    if (!m || /[{}]/.test((m[2] ?? "").replace(/\{\$[\w-]+\}/g, ""))) throw new Error(`зламаний варіант «${l}»`);
    return m[1] ?? "";
  });
  if (new Set(variants).size !== variants.length) throw new Error("варіант повторюється");
  if (!variants.includes("*")) throw new Error("немає варіанта *");
  return { args: [...args, input[1] ?? ""].filter((a, i, all) => all.indexOf(a) === i).sort(), variants };
}

const MONTH = /січ(?:ень|ня)|лют(?:ий|ого)|берез(?:ень|ня)|квіт(?:ень|ня)|трав(?:ень|ня)|черв(?:ень|ня|\.)|лип(?:ень|ня)|серп(?:ень|ня)|верес(?:ень|ня)|жовт(?:ень|ня)|листопад|груд(?:ень|ня)|\b(?:January|February|April|June|July|August|September|October|November|December)\b/i;

export interface Fixed {
  /** ключ → числа, що є сталою продукту, а не даними макета */
  numbers: Record<string, string[]>;
  /** основи вигаданих імен і назв макета */
  names: string[];
}

/** Вшиті дати, кількості й імена в мові макета та базовій: їх передають аргументами. */
export function baked(catalogs: Catalog[], { numbers, names }: Fixed): string[] {
  const out = new Set<string>();
  for (const catalog of catalogs)
    for (const [key, m] of Object.entries(catalog)) {
      // без заголовка множини, міток варіантів і аргументів
      const text = m.text.replace(/^\.input.*\n\.match.*\n/, "").replace(/^(?:zero|one|two|few|many|\*) \{\{|\}\}$/gm, "").replace(/\{\$[\w-]+\}/g, " ");
      if (MONTH.test(text)) out.add(`${key}: вшита дата`);
      for (const n of text.match(/\d+/g) ?? []) if (!numbers[key]?.includes(n)) out.add(`${key}: вшите число ${n}`);
      const name = names.find((x) => text.includes(x));
      if (name) out.add(`${key}: вшита назва з макета «${name}»`);
    }
  return [...out];
}

export function check(catalogs: Record<string, Catalog>, base: string): string[] {
  const problems: string[] = [];
  const main = catalogs[base] ?? {};
  for (const [tag, catalog] of Object.entries(catalogs)) {
    for (const key of Object.keys(main)) if (!catalog[key]) problems.push(`${tag}: немає ${key}`);
    for (const [key, m] of Object.entries(catalog)) {
      const from = main[key];
      if (!from) {
        problems.push(`${tag}: зайвий ${key}`);
        continue;
      }
      if (!m.text.trim()) problems.push(`${tag}: порожній ${key}`);
      try {
        const own = parse(m.text);
        if (own.args.join() !== parse(from.text).args.join()) problems.push(`${tag}: інші аргументи ${key}`);
        if (parse(from.text).variants.length && !own.variants.length) problems.push(`${tag}: немає множини у ${key}`);
        if (own.variants.length) {
          // «*» покриває останню категорію мови
          for (const c of new Intl.PluralRules(tag).resolvedOptions().pluralCategories)
            if (c !== "other" && !own.variants.includes(c)) problems.push(`${tag}: немає форми ${c} у ${key}`);
        }
      } catch (e) {
        problems.push(`${tag}: ${key}: ${(e as Error).message}`);
      }
      if (tag !== base && m.source !== hash(from.text)) problems.push(`${tag}: застарілий ${key}`);
    }
  }
  return problems;
}

export async function catalogs(): Promise<{ base: string; source: string; all: Record<string, Catalog> }> {
  const yaml = async <T>(f: string) => Bun.YAML.parse(await Bun.file(join(ROOT, "spec/l10n", f)).text()) as T;
  const locales = await yaml<{ base: string; source: string; stage: string[] }>("locales.yaml");
  const all: Record<string, Catalog> = {};
  for (const tag of locales.stage) all[tag] = await yaml<Catalog>(`${tag}.yaml`);
  return { base: locales.base, source: locales.source, all };
}

if (import.meta.main) {
  const { base, source, all } = await catalogs();
  const fixed = Bun.YAML.parse(await Bun.file(join(ROOT, "spec/l10n/fixed.yaml")).text()) as Fixed;
  const problems = [...check(all, base), ...baked([all[source] ?? {}, all[base] ?? {}], fixed)];
  console.log(problems.join("\n") || `OK: мов ${Object.keys(all).length}, ключів ${Object.keys(all[base] ?? {}).length}`);
  process.exit(problems.length ? 1 : 0);
}

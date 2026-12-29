import { join } from "node:path";
import { ROOT } from "../lib.ts";
import type { Node, Screen } from "../../test-app/src/types.ts";
import { screens } from "./ir.ts";
import { measure } from "./progress.ts";

export function packets(all: Screen[]) {
  const groups = Object.groupBy(all, (s) => s.id.split("-")[0]);
  const parts: Screen[][] = [[], [], []];
  for (const group of Object.values(groups).sort(
    (a, b) => b!.length - a!.length,
  )) {
    parts.sort((a, b) => a.length - b.length)[0].push(...group!);
  }
  return parts.filter((p) => p.length);
}
function describe(s: Screen) {
  const words: string[] = [];
  const counts: Record<string, number> = {};
  function visit(n: Node) {
    if (n.t && n.t !== "Онлайн") words.push(n.t);
    if (n.l) counts[n.l.k] = (counts[n.l.k] ?? 0) + 1;
    n.ch?.forEach(visit);
  }
  visit(s);
  return [
    s.name,
    Object.entries(counts)
      .map(([k, n]) => k + n)
      .join(" "),
    words.slice(1).join("·").slice(0, 85),
  ]
    .join(" | ")
    .replaceAll(/[\r\n]/g, " ");
}
export function validate(ids: string[], data: unknown) {
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw Error("Очікується об’єкт");
  const choices = new Map(ids.map((id) => [id, new Set<string>()]));
  for (const [type, items] of Object.entries(data)) {
    if (
      !["list", "form", "detail", "search", "other", "review"].includes(type) ||
      !Array.isArray(items)
    )
      throw Error("Невідомий тип або формат " + type);
    for (const id of items) {
      if (typeof id !== "string") throw Error("Некоректний ID");
      const types = choices.get(id);
      if (!types) throw Error("Чужий ID " + id);
      if (types.has(type)) throw Error("Повтор " + id + " " + type);
      types.add(type);
    }
  }
  return ids.map((id) => {
    const types = choices.get(id)!;
    if (!types.size) throw Error("Пропуск " + id);
    if (types.size > 1 && (types.has("other") || types.has("review")))
      throw Error("Суперечність " + id);
    return { id, types: [...types].sort() };
  });
}

if (import.meta.main) {
  const mode = process.argv[2];
  if (mode !== "prepare" && mode !== "check")
    throw Error("bun run ui:classify prepare|check");
  const all = await screens();
  const spec = Bun.YAML.parse(
    await Bun.file(join(ROOT, "spec/ui/states.yaml")).text(),
  ) as Parameters<typeof measure>[1];
  const pending = new Set(measure(all, spec, []).unclassified.map((r) => r.id));
  const parts = packets(all.filter((s) => pending.has(s.id)));
  if (!parts.length) {
    console.log("Немає екранів для класифікації");
    process.exit(0);
  }
  const result = [];
  for (const [i, part] of parts.entries()) {
    const source = part.map(describe).join("\n");
    const path = join(
      ROOT,
      "build/ui/muse-" + (i + 1) + "-" + Bun.hash(source).toString(16),
    );
    if (mode === "prepare") {
      await Bun.write(path + ".txt", source);
      console.log(path, part.length);
    } else {
      if ((await Bun.file(path + ".txt").text()) !== source)
        throw Error("Застарілий пакет " + path);
      result.push(
        ...validate(
          part.map((s) => s.id),
          await Bun.file(path + ".json").json(),
        ),
      );
    }
  }
  if (mode === "check") {
    await Bun.write(
      join(ROOT, "build/ui/proposals.json"),
      JSON.stringify(result, null, 2),
    );
    console.log(
      "Пропозицій",
      result.length,
      "потребують уточнення",
      result.filter((r) => r.types.includes("review")).length,
    );
  }
}

import { join } from "node:path";
import { access } from "./access.ts";
import { ROOT, prototype } from "./lib.ts";
import { capture, paths } from "./baseline.ts";
import { navPath, type Nav } from "./build.ts";
import { sourceHash } from "./generate.ts";
import { fateOf, files, manifest } from "./repo.ts";
import { features, registry, screensOf, shots } from "./spec.ts";
import { existsSync } from "node:fs";
import { units } from "./units.ts";

const problems: string[] = [];
const fail = (area: string, text: string) => problems.push(`${area}: ${text}`);

await Promise.all(
  (
    [
      ["типи", Bun.$`bun check tools`],
      ["лінт", Bun.$`bun lint --type-aware tools`],
    ] as const
  ).map(async ([area, run]) => {
    const r = await run.cwd(ROOT).nothrow().quiet();
    if (r.exitCode)
      fail(area, (r.stdout.toString() + r.stderr.toString()).slice(0, 800));
  }),
);

const rules = await manifest();
for (const f of await files())
  if (!fateOf(rules, f)) fail("маніфест", `немає долі: ${f}`);

// прототип перезбирається, щоб переходи не були застарілими
const build = await Bun.$`bun tools/design.ts check`
  .cwd(ROOT)
  .nothrow()
  .quiet();
if (
  build.exitCode ||
  !/unreachable \[\]\s+dead ends \[\]/.test(build.stdout.toString())
)
  fail(
    "прототип",
    (build.stdout.toString() + build.stderr.toString()).slice(-800),
  );

const present = new Set(Object.keys(await prototype()));
const reg = await registry();
for (const id of present) {
  const [prefix = "", n] = id.split("-");
  if (Number(n) > (reg.issued[prefix] ?? 0))
    fail("ID", `${id} не в реєстрі: bun run spec ids`);
  if (reg.retired.includes(id))
    fail("ID", `${id} був вилучений і виданий знову`);
}

const behaviour = Bun.YAML.parse(
  await Bun.file(join(ROOT, "spec/behaviour.yaml")).text(),
) as { source_sha?: Record<string, string> };
for (const [file, sha] of Object.entries(behaviour.source_sha ?? {})) {
  const now = new Bun.CryptoHasher("sha1")
    .update((await Bun.file(join(ROOT, file)).text()).replace(/\r/g, ""))
    .digest("hex")
    .slice(0, 10);
  if (now !== sha)
    fail("поведінка", `${file} змінено (${now}); звірити spec/behaviour.yaml`);
}

// кожна заглушка переходу має клас
const stubs = new Set(
  Object.values(
    Bun.YAML.parse(
      await Bun.file(join(ROOT, "spec/stubs.yaml")).text(),
    ) as Record<string, string[]>,
  ).flat(),
);
const nav = Bun.YAML.parse(await Bun.file(navPath).text()) as Nav;
for (const [id, map] of Object.entries(nav.routes))
  for (const to of Object.values(map))
    if (to.startsWith("toast:") && !stubs.has(to.slice(6)))
      fail("заглушки", `${id}: ${to} без класу в spec/stubs.yaml`);

// згенероване демо не відстає від макета й переходів
const { meta } = await import("../test-app/src/generated/index.ts");
if (meta.source !== (await sourceHash()))
  fail("демо", "test-app/src/generated застарів: bun run app:generate");

for (const text of await access()) fail("доступ", text);

const all = await features();
const ruleIds = new Map<string, string>();
const cases = new Set<string>();
for await (const f of new Bun.Glob("materials/specs/*/*.md").scan(ROOT))
  for (const m of (await Bun.file(join(ROOT, f)).text()).matchAll(
    /\b[A-Z]+-F\d+\b/g,
  ))
    cases.add(m[0]);
for (const f of all) {
  for (const r of f.rules) {
    if (ruleIds.has(r.id))
      fail("правила", `${r.id} повторюється: ${ruleIds.get(r.id)} і ${f.file}`);
    ruleIds.set(r.id, f.file);
  }
  for (const s of screensOf(f))
    if (!present.has(s)) fail("правила", `${f.id}: немає екрана ${s}`);
  for (const c of f.cases ?? [])
    if (!cases.has(c)) fail("правила", `${f.id}: немає кейса ${c}`);
}

const covered = new Set<string>();
/** Реєстр: кожна одиниця кожного джерела має долю, а посилання долі існують. */
interface Ledger {
  sources: { file: string; section?: string }[];
  entries: Record<string, string>;
}
for await (const path of new Bun.Glob("spec/ledger/*.yaml").scan(ROOT)) {
  const ledger = Bun.YAML.parse(
    await Bun.file(join(ROOT, path)).text(),
  ) as Ledger;
  const seen = new Set<string>();
  for (const { file } of ledger.sources) covered.add(file);
  for (const { file, section } of ledger.sources)
    for (const { u, text } of await units(file, section)) {
      seen.add(u);
      if (!ledger.entries[u])
        fail("реєстр", `${path}: без долі ${u} ${file}: ${text.slice(0, 90)}`);
    }
  for (const [u, to] of Object.entries(ledger.entries)) {
    if (!seen.has(u))
      fail("реєстр", `${path}: запис ${u} не відповідає жодній одиниці`);
    for (const target of to.split(/;\s*/)) {
      const [kind, value = ""] = target.split(/:\s*(.*)/);
      if (kind === "rule" && !ruleIds.has(value))
        fail("реєстр", `${u}: немає правила ${value}`);
      else if (kind === "screen" && !present.has(value))
        fail("реєстр", `${u}: немає екрана ${value}`);
      else if (kind === "case" && !cases.has(value))
        fail("реєстр", `${u}: немає кейса ${value}`);
      else if (kind === "norm" && !(await Bun.file(join(ROOT, value)).exists()))
        fail("реєстр", `${u}: немає файла ${value}`);
      else if (
        !["rule", "screen", "case", "norm", "oq", "drop"].includes(kind ?? "")
      )
        fail("реєстр", `${u}: невідома доля ${target}`);
    }
  }
}

// джерело, яке зникло, мусить бути перенесене реєстром
for (const file of (await Bun.file(paths.sources).text()).split("\n"))
  if (file && !existsSync(join(ROOT, file)) && !covered.has(file))
    fail("джерела", `зник ${file} без реєстру`);

// --fast пропускає порівняння з еталоном; крок без нього не закривається
if (!process.argv.includes("--fast")) {
  const now = await capture("build/verify/png");
  const saved = new Map((await shots()).map((s) => [s.key, s]));
  for (const screen of now.screens) {
    const old = saved.get(screen.key);
    if (!old) fail("еталон", `новий екран ${screen.key}`);
    else {
      const changed = (Object.keys(screen) as (keyof typeof screen)[]).filter(
        (k) => JSON.stringify(screen[k]) !== JSON.stringify(old[k]),
      );
      if (changed.length)
        fail("еталон", `${screen.key}: змінились ${changed.join(", ")}`);
    }
    saved.delete(screen.key);
  }
  for (const key of saved.keys()) fail("еталон", `зник екран ${key}`);
  const library = (await Bun.file(paths.library).text()).trim().split("\n");
  for (const item of library)
    if (!now.library.includes(item))
      fail("бібліотека", `змінено чи зникло: ${item.slice(0, 100)}`);
  for (const item of now.library)
    if (!library.includes(item))
      fail("бібліотека", `нове чи змінене: ${item.slice(0, 100)}`);
}

console.log(
  problems.length
    ? problems.join("\n")
    : `OK: функцій ${all.length}, правил ${ruleIds.size}, екранів ${present.size}`,
);
process.exit(problems.length ? 1 : 0);

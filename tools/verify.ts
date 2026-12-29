import { join } from "node:path";
import { ROOT, prototype } from "./lib.ts";
import { capture, inventory, paths } from "./baseline.ts";
import { navPath, type Nav } from "./build.ts";
import { sourceHash } from "./generate.ts";
import { features, registry, screensOf, shots } from "./spec.ts";

const problems: string[] = [];
const fail = (area: string, text: string) => problems.push(`${area}: ${text}`);

const checks = Promise.all(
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
const [repo] = await Promise.all([inventory(), checks]);

for (const f of repo.missing) fail("маніфест", `немає долі: ${f}`);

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

async function audit(area: string, command: ReturnType<typeof Bun.$>) {
  const result = await command.cwd(join(ROOT, "blood")).nothrow().quiet();
  if (result.exitCode > 1 || !result.stdout.length) {
    fail(area, result.stderr.toString() || result.stdout.toString() || "немає відповіді Blood");
    return;
  }
  const issues: unknown = JSON.parse(result.stdout.toString());
  if (!Array.isArray(issues) || !issues.every((s) => typeof s === "string") ||
      result.exitCode !== (issues.length ? 1 : 0))
    fail(area, "Некоректний результат Blood");
  else for (const issue of issues) fail(area, issue);
}

await audit("доступ", Bun.$`blood run vida.access.main -- --json`);
await audit("переклади", Bun.$`blood run vida.l10n.main -- --json`);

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

const targets = Buffer.from(JSON.stringify({
  rules: [...ruleIds.keys()],
  screens: [...present],
  cases: [...cases],
}));
await audit("реєстр", Bun.$`blood run vida.units.main -- --check < ${targets}`);

// --fast пропускає порівняння з еталоном; крок без нього не закривається
if (!process.argv.includes("--fast")) {
  const now = await capture("build/verify/png", repo.sources);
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

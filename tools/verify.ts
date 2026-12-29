import { join } from "node:path";
import { ROOT } from "./lib.ts";
import { capture, paths, shots, strings } from "./baseline.ts";
import { navPath, type Nav } from "./build.ts";
import { sourceHash } from "./generate.ts";
const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  console.log(
    "bun run verify [--fast] [-q]\nПерезбирає прототип, перевіряє код, специфікації, демо й еталон.\n--fast  Пропустити порівняння з еталоном.\n-q, --quiet  Приховати успіх.\nbun run audit  Лише специфікації за готовим прототипом.",
  );
  process.exit(0);
}
if (args.some((a) => !["--fast", "-q", "--quiet"].includes(a))) {
  console.error("Невідома опція. Див. bun run verify --help");
  process.exit(2);
}
const quiet = args.includes("-q") || args.includes("--quiet");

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

async function audit() {
  const result = await Bun.$`blood run vida.verify.main -- --json`
    .cwd(join(ROOT, "blood"))
    .nothrow()
    .quiet();
  if (result.exitCode > 1 || !result.stdout.length)
    throw new Error(
      result.stderr.toString() ||
        result.stdout.toString() ||
        "Немає відповіді Blood",
    );
  const repo: unknown = JSON.parse(result.stdout.toString());
  const count = (n: unknown): n is number =>
    typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
  if (
    !repo ||
    typeof repo !== "object" ||
    !("issues" in repo) ||
    !strings(repo.issues) ||
    !("sources" in repo) ||
    !strings(repo.sources) ||
    !("features" in repo) ||
    !count(repo.features) ||
    !("rules" in repo) ||
    !count(repo.rules) ||
    !("screens" in repo) ||
    !count(repo.screens) ||
    (!repo.issues.length && (!repo.features || !repo.rules || !repo.screens)) ||
    result.exitCode !== (repo.issues.length ? 1 : 0)
  )
    throw new Error("Некоректний результат vida.verify");
  for (const issue of repo.issues) problems.push(issue);
  if (result.stderr.length && result.exitCode)
    fail("аудит", result.stderr.toString().trim().slice(0, 800));
  return {
    sources: repo.sources,
    features: repo.features,
    rules: repo.rules,
    screens: repo.screens,
  };
}
await checks;
const repo = await audit().catch((error: unknown) => {
  fail("аудит", String(error).slice(0, 800));
  return { sources: [], features: 0, rules: 0, screens: 0 };
});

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

if (!quiet || problems.length)
  console.log(
    problems.length
      ? problems.join("\n")
      : `OK: функцій ${repo.features}, правил ${repo.rules}, екранів ${repo.screens}`,
  );
process.exit(problems.length ? 1 : 0);

// Гейти коміту й пушу: docs/00-governance/precommit-gates.md.
// bun tools/gate.ts pre-commit | commit-msg ФАЙЛ | pre-push | ci [BASE] | baseline
import { existsSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, rm, rmdir, symlink, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

const ROOT = join(import.meta.dir, "..");
const BASELINE = "spec/lint-baseline.json";
const ZERO = /^0+$/;

class Failed extends Error {}
const fail = (gate: string, text: string): never => {
  throw new Failed(`✗ ${gate}: ${text.trim().slice(-3000)}`);
};

type Env = Record<string, string | undefined>;

async function sh(cmd: string[], cwd = ROOT, env: Env = process.env) {
  const p = Bun.spawn(cmd, { cwd, env, stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([
    new Response(p.stdout).text(),
    new Response(p.stderr).text(),
    p.exited,
  ]);
  return { out, err, code };
}

async function git(...args: string[]) {
  const r = await sh(["git", "-c", "core.quotepath=false", ...args]);
  if (r.code) fail("git", r.err);
  return r.out;
}

// ── C0: те, чого в коміті не повинно бути ────────────────────────────────

const FORBIDDEN = /^(\.claude\/|\.tmp-openpencil\/|build\/|test-app\/dist\/)|(^|\/)\.env(\.|$)|\.(pem|key|p12|keystore)$/;
const SECRET =
  /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_\w{40,}|\bsk-[A-Za-z0-9_-]{32,}|\bAKIA[0-9A-Z]{16}\b|\bAIza[0-9A-Za-z_-]{35}\b/;

/** `diff` — вивід `git diff -U0` або `git log -p -U0`; `paths` — нові й змінені шляхи. */
function forbid(diff: string, paths: string[]) {
  const bad = paths.filter((p) => FORBIDDEN.test(p));
  if (bad.length) fail("C0 заборонені шляхи", bad.join("\n"));
  const secret = diff.split("\n").find((l) => l.startsWith("+") && SECRET.test(l));
  if (secret) fail("C0 секрет", `${secret.slice(0, 12)}… у доданому рядку`);
}

// ── знімок: перевіряється те, що піде в коміт, а не робоча копія ─────────

interface Snapshot {
  dir: string;
  env: Env;
}

async function withSnapshot(oid: string | null, run: (s: Snapshot) => Promise<void>) {
  const tmp = await mkdtemp(join(tmpdir(), "vida-gate-"));
  const dir = join(tmp, "tree");
  const index = join(tmp, "index");
  const links = [join(dir, "node_modules"), join(dir, "build/cache")] as const;
  try {
    await mkdir(dir);
    const gitDir = resolve(ROOT, (await git("rev-parse", "--git-dir")).trim());
    const env: Env = { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: dir, GIT_INDEX_FILE: index };
    if (oid) {
      const r = await sh(["git", "read-tree", oid], ROOT, env);
      if (r.code) fail("знімок", r.err);
    } else {
      // GIT_INDEX_FILE уже вказує на тимчасовий індекс при частковому коміті
      await copyFile(resolve(ROOT, (await git("rev-parse", "--git-path", "index")).trim()), index);
    }
    const out = await sh(["git", "-c", "core.autocrlf=false", "checkout-index", "-a", "-f", `--prefix=${dir.replaceAll("\\", "/")}/`], ROOT, env);
    if (out.code) fail("знімок", out.err);
    await mkdir(join(ROOT, "build/cache"), { recursive: true });
    await mkdir(join(dir, "build"), { recursive: true });
    await symlink(join(ROOT, "node_modules"), links[0], "junction");
    await symlink(join(ROOT, "build/cache"), links[1], "junction");
    await run({ dir, env });
  } finally {
    // спершу самі посилання, щоб рекурсивне видалення не пішло в node_modules
    for (const link of links) await unlink(link).catch(() => rmdir(link).catch(() => {}));
    if (links.every((l) => !existsSync(l))) await rm(tmp, { recursive: true, force: true });
  }
}

async function gitIn(s: Snapshot, ...args: string[]) {
  const r = await sh(["git", ...args], s.dir, s.env);
  if (r.code) fail("git", r.err);
  return r.out;
}

async function step(gate: string, s: Snapshot, cmd: string[]) {
  const r = await sh(cmd, s.dir, s.env);
  if (r.code) fail(gate, r.out + r.err);
  return r.out;
}

// ── C2: храповик lint ────────────────────────────────────────────────────

interface LintFile {
  filePath: string;
  source?: string;
  messages: { ruleId: string | null; line: number; severity: number; message: string }[];
}

/** Діагностика = файл + правило + текст рядка: зсув рядків не робить її новою. */
async function lint(dir: string, env: Env) {
  const r = await sh(
    ["bun", "lint", "--type-aware", "--all", "-f", "json",
      "--rule", "bun:test/expect-expect: error",
      "--rule", "bun:test/valid-expect: error",
      "--rule", "bun:test/no-disabled-tests: error",
      "--rule", "bun:test/no-focused-tests: error",
      "tools", "test-app/src"],
    dir,
    env,
  );
  if (!r.out.startsWith("[")) fail("C2 lint", r.out + r.err);
  const counts: Record<string, number> = {};
  const errors: string[] = [];
  for (const file of JSON.parse(r.out) as LintFile[]) {
    const path = relative(dir, file.filePath).replaceAll("\\", "/");
    const lines = file.source?.split("\n") ?? [];
    for (const m of file.messages) {
      const key = `${path} | ${m.ruleId} | ${lines[m.line - 1]?.trim() ?? ""}`;
      counts[key] = (counts[key] ?? 0) + 1;
      if (m.severity === 2) errors.push(`${path}:${m.line} ${m.ruleId}: ${m.message}`);
    }
  }
  return { counts, errors };
}

/** Файл із ревізії; null, якщо ревізії чи файла там немає. */
async function at(rev: string | undefined, file: string) {
  if (!rev) return null;
  const r = await sh(["git", "show", `${rev}:${file}`]);
  return r.code ? null : r.out;
}

/** `base` — попередня ревізія: дописати зауваження в базову лінію тим самим комітом не вийде. */
async function ratchet(s: Snapshot, base?: string) {
  const { counts, errors } = await lint(s.dir, s.env);
  if (errors.length) fail("C2/C3 lint", errors.join("\n"));
  const before = process.env.VIDA_BASELINE_OK ? null : await at(base, BASELINE);
  const allowed = JSON.parse(before ?? (await Bun.file(join(s.dir, BASELINE)).text())) as Record<
    string,
    number
  >;
  const grown = Object.keys(counts).filter((k) => (counts[k] ?? 0) > (allowed[k] ?? 0));
  if (grown.length)
    fail("C2 нові зауваження lint", `${grown.join("\n")}\nЯкщо це погоджено: VIDA_BASELINE_OK=1`);
}

// ── C3: тести, що нічого не доводять ─────────────────────────────────────
// Фокус, пропуски, тест без expect чи без матчера ловлять правила bun:test у C2.

const TESTS = /^(tools|test-app)\/.*\.test\.tsx?$/;
/** Коментарі й рядки не є кодом. */
const code = (source: string) =>
  source.replace(
    /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g,
    '""',
  );
const testCount = (source: string) => code(source).match(/(?<![.\w])(?:test|it)(?:\.each)?\(/g)?.length ?? 0;

async function bloodTests(s: Snapshot, base?: string) {
  const result = await sh(["git", "grep", "-E", '^[[:space:]]*(test[[:space:]]+"|@skip)', ...(base ? [base] : []), "--", "blood/*.blood"], s.dir, s.env);
  if (result.code === 1) return 0;
  if (result.code) fail("C3 Blood", result.err);
  const declarations = result.out.trimEnd().split("\n");
  const skipped = declarations.find(line => /:\s*@skip/.test(line));
  if (!base && skipped) fail("C3 тести", skipped);
  return declarations.filter(line => /:\s*test\s+"/.test(line)).length;
}

async function testRules(s: Snapshot, base?: string) {
  let now = await bloodTests(s);
  for (const path of (await gitIn(s, "ls-files", "-z")).split("\0").filter((p) => TESTS.test(p))) {
    const text = code(await Bun.file(join(s.dir, path)).text());
    const hit = /\b(?:test|it|describe)\.(?:skip|todo)\b|\b(?:Bun\.sleep|setTimeout)\s*\(/.exec(text);
    if (hit) fail("C3 тести", `${path}: ${hit[0]}`);
    now += testCount(await Bun.file(join(s.dir, path)).text());
  }
  if (!base || process.env.VIDA_TESTS_OK) return;
  const tree = await sh(["git", "ls-tree", "-r", "-z", "--name-only", base]);
  if (tree.code) return;
  let before = await bloodTests(s, base);
  for (const path of tree.out.split("\0").filter((p) => TESTS.test(p)))
    before += testCount((await at(base, path)) ?? "");
  if (now < before)
    fail("C3 тести", `тестів стало менше: ${before} → ${now}\nЯкщо це погоджено: VIDA_TESTS_OK=1`);
}

// ── C5: переходи не зникають мовчки ──────────────────────────────────────

/** Ребра «екран>ціль» із зібраного прототипу, з кратністю. */
function edges(source: string) {
  const screens = JSON.parse(source) as Record<
    string,
    { links: { to: string }[] }
  >;
  const all = new Map<string, number>();
  for (const [id, screen] of Object.entries(screens))
    for (const { to } of screen.links) all.set(`${id}>${to}`, (all.get(`${id}>${to}`) ?? 0) + 1);
  return all;
}

async function removedEdges(s: Snapshot) {
  const file = "design/prototypes/screens.json";
  let before = await sh(["git", "show", `HEAD:${file}`]);
  if (before.code) {
    // Compare the migration commit with its HTML predecessor too.
    const legacy = await sh(["git", "show", "HEAD:design/prototypes/index.html"]);
    if (legacy.code) return;
    const from = legacy.out.indexOf("const SCREENS=") + "const SCREENS=".length;
    before = { ...legacy, out: legacy.out.slice(from, legacy.out.indexOf("};\n", from) + 1) };
  }
  const now = edges(await Bun.file(join(s.dir, file)).text());
  const gone = [...edges(before.out)].filter(([k, n]) => (now.get(k) ?? 0) < n).map(([k]) => k);
  if (gone.length && !process.env.VIDA_REMOVED_OK)
    fail("C5 зникли переходи", `${gone.join("\n")}\nЯкщо це навмисно: VIDA_REMOVED_OK=1 git commit …`);
}

// ── гейти ────────────────────────────────────────────────────────────────

async function preCommit() {
  const staged = (await git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"))
    .split("\0")
    .filter(Boolean);
  forbid(await git("diff", "--cached", "-U0", "--no-color"), staged);
  await git("diff", "--cached", "--check");
  await withSnapshot(null, async (s) => {
    // усе разом коштує секунди, тож вибору за шляхами тут немає: нічого не пропустити
    // Обидві гілки мають завершитися до прибирання тимчасового знімка.
    const checks = await Promise.allSettled([
      step("C4 Blood", { ...s, dir: join(s.dir, "blood") }, ["blood", "test", "--frozen"]),
      (async () => {
        await step("C1 типи", s, ["bun", "check"]);
        await ratchet(s, "HEAD");
        await testRules(s, "HEAD");
        await step("C4 тести", s, ["bun", "test"]);
      })(),
    ]);
    for (const result of checks)
      if (result.status === "rejected") throw result.reason;
    await step("C5 застаріле згенероване", s, ["bun", "run", "ui:generate", "--check"]);
    await step("C5/C6 verify --fast", s, ["bun", "run", "verify", "--fast"]);
    const ir = await step("C7 опис UI й переклади", s, ["bun", "run", "ui:ir"]);
    const summary = ir.split("\n").find(line => line.startsWith("Стани демо ·"));
    if (summary) console.log(summary.trim());
    const drift = await step("C5 згенероване", s, ["git", "status", "--porcelain", "--untracked-files=all"]);
    // лише відмінність знімка від його індексу; відмінність індексу від HEAD — це сам коміт
    const changed = drift.split("\n").filter((l) => l && l[1] !== " " && !/node_modules|build\//.test(l));
    if (changed.length)
      fail("C5 застаріле згенероване", `перебудуйте й додайте в коміт:\n${changed.join("\n")}`);
    await removedEdges(s);
  });
}

async function commitMsg(file: string) {
  const trailers = await git("interpret-trailers", "--parse", file);
  if (!/^Signed-off-by: .+ <.+>$/m.test(trailers))
    fail("commit-msg", "немає Signed-off-by: комітьте з git commit -s");
}

async function prePush(remoteName = "origin") {
  const lines = (await Bun.stdin.text()).split("\n").filter(Boolean);
  for (const line of lines) {
    const [, oid = "", , remote = ""] = line.split(" ");
    if (ZERO.test(oid)) continue; // видалення гілки
    const known = !ZERO.test(remote) && (await sh(["git", "cat-file", "-e", `${remote}^{commit}`])).code === 0;
    const range = known ? [oid, "--not", remote, `--remotes=${remoteName}`] : [oid, "--not", `--remotes=${remoteName}`];
    // кожен новий коміт щодо кожного з батьків (-m): секрет міг прийти злиттям чи зникнути пізніше
    const log = await git("log", "-m", "-p", "-U0", "--no-color", "--format=commit %H", ...range);
    const names = async (...args: string[]) => (await git(...args)).split("\0").map((p) => p.trim()).filter(Boolean);
    forbid(log, await names("log", "-m", "--no-renames", "--name-only", "-z", "--format=", "--diff-filter=AM", ...range));
    await withSnapshot(oid, async (s) => {
      await ratchet(s, known ? remote : undefined);
      await testRules(s, known ? remote : undefined);
      await step("P1 verify", s, ["bun", "run", "verify"]);
      await step("P1 тести", s, ["bun", "test"]);
      await step("P1 Blood", { ...s, dir: join(s.dir, "blood") }, ["blood", "test", "--frozen"]);
    });
  }
}

/** CI: без макета. `base` — попередня вершина гілки, для перевірки повідомлень. */
async function ci(base?: string) {
  if (base && !ZERO.test(base) && (await sh(["git", "cat-file", "-e", base])).code === 0) {
    const bad = (await git("log", "--no-merges", "--format=%h %s%x09%(trailers:key=Signed-off-by,separator=%x2C)%x00", `${base}..HEAD`))
      .split("\0")
      .map((l) => l.trim())
      .filter((l) => l && !l.includes("\t"));
    if (bad.length) fail("CI Signed-off-by", bad.join("\n"));
  }
  const here: Snapshot = { dir: ROOT, env: process.env };
  await step("типи", here, ["bun", "check"]);
  const known = base && !ZERO.test(base) ? base : undefined;
  await ratchet(here, known);
  await testRules(here, known);
  await step("тести", here, ["bun", "test"]);
  await step("тести Blood", { ...here, dir: join(ROOT, "blood") }, ["blood", "test", "--frozen"]);
  await step("Blood WASM", here, ["bun", "run", "web:build"]);
}

async function writeBaseline() {
  const { counts } = await lint(ROOT, process.env);
  const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
  await Bun.write(join(ROOT, BASELINE), `${JSON.stringify(sorted, null, 1)}\n`);
}

const [command, arg] = process.argv.slice(2);
const commands: Record<string, () => Promise<void>> = {
  "pre-commit": preCommit,
  "commit-msg": () => commitMsg(arg!),
  "pre-push": () => prePush(arg),
  ci: () => ci(arg),
  baseline: writeBaseline,
};
try {
  const run = commands[command ?? ""];
  if (!run) fail("gate", `команди: ${Object.keys(commands).join(", ")}`);
  const started = Date.now();
  await run!();
  if (command !== "commit-msg") console.log(`✓ ${command} ${((Date.now() - started) / 1000).toFixed(1)} с`);
} catch (error) {
  console.error(error instanceof Failed ? error.message : error);
  process.exit(1);
}

// Приймання гейтів: у тимчасовому клоні кожен навмисний дефект мусить зупинити коміт,
// а чистий стан — пройти. bun tools/gate-selftest.ts
import { mkdir, mkdtemp, rm, rmdir, symlink, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { $ } from "bun";

const ROOT = join(import.meta.dir, "..");
const tmp = await mkdtemp(join(tmpdir(), "vida-selftest-"));
const repo = join(tmp, "repo");
const links = [join(repo, "node_modules"), join(repo, "build/cache")] as const;

const read = (f: string) => Bun.file(join(repo, f)).text();
const write = (f: string, t: string) => Bun.write(join(repo, f), t);
const append = async (f: string, t: string) => write(f, `${await read(f)}${t}`);
const replace = async (f: string, from: string | RegExp, to: string) => {
  const before = await read(f);
  const after = before.replace(from, to);
  if (after === before) throw new Error(`${f}: дефект не внесено (${String(from)})`);
  await write(f, after);
};
const add = () => $`git add -A`.cwd(repo).quiet();

interface Case {
  name: string;
  expect: string;
  plant: () => Promise<unknown>;
}

const TEST = "tools/access.test.ts";
const cases: Case[] = [
  { name: "чистий стан", expect: "✓", plant: async () => {} },
  {
    name: "секрет",
    expect: "C0 секрет",
    plant: () => write("tools/probe.ts", `export const k = "ghp_${"a1".repeat(18)}";\n`),
  },
  { name: "заборонений шлях", expect: "C0 заборонені", plant: () => write(".env", "A=1\n") },
  { name: "помилка типу", expect: "C1 типи", plant: () => write("tools/probe.ts", `export const n: number = "x";\n`) },
  { name: "новий any", expect: "C2", plant: () => write("tools/probe.ts", "export const probe: any = 1;\n") },
  { name: "test.only", expect: "no-focused-tests", plant: () => replace(TEST, /^test\(/m, "test.only(") },
  { name: "тест без expect", expect: "expect-expect", plant: () => append(TEST, `\ntest("порожній", () => {});\n`) },
  { name: "expect без матчера", expect: "valid-expect", plant: () => append(TEST, `\ntest("x", () => { expect(1); });\n`) },
  { name: "видалені тести", expect: "C3 тести", plant: () => rm(join(repo, TEST)) },
  { name: "видалені тести Blood", expect: "C3 тести", plant: () => rm(join(repo, "blood/tools/states/src/progress_tests.blood")) },
  { name: "пропущений тест Blood", expect: "C3 тести", plant: () => replace("blood/tools/states/src/progress_tests.blood", /^test /m, '@skip("probe")\ntest ') },
  { name: "коментар із test.skip", expect: "✓", plant: () => append(TEST, "// test.skip( у коментарі\n") },
  {
    name: "any разом із базовою лінією",
    expect: "C2 нові",
    plant: async () => {
      await write("tools/probe.ts", "export const probe: any = 1;\n");
      await $`bun tools/gate.ts baseline`.cwd(repo).quiet();
    },
  },
  {
    name: "вимкнена перевірка доступу",
    expect: "C4 тести",
    plant: () => replace("tools/access.ts", /(export function check\([\s\S]*?\{\r?\n)/, "$1  if (Date.now() > 0) return [];\n"),
  },
  {
    name: "маршрут без кнопки",
    expect: "✗ C5",
    plant: () => replace("spec/nav.yaml", '"Зберегти":"done:Межу', '"Зберегти неіснуючу межу":"done:Межу'),
  },
  {
    name: "прибраний перехід",
    expect: "✗ C5",
    plant: async () => {
      await replace("spec/nav.yaml", /(^ {2}SPC-69: \{)"[^"]+":"[^"]+"(, )?/m, "$1");
      await $`bun tools/design.ts check`.cwd(repo).quiet().nothrow();
      await $`bun run ui:generate`.cwd(repo).quiet().nothrow();
    },
  },
  {
    name: "пошкоджений generated",
    expect: "C5 застаріле",
    plant: () => write("test-app/src/generated/icons.json", "{}"),
  },
  {
    name: "пропущений переклад",
    expect: "C5/C6 verify",
    plant: () => replace("spec/l10n/en.yaml", /^onb\.onb05\.body:.*\r?\n/m, ""),
  },
  {
    name: "вшита в каталог дата макета",
    expect: "C5/C6 verify",
    plant: () => replace("spec/l10n/uk.yaml", /\{\$date\}/, "12 червня"),
  },
  {
    name: "напис закритого розділу без ключа",
    expect: "C7",
    plant: () => replace("spec/l10n/data.yaml", '"Олена Коваль",', ""),
  },
  {
    name: "частковий коміт: у коміті поламано, у робочій копії полагоджено",
    expect: "✗ C5",
    plant: async () => {
      const good = await read("spec/nav.yaml");
      await replace("spec/nav.yaml", '"Зберегти":"done:Межу', '"Зберегти неіснуючу межу":"done:Межу');
      await add();
      await write("spec/nav.yaml", good);
    },
  },
];

let failed = 0;
try {
  await $`git clone -q --no-hardlinks ${ROOT} ${repo}`;
  await mkdir(join(ROOT, "build/cache"), { recursive: true });
  await mkdir(join(repo, "build"), { recursive: true });
  await symlink(join(ROOT, "node_modules"), links[0], "junction");
  await symlink(join(ROOT, "build/cache"), links[1], "junction");
  for (const c of cases) {
    await $`git reset -q --hard && git clean -qfd -e node_modules -e build`.cwd(repo);
    await c.plant();
    if (!c.name.startsWith("частковий")) await $`git add -A -f -- . :!node_modules :!build`.cwd(repo).quiet();
    const r = await $`bun tools/gate.ts pre-commit`.cwd(repo).nothrow().quiet();
    const out = r.stdout.toString() + r.stderr.toString();
    const ok = out.includes(c.expect) && (c.expect === "✓") === (r.exitCode === 0)
      && (r.exitCode !== 0 || out.includes("Стани демо ·"));
    if (!ok) failed++;
    console.log(`${ok ? "ok  " : "FAIL"} ${c.name}${ok ? "" : `\n${out.slice(-700)}`}`);
  }
  for (const [message, pass] of [["fix: x\n", false], ["fix: x\n\nSigned-off-by: A <a@b.c>\n\nще текст\n", false], ["fix: x\n\nSigned-off-by: A <a@b.c>\n", true]] as const) {
    await write("build/msg", message);
    const r = await $`bun tools/gate.ts commit-msg build/msg`.cwd(repo).nothrow().quiet();
    if ((r.exitCode === 0) !== pass) failed++;
    console.log(`${(r.exitCode === 0) === pass ? "ok  " : "FAIL"} commit-msg ${pass ? "з підписом" : "без підпису"}`);
  }
} finally {
  for (const link of links) await unlink(link).catch(() => rmdir(link).catch(() => {}));
  await rm(tmp, { recursive: true, force: true });
}
console.log(failed ? `${failed} не пройшли` : "усі гейти спрацювали");
process.exit(failed ? 1 : 0);

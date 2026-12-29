import { rm, utimes } from "node:fs/promises";
import { join } from "node:path";

export const ROOT = join(import.meta.dir, "..");
export const FIG = join(ROOT, "design/screens/vida.fig");
const CLI = Bun.which("openpencil", {
  PATH: join(ROOT, "node_modules/.bin"),
});

/** Те саме читання того самого макета тим самим інструментом не повторюється.
 *  Ключ: .fig, код і bun.lock (версія openpencil). Вимкнути: VIDA_NOCACHE=1. */
export async function evaluate<T>(code: string, out?: string): Promise<T> {
  if (out || process.env.VIDA_NOCACHE || process.env.OPENPENCIL)
    return run<T>(code, out);
  const h = new Bun.CryptoHasher("sha256");
  h.update(await Bun.file(FIG).bytes());
  h.update(await Bun.file(join(ROOT, "bun.lock")).bytes());
  const cache = Bun.file(join(ROOT, "build/cache", `${h.update(code).digest("hex")}.json`));
  if (await cache.exists()) {
    const now = new Date();
    await utimes(cache.name!, now, now);
    return (await cache.json()) as T;
  }
  const result = await run<T>(code);
  await Bun.write(cache, JSON.stringify(result));
  await prune();
  return result;
}

/** Кеш тримає лише нещодавно вживане в межах CACHE_LIMIT. */
const CACHE_LIMIT = 500e6;
async function prune(): Promise<void> {
  const dir = join(ROOT, "build/cache");
  const entries = await Promise.all(
    [...new Bun.Glob("*.json").scanSync(dir)].map(async (name) => ({
      path: join(dir, name),
      ...(await Bun.file(join(dir, name)).stat()),
    })),
  );
  let total = 0;
  for (const e of entries.toSorted((a, b) => b.mtimeMs - a.mtimeMs))
    if ((total += e.size) > CACHE_LIMIT) await rm(e.path, { force: true });
}

async function run<T>(code: string, out?: string): Promise<T> {
  const cli = process.env.OPENPENCIL || CLI || "openpencil";
  const proc = Bun.spawn(
    [cli, "eval", FIG, "--stdin", "--json", ...(out ? ["-o", out] : [])],
    { stdin: new Blob([code]), stdout: "pipe", stderr: "pipe" },
  );
  const [text, err, exit] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (exit !== 0 || (out && !(await Bun.file(out).exists())))
    throw new Error((text + err).slice(-1500));
  // після JSON CLI може дописати «Written to …» чи попередження
  const start = text.search(/[[{"]/);
  // Не декодувати весь префікс повторно на кожній вкладеній дужці.
  let depth = 0;
  let quoted = false;
  for (let i = start; i >= 0 && i < text.length; i++) {
    const c = text[i];
    if (quoted && c === "\\") { i++; continue; }
    if (c === '"') quoted = !quoted;
    else if (!quoted && (c === "[" || c === "{")) depth++;
    else if (!quoted && (c === "]" || c === "}")) depth--;
    if (!quoted && depth === 0) return JSON.parse(text.slice(start, i + 1)) as T;
  }
  return JSON.parse(text.slice(start)) as T;
}

export const transpile = (source: string) =>
  new Bun.Transpiler({ loader: "ts" }).transformSync(source);

/** Виконує TS-скрипт із `tools/figma`: файл оголошує `main`, результат — JSON. */
export async function pencil<T>(script: string): Promise<T> {
  const source = await Bun.file(join(ROOT, "tools/figma", script)).text();
  return evaluate<T>(`${transpile(source)}\nreturn await main()`);
}

export interface Link {
  r: number[];
  to: string;
  k: string;
  a?: string;
  t?: number;
}
export interface ProtoScreen {
  name: string;
  page: string;
  w: number;
  h: number;
  links: Link[];
  states: string[];
}

/** Екрани зібраного прототипу: переходи й стани вже розгорнуті. */
export async function prototype(): Promise<Record<string, ProtoScreen>> {
  return Bun.file(join(ROOT, "design/prototypes/screens.json")).json() as Promise<Record<string, ProtoScreen>>;
}

export const screenKey = (name: string, page: string) =>
  (page.includes("Темна") ? "dark-" : "") + name.split(" ")[0];

import { join } from "node:path";
import { ROOT } from "../lib.ts";
import { screenStates, type StateCache } from "./states.ts";

const started = performance.now();
type Snapshot = {
  hash: bigint;
  ir: Parameters<typeof screenStates>[0];
  cache: StateCache;
};
const host = globalThis as typeof globalThis & { vidaPreview?: Snapshot };
const folder = join(ROOT, "build/ui");
const source = Bun.file(join(folder, "ir.json"));
if (!(await source.exists()))
  throw new Error("Спочатку виконайте bun run ui:ir");
const bytes = await source.bytes();
const hash = Bun.hash(
  bytes,
  Bun.hash(await Bun.file(join(import.meta.dir, "states.ts")).bytes()),
);
if (host.vidaPreview?.hash !== hash) {
  host.vidaPreview = {
    hash,
    ir: JSON.parse(new TextDecoder().decode(bytes)) as Snapshot["ir"],
    cache: new Map(),
  };
}
const { ir, cache } = host.vidaPreview;
const changed: string[] = [];
const result = screenStates(ir, cache, changed);
const preview = join(folder, "states.preview.json");
const baseline = Bun.file(join(folder, "states.json"));
const original = (await baseline.json()) as ReturnType<typeof screenStates>;
const previous = new Map(
  original.matches.map((m) => [m.screen, JSON.stringify(m)]),
);
const delta: string[] = [];
for (const row of result.matches) {
  if (previous.get(row.screen) !== JSON.stringify(row)) delta.push(row.screen);
  previous.delete(row.screen);
}
delta.push(...previous.keys());
await Bun.write(preview, JSON.stringify(result, null, 2));
console.log(
  `IR ${hash.toString(16)} · перераховано ${changed.join(", ") || "0"} · зміни проти ui:ir (${delta.length}) ${delta.slice(0, 20).join(", ")} · ${(performance.now() - started).toFixed(1)} мс`,
);

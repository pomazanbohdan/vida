import { join } from "node:path";
import { ROOT } from "./lib.ts";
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

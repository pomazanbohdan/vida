import { join } from "node:path";
import { ROOT } from "./lib.ts";

export async function files(): Promise<string[]> {
  const out = await Bun.$`git ls-files -z --cached --others --exclude-standard`
    .cwd(ROOT)
    .text();
  return out.split("\0").filter((f) => f && !f.startsWith(".claude/"));
}

export interface Rule {
  path: string;
  fate: "norm" | "migrate" | "archive" | "keep";
  note?: string;
}

export async function manifest(): Promise<Rule[]> {
  return (
    Bun.YAML.parse(await Bun.file(join(ROOT, "spec/manifest.yaml")).text()) as {
      rules: Rule[];
    }
  ).rules;
}

export const fateOf = (rules: Rule[], file: string) =>
  rules.find((r) => new Bun.Glob(r.path).match(file))?.fate;

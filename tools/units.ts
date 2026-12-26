import { join } from "node:path";
import { ROOT } from "./lib.ts";

/** Одиниця реєстру: пункт списку, рядок таблиці, речення абзацу або шапки-цитати. */
export interface Unit {
  u: string;
  text: string;
}

export async function units(file: string, section?: string): Promise<Unit[]> {
  let body = (await Bun.file(join(ROOT, file)).text())
    .replace(/\r/g, "")
    .replace(/^---\n[\s\S]*?\n---\n/, "");
  const rows = body.split("\n");
  const out: string[] = [];
  let code = false;
  let level = 0; // рівень вибраного розділу; 0 — ще не всередині
  let found = !section;
  for (const [i, raw] of rows.entries()) {
    const line = raw.trim();
    if (line.startsWith("```")) {
      code = !code;
      continue;
    }
    const heading = code ? null : line.match(/^(#{1,6}) /);
    if (section && heading) {
      if (line === section) {
        level = heading[1]!.length;
        found = true;
      } else if (level && heading[1]!.length <= level) level = 0;
    }
    if (!line || (section && !level) || /^\|[\s:|-]+\|$/.test(line)) continue;
    // заголовок сам є одиницею, лише коли несе ID (REQ-ACL-001, AD-3)
    if (heading) {
      if (/\b[A-Z]+(-[A-Z]+)*-?\d+\b/.test(line)) out.push(line);
      continue;
    }
    if (
      line.startsWith("|") &&
      /^\|[\s:|-]+\|$/.test(rows[i + 1]?.trim() ?? "")
    )
      continue; // заголовок таблиці
    if (code || /^([-*]|\d+\.)\s|^\|/.test(line)) out.push(line);
    else
      out.push(
        ...line.replace(/^>\s*/, "").split(/(?<=[.!?])\s+(?=[A-ZА-ЯІЇЄҐ`[*])/),
      );
  }
  if (!found) throw new Error(`немає розділу «${section}» у ${file}`);
  return out.map((text) => ({
    u: new Bun.CryptoHasher("sha1")
      .update(`${file}\n${text}`)
      .digest("hex")
      .slice(0, 10),
    text,
  }));
}

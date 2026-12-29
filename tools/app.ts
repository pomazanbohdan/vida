// Збірка й перегляд test-app: Bun.build з HTML-входом, service worker і маніфест — власний крок.
import { join, sep } from "node:path";
import { rm } from "node:fs/promises";
import tailwind from "bun-plugin-tailwind";
import { ROOT } from "./lib.ts";

const APP = join(ROOT, "test-app");
export const DIST = join(APP, "dist");

async function bundle() {
  await rm(DIST, { recursive: true, force: true });
  const r = await Bun.build({
    entrypoints: [join(APP, "index.html")],
    outdir: DIST,
    minify: true,
    splitting: true,
    publicPath: "./",
    plugins: [tailwind],
    define: { "process.env.NODE_ENV": '"production"' },
  });
  if (!r.success) throw new Error(r.logs.join("\n"));
}

export async function buildApp() {
  await Bun.$`blood run vida.pwa.main -- -q`.cwd(join(ROOT, "blood"));
}

if (import.meta.main) {
  if (process.argv[2] === "bundle") await bundle();
  else if (process.argv[2] === "--help" || process.argv[2] === "-h")
    console.log(
      "bun run app:build   Зібрати PWA\nbun run app:dev     Зібрати й відкрити сервер на 127.0.0.1:8124",
    );
  else if (process.argv[2] === "serve") {
    await buildApp();
    Bun.serve({
      port: 8124,
      hostname: "127.0.0.1",
      fetch(req) {
        const full = join(
          DIST,
          decodeURIComponent(
            new URL(req.url).pathname.slice(1) || "index.html",
          ),
        );
        return full.startsWith(DIST + sep)
          ? new Response(Bun.file(full))
          : new Response(null, { status: 404 });
      },
      error: () => new Response(null, { status: 404 }),
    });
    console.log("http://localhost:8124/");
  } else process.exit(2);
}

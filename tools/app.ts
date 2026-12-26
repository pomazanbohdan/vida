// Збірка й перегляд test-app: Bun.build з HTML-входом, service worker і маніфест — власний крок.
import { join, sep } from "node:path";
import { rm } from "node:fs/promises";
import tailwind from "bun-plugin-tailwind";
import { iconPng, iconSvg } from "./icon.ts";
import { ROOT } from "./lib.ts";

const APP = join(ROOT, "test-app");
export const DIST = join(APP, "dist");

export async function buildApp(): Promise<string[]> {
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
  const files = [...new Bun.Glob("**/*").scanSync(DIST)].map((f) => f.replaceAll("\\", "/")).sort();
  await Bun.write(
    join(DIST, "manifest.webmanifest"),
    JSON.stringify({
      id: "./", name: "VIDA", short_name: "VIDA", description: "Демо VIDA з вигаданими даними", lang: "uk", dir: "ltr", start_url: "./", scope: "./",
      display: "standalone", background_color: "#f7faf9", theme_color: "#0f6b70",
      icons: [
        { src: "icon.svg", sizes: "any", type: "image/svg+xml" },
        { src: "icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    }),
  );
  const icons = {
    "icon.svg": iconSvg(),
    "icon-192.png": iconPng(192),
    "icon-512.png": iconPng(512),
    // без заокруглень: форму маски обирає система
    "icon-maskable-512.png": iconPng(512, false),
    "apple-touch-icon.png": iconPng(180, false),
  };
  for (const [name, data] of Object.entries(icons)) await Bun.write(join(DIST, name), data);
  const html = (await Bun.file(join(DIST, "index.html")).text()).replace(
    "</head>",
    '<link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icon.svg"><link rel="apple-touch-icon" href="./apple-touch-icon.png"></head>',
  );
  await Bun.write(join(DIST, "index.html"), html);
  await Bun.write(join(DIST, "404.html"), html);
  // версія — з вмісту всіх файлів, щоб кожна зміна доходила до встановленого демо
  const all = [...files, "404.html", "manifest.webmanifest", ...Object.keys(icons)].filter((f, i, a) => a.indexOf(f) === i).sort();
  const hash = new Bun.CryptoHasher("sha1");
  for (const f of all) hash.update(f).update(await Bun.file(join(DIST, f)).bytes());
  const version = hash.digest("hex").slice(0, 10);
  // усе кешується під час встановлення, тож демо відкривається без мережі
  await Bun.write(
    join(DIST, "sw.js"),
    `const C="vida-${version}",F=${JSON.stringify(["./", ...all])};
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("vida-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request))));`,
  );
  return files;
}

if (import.meta.main) {
  const files = await buildApp();
  console.log("зібрано", files.length, "файлів у test-app/dist");
  if (process.argv[2] === "serve") {
    Bun.serve({
      port: 8124,
      hostname: "127.0.0.1",
      fetch(req) {
        const full = join(DIST, decodeURIComponent(new URL(req.url).pathname.slice(1) || "index.html"));
        return full.startsWith(DIST + sep) ? new Response(Bun.file(full)) : new Response(null, { status: 404 });
      },
      error: () => new Response(null, { status: 404 }),
    });
    console.log("http://localhost:8124/");
  }
}

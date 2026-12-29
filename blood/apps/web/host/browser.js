const view = document.querySelector("#view");
const icons = new Map([
  ["user-plus", "M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M19 7v6m-3-3h6"],
  ["key-round", "M12 11a6 6 0 1 1 4 3L8 22H2v-5z M17 7h.1"],
  ["monitor-smartphone", "M10 16H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1 M8 16v4m-3 0h6 M15 9h6a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1 M18 18h.1"],
]);

// Only refresh an existing VIDA registration. New visitors need no worker.
async function retireWorker() {
  if (!("serviceWorker" in navigator)) return;
  const url = new URL("sw.js", import.meta.url).href;
  for (const reg of await navigator.serviceWorker.getRegistrations()) {
    const current = reg.installing ?? reg.waiting ?? reg.active;
    if (current?.scriptURL === url) await reg.update();
  }
}
retireWorker().catch(error => console.warn("VIDA worker update", error));

async function load(name) {
  const response = await fetch(new URL(name, import.meta.url));
  if (!response.ok) throw Error(name + " " + response.status);
  return response;
}

function render(page) {
  let cursor = 0;
  function visit() {
    const node = page.nodes[cursor++];
    const box = document.createElement("div");
    box.dataset.kit = node.kit;
    if (node.row) box.dataset.row = "";
    box.style.cssText = node.css;
    if (node.target) {
      const link = document.createElement("a");
      link.href = "#" + node.target;
      link.dataset.to = node.target;
      link.setAttribute("aria-label", node.label || node.target);
      box.append(link);
    }
    if (node.back) {
      const back = document.createElement("button");
      back.type = "button";
      back.dataset.back = "";
      back.setAttribute("aria-label", "Назад");
      box.append(back);
    }
    if (node.text) box.append(node.text);
    if (node.glyph) {
      const icon = document.createElement("span");
      icon.title = node.label;
      if (icons.has(node.glyph)) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        const path = document.createElementNS(svg.namespaceURI, "path");
        svg.setAttribute("viewBox", "0 0 24 24");
        path.setAttribute("d", icons.get(node.glyph));
        svg.append(path);
        icon.append(svg);
      } else icon.textContent = node.glyph;
      box.append(icon);
    }
    for (let i = 0; i < node.children; i++) box.append(visit());
    return box;
  }
  const main = document.createElement("main");
  main.dataset.screen = page.id;
  main.setAttribute("aria-label", page.title);
  main.append(visit());
  return main;
}

async function boot() {
  const [{ instance }, screens, theme] = await Promise.all([
    WebAssembly.instantiateStreaming(load("vida-runtime.wasm")),
    load("screens.json").then(r => r.json()),
    load("palettes.json").then(r => r.json()),
  ]);
  const colors = theme.palettes[theme.default].light;
  theme.tokens.forEach((key, i) => document.documentElement.style.setProperty("--" + key, colors[i]));
  const api = instance.exports;
  api.__wasm_call_ctors?.();
  const pages = new Map(screens.map((page, i) => [page.id, { ...page, slot: i + 1 }]));
  const start = "ONB-01";
  const selected = () => pages.has(location.hash.slice(1)) ? location.hash.slice(1) : start;
  const trail = () => history.state?.screen === selected() && Array.isArray(history.state.trail) ? history.state.trail : [];
  const meta = id => pages.get(id);
  const modal = document.querySelector("dialog");
  const pane = modal.querySelector("section");
  let pending = null;
  function paint() {
    const id = selected();
    const page = pages.get(id);
    const sheet = page.sheet;
    const base = pages.get(trail().at(-1)) ?? pages.get(start);
    if (modal.open) modal.close();
    pane.replaceChildren();
    view.replaceChildren(render(sheet ? base : page));
    if (sheet) {
      pane.append(render(page));
      modal.setAttribute("aria-label", page.title);
      modal.showModal();
    }
    document.title = page.title;
    document.body.dataset.current = id;
    document.dispatchEvent(new Event("vida-render"));
  }
  function write(id, path, replace) {
    history[replace ? "replaceState" : "pushState"]({screen:id, trail:path}, "", "#" + id);
    paint();
  }
  function move(steps, after) {
    pending = after;
    history.go(-steps);
  }
  function back() {
    if (pending) return;
    const n = api.vida_back(trail().length, 1);
    if (n) move(n, paint);
    else write(start, [], true);
  }
  addEventListener("popstate", () => {
    const apply = pending ?? paint;
    pending = null;
    apply();
  });
  modal.oncancel = e => { e.preventDefault(); back(); };
  modal.onclick = e => { if (e.target === modal) back(); };
  document.addEventListener("click", e => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (e.target.closest("[data-back]")) return back();
    const link = e.target.closest("a[data-to]");
    if (!link) return;
    e.preventDefault();
    if (pending) return;
    const from = selected(), to = link.dataset.to, path = trail();
    const a = meta(from), b = meta(to);
    const op = api.vida_visit(a.slot, b?.slot, a.groups, b?.groups, meta(path.at(-1))?.groups, a.role);
    if (op === 1) write(to, [...path, from], false);
    if (op === 2) write(to, path, true);
    if (op === 3) move(1, () => write(to, path.slice(0,-1), true));
  });
  paint();
}

boot().catch(error => {
  console.error(error);
  view.textContent = "Не вдалося завантажити VIDA. Оновіть сторінку.";
});

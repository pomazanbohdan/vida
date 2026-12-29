(function (wasm) {
  const api = new WebAssembly.Instance(new WebAssembly.Module(new Uint8Array(wasm))).exports;
  api.__wasm_call_ctors?.();
  const pages = new Map(Array.from(document.querySelectorAll("template[data-id]"), t => [t.dataset.id, t]));
  const start = document.body.dataset.start;
  const selected = () => pages.has(location.hash.slice(1)) ? location.hash.slice(1) : start;
  const trail = () => history.state?.screen === selected() ? history.state.trail : [];
  const meta = id => pages.get(id)?.dataset;
  const view = document.querySelector("#view");
  const modal = document.querySelector("dialog");
  const pane = modal.querySelector("section");
  let pending = null;
  function paint() {
    const id = selected();
    const page = pages.get(id);
    const sheet = page.hasAttribute("data-sheet");
    const base = pages.get(trail().at(-1) ?? start);
    if (modal.open) modal.close();
    pane.replaceChildren();
    view.replaceChildren((sheet ? base : page).content.cloneNode(true));
    if (sheet) {
      pane.append(page.content.cloneNode(true));
      modal.setAttribute("aria-label", page.dataset.title);
      modal.showModal();
    }
    document.title = page.dataset.title;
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
    const op = api.vida_visit(a.slot, b?.slot, a.groups, b?.groups, meta(path.at(-1))?.groups, a.roleSheet);
    if (op === 1) write(to, [...path, from], false);
    if (op === 2) write(to, path, true);
    if (op === 3) move(1, () => write(to, path.slice(0,-1), true));
  });
  paint();
})

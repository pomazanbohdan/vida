const view = document.querySelector("#view");
let icons, catalog, language;
const languages = {auto:"", uk:"Українська", en:"English", de:"Deutsch", "es-419":"Español (Latinoamérica)", ar:"العربية", "zh-Hans":"简体中文"};
const selections = new Map();
const drafts = new Map();
let preference = "auto";
try { preference = localStorage.getItem("vida.lang") || "auto"; } catch {}
function applyLanguage() {
  if (!Object.hasOwn(languages,preference)) preference = "auto";
  const system = (navigator.languages || [navigator.language]).map(tag => {
    const base = tag.split(/[-_]/)[0].toLowerCase();
    return ({es:"es-419",zh:"zh-Hans"})[base] || base;
  }).find(tag => Object.hasOwn(catalog,tag));
  language = Object.hasOwn(catalog,preference) ? preference : system || "en";
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
}
function translated(key, fallback, params) {
  const value = catalog[language][key] || catalog.en[key] || fallback;
  if (!value || !value.includes("{$")) return value;
  const args = params ? JSON.parse(params) : {};
  const result = value.replace(/\{\$(\w+)\}/g, (m,k) => args[k] ?? m);
  return result.includes("{$") ? fallback : result;
}
function languagePicker() {
  const list = document.createElement("div");
  list.className = "languages";
  const search = document.createElement("input");
  search.type = "search";
  search.placeholder = translated("field.search","Search");
  search.setAttribute("aria-label",translated("set.set03.language_name","Language name"));
  search.addEventListener("input",()=>{
    const q = search.value.trim().toLocaleLowerCase(language);
    for (const button of list.querySelectorAll("button")) {
      button.hidden = !(button.textContent + " " + button.dataset.lang).toLocaleLowerCase(language).includes(q);
    }
  });
  list.append(search);
  for (const [tag,name] of Object.entries(languages)) {
    const button = document.createElement("button");
    button.type = "button";
    button.lang = name ? tag : language;
    button.dataset.lang = tag;
    button.textContent = name || translated("set.set03.same_as_phone","System");
    button.setAttribute("aria-pressed",String(tag === preference));
    list.append(button);
  }
  return list;
}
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

function appendActions(box,node,linked,accessibleName,page,cursor) {
  if (linked) {
    const link = document.createElement("a");
    link.href = "#" + node.target;
    link.dataset.to = node.target;
    link.setAttribute("aria-label", accessibleName || node.target);
    box.append(link);
  }
  if (node.toggle) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.toggle = page.id + "/" + cursor;
    const role = ["checkbox","radio","switch"].includes(node.role) ? node.role : "checkbox";
    button.setAttribute("role",role);
    button.setAttribute("aria-checked",String(selections.get(button.dataset.toggle) ?? node.checked));
    button.setAttribute("aria-label",accessibleName || page.title);
    box.append(button);
  }
  if (node.notice) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.notice = node.notice;
    button.setAttribute("aria-label",accessibleName || node.notice);
    box.append(button);
  }
  if (node.back) {
    const back = document.createElement("button");
    back.type = "button";
    back.dataset.back = "";
    back.setAttribute("aria-label", translated("button.back","Back"));
    box.append(back);
  }
}

function appendContent(box,node,linked,accessibleName) {
  if (node.key) box.dataset.message = node.key;
  if (node.text) box.append(translated(node.key,node.text,node.params));
  if (node.glyph) {
    const icon = document.createElement("span");
    icon.title = accessibleName;
    if (node.labelKey && !linked) {
      box.setAttribute("role","img");
      box.setAttribute("aria-label",accessibleName);
    }
    if (icons.has(node.glyph)) {
      icon.className = "symbol";
      icon.style.maskImage = icons.get(node.glyph);
      icon.setAttribute("aria-hidden", "true");
    } else icon.textContent = "◇";
    box.append(icon);
  }
}

function bindInput(box,node,linked,page,cursor) {
  if (node.kit === "input" && !linked && !box.querySelector("a,button")) {
    const label = box.querySelector('[data-message="field.name"]');
    const value = box.querySelector('[data-kit="text"]:not([data-message])');
    if (label && value) {
      const field = document.createElement("input");
      const id = page.id + "/" + cursor;
      field.setAttribute("aria-label",label.textContent);
      field.autocomplete = "name";
      field.value = drafts.get(id) ?? value.textContent;
      field.addEventListener("input",()=>drafts.set(id,field.value));
      value.replaceWith(field);
    }
  }
}

function renderFormats(main,root,page,back) {
  const header = document.createElement("header");
  const title = document.createElement("h1");
  title.textContent = translated("set.set03.formats",page.title);
  main.setAttribute("aria-label",title.textContent);
  header.append(back,title);
  main.append(header);
  const system = root.querySelector('[role="switch"]')?.closest('[data-kit="list-tile"]');
  if (system) {
    system.querySelector('[data-message="set.set21.date_time_and_units"]')?.remove();
    const toggle = system.querySelector('[role="switch"]');
    toggle.setAttribute("aria-label",translated("set.set03.same_as_phone","System"));
    main.append(system);
  }
  for (const id of ["SET-32","SET-33","SET-34","SET-35"]) {
    const row = root.querySelector('a[data-to="'+id+'"]')?.closest('[data-kit="list-tile"]');
    if (!row) continue;
    const labels = row.querySelectorAll('[data-kit="text"]');
    for (const extra of Array.from(labels).slice(1)) extra.remove();
    if (labels[0]) row.querySelector("a").setAttribute("aria-label",labels[0].textContent);
    main.append(row);
  }
}

function toggleControl(toggle) {
  const radio = toggle.getAttribute("role") === "radio";
  const checked = radio || toggle.getAttribute("aria-checked") !== "true";
  function mark(control,value) {
    control.setAttribute("aria-checked",String(value));
    selections.set(control.dataset.toggle,value);
  }
  if (radio) {
    const peers = toggle.parentElement.parentElement.querySelectorAll(':scope > div > [role="radio"]');
    peers.forEach(peer => mark(peer,false));
  }
  mark(toggle,checked);
}

function render(page,source = null) {
  let cursor = 0;
  function visit(parentTarget = "") {
    const node = page.nodes[cursor++];
    const box = document.createElement("div");
    box.dataset.kit = node.kit;
    box.dataset.pattern = node.pattern;
    const accessibleName = translated(node.labelKey,node.label);
    const linked = node.target && node.target !== parentTarget;
    if (node.row) box.dataset.row = "";
    box.style.cssText = node.css;
    if (node.pattern === "copy") box.style.setProperty("--type-size", (parseFloat(box.style.fontSize) || 16) / 16 + "rem");
    appendActions(box,node,linked,accessibleName,page,cursor);
    appendContent(box,node,linked,accessibleName);
    for (let i = 0; i < node.children; i++) box.append(visit(node.target || parentTarget));
    if ((linked || node.notice || node.toggle) && box.textContent.trim()) box.firstElementChild.setAttribute("aria-label",box.textContent.trim());
    bindInput(box,node,linked,page,cursor);
    return box;
  }
  const main = document.createElement("main");
  main.dataset.screen = page.id;
  main.tabIndex = -1;
  main.setAttribute("aria-label", page.title);
  const root = page.id === "SET-03" && source !== "SET-01" ? null : visit();
  const back = document.createElement("button");
  back.type = "button";
  back.dataset.back = "";
  back.className = "auto-back";
  back.textContent = translated("button.back","Back");
  if (page.id === "SET-21") {
    renderFormats(main,root,page,back);
  } else if (page.id === "SET-03") {
    const title = document.createElement("h1");
    title.textContent = translated("set.set03.interface_language",page.title);
    main.append(back,title,languagePicker());
    for (const link of root?.querySelectorAll('a[data-to="SET-21"]') ?? []) {
      link.textContent = translated("set.set03.formats",link.getAttribute("aria-label"));
      link.removeAttribute("aria-label");
      main.append(link);
    }
  } else {
    if (!page.sheet && page.id !== "ONB-01" && !root.querySelector("[data-back]")) main.append(back);
    main.append(root);
  }
  return main;
}

// Optional post-conversion audit. Use real font metrics, without navigating or firing actions.
async function measure(screens,theme) {
  const dialog = document.querySelector("dialog");
  const pane = dialog.querySelector("section");
  const findings = [];
  const result = {width: innerWidth, height: innerHeight, language, screens: 0, controls: 0, findings};
  const luminance = hex => {
    const rgb = hex.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16)/255)
      .map(c=>c<=0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4);
    return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];
  };
  result.contrast = {};
  for (const mode of ["light","dark"]) {
    const colors = theme.palettes[theme.default][mode];
    const lum = token => luminance(colors[theme.tokens.indexOf(token)]) + 0.05;
    const pairs = [["foreground","background"],["mutedForeground","background"],["foreground","card"],
      ["mutedForeground","card"],["foreground","accent"],["mutedForeground","accent"],["primaryForeground","primary"]];
    const ratios = pairs.map(([fg,bg]) => Math.max(lum(fg),lum(bg))/Math.min(lum(fg),lum(bg)));
    result.contrast[mode] = Math.min(...ratios);
    pairs.forEach(([fg,bg],i)=>{if(ratios[i]<4.5) findings.push({mode,fg,bg,rule:"contrast"});});
  }
  view.replaceChildren(render(screens[0]));
  await document.fonts.ready;
  const minimum = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hit"));
  for (const screen of screens) {
    const main = render(screen);
    if (screen.sheet) {
      pane.replaceChildren(main);
      dialog.showModal();
    } else view.replaceChildren(main);
    const flag = (rule, el) => findings.push({id:screen.id, rule, kit:el.closest("[data-kit]")?.dataset.kit});
    if (main.scrollWidth > main.clientWidth + 1) flag("overflow",main);
    if (!screen.sheet && screen.id !== "ONB-01" && !main.querySelector("[data-back]")) flag("back",main);
    for (const control of main.querySelectorAll("a,button,input")) {
      result.controls++;
      if (!control.getAttribute("aria-label")?.trim() && !control.textContent.trim()) flag("name",control);
      if (control.offsetWidth < minimum || control.offsetHeight < minimum) flag("target",control);
    }
    if (screen.sheet) dialog.close();
    result.screens++;
  }
  pane.replaceChildren();
  const output = document.createElement("pre");
  output.id = "ux-report";
  output.textContent = JSON.stringify(result,null,2);
  view.replaceChildren(output);
}

async function boot() {
  const [{ instance }, screens, conversion, translations, vectors, theme] = await Promise.all([
    WebAssembly.instantiateStreaming(load("vida-runtime.wasm")),
    load("screens.json").then(r => r.json()),
    load("conversion.json").then(r => r.json()),
    load("locales.json").then(r => r.json()),
    load("icons.json").then(r => r.json()),
    load("palettes.json").then(r => r.json()),
  ]);
  catalog = translations;
  applyLanguage();
  icons = new Map(Object.entries(vectors).map(([key, svg]) =>
    [key, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`]));
  const mode = matchMedia("(prefers-color-scheme: dark)");
  function applyTheme() {
    const palette = theme.palettes[theme.default];
    const colors = mode.matches ? palette.dark : palette.light;
    theme.tokens.forEach((key, i) => document.documentElement.style.setProperty("--" + key, colors[i]));
  }
  mode.addEventListener("change",applyTheme);
  applyTheme();
  const query = new URLSearchParams(location.search);
  if (query.get("audit") === "ui") {
    if (Object.hasOwn(catalog,query.get("lang"))) {
      preference = query.get("lang");
      applyLanguage();
    }
    return measure(screens,theme);
  }
  if (conversion.backendRequired) {
    const notice = document.createElement("aside");
    notice.setAttribute("role", "status");
    notice.textContent = "Ця збірка потребує бекенду. Адаптер ще не підключено.";
    view.before(notice);
  }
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
    modal.querySelector("button[data-back]").setAttribute("aria-label",translated("button.close","Close"));
    const sheet = page.sheet;
    const base = pages.get(trail().at(-1)) ?? pages.get(start);
    if (modal.open) modal.close();
    pane.replaceChildren();
    view.replaceChildren(render(sheet ? base : page,trail().at(sheet ? -2 : -1)));
    if (sheet) {
      pane.append(render(page));
      modal.setAttribute("aria-label", page.title);
      modal.showModal();
    }
    document.title = page.title;
    if (!sheet) {
      view.querySelector("main").focus({preventScroll:true});
      window.scrollTo({top:0,behavior:"instant"});
    }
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
  addEventListener("languagechange", () => { applyLanguage(); paint(); });
  addEventListener("keydown", e => {
    if (e.key === "Escape" && !modal.open && selected() !== start && !pending) back();
  });
  modal.oncancel = e => { e.preventDefault(); back(); };
  modal.onclick = e => { if (e.target === modal) back(); };
  function followLink(e) {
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
  }
  document.addEventListener("click", e => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const toggle = e.target.closest("button[data-toggle]");
    if (toggle) {
      toggleControl(toggle);
      return;
    }
    const notice = e.target.closest("button[data-notice]");
    if (notice) {
      const message = document.createElement("aside");
      message.className = "notice";
      message.setAttribute("role","status");
      message.textContent = translated(notice.closest("[data-kit]")?.querySelector("[data-message]")?.dataset.message + ".notice", notice.dataset.notice);
      const page = notice.closest("main");
      page.querySelector(".notice")?.remove();
      page.append(message);
      setTimeout(() => message.remove(),3000);
      return;
    }
    const choice = e.target.closest("button[data-lang]");
    if (choice) {
      preference = choice.dataset.lang;
      try { localStorage.setItem("vida.lang",preference); } catch {}
      applyLanguage();
      back();
      return;
    }
    if (e.target.closest("[data-back]")) return back();
    followLink(e);
  });
  paint();
}

boot().catch(error => {
  console.error(error);
  view.textContent = "Не вдалося завантажити VIDA. Оновіть сторінку.";
});

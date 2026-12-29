import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AlertDialog, Dialog } from "radix-ui";
import { load, type Screens } from "./generated/index.ts";
import palettes from "./generated/palettes.json";
import { rowMenu, View, type Ctx } from "./render.tsx";
import { StateView } from "./state-view.tsx";
import { drafts } from "./fields.tsx";
import { deniedFileView, drawnFor, resolutions, scenariosFor, withoutInvite } from "./scenarios.ts";
import type { Action } from "./behaviour.ts";
import { home, ownRoom } from "./moves.ts";
import { START, back, push, screenOf, settle, trail } from "./history.ts";
import { effect, frozen, locked, prune, redirect, refused, outside, type Done } from "./state.ts";
import { showTasks, withTasks } from "./tasks-ui.ts";
import type { Link, Node, Screen } from "./types.ts";

const idAt = (to: string) => /(?:^|[>|])([A-Z]{3,4}-\d{2,3})$/.exec(to)?.[1];
// стани, що виникають із раніше зробленого (як variant() у прототипі)
const done: Done = {};
const flipped = new Map<string, boolean>();
/** «екран|рядок» → вибране у шторці, відкритій із цього рядка */
const picked = new Map<string, string>();
let opener = "";
const titleOf = (n: Node): string | undefined =>
  n.n === "Title" ? n.t : n.ch?.map(titleOf).find((t) => t !== undefined);
/** Рядок показує вибране значення замість намальованого. */
const chosen = (screen: string, n: Node, value?: string): Node => {
  const resolved = n.l && resolutions[n.l.to] && picked.get(n.l.to);
  const pick = resolved ? "Вирішено · обидві версії" : n.l?.k === "row" ? picked.get(`${screen}|${titleOf(n)}`) : value;
  return {
    ...n,
    ...(screen === "TASK-09" && n.n === "Статус: У роботі" && picked.has("TASK-09|status")
      ? { t: picked.get("TASK-09|status") } : {}),
    ...(screen === "CON-20" && n.t === "2 картки · вибрані люди" && picked.has("CON-20|phone")
      ? { t: `Андрій · ${picked.get("CON-20|phone")}` } : {}),
    ...(pick !== undefined && n.n === "Subtitle" ? { t: pick } : {}),
    ...(pick && n.n === "Status" && n.t === "Конфлікт · два варіанти" ? { t: "Вирішено" } : {}),
    // збережений загальний обсяг видно й у заголовках релея
    ...(/^DATA-(17|22)$/.test(screen) && picked.has("DATA-17|total") && /з 10 ГБ$/.test(n.t ?? "")
      ? { t: n.t!.replace(/з 10 ГБ$/, picked.get("DATA-17|total")!) }
      : {}),
    ...(n.ch ? { ch: n.ch.map((c) => chosen(screen, c, pick)) } : {}),
  };
};
/** екрани порядку: натиск піднімає рядок; у списках порядок змінюється після збереження */
const ORDER = /^(FILE-21|CON-40|TASK-101|FRM-24|NOTE-44)$/;
let draft: { screen: string; names: string[] } | undefined;
const saved = new Map<string, string[]>();
const label = (n: Node): string | undefined =>
  n.n?.startsWith("Row ") ? n.n.slice(4) : n.t ?? n.ch?.map(label).find((t) => t !== undefined);
const rowNames = (n: Node): string[] =>
  n.n?.startsWith("Row ") ? [n.n.slice(4)] : n.ch?.flatMap(rowNames) ?? [];
/** Вузли зі списку стають у його порядку на ті самі місця. */
const sorted = (ch: Node[], names: string[]): Node[] => {
  const hit = ch.filter((c) => names.includes(label(c)!)).sort((a, b) => names.indexOf(label(a)!) - names.indexOf(label(b)!));
  if (hit.length < 2) return ch;
  let i = 0;
  return ch.map((c) => (names.includes(label(c)!) ? hit[i++] : c));
};
const ordered = (id: string, n: Node): Node => {
  const prefix = id.split("-")[0];
  const names = ORDER.test(id) ? (draft?.screen === id ? draft.names : saved.get(prefix)) : saved.get(prefix);
  const up = ORDER.test(id) && n.n?.startsWith("Row ") ? { l: { k: "row", to: "up" } } : {};
  if (!n.ch) return { ...n, ...up };
  const ch = n.ch.map((c) => ordered(id, c));
  return { ...n, ...up, ch: names ? sorted(ch, names) : ch };
};
/** повідомлення, з якого відкрито меню: його й цитують відповідь та редагування */
let quoted: { text: string; own: boolean } | undefined;
const quote = (e: { target: EventTarget }) => {
  const el = (e.target as Element).closest?.<HTMLElement>('[aria-label="Повідомлення: дії"]');
  if (!el) return;
  const lines = el.innerText.split("\n").filter((l) => !/^\d\d:\d\d$/.test(l));
  const text = lines.toSorted((a, b) => b.length - a.length)[0];
  if (text) quoted = { text, own: !lines.includes("Андрій") };
};
const cited = (id: string, n: Node): Node => ({
  ...n,
  ...(quoted && id === "MSG-60" && n.t?.startsWith("Відповідь «Андрій»:") ? { t: `Відповідь ${quoted.own ? "собі" : "«Андрій»"}: «${quoted.text}»` } : {}),
  ...(quoted?.own && id === "MSG-61" && n.t?.startsWith("Редагування:") ? { t: `Редагування: «${quoted.text}»` } : {}),
  ...(n.ch ? { ch: n.ch.map((c) => cited(id, c)) } : {}),
});
const removed = new Set<string>();
const acted = new Map<string, number>();
// різновиди одного екрана: вибір між ними не додає крок «Назад»
const VARIANTS = [["SPC-09", "SPC-71", "SPC-72", "SPC-73", "SPC-74"], ["CON-14", "CON-29"], ["CON-44", "CON-45"], ["SPC-09", "SPC-91"], ["MSG-02", "INF-11", "MSG-56"]];
const sameScreen = (a: string, b: string) => VARIANTS.some((v) => v.includes(a) && v.includes(b));
let direction: "slide-next" | "slide-back" = "slide-next";
/** Екрани одного префікса; невідомий префікс — стартові. */
const screensOf = async (prefix: string): Promise<Screens> =>
  ((await (load[prefix] ?? load.ONB!)()) as { default: Screens }).default;

function variant(id: string): string {
  if (id === "ONB-01" || id === "ONB-02") {
    // наслідки дій із правами (вихід, блок, архів) «Назад» до першого запуску не скасовує
    for (const k of ["confirmed", "package", "failed", "postponed"]) delete done[k];
    flipped.clear();
    picked.clear();
    removed.clear();
    acted.clear();
  }
  if (id === "ONB-02" || id === "ONB-05") delete done.inSpace;
  if (id === "SPC-77") done.locked = true;
  const next = redirect(done, id);
  if (next !== id) return next;
  if (id === "MSG-02" && done.sharing) return "MSG-56";
  if (id === "ONB-04" && done.postponed && !done.confirmed) return "ONB-05";
  if (id === "NAV-01") return done.postponed && !done.confirmed ? "NAV-12" : id;
  if (id !== "RCV-01" && !(id === "RCV-04" && done.confirmed) && !(id === "RCV-02" && (done.package || done.failed))) return id;
  return done.confirmed ? "RCV-05" : done.package ? "RCV-04" : done.failed ? "RCV-06" : id;
}
/** Поза першим запуском відновлення не має лічильника кроків; до створення профілю немає імені в шапці. */
function inContext(screen: Screen | null, fromStart: boolean): Screen | null {
  if (!screen) return screen;
  const recovery = done.inSpace && screen.id.startsWith("RCV-");
  if (!recovery && !(fromStart && /^SET-(03|21)$/.test(screen.id))) return screen;
  const clean = (n: Node): Node => ({
    ...n,
    ...(n.t === "Олена Коваль" ? { t: "Новий профіль" } : {}),
    ...(n.ch ? { ch: n.ch.filter((c) => !(recovery && /^КРОК /.test(c.t ?? ""))).map(clean) } : {}),
  });
  return clean(screen) as Screen;
}
/** Екрани спільноти: згорнута кімната лишається видимою на кожному (REQ-COMM-016). */
const COMMUNITY = /^(SPC-(41|82|83)|MSG-54|CHN-20|FRM-22)$/;
const CREATE: Record<string, string> = {
  Повідомлення: "CON-01", Нотатка: "NOTE-21", Задача: "TASK-10",
  Подія: "CAL-09", Контакт: "CON-05", Проєкт: "TASK-04", Файл: "",
};

const systemDark = matchMedia("(prefers-color-scheme: dark)");

function usePalette() {
  const [name, setName] = useState(() => localStorage.getItem("palette") ?? palettes.default);
  const [mode, setMode] = useState(() => localStorage.getItem("mode") ?? "auto");
  const [system, setSystem] = useState(systemDark.matches);
  useEffect(() => {
    const on = () => setSystem(systemDark.matches);
    systemDark.addEventListener("change", on);
    return () => systemDark.removeEventListener("change", on);
  }, []);
  const dark = mode === "dark" || (mode === "auto" && system);
  useEffect(() => localStorage.setItem("mode", mode), [mode]);
  useEffect(() => {
    const all = palettes.palettes as Record<string, { light: string[]; dark: string[] }>;
    const set = all[name] ?? all[palettes.default]!;
    const colors = set[dark ? "dark" : "light"];
    palettes.tokens.forEach((t, i) => document.documentElement.style.setProperty(`--${t}`, colors[i]!));
    // системні смуги встановленої PWA — у кольорі чинного тла
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", colors[0]!);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    localStorage.setItem("palette", name);
  }, [name, dark]);
  return { name, mode, setName, setMode };
}

function useScreen(tick: number) {
  const [id, setId] = useState(screenOf);
  const [view, setView] = useState<{screen: Screen | null; source: string}>({screen:null, source:id});
  useEffect(() => {
    const on = () => setId(screenOf());
    addEventListener("hashchange", on);
    // системна «Назад»: той самий напрямок руху, що й у кнопки на екрані
    const pop = () => (direction = "slide-back");
    addEventListener("popstate", pop);
    return () => {
      removeEventListener("hashchange", on);
      removeEventListener("popstate", pop);
    };
  }, []);
  useEffect(() => {
    let live = true;
    const shown = variant(id);
    document.documentElement.dataset.busy = "";
    void screensOf(shown.split("-")[0]!)
      .then(async (m) => {
        let next = m[shown] ?? null;
        const mode = new URLSearchParams(location.search).get("states");
        const layout = drawnFor(shown, mode);
        if (next && !outside(done, next) && !locked(done, next)) {
          if (layout) next = m[layout.target] ?? next;
          if (mode === "no-access") next = deniedFileView(next)
            ? (await screensOf("FILE"))["FILE-10"] ?? null
            : withoutInvite(next);
        }
        if (next && outside(done, next)) next = (await screensOf("CHL"))["CHL-01"] ?? null;
        if (next && locked(done, next)) next = (await screensOf("SPC"))["SPC-77"] ?? null;
        if (live) {
          setView({ screen: next, source: layout && next?.id === layout.target ? shown : next?.id ?? shown });
          delete document.documentElement.dataset.busy;
        }
      })
      // після оновлення демо старі частини зникають: перечитати сторінку
      .catch(() => location.reload());
    return () => void (live = false);
  }, [id, tick]);
  return view;
}

type Ask =
  | { kind: "confirm"; title: string; action: string; target: string }
  | { kind: "menu"; title?: string; items: [string, () => void][]; reactions?: boolean };
const rect = (n: Node, x: number, y: number) =>
  x >= n.r[0] && x <= n.r[0] + n.r[2] && y >= n.r[1] && y <= n.r[1] + n.r[3];
const nodes = (n: Node): Node[] => [n, ...(n.ch?.flatMap(nodes) ?? [])];

/** Масштаб, за якого екран макета цілком вміщається у вікно; більшим за макет не стає. */
function useFit(w: number, h: number) {
  const [, resized] = useState(0);
  useEffect(() => {
    const on = () => resized((n) => n + 1);
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);
  return Math.min(1, innerWidth / w, innerHeight / h);
}

function App() {
  const theme = usePalette();
  const [tick, setTick] = useState(0);
  const { screen: raw, source } = useScreen(tick);
  const loaded = inContext(showTasks(raw), trail().includes(START));
  const screen = loaded && (cited(loaded.id, ordered(loaded.id, chosen(loaded.id, prune(done, loaded))) ) as Screen);
  const fit = useFit(screen?.r[2] ?? 1, screen?.r[3] ?? 1);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as Element;
      // у меню й підтвердженні клавіші належать діалогу
      if (e.defaultPrevented || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.closest?.("[data-modal]")) return;
      if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault();
        back();
      }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  // діалог не переживає перехід на інший екран
  useEffect(() => setAsk(null), [screen?.id]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // новий екран: назва у вкладці, фокус на екран, щоб читач його оголосив
  const root = useRef<HTMLElement>(null);
  const shown = useRef("");
  useEffect(() => {
    if (!screen) return;
    document.title = `${screen.name.slice(screen.id.length + 1)} · VIDA`;
    if (shown.current && shown.current !== screen.id) root.current?.focus({ preventScroll: true });
    shown.current = screen.id;
  }, [screen]);

  // незбережений порядок лишається лише на своєму екрані
  if (draft && screen && draft.screen !== screen.id) draft = undefined;

  /** текст натиснутого елемента: кому саме адресована дія */
  const pressed = useRef("");
  const go = useCallback(
    (to: string): void => {
      const [kind, value = ""] = to.split(/:(.*)/s);
      const from = screenOf();
      if (to === "done:Завантаження триває" && (from === "FILE-07" || from === "FILE-08")) {
        const url = new URL(location.href);
        if (url.searchParams.get("states") === "interrupted") {
          url.searchParams.set("states", "");
          history.replaceState(history.state, "", url);
          if (from === "FILE-08") {
            setTick(t => t + 1);
            return setToast({ text: value });
          }
        }
        if (from === "FILE-07" && !trail().length) {
          settle("FILE-08");
          return setToast({ text: value });
        }
      }
      // учасник із пошуку потрапляє в спільноту, колишній — у перегляд
      if (from === "SPC-51" && to === "SPC-42" && !done.left) return go("SPC-41");
      // файл із особистої розмови чи обговорення: права й доступ ті самі, що в команді
      const own = /^MSG-2[34]$/.test(to) ? ownRoom([...trail(), from]) : undefined;
      if (own === "CHL-18") return go("done:Файл надіслано>CHL-18");
      if (own && to === "MSG-24")
        return go(`confirm:Ви не власник файла? Співрозмовник не побачить його, доки власник не дасть доступ.|Надіслати без доступу|done:Надіслано без доступу>${own}`);
      if (own && /^CHN-/.test(own))
        return go(`confirm:Відкрити файл усім? Канал публічний: файл зможе читати кожен.|Відкрити всім і надіслати|done:Файл надіслано>${own}`);
      if (own && !/^(MSG-(02|19|52))$/.test(own))
        return go(`confirm:Дати доступ учасникам обговорення? Без доступу файл не відкриється. Лише читання.|Дати доступ і надіслати|done:Доступ дано, файл надіслано>${own}`);
      if (own)
        return setAsk({
          kind: "menu",
          title: "Співрозмовник не має доступу до файла",
          items: [
            ["Дати доступ і надіслати", () => go(`done:Доступ дано, файл надіслано>${own}`)],
            ["Надіслати без доступу", () => go(`done:Надіслано без доступу>${own}`)],
          ],
        });
      // у «Збереженому» відповідь, редагування й вибір лишають у ньому
      if (/^MSG-6[012]$/.test(to) && ownRoom([...trail(), from]) === "CHL-18") {
        back();
        return setToast({ text: "Відкриється в цій розмові" });
      }
      // у «Збереженому» немає співрозмовника
      if (to === "MSG-46" && trail().at(-1) === "CHL-18") return go("confirm:Видалити зі «Збереженого»?|Видалити|done:Видалено>CHL-18");
      // своє місце наживо в особистій розмові видно в ній, доки не зупинено (REQ-CHAT-017)
      if (to.startsWith("done:Ділимося місцем") && /^MSG-(02|56)$/.test(ownRoom([...trail(), from]) ?? "")) done.sharing = true;
      const was = done.blocked;
      effect(done, from, to, !pressed.current || pressed.current.includes("Андрій Бондар"), trail().at(-1));
      // запрошення з нового простору не переносить у старий
      if (idAt(to) === "SPC-03" && trail().includes("SPC-87")) return go("done:Запрошення надіслано>SPC-87");
      if (from === "SPC-44" && to.startsWith("done:")) done.subscribed = true;
      if (from === "SPC-45" && to === "SPC-46") done.inRoom = true;
      if (from === "SPC-45" && to === "SPC-41") delete done.inRoom;
      if (to === "RCV-01" && /^(NAV-01|NAV-12|RCV-10)$/.test(from)) done.inSpace = true;
      // відновлення, відкрите з простору, повертає в простір, а не в перший запуск
      if (to === "ONB-04" && done.inSpace && from.startsWith("RCV-")) return go("done:Готово>NAV-01");
      if (to === "back") back();
      else if (kind === "toast") setToast({ text: value });
      else if (kind === "confirm") {
        const [title, action, ...rest] = value.split("|");
        setAsk({ kind: "confirm", title: title!, action: action!, target: rest.join("|") });
      } else if (kind === "done" || kind === "undo") {
        const [text, listed] = value.split(">");
        if (listed) {
          const path = trail();
          const target = home([...path, from], listed);
          const i = path.lastIndexOf(target);
          let keep = target === START ? [] : i >= 0 ? path.slice(0, i) : path;
          // після вступу чи блокування позаду не лишається екранів, яких уже не має бути
          const stale = to.startsWith("done:Ви приєдналися")
            ? /^(SPC-(42|43|44|84)|MSG-55)$/
            : to.startsWith("undo:Заблоковано") ? /^MSG-(02|19|52)$/ : null;
          const first = stale ? keep.findIndex((id) => stale.test(id)) : -1;
          if (first >= 0) keep = keep.slice(0, first);
          // заблокована й звичайна розмова — один екран у двох станах
          while (i < 0 && sameScreen(keep.at(-1) ?? "", target)) keep = keep.slice(0, -1);
          direction = i >= 0 ? "slide-back" : "slide-next";
          settle(target, keep);
        } else {
          const path = trail();
          let steps = 1;
          while (path.length > steps && /^(ACT-0[123]|NOTE-52|MSG-(11|14|3[789]|4[01]))$/.test(path.at(-steps)!)) steps++;
          direction = "slide-back";
          back(steps);
        }
        setToast({ text: text!, undo: kind === "undo" ? () => {
          // скасовується лише сама дія: стан блокування повертається, яким був перед нею
          if (/^undo:(За|Роз)блоковано/.test(to)) done.blocked = was!;
          go(from);
        } : undefined });
      } else if (kind === "set") {
        done[value] = true;
        if (value === "package") delete done.failed;
        if (value === "postponed") go("ONB-04");
        else if (value !== "package") back();
        else if (from === "RCV-01" || from === "RCV-02") setTick((t) => t + 1);
        else go("RCV-01");
      } else if (kind === "mark") {
        done[value] = true;
        setTick((t) => t + 1);
      } else if (kind === "unmark") {
        delete done[value];
        if (from === "RCV-05") go("RCV-04");
        else setTick((t) => t + 1);
      } else if (kind === "sheet")
        setAsk({
          kind: "menu",
          title: "Створити",
          // пункт поточного розділу — першим
          items: [value, ...Object.keys(CREATE).filter((k) => k !== value)].map((k) => [
            k,
            () => (CREATE[k] ? go(CREATE[k]) : setToast({ text: "Тут відкриється системний вибір файлу" })),
          ]),
        });
      else if (kind === "theme") theme.setMode(value === "system" ? "auto" : value);
      else if (kind === "palette") theme.setName(value);
      else if (idAt(to)) {
        // імпорт контактів під час першого запуску
        const path = trail();
        if (/^NAV-2[12]$/.test(to) && path.lastIndexOf("NAV-23") > path.lastIndexOf("NAV-08")) return go("done:Фільтр застосовано>NAV-23");
        const next = to === "CON-01" && /^(CON-24|CON-21|CON-19|CON-17)$/.test(from) && path.includes("ONB-06") ? "ONB-07" : home([...path, from], to);
        // аркуш повернув у розмову, з якої його відкрито
        if (next !== to && path.includes(next)) return go(`done:Надіслано>${next}`);
        if (next !== from) {
          direction = "slide-next";
          // з аркуша ролі попередній різновид замінюється вибраним
          if (from === "SPC-70" && sameScreen(path.at(-1) ?? "", next)) settle(next, path.slice(0, -1));
          else if (sameScreen(from, next)) settle(next);
          else push(next);
        }
      }
    },
    [theme],
  );

  if (!screen) return <p className="p-6">Завантаження…</p>;
  const flipKey = (n: Node) => `${screen.id}:${n.l?.t ?? n.r.join()}`;
  const ctx: Ctx = withTasks({
    screen: screen.id,
    follow: (l: Link) => {
      const words = (n: Node): string => [n.t ?? "", ...(n.ch?.map(words) ?? [])].join(" ");
      const hit = nodes(screen).find((n) => n.l === l);
      pressed.current = hit ? words(hit) : "";
      opener = hit && l.k === "row" ? `${screen.id}|${titleOf(hit)}` : "";
      // знятий перед поширенням файл отримувач не бачить
      if (screen.id === "NOTE-22" && l.to === "NOTE-23") {
        const file = nodes(screen).find((n) => n.checked !== undefined && words(n).includes("plan-yard.pdf"));
        done.noYard = !!file && !ctx.checked(file);
      }
      // зведення на «Мій релей» оновлюється лише після збереження лімітів
      if (screen.id === "DATA-22" && l.to.startsWith("done:")) {
        const value = (title: string) => {
          const row = nodes(screen).find((n) => n.l?.k === "row" && titleOf(n) === title);
          return row && nodes(row).find((n) => n.n === "Subtitle")?.t;
        };
        const per = value("Обсяг на людину");
        picked.set("DATA-17|Зберігання", `${value("Строк зберігання")} · ${per === "Без ліміту" ? "без ліміту" : `${per} на людину`}`);
        const total = value("Обсяг загалом");
        if (total) picked.set("DATA-17|total", total === "Без ліміту" ? "ГБ · без ліміту" : `з ${total}`);
      }
      if (l.to === "up") {
        const names = draft?.screen === screen.id ? draft.names : rowNames(screen);
        const i = names.indexOf(titleOf(hit!)!);
        const next = names.toSpliced(i, 1);
        // перший іде в кінець
        next.splice(i === 0 ? next.length : i - 1, 0, names[i]);
        draft = { screen: screen.id, names: next };
        return setTick((t) => t + 1);
      }
      if (ORDER.test(screen.id) && l.to.startsWith("done:") && draft?.screen === screen.id) saved.set(screen.id.split("-")[0], draft.names);
      if (ORDER.test(screen.id)) draft = undefined;
      const no = refused(done, screen.id, nodes(screen).find((n) => n.l === l)!, l.to);
      if (no) return setToast({ text: no });
      const decision = resolutions[screen.id]?.[hit?.n.replace(/^Button /, "") ?? ""];
      if (decision && new URLSearchParams(location.search).has("states")) {
        picked.set(screen.id, decision);
        const url = new URL(location.href);
        url.searchParams.set("states", "");
        history.replaceState(history.state, "", url);
      }
      if (l.k === "button" && drawnFor(source, "conflict")?.target === screen.id) {
        if (screen.id === "CON-22") {
          const keep = hit?.n === "Button Лишити у VIDA";
          const field = nodes(screen).filter(n => n.l?.k === "field")[keep ? 0 : 1];
          const number = field && (drafts.get(`${screen.id}:${field.r.join()}`) ?? field.l?.v)?.trim();
          if (!number) return setToast({ text: "Введіть номер" });
          picked.set("CON-20|phone", number);
          setToast({ text: keep ? "Залишено номер із VIDA" : "Взято номер із телефона" });
        }
        const url = new URL(location.href);
        url.searchParams.set("states", "");
        history.replaceState(history.state, "", url);
        if (screen.id === "TASK-18") {
          picked.set("TASK-09|status", hit?.n === "Button Прийняти поточне" ? "Статус: Готово" : "Статус: Заблоковано");
        }
        setTick(t => t + 1);
      }
      if (screen.id === "SPC-43" && l.to.startsWith("done:Ви приєдналися")) {
        const marks = nodes(screen).filter((n) => n.checked !== undefined);
        const on = (text: string) => marks.some((n) => nodes(n).some((c) => c.t === text) && ctx.checked(n));
        if (!on("Приймаю правила спільноти")) return setToast({ text: "Щоб приєднатися, прийміть правила спільноти" });
        done.persona = on("Олена Коваль");
        delete done.left;
      }
      // режим видалення простору чи спільноти — той, що вибрано (REQ-ACL-022)
      if (/^SPC-(08|88)$/.test(screen.id) && l.to.startsWith("done:")) {
        const mode = words(nodes(screen).find((n) => n.role === "radio" && ctx.checked(n)) ?? screen);
        const space = screen.id === "SPC-08";
        if (mode.includes("Закрити зараз")) return go(space ? "done:Простір закрито>SPC-25" : "done:Спільноту закрито>SPC-90");
        if (mode.includes("Видалити назавжди"))
          return space
            ? go("SPC-22")
            : go("confirm:Видалити спільноту Rust UA назавжди? Відновити її й дані буде неможливо.|Видалити назавжди|done:Спільноту видалено>CHL-28");
      }
      // гість — окремий клас членства зі своїм попереднім переглядом (REQ-ACL-006)
      if (screen.id === "SPC-92") {
        const pick = nodes(screen).find((n) => n.role === "radio" && ctx.checked(n));
        return go(`done:Членство вибрано>${pick && words(pick).includes("Гість") ? "SPC-91" : "SPC-09"}`);
      }
      // приватним канал стає лише після попередження (REQ-CHAT-011)
      if (screen.id === "CHN-19" && l.to.startsWith("done:") && nodes(screen).some((n) => n.role === "radio" && ctx.checked(n) && words(n).includes("Приватний")))
        return go(`confirm:Зробити канал приватним? Підписники лишаться, публічна адреса перестане діяти, нові — лише за запрошенням.|Зробити приватним|${l.to}`);
      // вибраний спосіб вступу видно в керуванні спільнотою
      if (screen.id === "SPC-54" && l.to.startsWith("done:")) {
        const marked = nodes(screen).find((n) => n.role === "radio" && ctx.checked(n));
        const pick = marked && ["За запитом", "За запрошенням"].find((t) => words(marked).includes(t));
        done.byRequest = pick === "За запитом";
        done.byInvite = pick === "За запрошенням";
      }
      if (l.to === "more") {
        // кнопка «…» відкриває меню свого рядка
        const own = nodes(screen).find((n) => n.l === l)!;
        const [x, y] = [own.r[0] + own.r[2] / 2, own.r[1] + own.r[3] / 2];
        const row = nodes(screen).find((n) => n.l?.k === "row" && rect(n, x, y));
        if (row) rowMenu(row, ctx)?.();
      } else if (l.to.startsWith("done:Доступ дано, файл") && nodes(screen).some((n) => n.checked !== undefined && /без доступу/.test(words(n)) && ctx.checked(n))) {
        go(screen.id === "MSG-23" ? "done:Надіслано без доступу>MSG-26" : l.to.replace(/Доступ дано, файл ([^>]+)/, "Файл $1 без доступу"));
      } else if (l.to !== "msg" && l.to !== "toggle") go(l.to);
    },
    href: (l) => (idAt(l.to) === l.to ? `#${l.to}` : undefined),
    go,
    toast: (text) => setToast({ text }),
    menu: (items, title) => setAsk({ kind: "menu", items, title }),
    gone: (key) => removed.has(key),
    count: (key) => acted.get(key) ?? 0,
    act: (key) => {
      acted.set(key, (acted.get(key) ?? 0) + 1);
      setTick((t) => t + 1);
    },
    revealed: nodes(screen).some(
      (n) => n.l?.to === "toast:Пароль показано" && (acted.get(`${screen.id}:${n.r.join()}`) ?? 0) % 2 === 1,
    ),
    run: (a: Action, key) => {
      if (a.go) return go(a.go);
      if (a.remove) removed.add(key);
      setTick((t) => t + 1);
      const restore = () => {
        removed.delete(key);
        setTick((t) => t + 1);
      };
      setToast({ text: a.toast!, undo: a.remove ? restore : undefined });
    },
    checked: (n) => {
      // тема й палітра показують чинний вибір
      const [kind, value] = n.l?.to.split(":") ?? [];
      if (kind === "theme") return theme.mode === (value === "system" ? "auto" : value);
      if (kind === "palette") return theme.name === value;
      // аркуш ролі позначає роль того екрана, з якого його відкрито
      if (screen.id === "SPC-70" && n.role === "radio") return n.l?.to === trail().at(-1);
      return flipped.get(flipKey(n)) ?? n.checked!;
    },
    toggle: (n, group) => {
      const value = n.role === "radio" && n.l?.to === "back" ? titleOf(n) : undefined;
      if (value && opener.startsWith(`${trail().at(-1)}|`)) picked.set(opener, value);
      if (n.role === "radio")
        for (const o of group) if (o.role === "radio") flipped.set(flipKey(o), o === n || o.l === n.l);
      if (n.role !== "radio") flipped.set(flipKey(n), !ctx.checked(n));
      setTick((t) => t + 1);
    },
  }, screen, (text, undo) => setToast({ text, undo }), () => setTick((t) => t + 1), (id) => frozen(done, screen, `task:${id}`));
  const sheet = screen.backdrop !== undefined;
  // десктопні екрани (WIN, WEB) мають власні колонки й ширину, мобільні тягнуться за вікном
  const wide = screen.r[2] > 430;
  return (
    <main onPointerDownCapture={quote} onKeyDownCapture={quote} onClickCapture={quote} onContextMenuCapture={quote} ref={root} tabIndex={-1} aria-label={screen.name.slice(screen.id.length + 1)} data-screen={screen.name} className={`outline-none! flex h-dvh flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${wide ? "items-center justify-center overflow-hidden" : "mx-auto max-w-[430px] bg-(--background)"}`}>
      {wide ? (
        <div key={screen.id} data-frame className={`flex shrink-0 flex-col bg-(--background) ${direction}`} style={{ width: screen.r[2], height: screen.r[3], zoom: fit }}>
          <View n={{ ...screen, sh: "FIXED", sv: "FIXED" }} parent={{ ...screen, d: "column" }} ctx={ctx} />
        </div>
      ) : (
      <div className={`relative min-h-0 flex-1 overflow-hidden ${sheet ? "" : direction}`} key={screen.id}>
        {sheet && (
          <button type="button" aria-label="Закрити" className="absolute inset-0 bg-black/60" onClick={() => back()} />
        )}
        <div role={sheet ? "dialog" : undefined} aria-label={sheet ? screen.name.slice(screen.id.length + 1) : undefined} className={`relative flex h-full flex-col overflow-y-auto ${sheet ? "sheet-in pointer-events-none justify-end *:pointer-events-auto" : ""}`} style={{ padding: screen.p?.map((v) => `${v}px`).join(" ") }}>
          {new URLSearchParams(location.search).has("states") && scenariosFor(source).length > 0 ? (
            <StateView key={screen.id} screen={screen} source={source} refresh={() => setTick(t => t + 1)} ctx={ctx}
              decision={picked.get(screen.id === "NOTE-11" ? "NOTE-25" : screen.id === "FILE-01" ? "FILE-06" : screen.id)} />
          ) : screen.ch?.map((n, i) => (
            <View key={i} n={n} parent={{ ...screen, d: "column" }} ctx={ctx} />
          ))}
        </div>
      </div>
      )}
      {done.inRoom && COMMUNITY.test(screen.id) && (
        <a href="#SPC-45" onClick={(e) => { e.preventDefault(); go("SPC-45"); }} className="fixed inset-x-16 bottom-24 mx-auto flex min-h-11 max-w-[398px] items-center justify-center rounded-full bg-(--primary) text-sm font-semibold text-(--primaryForeground)">
          Ви в кімнаті «Кухня»
        </a>
      )}
      {/* живий регіон присутній завжди, інакше читач пропускає перше повідомлення */}
      <div role="status">
      {toast && (
        <div className="fixed inset-x-4 bottom-24 mx-auto flex max-w-[398px] items-center gap-3 rounded-2xl bg-(--foreground) px-4 py-3 text-sm text-(--background)">
          <span className="flex-1">{toast.text}</span>
          {toast.undo && (
            <button type="button" className="min-h-11 font-semibold" onClick={() => { toast.undo!(); setToast(null); }}>
              Скасувати
            </button>
          )}
        </div>
      )}
      </div>
      <Dialog.Root open={ask?.kind === "menu"} onOpenChange={(o) => !o && setAsk(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/60" />
          <Dialog.Content data-modal aria-describedby={undefined} className="sheet-in fixed inset-x-0 bottom-0 mx-auto flex max-w-[430px] flex-col gap-2 rounded-t-4xl bg-(--card) p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Dialog.Title className={ask?.kind === "menu" && ask.title ? "text-lg font-semibold" : "sr-only"}>
              {(ask?.kind === "menu" && ask.title) || "Дії"}
            </Dialog.Title>
            {ask?.kind === "menu" &&
              ask.items.map(([label, run]) => (
                <button type="button" key={label} className="min-h-12 text-left" onClick={() => { setAsk(null); run(); }}>
                  {label}
                </button>
              ))}
            <Dialog.Close className="min-h-12 font-semibold text-(--primary)">Скасувати</Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {/* AlertDialog ставить фокус на «Скасувати», не на небезпечну дію */}
      <AlertDialog.Root open={ask?.kind === "confirm"} onOpenChange={(o) => !o && setAsk(null)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 bg-black/60" onClick={() => setAsk(null)} />
          <AlertDialog.Content data-modal aria-describedby={undefined} className="fixed top-1/2 left-1/2 flex w-[min(340px,90vw)] -translate-1/2 flex-col gap-2 rounded-3xl bg-(--card) p-4">
            <AlertDialog.Title className="text-lg font-semibold">{ask?.kind === "confirm" && (/^[^?]*\?/.exec(ask.title)?.[0] ?? ask.title)}</AlertDialog.Title>
            {ask?.kind === "confirm" && /\?\s*\S/.test(ask.title) && (
              <p className="text-sm text-(--mutedForeground)">{ask.title.replace(/^[^?]*\?\s*/, "")}</p>
            )}
            <AlertDialog.Action className="min-h-12 rounded-full bg-(--destructive) font-semibold text-(--primaryForeground)" onClick={() => ask?.kind === "confirm" && go(ask.target)}>
              {ask?.kind === "confirm" && ask.action}
            </AlertDialog.Action>
            <AlertDialog.Cancel className="min-h-12 font-semibold text-(--primary)">Скасувати</AlertDialog.Cancel>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
// на localhost — лише з ?sw (перевірка офлайну), щоб кеш не заважав розробці
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.search.includes("sw")))
  void navigator.serviceWorker.register("./sw.js");

import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AlertDialog, Dialog } from "radix-ui";
import { load, type Screens } from "./generated/index.ts";
import palettes from "./generated/palettes.json";
import { View, type Ctx } from "./render.tsx";
import type { Link, Screen } from "./types.ts";

const START = "ONB-01";
const screenOf = () => location.hash.slice(1) || START;
const idAt = (to: string) => /(?:^|[>|])([A-Z]{3,4}-\d\d)$/.exec(to)?.[1];
// стани, що виникають із раніше зробленого (як variant() у прототипі)
const done: Record<string, boolean> = {};
function variant(id: string): string {
  if (id === "ONB-01" || id === "ONB-02") for (const k of Object.keys(done)) delete done[k];
  if (id === "ONB-04" && done.postponed && !done.confirmed) return "ONB-05";
  if (id === "NAV-01") return done.postponed && !done.confirmed ? "NAV-12" : id;
  if (id !== "RCV-01" && !(id === "RCV-04" && done.confirmed) && !(id === "RCV-02" && (done.package || done.failed))) return id;
  return done.confirmed ? "RCV-05" : done.package ? "RCV-04" : done.failed ? "RCV-06" : id;
}
/** власна історія: «Назад» за прямим посиланням не виводить із демо */
const trail: string[] = [];
function back() {
  const p = trail.pop() ?? (screenOf() === START ? undefined : START);
  if (p) location.hash = p;
}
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
    palettes.tokens.forEach((t, i) =>
      document.documentElement.style.setProperty(`--${t}`, set[dark ? "dark" : "light"][i]!),
    );
    localStorage.setItem("palette", name);
  }, [name, dark]);
  return { name, setName, dark, setMode };
}

function useScreen(tick: number) {
  const [id, setId] = useState(screenOf);
  const [screen, setScreen] = useState<Screen | null>(null);
  useEffect(() => {
    const on = () => setId(screenOf());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  useEffect(() => {
    let live = true;
    const shown = variant(id);
    void (load[shown.split("-")[0]!] ?? load.ONB!)()
      .then((m) => {
        if (live) setScreen((m as { default: Screens }).default[shown] ?? null);
      })
      // після оновлення демо старі частини зникають: перечитати сторінку
      .catch(() => location.reload());
    return () => void (live = false);
  }, [id, tick]);
  return screen;
}

type Ask =
  | { kind: "confirm"; title: string; action: string; target: string }
  | { kind: "create"; first: string };

function App() {
  const theme = usePalette();
  const [tick, setTick] = useState(0);
  const screen = useScreen(tick);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as Element).tagName)) return;
      if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault();
        back();
      }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);
  const [toast, setToast] = useState<{ text: string; undo?: string } | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const go = useCallback(
    (to: string, label?: string) => {
      const [kind, value = ""] = to.split(/:(.*)/s);
      const from = screenOf();
      if (to === "back") back();
      else if (kind === "toast") setToast({ text: value });
      else if (kind === "confirm") {
        const [title, action, ...rest] = value.split("|");
        setAsk({ kind: "confirm", title: title!, action: action!, target: rest.join("|") });
      } else if (kind === "done" || kind === "undo") {
        const [text, target] = value.split(">");
        if (target) go(target);
        else {
          while (trail.length > 1 && /^ACT-0[123]$/.test(trail.at(-1)!)) trail.pop();
          back();
        }
        setToast({ text: text!, undo: kind === "undo" ? from : undefined });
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
      } else if (kind === "sheet") setAsk({ kind: "create", first: value });
      else if (kind === "theme") theme.setMode(value === "system" ? "auto" : value);
      else if (kind === "palette") theme.setName(value);
      else if (idAt(to)) {
        // імпорт контактів під час першого запуску
        const next = to === "CON-01" && /^(CON-24|CON-21|CON-19)$/.test(from) && trail.includes("ONB-06") ? "ONB-07" : to;
        if (next !== from) {
          trail.push(from);
          location.hash = next;
        }
      } else if (label) setToast({ text: label });
    },
    [theme],
  );

  if (!screen) return <p className="p-6">Завантаження…</p>;
  const ctx: Ctx = {
    follow: (l: Link) =>
      l.to === "msg" || l.to === "more" || l.to === "toggle"
        ? setToast({ text: "Ця дія ще не відтворена в демо" })
        : go(l.to, l.a),
    href: (l) => (idAt(l.to) === l.to ? `#${l.to}` : undefined),
    toggled: () => false,
  };
  const sheet = screen.backdrop !== undefined;
  return (
    <main className="mx-auto flex h-dvh max-w-[430px] flex-col bg-(--background)">
      <header className="flex items-center gap-2 px-3 py-1 text-xs text-(--mutedForeground)">
        <strong className="rounded-full bg-(--accent) px-2 py-0.5 text-(--primary)">Демо</strong>
        <span className="truncate">{screen.name}</span>
        <span className="flex-1" />
        {screen.states.length > 0 && (
          <select aria-label="Стани екрана" value="" onChange={(e) => go(e.target.value)} className="min-h-11 w-24 bg-transparent">
            <option value="">Стани…</option>
            {screen.states.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        )}
        <button type="button" className="min-h-11 min-w-11" onClick={() => theme.setMode(theme.dark ? "light" : "dark")}>
          {theme.dark ? "Світла" : "Темна"}
        </button>
      </header>
      <div className="relative min-h-0 flex-1 overflow-hidden" key={screen.id}>
        {sheet && (
          <button type="button" aria-label="Закрити" className="absolute inset-0 bg-black/60" onClick={back} />
        )}
        <div className={`relative flex h-full flex-col overflow-y-auto ${sheet ? "sheet-in pointer-events-none justify-end *:pointer-events-auto" : ""}`}>
          {screen.ch?.map((n, i) => (
            <View key={i} n={n} parent={{ ...screen, d: "column" }} ctx={ctx} />
          ))}
        </div>
      </div>
      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-24 mx-auto flex max-w-[398px] items-center gap-3 rounded-2xl bg-(--foreground) px-4 py-3 text-sm text-(--background)">
          <span className="flex-1">{toast.text}</span>
          {toast.undo && (
            <button type="button" className="min-h-11 font-semibold" onClick={() => { go(toast.undo!); setToast(null); }}>
              Скасувати
            </button>
          )}
        </div>
      )}
      <Dialog.Root open={ask?.kind === "create"} onOpenChange={(o) => !o && setAsk(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/60" />
          <Dialog.Content aria-describedby={undefined} className="sheet-in fixed inset-x-0 bottom-0 mx-auto flex max-w-[430px] flex-col gap-2 rounded-t-4xl bg-(--card) p-4">
            <Dialog.Title className="text-lg font-semibold">Створити</Dialog.Title>
            {ask?.kind === "create" &&
              [ask.first, ...Object.keys(CREATE).filter((k) => k !== ask.first)].map((k) => (
                <button type="button" key={k} className="min-h-12 text-left" onClick={() => { setAsk(null); if (CREATE[k]) go(CREATE[k]); else setToast({ text: "Тут відкриється системний вибір файлу" }); }}>
                  {k}
                </button>
              ))}
            <Dialog.Close className="min-h-12 font-semibold text-(--primary)">Скасувати</Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {/* AlertDialog ставить фокус на «Скасувати», не на небезпечну дію */}
      <AlertDialog.Root open={ask?.kind === "confirm"} onOpenChange={(o) => !o && setAsk(null)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 bg-black/60" />
          <AlertDialog.Content aria-describedby={undefined} className="fixed top-1/2 left-1/2 flex w-[min(340px,90vw)] -translate-1/2 flex-col gap-2 rounded-3xl bg-(--card) p-4">
            <AlertDialog.Title className="text-lg font-semibold">{ask?.kind === "confirm" && ask.title}</AlertDialog.Title>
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
if ("serviceWorker" in navigator && location.protocol === "https:")
  void navigator.serviceWorker.register("./sw.js");

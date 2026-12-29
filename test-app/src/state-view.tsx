import { useLayoutEffect, useRef, useState } from "react";
import { NameValidation } from "./fields.tsx";
import { Icon, View, type Ctx } from "./render.tsx";
import type { Screen, Node, Link } from "./types.ts";
import { drawnFor, scenariosFor } from "./scenarios.ts";
import { bindList, lists, searchRows } from "./fixtures.ts";

function disconnected(n: Node): Node {
  if (n.i === "wifi") return { ...n, i: "wifi-off" };
  if (n.t === "Онлайн") return { ...n, t: "Офлайн" };
  return n.ch ? { ...n, ch: n.ch.map(disconnected) } : n;
}

function localCopy(n: Node): Node {
  if (n.t === "Синхронізовано") return { ...n, t: "На пристрої" };
  return n.ch
    ? {
        ...n,
        ch: n.ch
          .filter(
            (c) =>
              !(
                c.n === "Notice" &&
                c.ch?.some((item) => item.t?.startsWith("Копія є на пристрої"))
              ),
          )
          .map((c) =>
            n.n === "Button Стан" && c.i === "check"
              ? { ...c, i: "clock" }
              : localCopy(c),
          ),
      }
    : n;
}

const action =
  "min-h-11 rounded-full bg-(--primary) px-5 font-semibold text-(--primaryForeground)";
const absent = "Невідомий запис";

function submitLink(n: Node): Link | undefined {
  return n.l?.k === "button" ? n.l : n.ch?.map(submitLink).find(Boolean);
}

function NameForm({
  screen,
  ctx,
  mode,
  clear,
}: {
  screen: Screen;
  ctx: Ctx;
  mode: string;
  clear: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [missing, setMissing] = useState(false);
  useLayoutEffect(() => {
    if (
      mode === "invalid" &&
      root.current?.querySelector("input")?.value.trim()
    )
      clear();
  }, [mode, clear]);
  const invalid = missing || mode === "invalid";
  const submit = submitLink(screen);
  function save() {
    const field = root.current?.querySelector("input");
    if (!field?.value.trim()) {
      setMissing(true);
      field?.focus();
      return;
    }
    if (mode === "offline" || !submit) return;
    clear();
    ctx.follow(submit);
  }
  const formCtx: Ctx = {
    ...ctx,
    href: (l) => (l === submit ? undefined : ctx.href(l)),
    follow: (l) => (l === submit ? save() : ctx.follow(l)),
  };
  return (
    <NameValidation.Provider value={invalid}>
      <div
        className="contents"
        ref={root}
        onInput={(e) => {
          if (e.target instanceof HTMLInputElement && e.target.value.trim()) {
            setMissing(false);
            if (mode === "invalid") clear();
          }
        }}
      >
        {invalid && (
          <p
            id="name-error"
            role="alert"
            data-state="invalid"
            className="px-4 py-2 font-semibold text-(--destructive)"
          >
            Введіть назву
          </p>
        )}
        {(mode === "save-error" || mode === "offline") && (
          <div
            data-state={mode}
            className="flex shrink-0 items-center justify-between gap-2 bg-(--muted) px-4 text-sm"
          >
            {mode === "offline" ? (
              <>
                <span role="status">Офлайн · Чернетка на пристрої</span>
                <button
                  className="min-h-11 font-semibold underline"
                  onClick={clear}
                >
                  Відновити звʼязок
                </button>
              </>
            ) : (
              <>
                <span role="alert">Не вдалося зберегти зміни</span>
                <button
                  className="min-h-11 font-semibold underline"
                  onClick={save}
                >
                  Спробувати ще раз
                </button>
              </>
            )}
          </div>
        )}
        {screen.ch?.map((n, i) => (
          <View
            key={i}
            n={mode === "offline" && n.n === "Header" ? disconnected(n) : n}
            parent={{ ...screen, d: "column" }}
            ctx={formCtx}
          />
        ))}
      </div>
    </NameValidation.Provider>
  );
}

export function StateView({
  screen,
  ctx,
  source,
  refresh,
}: {
  screen: Screen;
  ctx: Ctx;
  source: string;
  refresh: () => void;
}) {
  const options = scenariosFor(source);
  const [mode, setMode] = useState(
    () => new URLSearchParams(location.search).get("states") ?? "",
  );
  const [query, setQuery] = useState(() =>
    mode === "no-results" ? absent : "",
  );
  const scenario = options.find((s) => s.value === mode);
  const value = scenario?.value;
  const bindings = lists[screen.id];
  const parent = { ...screen, d: "column" as const };
  const change = (next: string) => {
    const url = new URL(location.href);
    url.searchParams.set("states", next);
    history.replaceState(history.state, "", url);
    if (drawnFor(source, next) || drawnFor(source, mode)) return refresh();
    if (mode === "no-access") refresh();
    setMode(next);
    if (next === "no-results") setQuery(absent);
    else if (mode === "no-results" && next !== "loading" && next !== "error")
      setQuery("");
  };
  const clear = () => change("");
  const panel = (
    <section
      data-state={value}
      className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center"
    >
      {scenario && "icon" in scenario && (
        <span
          className={
            value === "error"
              ? "size-10 text-(--destructive)"
              : "size-10 text-(--primary) motion-safe:animate-spin"
          }
        >
          <Icon name={scenario.icon} />
        </span>
      )}
      <h2
        role={value === "error" ? "alert" : "status"}
        className="text-lg font-semibold"
      >
        {scenario?.label}
      </h2>
      {scenario?.value === "empty" && (
        <button
          className={action}
          onClick={() => {
            clear();
            ctx.go(scenario.create[0]);
          }}
        >
          {scenario.create[1]}
        </button>
      )}
      {value === "loading" && (
        <progress
          aria-label={scenario?.label}
          className="w-32 accent-(--primary)"
        />
      )}
      {scenario && "action" in scenario && (
        <button className={action} onClick={clear}>
          {scenario.action}
        </button>
      )}
      {value === "revoked" && (
        <button className={action} onClick={() => ctx.go("NAV-01")}>
          До особистого простору
        </button>
      )}
    </section>
  );
  function content(n: Node) {
    if (value === "empty") return panel;
    if (value === "not-sent") {
      const last = n.ch?.findLastIndex((c) => c.set === "Message status") ?? -1;
      return (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <View
            n={{ ...n, ch: n.ch?.filter((_, j) => j !== last) }}
            parent={parent}
            ctx={ctx}
          />
          <div
            data-state={value}
            className="flex shrink-0 items-center justify-end gap-3 px-4 text-sm text-(--destructive)"
          >
            <span role="alert">⚠ {scenario?.label}</span>
            <button
              className="min-h-11 font-semibold underline"
              onClick={clear}
            >
              Спробувати ще раз
            </button>
          </div>
        </div>
      );
    }
    if (!bindings) return <View n={n} parent={parent} ctx={ctx} />;
    const { node } = bindList(screen.id, n, "visible");
    const rows = query.trim() ? searchRows(node, bindings, query) : null;
    return (
      <>
        {value === "offline" && (
          <div
            data-state="offline"
            className="flex items-center justify-between gap-2 bg-(--muted) px-4 text-sm"
          >
            <span role="status">Офлайн · Дані на пристрої</span>
            <button
              className="min-h-11 font-semibold text-(--primary)"
              onClick={clear}
            >
              Відновити звʼязок
            </button>
          </div>
        )}
        <input
          type="search"
          aria-label="Пошук за назвою"
          placeholder="Пошук за назвою"
          className="mx-4 my-2 min-h-11 rounded-xl border border-(--border) px-3"
          value={query}
          onChange={(e) => {
            if (value === "no-results") clear();
            setQuery(e.target.value);
          }}
        />
        {!rows ? (
          <View n={node} parent={parent} ctx={ctx} />
        ) : rows.length ? (
          <div
            className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4"
            data-results={rows.length}
          >
            {rows.map((row) => (
              <View key={row.task ?? row.n} n={row} parent={parent} ctx={ctx} />
            ))}
          </div>
        ) : (
          <section
            data-state="no-results"
            className="flex flex-1 flex-col items-center justify-center gap-4 p-6"
          >
            <h2 role="status" className="text-lg font-semibold">
              Нічого не знайдено
            </h2>
            <button
              className={action}
              onClick={() => {
                setQuery("");
                if (value === "no-results") clear();
              }}
            >
              Очистити пошук
            </button>
          </section>
        )}
      </>
    );
  }
  return (
    <>
      <label className="flex min-h-11 shrink-0 items-center justify-between gap-2 border-b border-(--border) px-4 text-sm">
        Стан демо
        <select
          className="min-h-11 bg-(--background)"
          value={value ?? ""}
          onChange={(e) => change(e.target.value)}
        >
          <option value="">Як у макеті</option>
          {options.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      {value === "sync-error" && (
        <div
          data-state={value}
          className="flex shrink-0 items-center justify-between gap-2 px-4 text-sm text-(--destructive)"
        >
          <span role="alert">{scenario?.label}</span>
          <button className="min-h-11 font-semibold underline" onClick={clear}>
            Спробувати ще раз
          </button>
        </div>
      )}
      {options.some((s) => s.resource === "name-form") ? (
        <NameForm screen={screen} ctx={ctx} mode={value ?? ""} clear={clear} />
      ) : value === "revoked" || value === "loading" || value === "error" ? (
        panel
      ) : (
        <div
          className="contents"
          data-state={source !== screen.id ? value : undefined}
        >
          {(value === "sync-error" ? localCopy(screen) : screen).ch?.map(
            (n, i) =>
              n.n === "Content" ? (
                <div key={i} className="flex min-h-0 flex-1 flex-col">
                  {content(n)}
                </div>
              ) : (
                <View
                  key={i}
                  n={
                    value === "offline" && n.n === "Header"
                      ? disconnected(n)
                      : n
                  }
                  parent={parent}
                  ctx={ctx}
                />
              ),
          )}
        </div>
      )}
    </>
  );
}

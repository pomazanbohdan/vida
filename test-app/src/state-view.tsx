import { useLayoutEffect, useRef, useState } from "react";
import { FormValidation } from "./fields.tsx";
import { Icon, View, type Ctx } from "./render.tsx";
import type { Screen, Node } from "./types.ts";
import {
  drawnFor,
  editingForms,
  textForms,
  fieldError,
  scenariosFor,
  searchPages,
} from "./scenarios.ts";
import { bindList, lists, searchRows, searchContent } from "./fixtures.ts";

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

function formNodes(n: Node): Node[] {
  return [n, ...(n.ch?.flatMap(formNodes) ?? [])];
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
  const [issue, setIssue] = useState<{ index: number; message: string }>();
  useLayoutEffect(() => {
    if (
      mode === "invalid" &&
      root.current?.querySelector("input")?.value.trim()
    )
      clear();
  }, [mode, clear]);
  const error =
    issue ??
    (mode === "invalid"
      ? { index: 0, message: fieldError(screen.id, 0, "") }
      : undefined);
  const nodes = formNodes(screen);
  const ids = nodes
    .filter((n) => n.l?.k === "field")
    .map((n) => screen.id + ":" + n.r.join());
  const required = ids
    .map((_, i) => i)
    .filter((i) => fieldError(screen.id, i, ""));
  const action = textForms[screen.id]?.submit;
  const submit = nodes.find(
    (n) => n.l?.k === "button" && (!action || n.n === "Button " + action),
  )?.l;
  function save() {
    const fields = root.current?.querySelectorAll("input");
    if (!fields || fields.length !== ids.length) return;
    for (const [index, field] of fields.entries()) {
      const message = fieldError(screen.id, index, field.value);
      if (message) {
        setIssue({ index, message });
        field.focus();
        return;
      }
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
    <FormValidation.Provider
      value={{
        ids,
        required,
        invalid: error?.index ?? -1,
        editing:
          textForms[screen.id]?.editing ?? editingForms.includes(screen.id),
      }}
    >
      <div
        className="contents"
        ref={root}
        onInput={(e) => {
          if (
            error &&
            e.target instanceof HTMLInputElement &&
            root.current?.querySelectorAll("input")[error.index] === e.target &&
            !fieldError(screen.id, error.index, e.target.value)
          ) {
            setIssue(undefined);
            if (mode === "invalid") clear();
          }
        }}
      >
        {error && (
          <p
            id="name-error"
            role="alert"
            data-state="invalid"
            className="px-4 py-2 font-semibold text-(--destructive)"
          >
            {error.message}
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
    </FormValidation.Provider>
  );
}

export function StateView({
  screen,
  ctx,
  source,
  refresh,
  decision,
}: {
  screen: Screen;
  ctx: Ctx;
  source: string;
  refresh: () => void;
  decision?: string;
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
      {scenario?.value === "empty" && "create" in scenario && (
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
      {scenario?.value === "empty" && !("create" in scenario) && (
        <button className={action} onClick={clear}>
          До макета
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
      {(value === "revoked" || value === "resource-denied") && (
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
    if (source === "CHL-07" && screen.id === "CHL-08")
      return (
        <View
          n={n}
          parent={parent}
          ctx={{
            ...ctx,
            follow: (l) => (l.to === source ? clear() : ctx.follow(l)),
          }}
        />
      );
    const page = searchPages.includes(screen.id)
      ? searchContent(screen.id, n, query, value === "offline")
      : null;
    if (!bindings && !page) return <View n={n} parent={parent} ctx={ctx} />;
    const node = page?.node ?? bindList(screen.id, n, "visible").node;
    const rows =
      bindings && query.trim() ? searchRows(node, bindings, query) : null;
    const prompt = page ? "Пошук у результатах" : "Пошук за назвою";
    return (
      <>
        <input
          type="search"
          aria-label={prompt}
          placeholder={prompt}
          className="mx-4 my-2 min-h-11 rounded-xl border border-(--border) px-3"
          value={query}
          onChange={(e) => {
            if (value === "no-results") clear();
            setQuery(e.target.value);
          }}
        />
        {page?.count ? (
          <div className="contents" data-results={page.count}>
            <View n={node} parent={parent} ctx={ctx} />
          </div>
        ) : !page && !rows ? (
          <View n={node} parent={parent} ctx={ctx} />
        ) : rows?.length ? (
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
      {decision && !value && (
        <aside
          data-decision
          role="status"
          className="bg-(--muted) px-4 py-2 text-sm"
        >
          {decision}
          {(screen.id === "NOTE-11" || screen.id === "FILE-01") && (
            <button
              className="ml-2 min-h-11 font-semibold underline"
              onClick={() =>
                ctx.go(screen.id === "NOTE-11" ? "NOTE-25" : "FILE-06")
              }
            >
              Обидві версії
            </button>
          )}
        </aside>
      )}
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
      ) : value === "revoked" ||
        value === "resource-denied" ||
        value === "loading" ||
        value === "error" ? (
        panel
      ) : (
        <div
          className="contents"
          data-state={
            source !== screen.id || value === "conflict" ? value : undefined
          }
        >
          {(value === "sync-error" ? localCopy(screen) : screen).ch?.map(
            (n, i) =>
              n.n === "Content" ? (
                <div key={i} className="flex min-h-0 flex-1 flex-col">
                  {value === "offline" && source === screen.id && (
                    <div
                      data-state="offline"
                      className="flex shrink-0 items-center justify-between gap-2 bg-(--muted) px-4 text-sm"
                    >
                      <span role="status">Офлайн · Дані на пристрої</span>
                      <button
                        className="min-h-11 font-semibold text-(--primary)"
                        onClick={clear}
                      >
                        {screen.id === "NOTE-26"
                          ? "До макета"
                          : "Відновити звʼязок"}
                      </button>
                    </div>
                  )}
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

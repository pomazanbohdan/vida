import { useState } from "react";
import { View, type Ctx } from "./render.tsx";
import type { Screen } from "./types.ts";
import { scenarioFor } from "./scenarios.ts";

export function StateView({ screen, ctx }: { screen: Screen; ctx: Ctx }) {
  const scenario = scenarioFor(screen.id);
  const [active, setActive] = useState(
    () =>
      new URLSearchParams(location.search).get("states") === scenario?.value,
  );
  if (!scenario) return null;
  const { label, value } = scenario;
  const action =
    "min-h-11 rounded-full bg-(--primary) px-5 font-semibold text-(--primaryForeground)";
  const panel = (
    <section
      data-state={value}
      className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center"
    >
      <h2 role="status" className="text-lg font-semibold">
        {label}
      </h2>
      {value === "empty" && (
        <button className={action} onClick={() => ctx.go("CHL-19")}>
          Нова розмова
        </button>
      )}
      {value === "loading" && (
        <>
          <progress aria-label={label} className="w-32 accent-(--primary)" />
          <button className={action} onClick={() => setActive(false)}>
            Скасувати
          </button>
        </>
      )}
      {value === "revoked" && (
        <button className={action} onClick={() => ctx.go("NAV-01")}>
          До особистого простору
        </button>
      )}
    </section>
  );
  return (
    <>
      <label className="flex min-h-11 shrink-0 items-center justify-between gap-2 border-b border-(--border) px-4 text-sm">
        Стан демо
        <select
          className="min-h-11 bg-(--background)"
          value={active ? value : "default"}
          onChange={(e) => setActive(e.target.value === value)}
        >
          <option value="default">Як у макеті</option>
          <option value={value}>{label}</option>
        </select>
      </label>
      {active && value === "revoked"
        ? panel
        : screen.ch?.map((n, i) => {
            const parent = { ...screen, d: "column" as const };
            if (active && n.n === "Content") {
              if (value !== "not-sent")
                return (
                  <div key={i} className="flex flex-1">
                    {panel}
                  </div>
                );
              const last =
                n.ch?.findLastIndex((c) => c.set === "Message status") ?? -1;
              return (
                <div
                  key={i}
                  className="flex min-h-0 flex-1 flex-col overflow-y-auto"
                >
                  <View
                    n={{ ...n, ch: n.ch?.filter((_, j) => j !== last) }}
                    parent={parent}
                    ctx={ctx}
                  />
                  <div
                    data-state={value}
                    className="flex shrink-0 items-center justify-end gap-3 px-4 text-sm text-(--destructive)"
                  >
                    <span role="alert">⚠ {label}</span>
                    <button
                      className="min-h-11 font-semibold underline"
                      onClick={() => setActive(false)}
                    >
                      Спробувати ще раз
                    </button>
                  </div>
                </div>
              );
            }
            return <View key={i} n={n} parent={parent} ctx={ctx} />;
          })}
    </>
  );
}

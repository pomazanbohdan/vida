// Прив'язка домену «Задачі» до застосунку: перехоплює дії, решту віддає далі.
import { drafts } from "./fields.tsx";
import type { Ctx } from "./render.tsx";
import * as tasks from "./tasks.ts";
import type { Screen } from "./types.ts";

/** список, з якого відкрито швидке додавання */
let list = "TASK-23";

export function showTasks(screen: Screen | null): Screen | null {
  if (!screen) return screen;
  if (screen.id in tasks.DATA.add) list = screen.id;
  return tasks.project(screen, tasks.read(localStorage));
}

export function withTasks(
  base: Ctx,
  screen: Screen,
  notify: (text: string, undo?: () => void) => void,
  refresh: () => void,
  locked: (id: string) => boolean,
): Ctx {
  const archived = () => notify("Проєкт в архіві: лише читання");
  const change = (text: string, apply: () => void, revert: () => void) => {
    apply();
    refresh();
    notify(text, () => {
      revert();
      refresh();
    });
  };
  const done = (id: string, value: boolean) =>
    change(
      value ? "Задачу виконано" : "Задачу повернуто в роботу",
      () => tasks.setDone(localStorage, id, value),
      () => tasks.setDone(localStorage, id, !value),
    );
  return {
    ...base,
    follow: (l) => {
      const id = /^task:(.+)$/.exec(l.to)?.[1];
      if (id && locked(id)) return archived();
      if (id)
        return done(
          id,
          !(
            tasks.read(localStorage).done[id] ??
            tasks.DATA.tasks.find((t) => t.id === id)?.done ??
            false
          ),
        );
      if (screen.id === "TASK-29" && l.to.startsWith("done:")) {
        // порожнє поле задачу не створює
        const input = document.querySelector<HTMLInputElement>("main input");
        if (input && !tasks.add(localStorage, input.value, list))
          return notify("Введіть назву задачі");
        for (const k of drafts.keys())
          if (k.startsWith("TASK-29:")) drafts.delete(k);
      }
      base.follow(l);
    },
    run: (a, key) => {
      const s = tasks.read(localStorage);
      const id = tasks.DATA.screens.includes(screen.id)
        ? tasks.taskAt(screen, key, s)
        : undefined;
      if (id && /^(Готово|Відкласти)$/.test(a.label) && locked(id)) return archived();
      if (id && a.label === "Готово") return done(id, true);
      if (id && a.label === "Відкласти")
        return change(
          a.toast!,
          () => tasks.setPostponed(localStorage, id, true),
          () => tasks.setPostponed(localStorage, id, false),
        );
      base.run(a, key);
    },
  };
}

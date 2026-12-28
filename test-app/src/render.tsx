import type { CSSProperties, ReactNode } from "react";
import controls from "./generated/controls.json";
import icons from "./generated/icons.json";
import { LOCAL, SWIPE, type Action } from "./behaviour.ts";
import { Composer, Field } from "./fields.tsx";
import { Press } from "./gestures.tsx";
import { messageMoves, scheduleTo } from "./moves.ts";
import type { Link, Node } from "./types.ts";

export interface Ctx {
  screen: string;
  follow: (link: Link) => void;
  href: (link: Link) => string | undefined;
  go: (to: string) => void;
  toast: (text: string) => void;
  menu: (items: [string, () => void][], title?: string) => void;
  run: (action: Action, key: string) => void;
  gone: (key: string) => boolean;
  /** поточний стан перемикача, якщо його змінювали */
  checked: (node: Node) => boolean;
  toggle: (node: Node, group: Node[]) => void;
  /** скільки разів виконано локальну дію */
  count: (key: string) => number;
  act: (key: string) => void;
  revealed: boolean;
}

// кнопки редактора: розмітка навколо виділеного в полі того самого екрана
const MD: [string, string?, string?][] = [
  ["Жирний", "**", "**"], ["Курсив", "_", "_"], ["Заголовок", "## ", ""], ["Список", "- ", ""],
  ["Чекліст", "- [ ] ", ""], ["Посилання", "[", "](url)"], ["Вкласти файл"], ["Згадати"],
];
function format(index: string, toast: Ctx["toast"]) {
  const [name, a, b] = MD[Number(index)] ?? [index];
  const t = document.querySelector<HTMLTextAreaElement>("main textarea");
  if (!t || a === undefined) return toast(name);
  const from = t.selectionStart;
  const to = t.selectionEnd;
  const next = t.value.slice(0, from) + a + t.value.slice(from, to) + b + t.value.slice(to);
  // подія input, щоб поле зберегло зміну
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(t, next);
  t.dispatchEvent(new Event("input", { bubbles: true }));
  t.focus();
  t.setSelectionRange(from + a.length, to + a.length);
}

/** Назва переходу без ID екрана: читач і меню не мають озвучувати «MSG-02». */
const nameOf = (n: Node) =>
  n.l?.to === "more" ? "Інші дії" : n.l?.to.startsWith("sheet:") ? "Створити" : (n.label?.replace(/^[A-Z]{3,4}-\d{2,3} /, "") ?? "Дія");

/** Меню рядка: ті самі дії, що й у свайпа, та «Відкрити». */
export function rowMenu(n: Node, ctx: Ctx) {
  const swipe = SWIPE[ctx.screen];
  if (!swipe || !n.l) return undefined;
  const all = [...swipe.right, ...swipe.left].filter((a, i, list) => list.findIndex((o) => o.label === a.label) === i);
  return () =>
    ctx.menu(
      [...all.map((a): [string, () => void] => [a.label, () => ctx.run(a, `${ctx.screen}:${n.r.join()}`)]), ["Відкрити", () => ctx.follow(n.l!)]],
      nameOf(n),
    );
}

const ALIGN: Record<string, string> = {
  MIN: "flex-start",
  CENTER: "center",
  MAX: "flex-end",
  SPACE_BETWEEN: "space-between",
  BASELINE: "baseline",
};

function style(n: Node, parent: Node | undefined): CSSProperties {
  const s: CSSProperties = { opacity: n.o, boxSizing: "border-box" };
  if (n.i) return { ...s, width: n.r[2], height: n.r[3], flexShrink: 0 };
  const [x, y, w, h] = n.r ?? [0, 0, 0, 0];
  const along = parent?.d;
  if (n.abs && parent) {
    const [px, py, , ph] = parent.r ?? [0, 0, 0, 0];
    // на всю висоту батька — тягнеться з вікном, а не з макетом
    Object.assign(s, { position: "absolute", left: x - px, top: y - py, width: w, ...(h === ph ? { bottom: 0 } : n.n === "Community rail" ? { bottom: ph - (y - py) - h } : { height: h }) });
  } else if (parent && !along) {
    const [px, py] = parent.r ?? [0, 0];
    Object.assign(s, { position: "absolute", left: x - px, top: y - py, width: w, height: h });
  } else {
    const main = along === "row" ? n.sh : n.sv;
    const cross = along === "row" ? n.sv : n.sh;
    if (main === "FILL") Object.assign(s, { flex: "1 1 0", minWidth: 0, minHeight: 0 });
    else s.flexShrink = 0;
    if (cross === "FILL") s.alignSelf = "stretch";
    // розмір відомий лише коли вузол не розтягується і не тягнеться за вмістом
    if (n.sh === "FIXED" && n.r) s.width = w;
    if (n.sv === "FIXED" && n.r) s.height = h;
  }
  // вміст, вищий за екран, прокручується, а не налазить на навігацію
  if (n.n === "Content") Object.assign(s, { minHeight: 0, overflowY: "auto", flexShrink: 1 });
  if (n.t === undefined) {
    s.background = n.bg;
    if (n.bd) s.boxShadow = `inset 0 0 0 ${n.bd[1]}px ${n.bd[0]}`;
    if (n.rad) s.borderRadius = n.rad.map((v) => `${v}px`).join(" ");
    if (n.round) s.borderRadius = "50%";
    if (n.d)
      Object.assign(s, {
        display: "flex",
        flexDirection: n.d,
        gap: n.g,
        padding: n.p?.map((v) => `${v}px`).join(" "),
        justifyContent: ALIGN[n.jc ?? "MIN"],
        alignItems: ALIGN[n.ai ?? "MIN"],
      });
    else if (n.ch) s.position ??= "relative";
  }
  // опора для накладених дітей
  if (n.ch?.some((c) => c.abs)) s.position ??= "relative";
  return s;
}

export function Icon({ name, color }: { name: string; color?: string }) {
  return (
    <span
      aria-hidden
      className="block size-full"
      style={{ color }}
      dangerouslySetInnerHTML={{ __html: (icons as Record<string, string>)[name] ?? "" }}
    />
  );
}

const someText = (n: Node, s: string): boolean => Boolean(n.t?.startsWith(s)) || (n.ch?.some((c) => someText(c, s)) ?? false);
const hasText = (n: Node): boolean => Boolean(n.t) || (n.ch?.some(hasText) ?? false);

const adder = (n: Node): Node | undefined =>
  LOCAL[n.l?.to ?? ""] === "add" ? n : n.ch?.map(adder).find(Boolean);
/** Копія рядка з порожнім написом; лишає лише поля вводу й перемикачі. */
const blank = (n: Node, i: number): Node => ({
  ...n,
  r: [n.r[0], n.r[1] + (i + 1) * n.r[3], n.r[2], n.r[3]],
  l: n.l && (n.l.k === "field" || n.l.k === "area") ? { ...n.l, v: "" } : n.l?.to === "toggle" ? { ...n.l, t: undefined } : undefined,
  t: n.t === undefined ? undefined : n.t.length > 1 ? "Новий пункт" : n.t,
  ch: n.ch?.map((c) => blank(c, i)),
});
/** Дописує перед кнопкою «Додати» стільки рядків, скільки разів її натиснули. */
function grown(list: Node[], ctx: Ctx): Node[] {
  let out = list;
  list.forEach((c) => {
    const link = adder(c);
    const k = out.indexOf(c);
    if (!link || k < 1) return;
    const times = ctx.count(`${ctx.screen}:${link.r.join()}`);
    if (!times) return;
    const copies = (of: Node) => Array.from({ length: times }, (_, i) => blank(of, i));
    // новий пункт іде в найближчий список із прапорцями, а не в сусідню картку
    const g = out.slice(0, k).findLastIndex((n) => n.ch?.at(-1)?.role === "checkbox");
    if (g < 0) out = out.toSpliced(k, 0, ...copies(out[k - 1]!));
    else {
      const group = out[g]!, rows = [...group.ch!, ...copies(group.ch!.at(-1)!)];
      const grow = (rows.length - group.ch!.length) * group.ch!.at(-1)!.r[3];
      out = out.with(g, { ...group, r: [group.r[0], group.r[1], group.r[2], group.r[3] + grow], sv: "HUG", ch: rows });
    }
  });
  return out;
}

/** caption — видимий підпис перед вузлом: назва поля для читача екрана. */
export function View({ n, parent, ctx, caption }: { n: Node; parent?: Node; ctx: Ctx; caption?: string }) {
  const on = n.role ? ctx.checked(n) : undefined;
  if (on !== undefined && on !== n.checked) {
    // контрол у протилежному стані береться зі зразка
    const swap = (k: Node): Node => {
      const m = /^(Shad(?:Switch|Checkbox|Radio))\/(On|Off)$/.exec(k.set ?? "");
      const sample = m && (controls as unknown as Record<string, Node>)[`${m[1]}/${on ? "On" : "Off"}`];
      return sample || { ...k, ch: k.ch?.map(swap) };
    };
    n = { ...n, checked: on, ch: n.ch?.map(swap) };
  }
  const s = style(n, parent);
  const link = n.l;
  let body: ReactNode;
  const key = `${ctx.screen}:${n.r.join()}`;
  if (link?.k === "input")
    return (
      <Composer
        key={key} id={key} kind="input" hint={link.v ?? ""} style={s}
        menu={ctx.menu} schedule={() => ctx.go(scheduleTo(ctx.screen))} mention={() => ctx.toast("Почніть вводити імʼя учасника")}
      />
    );
  if (link && (link.k === "field" || link.k === "area"))
    {
    const secret = /^[•●][•● ]*$/.test(link.v ?? "");
    return (
      <Field
        key={key} id={key} kind={link.k} label={caption} hint={secret ? "demo-password" : (link.v ?? "")} style={s}
        mask={secret && !ctx.revealed ? link.v : undefined}
      />
    );
  }
  if (n.t !== undefined)
    body = n.t;
  else if (n.i) body = <Icon name={n.i} color={n.c} />;
  else
    body =
      n.ch &&
      grown(n.ch, ctx).map((c, k, list) => (
        <View key={k} n={c} parent={n} ctx={ctx} caption={list[k - 1]?.t ?? caption} />
      ));
  if (n.t !== undefined)
    Object.assign(s, {
      fontSize: n.fs,
      fontWeight: n.fw,
      color: n.c,
      textAlign: n.ta,
      lineHeight: 1.3,
      whiteSpace: n.sh === "HUG" ? "pre" : "pre-wrap",
      overflowWrap: "anywhere",
      width: n.sh === "HUG" ? undefined : s.width,
      height: undefined,
    });
  if (link?.k === "md")
    return (
      <button type="button" aria-label={MD[Number(link.v)]?.[0]} style={s} onMouseDown={(e) => e.preventDefault()} onClick={() => format(link.v!, ctx.toast)}>
        {body}
      </button>
    );
  const local = link && LOCAL[link.to];
  const pressed = local === "press" && ctx.count(key) % 2 === 1;
  if (pressed) Object.assign(s, { background: "var(--accent)", boxShadow: "inset 0 0 0 2px var(--primary)" });
  if (!link || link.to === "")
    return (
      <div style={s} data-layer={n.set}>
        {body}
      </div>
    );
  const moves = link.k === "msg" ? messageMoves(ctx.screen, n.r[0] > 60) : null;
  // перегляд без вступу: повідомлення — лише текст
  if (link.k === "msg" && !moves)
    return (
      <div style={s} data-layer={n.set}>
        {body}
      </div>
    );
  const message = moves !== null;
  const note = link.k === "card" && (ctx.screen === "NOTE-01" || ctx.screen === "NOTE-02");
  const folder = link.k === "seg" && link.to === "CHL-05";
  const swipe = link.k === "row" || link.k === "card" ? SWIPE[ctx.screen] : undefined;
  if (message || note || folder || swipe)
    return (
      <Press
        style={s}
        href={ctx.href(link) ?? "#"}
        layer={n.set}
        label={message ? "Повідомлення: дії" : hasText(n) ? undefined : nameOf(n)}
        swipe={swipe}
        message={message ? { reply: () => ctx.go(moves!.reply), react: () => ctx.toast("Реакцію 👍 додано") } : undefined}
        open={() => ctx.follow(link)}
        // своє повідомлення притиснуте праворуч і має інше меню
        // голосове має власне меню з розшифровкою (REQ-CHAT-036)
        hold={message ? () => ctx.go(moves!.hold === "MSG-48" && someText(n, "Голосове повідомлення") ? "MSG-58" : moves!.hold) : note ? () => ctx.go("NOTE-03") : folder ? () => ctx.go("CHL-14") : rowMenu(n, ctx)}
        delay={message ? 450 : 500}
        gone={ctx.gone(key)}
        run={(a) => ctx.run(a, key)}
      >
        {body}
      </Press>
    );
  // мала ціль дістає зону дотику 44×44
  const small = n.r[2] < 44 || n.r[3] < 44;
  // дія без адреси — кнопка, а не посилання
  const role = n.role ?? (ctx.href(link) ? undefined : "button");
  return (
    <a
      className={small ? "hit" : undefined}
      aria-pressed={local === "press" ? pressed : undefined}
      onKeyDown={(e) => {
        if (!role || e.key !== " ") return;
        e.preventDefault();
        e.currentTarget.click();
      }}
      href={ctx.href(link) ?? "#"}
      role={role}
      aria-checked={n.role ? n.checked : undefined}
      aria-label={n.role || !hasText(n) ? nameOf(n) : undefined}
      data-layer={n.set}
      style={{ ...s, cursor: "pointer", position: s.position ?? (small ? "relative" : undefined) }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        // вибір, що веде на інший екран, показує той екран; решта перемикається на місці
        if (n.role && (link.to === "toggle" || (n.role === "radio" && link.to === "back") || /^(theme|palette):/.test(link.to)))
          ctx.toggle(n, parent?.ch ?? []);
        if (local) ctx.act(key);
        else if (link.to !== "toggle") ctx.follow(link);
      }}
    >
      {body}
    </a>
  );
}

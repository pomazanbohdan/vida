import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import type { Action, Swipe } from "./behaviour.ts";

const LAYOUT = ["flex", "flexShrink", "minWidth", "minHeight", "alignSelf", "width", "height", "position", "left", "top"] as const;

export interface PressProps {
  style: CSSProperties;
  label?: string;
  layer?: string;
  href: string;
  swipe?: Swipe;
  /** повідомлення: дотик нічого не відкриває, свайп ліворуч — відповідь */
  message?: { reply: () => void; react: () => void };
  open: () => void;
  /** утримання, права кнопка; для повідомлення ще Enter */
  hold?: () => void;
  delay?: number;
  /** рядок прибрано дією; «Скасувати» повертає */
  gone?: boolean;
  run: (action: Action) => void;
  children: ReactNode;
}

export function Press(p: PressProps) {
  const [dx, setDx] = useState(0);
  const s = useRef({ x: 0, y: 0, down: false, drag: false, held: false, timer: 0 });
  const box: Record<string, unknown> = {};
  const face: Record<string, unknown> = { ...p.style };
  if (p.swipe || p.message) {
    for (const k of LAYOUT) {
      box[k] = p.style[k];
      delete face[k];
    }
    face.width = "100%";
    face.height = box.height === undefined ? undefined : "100%";
  }
  const actions = p.swipe ? (dx > 0 ? p.swipe.right : p.swipe.left) : [];
  const run = (a: Action) => {
    setDx(0);
    p.run(a);
  };
  const hold = () => {
    s.current.held = true;
    p.hold?.();
  };
  const down = (e: PointerEvent) => {
    // права кнопка теж починає нове натискання
    Object.assign(s.current, { drag: false, held: false });
    if (e.button) return;
    Object.assign(s.current, { x: e.clientX, y: e.clientY, down: true, drag: false, held: false });
    if (p.hold) s.current.timer = window.setTimeout(hold, p.delay ?? 450);
  };
  const cancel = () => {
    clearTimeout(s.current.timer);
    s.current.down = false;
    setDx(0);
  };
  const move = (e: PointerEvent) => {
    const g = s.current;
    if (!g.down) return;
    // кнопку відпущено поза елементом
    if (!e.buttons) return void cancel();
    const x = e.clientX - g.x;
    const y = e.clientY - g.y;
    if (!g.drag) {
      if (Math.abs(x) < 8 || Math.abs(x) < Math.abs(y)) {
        if (Math.abs(y) > 8) clearTimeout(g.timer);
        return;
      }
      clearTimeout(g.timer);
      if (!p.swipe && !p.message) return;
      g.drag = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setDx(p.message ? Math.min(0, Math.max(x, -72)) : x);
  };
  const up = (e: PointerEvent) => {
    const g = s.current;
    clearTimeout(g.timer);
    g.down = false;
    if (!g.drag) return;
    const x = e.clientX - g.x;
    const done = e.type === "pointerup";
    if (p.message) {
      setDx(0);
      if (done && x < -48) p.message.reply();
      return;
    }
    const list = x > 0 ? p.swipe!.right : p.swipe!.left;
    if (done && Math.abs(x) > e.currentTarget.clientWidth * 0.62) run(list[0]!);
    else setDx(done && Math.abs(x) > 48 ? Math.sign(x) * list.length * 76 : 0);
  };
  const link = (
    <a
      href={p.href}
      role={p.href === "#" && !p.message ? "button" : undefined}
      onKeyDown={(e) => {
        if (e.key !== " " || p.href !== "#") return;
        e.preventDefault();
        e.currentTarget.click();
      }}
      draggable={false}
      aria-label={p.label}
      data-layer={p.layer}
      data-press={p.swipe ? "swipe" : p.message ? "message" : "hold"}
      style={{ ...(face as CSSProperties), cursor: "pointer", transform: dx ? `translateX(${dx}px)` : undefined, touchAction: "pan-y", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={() => s.current.down && !s.current.drag && cancel()}
      onContextMenu={(e) => {
        if (!p.hold) return;
        e.preventDefault();
        clearTimeout(s.current.timer);
        if (!s.current.held) hold();
      }}
      onDoubleClick={p.message?.react}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const g = s.current;
        if (g.drag || g.held) return void Object.assign(g, { drag: false, held: false });
        if (p.message) return void (e.detail === 0 && p.hold?.());
        if (dx) return setDx(0);
        p.open();
      }}
    >
      {p.children}
    </a>
  );
  if (!p.swipe && !p.message) return link;
  if (p.gone) return null;
  return (
    <div style={{ ...(box as CSSProperties), position: (box.position as "absolute") ?? "relative", overflow: "hidden", display: "flex", flexDirection: "column", flexShrink: (box.flexShrink as number) ?? 0 }}>
      {dx !== 0 && (
        <div className={`absolute inset-0 flex ${dx > 0 ? "justify-start" : "justify-end"}`}>
          {p.message ? (
            <span aria-hidden className="self-center px-4">↩</span>
          ) : (
            // ліворуч перша дія стоїть біля краю
            (dx > 0 ? actions : actions.toReversed()).map((a) => (

              <button
                type="button"
                key={a.label}
                onClick={() => run(a)}
                className="w-[76px] shrink-0 text-xs font-semibold text-(--primaryForeground)"
                style={{ background: a.remove ? "var(--destructive)" : a === actions[0] ? "var(--primary)" : "var(--mutedForeground)" }}
              >
                {a.label}
              </button>
            ))
          )}
        </div>
      )}
      {link}
    </div>
  );
}

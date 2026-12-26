import type { CSSProperties, ReactNode } from "react";
import icons from "./generated/icons.json";
import type { Link, Node } from "./types.ts";

export interface Ctx {
  follow: (link: Link) => void;
  href: (link: Link) => string | undefined;
  toggled: (key: string) => boolean;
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
  if (parent && !along) {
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

const hasText = (n: Node): boolean => Boolean(n.t) || (n.ch?.some(hasText) ?? false);

export function View({ n, parent, ctx }: { n: Node; parent?: Node; ctx: Ctx }) {
  const s = style(n, parent);
  const link = n.l;
  let body: ReactNode;
  if (link && ["input", "field", "area"].includes(link.k)) {
    const Field = link.k === "area" ? "textarea" : "input";
    return (
      <Field
        aria-label={link.v || "Поле вводу"}
        placeholder={link.v}
        style={{ ...s, padding: "0 14px", color: "var(--foreground)" }}
      />
    );
  }
  if (n.t !== undefined)
    body = n.t;
  else if (n.i) body = <Icon name={n.i} color={n.c} />;
  else body = n.ch?.map((c, k) => <View key={k} n={c} parent={n} ctx={ctx} />);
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
  if (!link || link.to === "")
    return (
      <div style={s} data-layer={n.set}>
        {body}
      </div>
    );
  return (
    <a
      href={ctx.href(link) ?? "#"}
      role={n.role}
      aria-checked={n.role ? n.checked : undefined}
      aria-label={n.role || !hasText(n) ? (n.label ?? "Дія") : undefined}
      data-layer={n.set}
      style={{ ...s, cursor: "pointer" }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        ctx.follow(link);
      }}
    >
      {body}
    </a>
  );
}

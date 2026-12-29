import { createContext, useContext, useState, type CSSProperties } from "react";

export const FormValidation = createContext<{
  ids: string[];
  invalid: number;
  required: number[];
  editing: boolean;
} | null>(null);

/** Чернетки й надіслане переживають перезавантаження; паролі не зберігаються. */
const KEY = "vida:text";
function load(): { drafts: [string, string][]; sent: [string, [string, string][]][] } {
  try {
    return { drafts: [], sent: [], ...JSON.parse(localStorage.getItem(KEY) ?? "null") };
  } catch {
    return { drafts: [], sent: [] };
  }
}
const stored = load();
export const drafts = new Map<string, string>(stored.drafts);
const sent = new Map<string, [string, string][]>(stored.sent);
const secret = new Set<string>();
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ drafts: [...drafts].filter(([id]) => !secret.has(id)), sent: [...sent] }));
  } catch {
    // сховище заповнене чи заборонене: демо працює далі без збереження
  }
}
const HINT = /знак|Щонайменше|Ім.я|Чат|Стікер|vida:|Нова|Оберіть|Додати|6 цифр/;

interface FieldProps {
  id: string;
  kind: string;
  hint: string;
  style: CSSProperties;
  label?: string;
  /** прихований пароль: що показати замість порожнього поля */
  mask?: string;
}

export function Field({ id, kind, hint, style, label, mask }: FieldProps) {
  const form = useContext(FormValidation);
  const index = form?.ids.indexOf(id) ?? -1;
  const invalid = form?.invalid === index;
  const [value, setValue] = useState(() => {
    const existing = drafts.get(id);
    if (existing !== undefined) return existing;
    if (form?.editing && !invalid) return hint;
    return kind === "area" && !HINT.test(hint) && !hint.endsWith("…") ? hint : "";
  });
  const set = (v: string) => {
    if (mask !== undefined || /пароль|PIN|6 цифр|знак/i.test(`${label ?? ""} ${hint}`)) secret.add(id);
    drafts.set(id, v);
    setValue(v);
    save();
  };
  const Tag = kind === "area" ? "textarea" : "input";
  return (
    <Tag
      aria-required={form?.required.includes(index) || undefined}
      aria-invalid={form ? invalid : undefined}
      aria-describedby={invalid ? "name-error" : undefined}
      aria-label={label || hint || "Поле вводу"}
      placeholder={mask ?? hint}
      type={mask === undefined ? undefined : "password"}
      value={value}
      style={{ ...style, padding: kind === "area" ? 12 : "0 14px", color: "var(--foreground)", resize: "none" }}
      onChange={(e) => set(e.target.value)}
      // фокус показує наявне значення, крім підказок
      onFocus={() => !form && kind === "field" && !drafts.has(id) && !HINT.test(hint) && set(hint)}
    />
  );
}

interface ComposerProps extends FieldProps {
  menu: (items: [string, () => void][]) => void;
  schedule: () => void;
  mention: () => void;
}

export function Composer({ id, hint, style, menu, schedule, mention }: ComposerProps) {
  const [value, setValue] = useState(() => drafts.get(id) ?? "");
  const [list, setList] = useState(() => sent.get(id) ?? []);
  const set = (v: string) => {
    drafts.set(id, v);
    setValue(v);
    save();
  };
  const post = (note: string) => {
    const next = [...list, [value, note] as [string, string]];
    sent.set(id, next.slice(-3));
    setList(next);
    set("");
  };
  const normal = "зараз · на пристрої";
  return (
    <div className="relative flex items-center gap-1" style={style}>
      {list.length > 0 && (
        <div className="pointer-events-none absolute right-0 bottom-full z-10 mb-3 flex w-3/4 flex-col items-end gap-1">
          {list.slice(-3).map(([text, note], i) => (
            <p key={i} className="max-w-full rounded-2xl bg-(--primary) px-3 py-1.5 text-[13px] wrap-anywhere text-(--primaryForeground)">
              {text}
              <small className="block text-[11px] opacity-85">{note}</small>
            </p>
          ))}
        </div>
      )}
      <input
        aria-label="Повідомлення"
        placeholder={hint}
        value={value}
        className="h-full min-w-0 flex-1 px-3.5"
        onChange={(e) => {
          set(e.target.value);
          if (e.target.value.endsWith("@")) mention();
        }}
        onKeyDown={(e) => e.key === "Enter" && value && post(normal)}
      />
      {value && (
        <button
          type="button"
          aria-label="Способи надсилання"
          className="size-11 shrink-0 rounded-full bg-(--primary) text-lg text-(--primaryForeground)"
          onClick={() =>
            menu([
              ["Надіслати", () => post(normal)],
              ["Надіслати без звуку", () => post("зараз · без звуку")],
              ["Запланувати", schedule],
            ])
          }
        >
          ➤
        </button>
      )}
    </div>
  );
}

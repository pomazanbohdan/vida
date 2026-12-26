// Значок PWA «Паросток»: дві половини листка як V, у SVG та PNG (без залежностей і системних шрифтів).
import { deflateSync } from "node:zlib";

type Point = [number, number];
type Curve = [Point, Point, Point, Point];
const BG = [0x1f, 0x2a, 0x44] as const;
const RADIUS = 112;
const at = (x: number, y: number): Point => [(x * 512) / 96, (y * 512) / 96];

/** Листок: дві кубічні криві від стебла до вістря й назад. */
const LEAVES: { color: readonly [number, number, number]; curves: Curve[] }[] =
  [
    {
      color: [0x8f, 0xd3, 0xb6],
      curves: [
        [at(48, 80), at(24, 70), at(18, 48), at(22, 24)],
        [at(22, 24), at(40, 30), at(48, 46), at(48, 80)],
      ],
    },
    {
      color: [0x4f, 0xae, 0x8a],
      curves: [
        [at(48, 80), at(72, 70), at(78, 48), at(74, 24)],
        [at(74, 24), at(56, 30), at(48, 46), at(48, 80)],
      ],
    },
  ];

const hex = (c: readonly number[]) =>
  "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
const num = (p: Point) => p.map((v) => +v.toFixed(1)).join(" ");

export const iconSvg = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${RADIUS}" fill="${hex(BG)}"/>${LEAVES.map(
    (l) =>
      `<path d="M${num(l.curves[0]![0])}${l.curves.map(([, a, b, c]) => `C${num(a)} ${num(b)} ${num(c)}`).join("")}Z" fill="${hex(l.color)}"/>`,
  ).join("")}</svg>`;

const SHAPES = LEAVES.map((l) => ({
  color: l.color,
  points: l.curves.flatMap(([a, b, c, d]) =>
    Array.from({ length: 24 }, (_, i): Point => {
      const t = i / 24;
      const u = 1 - t;
      const k = (j: 0 | 1) =>
        u * u * u * a[j] +
        3 * u * u * t * b[j] +
        3 * u * t * t * c[j] +
        t * t * t * d[j];
      return [k(0), k(1)];
    }),
  ),
}));

const inPolygon = (points: Point[], x: number, y: number) =>
  points.reduce((inside, [ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length]!;
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax
      ? !inside
      : inside;
  }, false);

const inTile = (x: number, y: number) =>
  Math.hypot(
    Math.max(RADIUS - x, x - 512 + RADIUS, 0),
    Math.max(RADIUS - y, y - 512 + RADIUS, 0),
  ) <= RADIUS;

function chunk(type: string, data: Uint8Array) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(Bun.hash.crc32(body), body.length + 4);
  return out;
}

/** RGBA PNG зі згладжуванням 3×3. */
export function iconPng(size: number, rounded = true): Uint8Array {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      let tile = 0;
      const sum = [0, 0, 0];
      for (let s = 0; s < 9; s++) {
        const x = ((px + ((s % 3) + 0.5) / 3) * 512) / size;
        const y = ((py + (Math.floor(s / 3) + 0.5) / 3) * 512) / size;
        if (!rounded || inTile(x, y)) tile++;
        const color =
          SHAPES.find((l) => inPolygon(l.points, x, y))?.color ?? BG;
        color.forEach((c, i) => (sum[i]! += c));
      }
      const o = py * (size * 4 + 1) + 1 + px * 4;
      sum.forEach((c, i) => (raw[o + i] = Math.round(c / 9)));
      raw[o + 3] = Math.round((255 * tile) / 9);
    }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 6], 8); // 8 біт, RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", new Uint8Array()),
  ]);
}

// Значок PWA: та сама «V» на бірюзовому тлі у SVG та PNG (без залежностей і системних шрифтів).
import { deflateSync } from "node:zlib";

const V = [[136, 144], [200, 144], [256, 300], [312, 144], [376, 144], [288, 376], [224, 376]] as const;
const BG = [0x0f, 0x6b, 0x70] as const;
const RADIUS = 112;

export const iconSvg = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${RADIUS}" fill="#0f6b70"/><path d="M${V.join("L")}Z" fill="#fff"/></svg>`;

const inV = (x: number, y: number) =>
  V.reduce((inside, [ax, ay], i) => {
    const [bx, by] = V[(i + 1) % V.length]!;
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !inside : inside;
  }, false);

const inTile = (x: number, y: number) =>
  Math.hypot(Math.max(RADIUS - x, x - 512 + RADIUS, 0), Math.max(RADIUS - y, y - 512 + RADIUS, 0)) <= RADIUS;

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
      let letter = 0;
      for (let s = 0; s < 9; s++) {
        const x = ((px + ((s % 3) + 0.5) / 3) * 512) / size;
        const y = ((py + (Math.floor(s / 3) + 0.5) / 3) * 512) / size;
        if (!rounded || inTile(x, y)) tile++;
        if (inV(x, y)) letter++;
      }
      const at = py * (size * 4 + 1) + 1 + px * 4;
      BG.forEach((c, i) => (raw[at + i] = Math.round(c + ((255 - c) * letter) / 9)));
      raw[at + 3] = Math.round((255 * tile) / 9);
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

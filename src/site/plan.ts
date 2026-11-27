// The floor plan: where each letter of HOP ON stands, where the puffer (the
// full stop) sits, and the five camera positions the scroll moves between.
// One row on a wide screen, two rows on a phone.
import { DEPTH, letter, type Outline } from './geo';

export const WORD = 'HOP ON';
export const STOPS = ['surface', 'twilight', 'midnight', 'abyss', 'trench'] as const;
export type StopName = (typeof STOPS)[number];
export const stopIndex = (n: StopName) => STOPS.indexOf(n);

/** The water at each stop: the sweep, the type on it, and how much daylight is left. Taken from Krillion's own depth zones. */
export const WATER: Record<StopName, { depth: number; zone: string; paper: string; ink: string; soft: string; light: number }> = {
  surface: { depth: 0, zone: 'Surface', paper: '#d9f1ec', ink: '#06222e', soft: '#2f5866', light: 1 },
  twilight: { depth: 200, zone: 'Twilight zone', paper: '#86c9d2', ink: '#05202b', soft: '#1d4a58', light: 0.86 },
  midnight: { depth: 1000, zone: 'Midnight zone', paper: '#10546c', ink: '#eaf5f2', soft: '#a9cdd0', light: 0.62 },
  abyss: { depth: 4000, zone: 'Abyssal zone', paper: '#082f42', ink: '#eaf5f2', soft: '#9dc3c8', light: 0.46 },
  trench: { depth: 10994, zone: 'Hadal zone', paper: '#041a26', ink: '#eaf5f2', soft: '#93b9bf', light: 0.36 },
};

export type V3 = [number, number, number];
export type Frame = { x0: number; x1: number; y0: number; y1: number };
/** A camera position as a photographer would say it: what it looks at, from where (az, el in degrees), how much must fit (w by h metres), the lens, and where on screen. */
export type Shot = { at: V3; az: number; el: number; w: number; h: number; fov: number; frame: Frame };
export type Home = { ch: string; o: Outline; x: number; y: number; z: number };

/** The puffer at rest is the size of the full stop it replaces. */
export const PUFF = { r: 0.34, big: 2.35 };

export type Plan = {
  phone: boolean;
  letters: Home[];
  puffer: { x: number; y: number; z: number };
  cx: number; x0: number; x1: number;
  shots: Record<StopName, Shot>;
};

const TRACK = 0.12, SPACE = 0.7;

function row(text: string, x0: number, z: number, out: Home[]): number {
  let pen = x0;
  for (const ch of text) {
    if (ch === ' ') { pen += SPACE; continue; }
    const o = letter(ch);
    out.push({ ch, o, x: pen + o.adv / 2, y: o.h / 2, z });
    pen += o.adv + (ch === 'H' ? 0.04 : TRACK);
  }
  return pen - TRACK;
}
const width = (t: string) => t.split('').reduce((s, ch) => s + (ch === ' ' ? SPACE : letter(ch).adv + TRACK), 0) - TRACK;
const DOT = PUFF.r * 2 + 0.16;

export function makePlan(phone: boolean): Plan {
  const letters: Home[] = [];
  if (!phone) {
    const w = width(WORD) + DOT, x0 = -w / 2;
    const end = row(WORD, x0, 0, letters);
    const puffer = { x: end + 0.16 + PUFF.r, y: PUFF.r, z: 0 };
    const x1 = puffer.x + PUFF.r, cx = 0;
    const L = (i: number) => letters[i];
    const R: Frame = { x0: 0.47, x1: 0.985, y0: 0.07, y1: 0.95 };
    const shots: Record<StopName, Shot> = {
      surface: { at: [cx, 1.02, 0], az: -8, el: 6, w: w + 0.9, h: 2.5, fov: 15, frame: { x0: 0.06, x1: 0.94, y0: 0.2, y1: 0.68 } },
      // Close on the H, from the left, the rest of the word running away.
      twilight: { at: [L(0).x + 0.9, 1.1, 0], az: -42, el: 5, w: 3.4, h: 2.6, fov: 30, frame: R },
      // Down on the floor between HOP and ON, looking up: the two sides of the match.
      midnight: { at: [(L(2).x + L(3).x) / 2, 1.5, DEPTH / 2], az: 10, el: -16, w: 3.0, h: 3.0, fov: 50, frame: R },
      // Close on the puffer at the end of the line.
      abyss: { at: [puffer.x - 0.55, 0.62, 0], az: 30, el: 13, w: 2.9, h: 2.3, fov: 28, frame: R },
      // Straight down on the whole word, the door to the party underneath.
      trench: { at: [cx, 0.3, -0.3], az: -4, el: 58, w: w + 1.8, h: 4.4, fov: 20, frame: { x0: 0.04, x1: 0.96, y0: 0.06, y1: 0.52 } },
    };
    return { phone, letters, puffer, cx, x0, x1, shots };
  }

  // Phone: HOP behind, ON and the puffer in front, seen through a band at the top of the screen.
  const back = -3.6;
  const wh = width('HOP'), wo = width('ON') + DOT;
  row('HOP', -wh / 2, back, letters);
  const end = row('ON', -wo / 2, 0, letters);
  const puffer = { x: end + 0.16 + PUFF.r, y: PUFF.r, z: 0 };
  const x0 = -Math.max(wh, wo) / 2, x1 = Math.max(wh, wo) / 2, cx = 0;
  const L = (i: number) => letters[i];
  const W: Frame = { x0: 0.04, x1: 0.96, y0: 0.08, y1: 0.94 };
  const shots: Record<StopName, Shot> = {
    surface: { at: [cx, 0.9, back / 2], az: -5, el: 31, w: Math.max(wh, wo) + 0.7, h: 4.3, fov: 22, frame: W },
    twilight: { at: [L(0).x + 0.6, 1.0, back], az: -32, el: 30, w: 3.4, h: 2.8, fov: 36, frame: W },
    midnight: { at: [L(3).x + 0.3, 1.4, DEPTH / 2], az: 6, el: -12, w: 2.6, h: 3.0, fov: 50, frame: W },
    abyss: { at: [puffer.x - 0.4, 0.6, 0], az: 26, el: 16, w: 2.6, h: 2.2, fov: 34, frame: W },
    trench: { at: [cx, 0.3, back / 2], az: -4, el: 60, w: Math.max(wh, wo) + 1.4, h: 6.2, fov: 26, frame: W },
  };
  return { phone, letters, puffer, cx, x0, x1, shots };
}

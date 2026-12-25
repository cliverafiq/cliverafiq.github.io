import { NODES, put, WIRES } from '../geometry';
import { letter } from '../lettering';
import { type Scene, setLamp } from '../scene';

/** The resistor color code, 0 to 9. The name has ten letters, so each gets a digit. */
export const RESISTOR = ['#1b1d20', '#80451f', '#dd2822', '#ff6f12', '#ffbe0b', '#0f9d53', '#1c5ce6', '#8438d6', '#8b939c', '#ffffff'] as const;

const oneLine = letter([{ text: 'Clive', x: 0, y: 0 }, { text: 'Rafiq', x: 25, y: 0 }]);
const twoLines = letter([{ text: 'Clive', x: 0, y: 11 }, { text: 'Rafiq', x: 0, y: 0 }]);

/** Holes across and down that the name needs, with room round it. Shared with the board in the page's CSS. */
export const NAME_WIDE = { columns: 50, rows: 14 };
export const NAME_TALL = { columns: 26, rows: 25 };

interface Size { columns: number; rows: number }
export const holeSize = (halfWidth: number, halfHeight: number, size: Size) => Math.min((halfWidth * 2) / size.columns, (halfHeight * 2) / size.rows);

/** Where lettering's own origin lands when hole `centre` sits in the middle of the stage. Whole holes keep it on the board. */
export function onStage(centre: readonly [number, number], halfWidth: number, halfHeight: number, size: Size) {
  const hole = holeSize(halfWidth, halfHeight, size);
  return { hole, x: -centre[0] * hole, y: -centre[1] * hole };
}

export const isTall = (halfWidth: number, halfHeight: number) => halfWidth < halfHeight * 1.9;

export const nameScene: Scene = {
  colors: RESISTOR,
  // The same share of a hole whichever way the name is set.
  radius: (w, h) => holeSize(w, h, isTall(w, h) ? NAME_TALL : NAME_WIDE) * 0.42,
  plugged: true,
  draw(out, leds, { time, halfWidth, halfHeight }) {
    const tall = isTall(halfWidth, halfHeight);
    const text = tall ? twoLines : oneLine;
    const { hole, x, y } = onStage(tall ? [12, 8] : [25, 3], halfWidth, halfHeight, tall ? NAME_TALL : NAME_WIDE);
    // A pulse of current runs through the whole name, letter by letter, then rests.
    const pulse = ((time * 0.42) % 1.7) * (WIRES + 2) - 1;
    for (let w = 0; w < WIRES; w++) {
      const stroke = text.strokes[w]!;
      for (let n = 0; n < NODES; n++) {
        const p = stroke[n]!;
        const u = n / (NODES - 1);
        const near = pulse - (w + u);
        const bump = Math.exp(-near * near * 26) * hole * 0.42;
        const nodeUp = Math.sin(u * Math.PI);
        put(out, w, n, x + p[0] * hole, y + p[1] * hole + bump * nodeUp * 0.7, (p[2] ?? 0) * hole + bump * nodeUp + hole * 0.3 * nodeUp);
      }
    }
    text.dots.forEach((dot, i) => {
      const lit = Math.exp(-((pulse - ([2, 8][i]! + 0.6)) ** 2) * 3);
      setLamp(leds[i]!, x + dot[0] * hole, y + dot[1] * hole, hole * (0.78 + lit * 0.12), lit > 0.3 ? '#ff5a3c' : '#ff2a1a', hole * 0.5);
    });
  },
};

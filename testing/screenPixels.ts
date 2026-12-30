/**
 * The pixels of a rendered view tree, for tests of what stays on the screen (TASK-0160). Like the screen, it puts each
 * edge of a view on a whole screen pixel, so two views that meet in screen units may or may not meet in pixels. A turned
 * view is painted with soft edges, as Android paints it. It knows only what the picture of the page uses: views placed
 * absolutely with a background, `transform: rotate`, and an image, whose pixels the test gives.
 * @format
 */

/** Screen pixels to one screen unit on an A5 X2 (REF-0019). */
export const DENSITY = 1.875;

export type Screen = {width: number; height: number; grey: Float32Array};

type Box = {left: number; top: number; width: number; height: number};
export type Node = {type: string; props: Record<string, any>; children: (Node | string)[] | null};

const flat = (style: any): Record<string, any> => (Array.isArray(style) ? Object.assign({}, ...style.map(flat)) : style || {});

/** The grey (0 to 255) and the opacity of a background colour. */
function colourOf(colour: string): [number, number] {
  const rgba = colour.match(/^rgba\(0, 0, 0, ([\d.]+)\)$/);
  return rgba ? [0, Number(rgba[1])] : [parseInt(colour.slice(1, 3), 16), 1];
}

/**
 * Paints `node` and its children. `origin` is where the tree's top left corner lies on the screen, in units, and
 * `image` gives the grey of the page picture at a point in units from that corner.
 */
// Held here: in a test run each look-up of a global such as `Math` is slow, and the loops below make millions.
const {abs, ceil, cos: cosOf, floor, hypot, max, min, round: whole, sin: sinOf, PI} = Math;

export function paintScreen(
  node: Node,
  size: {width: number; height: number},
  image: (x: number, y: number) => number,
  origin = {x: 0, y: 0},
  /** Paint only these screen pixels, to save time; the others stay white. */
  clip?: {left: number; top: number; right: number; bottom: number},
): Screen {
  const d = DENSITY;
  const width = ceil((origin.x + size.width) * d);
  const height = ceil((origin.y + size.height) * d);
  const screen: Screen = {width, height, grey: new Float32Array(width * height).fill(255)};
  const fill = (box: Box, degrees: number, grey: (x: number, y: number) => number, alpha: number, round = false) => {
    const [l, t] = [whole(box.left * d), whole(box.top * d)];
    const [r, b] = [whole((box.left + box.width) * d), whole((box.top + box.height) * d)];
    const [cx, cy, hw, hh] = [(l + r) / 2, (t + b) / 2, (r - l) / 2, (b - t) / 2];
    const [cos, sin] = [cosOf((degrees * PI) / 180), sinOf((degrees * PI) / 180)];
    const reachX = abs(hw * cos) + abs(hh * sin);
    const reachY = abs(hw * sin) + abs(hh * cos);
    const samples = degrees === 0 ? 1 : 4;
    for (let y = max(0, clip?.top ?? 0, floor(cy - reachY)); y < min(height, clip?.bottom ?? height, ceil(cy + reachY)); y++) {
      for (let x = max(0, clip?.left ?? 0, floor(cx - reachX)); x < min(width, clip?.right ?? width, ceil(cx + reachX)); x++) {
        // A pixel whose middle is this far inside or outside needs no samples: all of it, or none.
        const [mx, my] = [x + 0.5 - cx, y + 0.5 - cy];
        const past = round ? hypot(mx, my) - hw : max(abs(mx * cos + my * sin) - hw, abs(my * cos - mx * sin) - hh);
        if (samples > 1 && past > 0.75) {
          continue;
        }
        const full = samples > 1 && past < -0.75;
        let inside = full ? samples * samples : 0;
        for (let j = 0; !full && j < samples; j++) {
          for (let i = 0; i < samples; i++) {
            const dx = x + (i + 0.5) / samples - cx;
            const dy = y + (j + 0.5) / samples - cy;
            if (round ? hypot(dx, dy) <= hw : abs(dx * cos + dy * sin) <= hw && abs(dy * cos - dx * sin) <= hh) {
              inside++;
            }
          }
        }
        if (inside > 0) {
          const a = (alpha * inside) / (samples * samples);
          const k = y * width + x;
          screen.grey[k] = screen.grey[k] * (1 - a) + grey((x + 0.5) / d, (y + 0.5) / d) * a;
        }
      }
    }
  };
  const walk = (n: Node | string, parent: Box, centred = false) => {
    if (typeof n === 'string') {
      return;
    }
    const s = flat(n.props.style);
    let box = parent;
    if (s.position === 'absolute') {
      const left = parent.left + (s.left ?? 0);
      const top = parent.top + (s.top ?? 0);
      box = {left, top, width: s.width ?? parent.left + parent.width - (s.right ?? 0) - left, height: s.height ?? parent.top + parent.height - (s.bottom ?? 0) - top};
    } else if (s.width !== undefined && s.height !== undefined) {
      // In a view that centres what it holds, as a grip does its dot.
      const off = (room: number) => (centred ? room / 2 : 0);
      box = {left: parent.left + off(parent.width - s.width), top: parent.top + off(parent.height - s.height), width: s.width, height: s.height};
    }
    if (n.type === 'Image') {
      fill(box, 0, (x, y) => image(x - origin.x, y - origin.y), 1);
    }
    if (s.backgroundColor) {
      const [grey, alpha] = colourOf(s.backgroundColor);
      const turn = s.transform?.[0]?.rotate;
      // A round dot, the only round view here.
      fill(box, turn ? parseFloat(turn) : 0, () => grey, alpha, !!s.borderRadius);
    }
    (n.children ?? []).forEach(c => walk(c, box, s.alignItems === 'center' && s.justifyContent === 'center'));
  };
  walk(node, {left: origin.x, top: origin.y, width: size.width, height: size.height});
  return screen;
}

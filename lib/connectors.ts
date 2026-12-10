export type Box = { left: number; top: number; width: number; height: number };
export type Point = [x: number, y: number];

/** The lines from one agent's panel to the next. */
export type Link = { from: Point; to: Point; paths: string[] };

const LOOP = 34;
const CORNER = 18;
/** Room for the arrowhead. */
const TIP = 6;

/** Works out the lines between panels, whether they sit in a row, a square or a column. */
export function connect(boxes: Box[]): Link[] {
  const inOneRow = boxes.every((box) => sameRow(box, boxes[0]));
  return boxes.slice(1).map((to, index) => {
    const routes = routesBetween(boxes[index], to, index, inOneRow);
    return { from: routes[0][0], to: routes[0].at(-1)!, paths: routes.map(roundedPath) };
  });
}

function routesBetween(a: Box, b: Box, index: number, inOneRow: boolean): Point[][] {
  if (!sameRow(a, b)) return [down(a, b)];
  if (!inOneRow) return [index === 0 ? over(a, b) : under(a, b), across(a, b, 0.5, 0.5)];
  // In a row, each gap is crossed differently, so the lines weave between the panels.
  return [
    [over(a, b), across(a, b, 0.8, 0.45)],
    [underThenIn(a, b)],
    [over(a, b), outThenUnder(a, b)],
  ][index];
}

const sameRow = (a: Box, b: Box): boolean => Math.abs(a.top - b.top) < 2;
const centre = ({ left, width }: Box): number => left + width / 2;
const right = ({ left, width }: Box): number => left + width;
const bottom = ({ top, height }: Box): number => top + height;
const gap = (a: Box, b: Box): number => (right(a) + b.left) / 2;

function over(a: Box, b: Box): Point[] {
  const y = a.top - LOOP;
  return [[centre(a), a.top], [centre(a), y], [centre(b), y], [centre(b), b.top - TIP]];
}

function under(a: Box, b: Box): Point[] {
  const y = bottom(a) + LOOP;
  return [[centre(a), bottom(a)], [centre(a), y], [centre(b), y], [centre(b), bottom(b) + TIP]];
}

function across(a: Box, b: Box, leave: number, enter: number): Point[] {
  const [out, into] = [a.top + a.height * leave, b.top + b.height * enter];
  return [[right(a), out], [gap(a, b), out], [gap(a, b), into], [b.left - TIP, into]];
}

function underThenIn(a: Box, b: Box): Point[] {
  const [y, into] = [bottom(a) + LOOP, b.top + b.height * 0.5];
  return [[centre(a), bottom(a)], [centre(a), y], [gap(a, b), y], [gap(a, b), into], [b.left - TIP, into]];
}

function outThenUnder(a: Box, b: Box): Point[] {
  const [out, y] = [a.top + a.height * 0.5, bottom(b) + LOOP];
  return [[right(a), out], [gap(a, b), out], [gap(a, b), y], [centre(b), y], [centre(b), bottom(b) + TIP]];
}

function down(a: Box, b: Box): Point[] {
  const y = (bottom(a) + b.top) / 2;
  return [[centre(a), bottom(a)], [centre(a), y], [centre(b), y], [centre(b), b.top - TIP]];
}

/** Joins points with straight lines, rounding each corner. */
export function roundedPath(points: Point[]): string {
  const steps = points.slice(1, -1).map((corner, index) => {
    const [before, after] = [points[index], points[index + 2]];
    const radius = Math.min(CORNER, distance(before, corner) / 2, distance(corner, after) / 2);
    return `L${at(towards(corner, before, radius))}Q${at(corner)} ${at(towards(corner, after, radius))}`;
  });
  return `M${at(points[0])}${steps.join("")}L${at(points.at(-1)!)}`;
}

const at = ([x, y]: Point): string => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`;
const distance = ([ax, ay]: Point, [bx, by]: Point): number => Math.hypot(bx - ax, by - ay);

function towards(from: Point, to: Point, length: number): Point {
  const total = distance(from, to);
  if (total === 0) return from;
  return [from[0] + ((to[0] - from[0]) * length) / total, from[1] + ((to[1] - from[1]) * length) / total];
}

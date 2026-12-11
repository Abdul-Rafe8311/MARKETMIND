import { DOT_GAP, landDots, MAP_ASPECT, placeOf, type Place } from "./world-map";

type Rgb = [number, number, number];
type Dot = Place & { tint: number; phase: number; twinkles: boolean };
type Arc = { from: Place; bend: Place; to: Place; delay: number };
type Size = { width: number; height: number };

/** How far the pointer is from the middle of the screen, from -1 to 1. */
export type Pointer = { x: number; y: number };

const CITIES = {
  losAngeles: placeOf(-118, 34),
  newYork: placeOf(-74, 41),
  recife: placeOf(-36, -8),
  london: placeOf(0, 51.5),
  dubai: placeOf(55, 25),
  mumbai: placeOf(73, 19),
  hongKong: placeOf(114, 22),
  tokyo: placeOf(139, 36),
  perth: placeOf(116, -32),
  sydney: placeOf(151, -34),
};

const ROUTES: [keyof typeof CITIES, keyof typeof CITIES][] = [
  ["losAngeles", "newYork"],
  ["newYork", "london"],
  ["newYork", "recife"],
  ["recife", "dubai"],
  ["london", "dubai"],
  ["mumbai", "perth"],
  ["london", "hongKong"],
  ["hongKong", "tokyo"],
  ["tokyo", "sydney"],
];

const TINTS = 10;
const NARROW = 768;
/** On a phone the map is wider than the screen, so its dots stay visible. */
const NARROW_WIDTH = 700;
const HEADER = 64;
const WAVE_SECONDS = 4;
const WAVE_REACH = 0.24;
const TRIP_SECONDS = 5;
const MOTES = 46;

/** Paints the hero's world map. Returns a function that paints the moment `seconds` in. */
export function createMapPainter(canvas: HTMLCanvasElement, size: Size): (seconds: number, pointer: Pointer) => void {
  const ratio = Math.min(window.devicePixelRatio, 2);
  canvas.width = size.width * ratio;
  canvas.height = size.height * ratio;
  const brush = canvas.getContext("2d");
  if (!brush) return () => {};
  brush.scale(ratio, ratio);

  const isNarrow = size.width < NARROW;
  const scale = isNarrow ? NARROW_WIDTH : size.width * 1.02;
  const left = (size.width - scale) / 2;
  const colours = tints(canvas);
  const glows = colours.map(glowSprite);
  const dots = landDots().map(describeDot);
  const base = paintBase(dots, colours, scale, ratio);
  const arcs = ROUTES.map(([from, to], index) => bendArc(CITIES[from], CITIES[to], index));
  const cities = Object.values(CITIES);

  const glow = ({ x, y }: Place, radius: number, strength: number) => {
    if (strength <= 0.01) return;
    brush.globalAlpha = Math.min(1, strength);
    brush.drawImage(glows[tintAt(x)], x * scale - radius, y * scale - radius, radius * 2, radius * 2);
  };

  return (seconds, pointer) => {
    brush.clearRect(0, 0, size.width, size.height);
    brush.save();
    const sway = isNarrow ? 70 : 10;
    brush.translate(left + Math.sin(seconds * 0.12) * sway - pointer.x * 10, HEADER + Math.cos(seconds * 0.16) * 5 - pointer.y * 8);
    brush.globalAlpha = 1;
    brush.drawImage(base, 0, 0, scale, scale / MAP_ASPECT);
    brush.globalCompositeOperation = "lighter";

    const wave = waveAt(seconds, cities);
    const lit = scale * DOT_GAP;
    for (const dot of dots) {
      const twinkle = dot.twinkles ? Math.max(0, Math.sin(seconds * 1.1 + dot.phase)) ** 4 * 0.75 : 0;
      glow(dot, lit, twinkle + wave(dot));
    }
    for (const arc of arcs) paintArc(brush, arc, colours, scale, seconds, glow);
    cities.forEach((city, index) => {
      const beat = 0.75 + 0.25 * Math.sin(seconds * 1.8 + index * 1.3);
      glow(city, lit * 6 * beat, 0.5);
      glow(city, lit * 1.5, 1);
    });
    for (let mote = 0; mote < MOTES; mote++) glow(moteAt(mote, seconds), lit * 0.7, 0.35 + 0.3 * Math.sin(seconds + mote));
    brush.restore();
  };
}

const tintAt = (x: number): number => Math.max(0, Math.min(TINTS - 1, Math.floor(x * TINTS)));

/** Steady "random" numbers, so the map looks the same every time. */
const scatter = (seed: number): number => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

function describeDot(place: Place, index: number): Dot {
  return { ...place, tint: tintAt(place.x), phase: scatter(index) * Math.PI * 2, twinkles: scatter(index + 0.5) < 0.09 };
}

function tints(element: HTMLElement): Rgb[] {
  const style = getComputedStyle(element);
  const read = (name: string) => style.getPropertyValue(name).trim().split(/\s+/).map(Number);
  const [west, east] = [read("--map-west"), read("--map-east")];
  return Array.from({ length: TINTS }, (_, index) => {
    const share = index / (TINTS - 1);
    return west.map((value, channel) => Math.round(value + (east[channel] - value) * share)) as Rgb;
  });
}

const rgba = (colour: Rgb, alpha: number): string => `rgb(${colour.join(" ")} / ${alpha})`;

/** A soft light with a white-hot middle. */
function glowSprite(colour: Rgb): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const brush = sprite.getContext("2d");
  if (!brush) return sprite;
  const light = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, "white");
  light.addColorStop(0.16, rgba(colour, 1));
  light.addColorStop(0.45, rgba(colour, 0.28));
  light.addColorStop(1, rgba(colour, 0));
  brush.fillStyle = light;
  brush.fillRect(0, 0, 64, 64);
  return sprite;
}

/** Every dot at rest, painted once. Some regions are brighter than others. */
function paintBase(dots: Dot[], colours: Rgb[], scale: number, ratio: number): HTMLCanvasElement {
  const base = document.createElement("canvas");
  base.width = scale * ratio;
  base.height = (scale / MAP_ASPECT) * ratio;
  const brush = base.getContext("2d");
  if (!brush) return base;
  brush.scale(ratio, ratio);
  for (const { x, y, tint } of dots) {
    const region = 0.5 + 0.5 * Math.sin(x * 17 + 1) * Math.cos(y * 23 + x * 9);
    brush.fillStyle = rgba(colours[tint], 0.3 + region * 0.5);
    brush.beginPath();
    brush.arc(x * scale, y * scale, scale * DOT_GAP * 0.34, 0, Math.PI * 2);
    brush.fill();
  }
  return base;
}

/** A ring of light spreading from one city after another. */
function waveAt(seconds: number, cities: Place[]): (dot: Place) => number {
  const turn = Math.floor(seconds / WAVE_SECONDS);
  const share = (seconds % WAVE_SECONDS) / WAVE_SECONDS;
  const origin = cities[(turn * 3) % cities.length];
  const radius = share * WAVE_REACH;
  return ({ x, y }) => {
    const away = Math.abs(Math.hypot(x - origin.x, y - origin.y) - radius);
    return Math.max(0, 1 - away / 0.03) * (1 - share) * 0.8;
  };
}

function bendArc(from: Place, to: Place, index: number): Arc {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const bend = { x: (from.x + to.x) / 2 + (to.y - from.y) * 0.35, y: (from.y + to.y) / 2 - length * 0.3 };
  return { from, bend, to, delay: index * 1.7 };
}

function alongArc({ from, bend, to }: Arc, share: number): Place {
  const rest = 1 - share;
  return {
    x: rest * rest * from.x + 2 * rest * share * bend.x + share * share * to.x,
    y: rest * rest * from.y + 2 * rest * share * bend.y + share * share * to.y,
  };
}

type Glow = (place: Place, radius: number, strength: number) => void;

function paintArc(brush: CanvasRenderingContext2D, arc: Arc, colours: Rgb[], scale: number, seconds: number, glow: Glow): void {
  const { from, bend, to, delay } = arc;
  brush.globalAlpha = 1;
  brush.strokeStyle = rgba(colours[tintAt(from.x)], 0.4);
  brush.lineWidth = 1;
  brush.beginPath();
  brush.moveTo(from.x * scale, from.y * scale);
  brush.quadraticCurveTo(bend.x * scale, bend.y * scale, to.x * scale, to.y * scale);
  brush.stroke();

  const share = ((seconds + delay) % TRIP_SECONDS) / TRIP_SECONDS;
  for (let tail = 0; tail < 8; tail++) {
    const at = share - tail * 0.018;
    if (at > 0) glow(alongArc(arc, at), scale * DOT_GAP * (1.1 - tail * 0.1), (1 - tail / 8) * Math.sin(Math.PI * share));
  }
}

/** Specks of light drifting slowly upwards. */
function moteAt(mote: number, seconds: number): Place {
  const rise = scatter(mote + 0.2) - seconds * (0.004 + scatter(mote) * 0.006);
  return { x: scatter(mote * 3.3) + Math.sin(seconds * 0.2 + mote) * 0.01, y: (rise - Math.floor(rise)) / MAP_ASPECT };
}

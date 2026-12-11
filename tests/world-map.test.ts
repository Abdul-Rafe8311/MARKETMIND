import { expect, it } from "vitest";
import { DOT_GAP, landDots, MAP_ASPECT, placeOf } from "@/lib/world-map";

it("has land where there are cities, and none mid-ocean", () => {
  const dots = landDots();
  const isLand = (longitude: number, latitude: number) => {
    const { x, y } = placeOf(longitude, latitude);
    return dots.some((dot) => Math.hypot(dot.x - x, dot.y - y) < DOT_GAP);
  };
  expect(dots.length).toBeGreaterThan(5000);
  expect(dots.every(({ y }) => y < 1 / MAP_ASPECT)).toBe(true);
  expect([isLand(-100, 40), isLand(2, 48), isLand(78, 22), isLand(134, -25)]).toEqual([true, true, true, true]);
  expect([isLand(-150, 0), isLand(-35, 30), isLand(80, -30)]).toEqual([false, false, false]);
});

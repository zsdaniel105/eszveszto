import { expect, it } from "vitest";
import { Player } from "../src/client/studio/movement";
function walk(p: Player, x: number, z: number, n = 120) {
  for (let i = 0; i < n; i++) p.step(x, z, 1 / 120);
}
it("keeps the player inside the room", () => {
  const p = new Player();
  walk(p, 0, 4);
  expect(p.z).toBeCloseTo(6.68);
});
it("blocks walking through the step, supports landing and falling off", () => {
  const p = new Player();
  walk(p, 0, -4, 300);
  expect(p.z).toBeCloseTo(-2.18, 1);
  p.jump();
  walk(p, 0, -2, 80);
  expect(p.y).toBe(0.4);
  walk(p, 0, 4);
  expect(p.y).toBe(0);
});
it("ignores double jumps", () => {
  const p = new Player();
  p.jump();
  walk(p, 0, 0, 36);
  p.jump();
  walk(p, 0, 0, 50);
  expect(p.y).toBe(0);
});

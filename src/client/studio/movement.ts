export const platforms = [
  { x: 0, z: -5, w: 8, d: 3, h: 0.8 },
  { x: 0, z: -3, w: 4, d: 1, h: 0.4 },
  { x: -4, z: 1, w: 2, d: 2, h: 0.65 },
  { x: -5, z: -1, w: 2, d: 2, h: 1.3 },
  { x: 4, z: 0, w: 2, d: 2, h: 1.7 },
  { x: 4, z: 2, w: 2, d: 2, h: 0.85 },
];
export class Player {
  x = 0;
  z = 5;
  y = 0;
  speedY = 0;
  grounded = true;
  jump() {
    if (this.grounded) {
      this.speedY = 6.5;
      this.grounded = false;
    }
  }
  step(dx: number, dz: number, dt: number, obstacles = platforms) {
    const radius = 0.32;
    const overlaps = (p: (typeof platforms)[number]) =>
      Math.abs(this.x - p.x) < p.w / 2 + radius &&
      Math.abs(this.z - p.z) < p.d / 2 + radius;
    for (const axis of ["x", "z"] as const) {
      const prev = this[axis];
      const bound = (axis === "x" ? 8 : 7) - radius;
      this[axis] = Math.max(
        -bound,
        Math.min(bound, prev + (axis === "x" ? dx : dz) * dt),
      );
      if (obstacles.some((p) => p.h > this.y && overlaps(p))) this[axis] = prev;
    }
    const floor = obstacles.reduce(
      (h, p) => (overlaps(p) ? Math.max(h, p.h) : h),
      0,
    );
    this.speedY -= 20 * dt;
    this.y += this.speedY * dt;
    this.grounded = this.y <= floor;
    if (this.grounded) {
      this.y = floor;
      this.speedY = 0;
    }
  }
}

import * as T from "three";

// Generated once. All patterned furnishings share a single four-strip atlas.
export type Finish = "plain" | "oak" | "weave" | "metal";
const strips = { plain: 0, oak: 1, weave: 2, metal: 3 };
function sheet() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  const im = ctx.createImageData(c.width, c.height);
  let seed = 52;
  for (let y = 0; y < 1024; y++)
    for (let x = 0; x < 512; x++) {
      const row = y % 256;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const noise = seed / 4294967296 - 0.5;
      const line =
        x +
        7 * Math.sin(x * 0.068 + row * 0.025) +
        4 * Math.sin(row * 0.047 + x * 0.076);
      const value =
        y < 256
          ? 255
          : y < 512
            ? 228 +
              9 * Math.cos(line * 0.21) +
              8 * Math.sin(line * 0.71) +
              6 * Math.sin(2.3 * line) +
              noise * 6
            : y < 768
              ? 239 +
                6 * Math.sin((x + y) * 1.54) +
                7 * Math.sin((x - y) * 1.54) +
                noise * 10
              : 226 +
                18 * Math.cos(row * 0.073) +
                6 * Math.sin(row * 2) +
                noise * 4;
      const index = 4 * (y * 512 + x);
      im.data[index] = im.data[index + 1] = im.data[index + 2] = value;
      im.data[index + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
  const map = new T.CanvasTexture(c);
  map.anisotropy = 4;
  return map;
}
const atlas = sheet();
export function finishUV(g: T.BufferGeometry, finish: Finish) {
  const uv = g.getAttribute("uv");
  if (!uv) return;
  for (let i = 0; i < uv.count; i++) {
    const u = T.MathUtils.clamp(uv.getX(i), 0, 1),
      v = T.MathUtils.clamp(uv.getY(i), 0, 1);
    uv.setXY(i, 0.02 + 0.96 * u, 1 - (strips[finish] + 0.94 - 0.88 * v) / 4);
  }
}
export const furnishingMaterial = new T.MeshPhongMaterial({
  map: atlas,
  vertexColors: true,
  shininess: 28,
  specular: 0x191419,
});
export function knit() {
  const fabric = atlas.clone();
  fabric.repeat.set(1, 0.21);
  fabric.offset.set(0, 0.27);
  fabric.needsUpdate = true;
  return fabric;
}

// Pick the swatch before merging scenery so trim and timber can share a draw call.
const timber = new Set([
  0xac6342, 0x994e39, 0x874638, 0x844539, 0xa75c3c, 0xc96f47, 0x9b533d,
  0x7c4139,
]);
const metal = new Set([
  0xf9af57, 0xf9b759, 0xffdcab, 0xe2a056, 0xd8974c, 0xe09b63, 0xd49055,
]);
const cloth = new Set([
  0xef705d, 0xd74c57, 0x923249, 0xc74550, 0xa62f48, 0x713044, 0xa64756,
  0xb85a5f, 0xffac4e, 0x317c76, 0x422b42,
]);
export function swatch(hex: number): Finish {
  return timber.has(hex)
    ? "oak"
    : metal.has(hex)
      ? "metal"
      : cloth.has(hex)
        ? "weave"
        : "plain";
}

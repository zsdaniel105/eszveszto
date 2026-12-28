import * as T from "three";
import { platforms } from "./movement";

// Bake the carpet, trim and soft contact shadows into one surface.
export function floor(blocks = platforms) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 896;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(512, 448);
  ctx.fillStyle = "#294457";
  ctx.fillRect(-512, -448, 1024, 896);
  // A low contrast, woven diamond repeat around the runner.
  ctx.strokeStyle = "#54859447";
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (let x = -1024; x <= 1024; x += 64)
    for (const d of [-1, 1]) {
      ctx.moveTo(x, -448);
      ctx.lineTo(x + 896 * d, 448);
    }
  ctx.stroke();
  const carpet = ctx.createLinearGradient(-160, 0, 160, 0);
  carpet.addColorStop(0, "#69283f");
  carpet.addColorStop(0.24, "#a33a53");
  carpet.addColorStop(0.76, "#a33a53");
  carpet.addColorStop(1, "#69283f");
  ctx.fillStyle = carpet;
  ctx.fillRect(-160, -320, 320, 768);
  ctx.fillStyle = "#ffbb56";
  for (const side of [-1, 1]) ctx.fillRect(side * 152 - 2, -320, 4, 768);
  for (const side of [-1, 1]) {
    ctx.fillRect(side * 143, -320, 1.5, 768);
    for (let i = -306; i < 448; i += 24) ctx.fillRect(side * 132, -2 + i, 4, 4);
  }
  ctx.fillStyle = "#d76b69";
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.translate(0, i * 96 - 102);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-14, -14, 28, 28);
    ctx.restore();
  }
  // Bake oval contact shadows, with an extra soft falloff around each foot.
  for (const p of blocks) {
    ctx.save();
    ctx.translate(p.x * 64, p.z * 64);
    ctx.scale(p.w * 48 + 10, p.d * 48 + 10);
    const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, "#110922db");
    fade.addColorStop(0.54, "#11092288");
    fade.addColorStop(1, "#11092200");
    ctx.fillStyle = fade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  // Edge occlusion and the two warm pools at the reception and entrance.
  for (const [x, y, w, h] of [
    [-314, -125, 195, 135],
    [0, -391, 194, 128],
    [405, -331, 133, 94],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    pool.addColorStop(0, "#ffb96e42");
    pool.addColorStop(1, "#ffbd7200");
    ctx.fillStyle = pool;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  for (let edge = 0; edge < 4; edge++) {
    ctx.save();
    ctx.rotate((edge * Math.PI) / 2);
    const length = edge % 2 ? 512 : 448;
    const shade = ctx.createLinearGradient(0, -length, 0, 84 - length);
    shade.addColorStop(0, "#170d24bc");
    shade.addColorStop(1, "#170d2400");
    ctx.fillStyle = shade;
    ctx.fillRect(-512, -length, 1024, 84);
    ctx.restore();
  }
  const pixels = ctx.getImageData(0, 0, 1024, 896);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const noise = Math.random() * 13 - 6.5 + (i % 8 ? 1.4 : -1.4);
    for (let j = 0; j < 3; j++) pixels.data[i + j] += noise;
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(16, 14),
    new T.MeshLambertMaterial({ map }),
  );
  mesh.receiveShadow = true;
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

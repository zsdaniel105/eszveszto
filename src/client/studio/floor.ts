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
  ctx.fillStyle = "#973652";
  ctx.fillRect(-160, -320, 320, 768);
  ctx.fillStyle = "#ffbb56";
  for (const side of [-1, 1]) ctx.fillRect(side * 152 - 2, -320, 4, 768);
  ctx.fillStyle = "#d76b69";
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.translate(0, i * 96 - 102);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-14, -14, 28, 28);
    ctx.restore();
  }
  ctx.shadowBlur = 22;
  ctx.shadowColor = "#110c23";
  ctx.fillStyle = "#19112b";
  for (const p of blocks)
    ctx.fillRect(
      (p.x - p.w / 2) * 64,
      (p.z - p.d / 2) * 64,
      p.w * 64,
      p.d * 64,
    );
  const pixels = ctx.getImageData(0, 0, 1024, 896);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const noise = Math.random() * 16 - 8;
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
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

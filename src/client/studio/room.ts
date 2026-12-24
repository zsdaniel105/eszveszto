import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { floor } from "./floor";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { platforms } from "./movement";

export function buildRoom(scene: T.Scene) {
  const batches: T.BufferGeometry[][] = [[], []];
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    lit = false,
    radius = 0,
  ) {
    const g = radius
      ? new RoundedBoxGeometry(w, h, d, 1, radius)
      : new T.BoxGeometry(w, h, d).toNonIndexed();
    g.translate(x, y, z);
    const tint = new T.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    batches[Number(lit)].push(g);
  }
  const gold = "#ffbb56",
    pink = "#ff5474",
    navy = "#261f40",
    mint = "#72f8df";
  scene.add(floor(), new T.HemisphereLight(0xffefff, 0xd99694, 1.65));
  const sun = new T.DirectionalLight(0xffdcaf, 1.8);
  sun.position.set(4, 8, 3);
  scene.add(sun);
  const accents: T.PointLight[] = [];
  for (const side of [-1, 1]) {
    const light = new T.PointLight(side === 1 ? mint : pink, 55, 10);
    light.position.set(side * 5, 3, -4);
    scene.add(light);
    accents.push(light);
    box(side * 8.1, 3, 0, 0.2, 6, 14, "#433566");
    box(0, 3, side * 7.1, 16, 6, 0.2, navy);
    for (let i = -6; i <= 6; i += 2) {
      box(side * 8, 3, i, 0.12, 5.8, 0.14, navy);
      box(side * 7.93, 3, i, 0.04, 3, 0.06, side === 1 ? mint : pink, true);
    }
    for (const y of [0.18, 5.6]) {
      box(side * 7.95, y, 0, 0.06, 0.06, 14, gold, true);
      box(0, y, side * 6.97, 16, 0.06, 0.06, gold, true);
    }
    for (let i = 0; i < 9; i++)
      box(
        side * (4.5 + i * 0.41),
        3,
        -6.85,
        0.4,
        6,
        0.23,
        i % 2 ? "#9d294b" : "#751e45",
      );
    box(side * 3.25, 5.94, 0, 0.14, 0.08, 12, "#ffeac5", true);
  }
  box(0, 6.1, 0, 16, 0.2, 14, "#322851");
  for (const p of platforms) {
    const h = p.h - 0.12;
    box(p.x, h / 2, p.z, p.w, h, p.d, "#342847", false, 0.035);
    box(p.x, h + 0.02, p.z, p.w - 0.015, 0.04, p.d - 0.015, gold, true, 0.015);
    box(p.x, p.h - 0.04, p.z, p.w, 0.08, p.d, "#976078", false, 0.035);
  }
  const sign = document.createElement("canvas");
  sign.width = 1536;
  sign.height = 512;
  const ctx = sign.getContext("2d")!;
  ctx.fillStyle = "#17142d";
  ctx.fillRect(0, 0, 1536, 512);
  ctx.textAlign = "center";
  ctx.fillStyle = mint;
  ctx.font = "bold 54px sans-serif";
  ctx.fillText("S T Ú D I Ó    /    0 1", 768, 130);
  ctx.fillStyle = "#ffe9b4";
  ctx.font = "italic 900 194px sans-serif";
  ctx.fillText("ÉSZVESZTŐ", 768, 360, 1420);
  const map = new T.CanvasTexture(sign);
  map.colorSpace = T.SRGBColorSpace;
  const screen = new T.Mesh(
    new T.PlaneGeometry(8, 8 / 3),
    new T.MeshBasicMaterial({ map }),
  );
  screen.position.set(0, 3.35, -6.75);
  scene.add(screen);
  box(0, 3.35, -6.84, 8.27, 2.95, 0.15, gold, true);
  // Static room: one shaded batch and one unlit neon batch.
  scene.add(
    new T.Mesh(
      mergeGeometries(batches[0]),
      new T.MeshLambertMaterial({ vertexColors: true }),
    ),
    new T.Mesh(
      mergeGeometries(batches[1]),
      new T.MeshBasicMaterial({ vertexColors: true }),
    ),
  );
  scene.updateMatrixWorld(true);
  scene.matrixWorldAutoUpdate = false;
  return (enabled: boolean) => {
    for (const light of accents) light.visible = enabled;
  };
}

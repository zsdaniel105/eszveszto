import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { platforms } from "./movement";

export function buildRoom(scene: T.Scene, camera: T.PerspectiveCamera) {
  const cube = new T.BoxGeometry();
  const materials = new Map<string, T.Material>();
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    lit = false,
  ) {
    const key = color + lit;
    if (!materials.has(key))
      materials.set(
        key,
        lit
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshLambertMaterial({ color }),
      );
    const mesh = new T.Mesh(cube, materials.get(key));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    scene.add(mesh);
    return mesh;
  }
  const gold = "#ffbb56",
    pink = "#ff5474",
    navy = "#261f40",
    mint = "#72f8df";
  scene.add(camera, new T.HemisphereLight(0xffefff, 0xd99694, 1.65));
  const sun = new T.DirectionalLight(0xffdcaf, 1.8);
  sun.position.set(4, 8, 3);
  scene.add(sun);
  for (const side of [-1, 1]) {
    const light = new T.PointLight(side === 1 ? mint : pink, 55, 10);
    light.position.set(side * 5, 3, -4);
    scene.add(light);
    box(side * 8.1, 3, 0, 0.2, 6, 14, "#433566");
    box(0, 3, side * 7.1, 16, 6, 0.2, navy);
    for (let i = -6; i <= 6; i += 2) {
      box(side * 8, 3, i, 0.12, 5.8, 0.14, navy);
      box(side * 7.93, 3, i, 0.04, 3, 0.06, side === 1 ? mint : pink, true);
    }
    for (const y of [0.18, 5.6]) {
      box(side * 7.97, y, 0, 0.06, 0.06, 14, gold, true);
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
  box(0, -0.1, 0, 16, 0.2, 14, "#294457");
  box(0, 0.002, 1, 5, 0.004, 12, "#973652");
  for (const s of [-1, 1]) box(s * 2.38, 0.006, 1, 0.05, 0.004, 12, gold, true);
  for (let i = 0; i < 6; i++)
    box(0, 0.007, i * 1.5 - 1.6, 0.44, 0.004, 0.44, "#d76b69").rotation.y =
      Math.PI / 4;
  for (const p of platforms) {
    box(p.x, p.h / 2, p.z, p.w, p.h, p.d, "#342847");
    box(p.x, p.h - 0.09, p.z, p.w + 0.01, 0.04, p.d + 0.01, gold, true);
    box(p.x, p.h - 0.03, p.z, p.w, 0.06, p.d, "#976078");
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
  const hands = [-1, 1].map((side) => {
    const hand = new T.Group();
    const glove = new T.MeshLambertMaterial({ color: "#ff945c" });
    function piece(
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat = glove,
    ) {
      const part = new T.Mesh(new RoundedBoxGeometry(w, h, d, 1, 0.035), mat);
      part.position.set(x, y, z);
      hand.add(part);
    }
    piece(0.19, 0.16, 0.2, 0, 0, 0);
    piece(0.08, 0.12, 0.1, -side * 0.09, 0.035, -0.02);
    for (let i = 0; i < 3; i++)
      piece(0.064, 0.11, 0.11, (i - 1) * 0.06, 0.035, -0.064);
    piece(
      0.19,
      0.17,
      0.19,
      0,
      -0.05,
      0.15,
      new T.MeshLambertMaterial({ color: "#327779" }),
    );
    hand.rotation.set(0.4, side * 0.27, side * 0.22);
    camera.add(hand);
    return hand;
  });
  return (phase: number, stride: number, vertical: number) => {
    hands.forEach((hand, i) => {
      const side = i ? 1 : -1;
      hand.position.set(
        side * Math.min(0.32, camera.aspect * 0.28),
        -0.248 + side * Math.sin(phase) * stride * 0.022 - vertical * 0.003,
        -0.49 + side * Math.cos(phase) * stride * 0.04,
      );
    });
  };
}

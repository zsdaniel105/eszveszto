import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { sculpt } from "./sculpt";
import { brandCanvas } from "./brand";

const brass = "#f9af57",
  ink = "#211c34",
  cream = "#ffedb7",
  lagoon = "#248783";
function print(title: string, kind: number) {
  const art = document.createElement("canvas");
  art.width = 384;
  art.height = 512;
  const c = art.getContext("2d")!;
  c.fillStyle = ["#156363", "#913549", "#3b3253"][kind];
  c.fillRect(0, 0, 384, 512);
  c.translate(192, 208);
  for (let i = 0; i < 16; i++) {
    c.rotate(Math.PI / 8);
    c.fillStyle = "#ffe8bd13";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(360, 0);
    c.lineTo(360, 48);
    c.fill();
  }
  c.strokeStyle = cream;
  c.lineWidth = 5;
  c.strokeRect(-176, -192, 352, 480);
  c.fillStyle = brass;
  c.beginPath();
  c.arc(0, -16, 128, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.rotate(-0.2);
  c.fillStyle = ink;
  if (kind === 0) {
    c.fill(
      new Path2D(
        "M-78 -85H78Q78 25 16 30V65H58V90H-58V65H-16V30Q-78 25 -78 -85",
      ),
    );
    c.strokeStyle = ink;
    c.lineWidth = 15;
    c.stroke(new Path2D("M-70 -65H-106Q-105 5 -45 4 M70 -65H106Q105 5 45 4"));
    c.fillStyle = cream;
    c.fill(
      new Path2D(
        "M0 -64L10 -42H34L16 -26L22 -3L0 -16L-22 -3L-16 -26L-34 -42H-10Z",
      ),
    );
  } else if (kind === 1) {
    c.beginPath();
    c.arc(0, 11, 77, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 13;
    c.stroke(new Path2D("M0 -48Q-2 -114 46 -92"));
    c.fillStyle = cream;
    c.fill(
      new Path2D(
        "M59 -124L67 -104L90 -100L70 -89L68 -68L55 -84L32 -79L44 -98Z",
      ),
    );
    for (const x of [-24, 24]) {
      c.beginPath();
      c.ellipse(x, 0, 8, 19, 0, 0, 7);
      c.fill();
    }
  } else {
    c.fill(new Path2D("M-7 -114L-84 14H-16L-49 97L89 -35H23L53 -114Z"));
  }
  c.restore();
  c.textAlign = "center";
  c.font = "italic 1000 69px sans-serif";
  c.fillStyle = cream;
  c.fillText(title, 0, 188, 330);
  c.font = "bold 24px sans-serif";
  c.fillText("S T Ú D I Ó    /    0 1", 0, 242);
  const m = new T.CanvasTexture(art);
  m.colorSpace = T.SRGBColorSpace;
  return m;
}
export function scenery(lobby: T.Group) {
  const set = sculpt(true);
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    r = 0.04,
  ) {
    set.add(new RoundedBoxGeometry(w, h, d, 2, r), color, x, y, z);
  }
  // Layered gilt marquee and a half-round theatre proscenium.
  panel(0, 4.84, -6.58, 5.86, 1.4, 0.26, ink, 0.126);
  panel(0, 4.84, -6.431, 5.73, 1.29, 0.108, brass);
  panel(0, 4.84, -6.366, 5.6, 1.18, 0.069, "#162738");
  const map = new T.CanvasTexture(brandCanvas());
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const brand = new T.Mesh(
    new T.PlaneGeometry(5.03, 1.056),
    new T.MeshBasicMaterial({ map, alphaTest: 0.5 }),
  );
  brand.position.set(0, 4.84, -6.32);
  lobby.add(brand);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      set.oval(s * 2.645, 4.46 + i * 0.25, -6.315, 0.117, 0.117, 0.086, cream);
    for (let i = 0; i < 10; i++)
      set.add(
        new T.CylinderGeometry(0.155, 0.155, 5.84, 14),
        "#a62f48",
        s * (2.55 + i * 0.149),
        2.92,
        -6.68,
      );
    for (const y of [0.15, 1.27, 5.34]) {
      panel(s * 5.97, y, -6.934, 4, 0.102, 0.097, brass);
      panel(s * 7.909, y, 0, 0.095, 0.102, 13.96, brass);
    }
    panel(s * 7.956, 0.687, 0, 0.117, 1.18, 13.99, "#874638");
    for (let j = -6; j <= 6; j++)
      panel(s * 7.855, 0.68, j, 0.055, 1.04, 0.044, "#bd7254");
    // Half-round corner columns and inlaid foot rails.
    for (const z of [-6.74, 6.74]) {
      set.add(
        new T.CylinderGeometry(0.27, 0.27, 5.88, 18),
        "#9b533d",
        s * 7.73,
        2.94,
        z,
      );
      for (const h of [0.23, 1.27, 5.34])
        set.add(
          new T.CylinderGeometry(0.298, 0.298, 0.116, 18),
          brass,
          s * 7.73,
          h,
          z,
        );
    }
    for (let j = 0; j < 4; j++)
      panel(s * (4.06 + j * 0.18), 5.943, 0, 0.082, 0.1, 13.6, "#7c4139");
  }
  // A trio of original silk-screen prints on the wall opposite reception.
  panel(0, 0.66, 6.95, 16, 1.31, 0.1, "#844539");
  panel(0, 1.31, 6.875, 16, 0.075, 0.081, brass);
  ["BRAVÓ!", "BUMM!", "VILLÁM"].forEach((title, i) => {
    const x = 3.7 * (i - 1);
    panel(x, 3.04, 6.878, 2.22, 2.92, 0.149, brass, 0.073);
    const poster = new T.Mesh(
      new T.PlaneGeometry(2.08, 2.77),
      new T.MeshBasicMaterial({ map: print(title, i) }),
    );
    poster.position.set(x, 3.04, 6.79);
    poster.rotation.y = Math.PI;
    lobby.add(poster);
    panel(x, 4.625, 6.72, 1.21, 0.128, 0.29, ink);
    panel(x, 4.579, 6.566, 1.08, 0.052, 0.028, cream);
  });
  // Two floating trophy shelves, well outside the walking lane.
  for (const s of [-1, 1]) {
    const x = s * 5.65;
    panel(x, 3.96, -6.686, 2.67, 0.13, 0.58, "#a75c3c");
    panel(x, 3.929, -6.383, 2.66, 0.045, 0.048, brass);
    for (let j = -1; j <= 1; j++) {
      const px = x + j * 0.811,
        sz = j ? 0.76 : 1;
      const color = j === 0 ? brass : j < 0 ? "#9dbcc5" : "#cf7955";
      panel(px, 4.105, -6.64, 0.405, 0.158, 0.344, ink);
      panel(px, 4.104, -6.46, 0.207, 0.075, 0.022, color);
      set.add(
        new T.CylinderGeometry(0.045, 0.112, 0.22, 12),
        color,
        px,
        4.282,
        -6.64,
      );
      set.add(
        new T.CylinderGeometry(0.225 * sz, 0.072, 0.359 * sz, 20),
        color,
        px,
        4.39 + 0.16 * sz,
        -6.64,
      );
      for (const side of [-1, 1])
        set.add(
          new T.TorusGeometry(0.105 * sz, 0.026, 6, 12),
          color,
          px + side * 0.176 * sz,
          4.39 + 0.205 * sz,
          -6.64,
        );
    }
  }
  // Collection of small potted leaves beside the arcade and reception.
  for (const x of [-6.96, 4.08]) {
    const z = x < 0 ? -5.92 : -6.17;
    set.add(new T.CylinderGeometry(0.299, 0.213, 0.51, 20), lagoon, x, 0.26, z);
    set.add(new T.CylinderGeometry(0.32, 0.32, 0.07, 20), brass, x, 0.492, z);
    for (let j = -2; j <= 2; j++)
      set.oval(
        x + j * 0.129,
        0.909 - 0.04 * Math.abs(j),
        z + 0.09 * Math.cos(j),
        0.232,
        1.03,
        0.184,
        j % 2 ? "#63a471" : "#317760",
        -j * 0.34,
      );
  }
  set.build(lobby);
}

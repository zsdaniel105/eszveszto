import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { sculpt } from "./sculpt";

// One static batch. Keep the interactive screens, seat and counters at their original anchors.
export function furnishLobby(lobby: T.Group) {
  const set = sculpt(true);
  const brass = "#f9b759",
    ink = "#252039",
    cream = "#ffe5b6",
    teal = "#167b7a",
    wine = "#923249",
    wood = "#994e39";
  function pad(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    c: string,
  ) {
    set.add(new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z);
  }
  function turned(
    x: number,
    y: number,
    z: number,
    top: number,
    bottom: number,
    h: number,
    c: string,
    depth = 1,
  ) {
    set.add(
      new T.CylinderGeometry(top, bottom, h, 28).scale(1, 1, depth),
      c,
      x,
      y,
      z,
    );
  }
  // Reception desk with a pill-shaped top, inset timbers and a bell.
  function capsule(
    y: number,
    width: number,
    depth: number,
    h: number,
    c: string,
  ) {
    const r = depth / 2,
      straight = width / 2 - r;
    const outline = new T.Shape();
    outline.moveTo(-straight, -r);
    outline.lineTo(straight, -r);
    outline.absarc(straight, 0, r, -Math.PI / 2, Math.PI / 2, false);
    outline.lineTo(-straight, r);
    outline.absarc(-straight, 0, r, Math.PI / 2, 1.5 * Math.PI, false);
    const geo = new T.ExtrudeGeometry(outline, {
      depth: h,
      bevelSize: 0.022,
      bevelThickness: 0.018,
      bevelSegments: 2,
      curveSegments: 10,
    });
    set.add(geo.rotateX(-Math.PI / 2), c, -5, y, -2);
  }
  capsule(0.06, 3.91, 1.23, 0.95, wood);
  capsule(0.045, 4, 1.3, 0.105, ink);
  capsule(0.174, 3.96, 1.26, 0.03, brass);
  for (let j = -8; j <= 8; j++)
    turned(-5 + j * 0.16, 0.597, -1.388, 0.039, 0.039, 0.766, "#c96f47");
  capsule(0.974, 4, 1.32, 0.061, brass);
  capsule(1.05, 4.08, 1.38, 0.066, teal);
  pad(-5, 1.55, -2, 1.04, 0.806, 0.77, 0.17, "#eabba0");
  pad(-5, 1.59, -1.648, 0.906, 0.665, 0.173, 0.085, ink);
  pad(-5, 1.59, -1.565, 0.804, 0.544, 0.071, 0.035, "#295357");
  for (const x of [-0.15, 0.15])
    set.oval(-5 + x, 1.634, -1.526, 0.071, 0.12, 0.025, "#9ff9c9");
  set.line(
    [
      [-5.1, 1.527, -1.525],
      [-5, 1.481, -1.525],
      [-4.9, 1.527, -1.525],
    ],
    0.014,
    "#9ff9c9",
  );
  turned(-4, 1.173, -1.7, 0.203, 0.221, 0.07, ink);
  set.oval(-4, 1.205, -1.7, 0.369, 0.279, 0.369, brass);
  turned(-4, 1.36, -1.7, 0.039, 0.037, 0.073, wood);
  turned(-4, 1.404, -1.7, 0.076, 0.066, 0.037, cream);

  // A miniature studio monitor with a pair of rabbit ears.
  for (const side of [-1, 1]) {
    set.line(
      [
        [-5, 1.93, -2],
        [-5 + 0.12 * side, 2.06, -2],
        [-5 + 0.24 * side, 2.18, -2],
      ],
      0.016,
      ink,
    );
    set.oval(-5 + 0.24 * side, 2.18, -2, 0.074, 0.074, 0.074, brass);
    set.oval(-5 + 0.26 * side, 1.54, -1.528, 0.087, 0.041, 0.022, "#f19779");
  }
  turned(-5, 1.961, -2, 0.09, 0.14, 0.08, ink);
  set.oval(-4.077, 1.285, -1.6, 0.071, 0.039, 0.043, cream);
  // Flared mushroom buzzer.
  for (const [y, a, b, h, c] of [
    [0.092, 0.489, 0.525, 0.18, ink],
    [0.21, 0.399, 0.48, 0.074, brass],
    [0.581, 0.342, 0.398, 0.689, teal],
    [0.935, 0.495, 0.356, 0.116, ink],
    [1.03, 0.516, 0.527, 0.092, brass],
    [1.1, 0.441, 0.458, 0.076, wine],
  ] as const)
    turned(2.3, y, -5.4, a, b, h, c);
  set.oval(2.3, 1.14, -5.4, 0.817, 0.488, 0.817, "#ff3546");
  set.oval(2.13, 1.322, -5.216, 0.143, 0.05, 0.085, "#ffb590");
  pad(2.3, 0.68, -4.998, 0.93, 0.35, 0.169, 0.07, brass);

  // Each cabinet's waist curves inward below the control deck.
  for (let i = 0; i < 3; i++) {
    const x = 4.8 + i * 1.2,
      c = ["#cd435c", teal, "#e3693b"][i];
    pad(x, 0.126, -5.83, 1.116, 0.245, 1.38, 0.1, ink);
    turned(x, 0.565, -5.82, 0.484, 0.54, 0.762, c, 1.31);
    pad(x, 1.579, -5.867, 1.151, 1.534, 1.465, 0.21, c);
    pad(x, 1.527, -5.121, 1.023, 1.021, 0.193, 0.09, ink);
    pad(x, 2.151, -5.14, 1.096, 0.345, 0.146, 0.07, brass);
    pad(x, 0.921, -5.132, 1.102, 0.158, 0.657, 0.078, brass);
    pad(x, 0.864, -5.184, 1.081, 0.092, 0.619, 0.045, ink);
    pad(x, 0.544, -5.172, 0.34, 0.282, 0.075, 0.035, ink);
    pad(x, 0.568, -5.13, 0.169, 0.047, 0.012, 0.006, brass);
    for (const side of [-1, 1]) {
      pad(x + side * 0.49, 0.898, -4.818, 0.046, 0.067, 0.045, 0.02, cream);
      for (let j = 0; j < 3; j++)
        pad(
          x + side * 0.359,
          0.555 + j * 0.056,
          -5.276,
          0.103,
          0.022,
          0.036,
          0.011,
          ink,
        );
    }
    if (i < 2) {
      turned(x - 0.31, 1.082, -4.944, 0.029, 0.038, 0.168, ink);
      set.oval(x - 0.31, 1.186, -4.944, 0.147, 0.147, 0.147, "#ff594e");
      for (let j = 0; j < 2; j++)
        turned(
          x + 0.109 + j * 0.179,
          1.026,
          -4.942,
          0.071,
          0.075,
          0.066,
          j ? cream : wine,
        );
    } else {
      for (let j = -1; j <= 1; j++) {
        const xx = x + j * 0.24;
        turned(
          xx,
          1.522,
          -4.991,
          0.095,
          0.094,
          0.362,
          [cream, "#ec5842", "#7ad6c9"][j + 1],
        );
        turned(xx, 1.514, -4.991, 0.098, 0.098, 0.09, ink);
        set.oval(xx, 1.514, -4.892, 0.054, 0.054, 0.014, cream);
        for (const y of [1.342, 1.701])
          turned(xx, y, -4.991, 0.096, 0.096, 0.021, "#e8dacc");
      }
    }
  }
  // Cushioned booth, oval cafe table and a loop-handled mug.
  pad(7, 0.391, 0, 1.56, 0.588, 3.964, 0.242, wine);
  pad(7.647, 0.963, 0, 0.517, 1.271, 3.987, 0.247, wine);
  for (let j = -1; j <= 1; j++) {
    const z = j * 1.227;
    pad(6.916, 0.737, z, 1.38, 0.339, 1.21, 0.163, "#ef705d");
    pad(7.388, 1.199, z, 0.425, 0.926, 1.213, 0.211, "#d74c57");
    set.line(
      [
        [6.24, 0.745, z - 0.46],
        [6.218, 0.745, z],
        [6.24, 0.745, z + 0.46],
      ],
      0.014,
      "#ffb677",
    );
    set.oval(7.169, 1.221, z, 0.06, 0.104, 0.104, wine);
  }
  for (const s of [-1, 1]) {
    pad(6.993, 0.813, s * 1.91, 1.538, 0.59, 0.235, 0.113, "#c74550");
    for (const x of [6.47, 7.53])
      turned(x, 0.121, s * 1.687, 0.093, 0.068, 0.22, brass);
  }
  turned(5, 0.065, 0, 0.393, 0.44, 0.123, ink, 1.94);
  turned(5, 0.298, 0, 0.142, 0.195, 0.411, brass, 1.31);
  turned(5, 0.481, 0, 0.661, 0.623, 0.076, brass, 2.07);
  turned(5, 0.555, 0, 0.662, 0.661, 0.085, wood, 2.07);
  turned(5, 0.751, 0.4, 0.139, 0.112, 0.31, cream);
  turned(5, 0.91, 0.4, 0.113, 0.113, 0.005, "#573039");
  set.add(
    new T.TorusGeometry(0.088, 0.024, 7, 16).rotateY(Math.PI / 2),
    cream,
    5,
    0.764,
    0.544,
  );
  turned(5, 0.61, 0.4, 0.214, 0.199, 0.022, teal);
  turned(5, 0.786, 0.4, 0.133, 0.128, 0.031, wine);
  // A snack beside the mug.
  turned(5, 0.611, -0.39, 0.25, 0.213, 0.028, cream);
  set.add(
    new T.TorusGeometry(0.126, 0.067, 8, 24).rotateX(Math.PI / 2),
    "#ce753f",
    5,
    0.696,
    -0.39,
  );
  set.add(
    new T.TorusGeometry(0.126, 0.061, 8, 24).rotateX(Math.PI / 2),
    "#ff9293",
    5,
    0.724,
    -0.39,
  );
  for (let i = 0; i < 10; i++)
    set.oval(
      5 + 0.126 * Math.cos(i * 2.51),
      0.784,
      -0.39 + 0.126 * Math.sin(i * 2.51),
      0.036,
      0.012,
      0.016,
      i % 2 ? cream : teal,
    );
  // Keyboard and three tiny status lamps sit on the reception counter.
  pad(-5, 1.161, -1.43, 0.81, 0.05, 0.19, 0.021, ink);
  for (let j = 0; j < 9; j++)
    for (let k = 0; k < 2; k++)
      set.add(
        new T.BoxGeometry(0.068, 0.027, 0.052),
        j === 8 ? brass : cream,
        -5.34 + j * 0.085,
        1.192,
        -1.47 + k * 0.075,
      );
  for (let i = 0; i < 3; i++)
    set.oval(
      -5.27 + 0.093 * i,
      1.2,
      -1.599,
      0.045,
      0.045,
      0.018,
      [brass, "#a9ffcf", wine][i],
    );
  for (const side of [-1, 1]) {
    const z = side * 1.385;
    set.add(
      new RoundedBoxGeometry(0.358, 0.575, 0.581, 2, 0.147)
        .rotateZ(-0.21)
        .rotateX(0.24 * side),
      side < 0 ? brass : teal,
      6.99,
      1.118,
      z,
    );
    set.oval(6.805, 1.12, z, 0.046, 0.076, 0.076, cream);
  }
  const furniture = set.build(lobby);
  furniture.receiveShadow = furniture.castShadow = true;
}

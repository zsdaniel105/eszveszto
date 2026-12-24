import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Profiles are ordered from bottom to crown. Depth is independent of width.
export function profile(points: [number, number][], depth = 1) {
  const curve = new T.SplineCurve(points.map(([r, y]) => new T.Vector2(r, y)));
  return new T.LatheGeometry(curve.getPoints(points.length * 2), 22).scale(
    1,
    1,
    depth,
  );
}
export function strand(path: [number, number, number][], radius: number) {
  return new T.TubeGeometry(
    new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p))),
    10,
    radius,
    6,
  );
}
const cloth = new T.MeshLambertMaterial({ vertexColors: true });
// Group rigid details into a single draw call, leaving joints free to animate.
export function sculpt() {
  const parts: T.BufferGeometry[] = [];
  function add(
    geo: T.BufferGeometry,
    hex: string,
    x = 0,
    y = 0,
    z = 0,
    roll = 0,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.rotateZ(roll).translate(x, y, z);
    const tint = new T.Color(hex),
      data = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < data.length; i += 3) {
      const shade = 0.86 + 0.14 * g.attributes.normal.getY(i / 3);
      data[i] = tint.r * shade;
      data[i + 1] = tint.g * shade;
      data[i + 2] = tint.b * shade;
    }
    g.setAttribute("color", new T.BufferAttribute(data, 3));
    parts.push(g);
  }
  function oval(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    roll = 0,
  ) {
    add(new T.SphereGeometry(0.5, 14, 9).scale(w, h, d), color, x, y, z, roll);
  }
  function line(path: [number, number, number][], radius: number, c: string) {
    add(strand(path, radius), c);
  }
  function build(group: T.Group) {
    const m = new T.Mesh(mergeGeometries(parts), cloth);
    group.add(m);
    return m;
  }
  return { add, oval, line, build };
}

const cream = "#ffe5b0",
  brown = "#482332",
  skin = "#ffa572";
export function portrait(root: T.Group, index: number) {
  const face = new T.Group();
  face.position.y = 1.59;
  face.scale.set([1, 0.935, 1.075][index % 3], [1, 1.06, 0.94][index % 3], 1);
  const crown = sculpt();
  crown.add(new T.CylinderGeometry(0.235, 0.197, 0.097, 14), "#ffb92c");
  for (let i = 0; i < 6; i++) {
    const x = 0.205 * Math.sin((i * Math.PI) / 3),
      z = 0.205 * Math.cos((i * Math.PI) / 3);
    crown.add(new T.ConeGeometry(0.093, 0.17, 5), "#ffce51", x, 0.112, z);
    crown.oval(x, 0.196, z, 0.057, 0.057, 0.057, "#fff1a5");
  }
  const prize = crown.build(face);

  root.add(face);
  const hairColor = ["#46293a", "#843c27", "#34243e", "#c46431"][index % 4];
  const base = sculpt();
  base.add(
    profile(
      [
        [0, -0.414],
        [0.24, -0.39],
        [0.423, -0.265],
        [0.48, -0.07],
        [0.457, 0.2],
        [0.33, 0.39],
        [0, 0.47],
      ],
      0.91,
    ),
    skin,
  );
  base.oval(0, -0.035, 0.44, 0.099, 0.088, 0.077, "#f18d58");
  const glasses = sculpt(),
    stache = sculpt(),
    locks = sculpt();
  for (const s of [-1, 1]) {
    base.oval(0.466 * s, -0.027, 0, 0.18, 0.218, 0.145, skin);
    base.oval(0.497 * s, -0.024, 0.066, 0.07, 0.117, 0.025, "#df7256");
    base.oval(0.242 * s, -0.098, 0.37, 0.135, 0.05, 0.034, "#f18568");
    base.line(
      [
        [s * 0.094, 0.17, 0.398],
        [s * 0.174, 0.195, 0.374],
        [s * 0.244, 0.168, 0.35],
      ],
      0.018,
      hairColor,
    );
    glasses.add(
      new T.TorusGeometry(0.134, 0.019, 7, 24),
      brown,
      s * 0.16,
      0.045,
      0.462,
    );
    glasses.line(
      [
        [s * 0.29, 0.065, 0.46],
        [s * 0.4, 0.072, 0.27],
        [s * 0.495, 0.063, 0.017],
      ],
      0.015,
      brown,
    );
    stache.line(
      [
        [s * 0.018, -0.093, 0.446],
        [s * 0.095, -0.104, 0.445],
        [s * 0.168, -0.124, 0.407],
        [s * 0.217, -0.086, 0.391],
      ],
      0.036,
      hairColor,
    );
    locks.oval(
      s * 0.389,
      0.205,
      0.126,
      0.166,
      0.325,
      0.26,
      hairColor,
      s * 0.32,
    );
  }
  glasses.line(
    [
      [-0.035, 0.067, 0.469],
      [0, 0.081, 0.49],
      [0.035, 0.067, 0.469],
    ],
    0.013,
    brown,
  );
  base.build(face);
  const hair = sculpt();
  hair.add(
    profile(
      [
        [0, 0.18],
        [0.424, 0.169],
        [0.485, 0.244],
        [0.371, 0.446],
        [0, 0.544],
      ],
      0.91,
    ),
    hairColor,
    0,
    0,
    -0.069,
  );
  for (let i = 0; i < 4; i++)
    hair.oval(
      0.152 * i - 0.225,
      0.326 + 0.043 * Math.cos(i),
      0.27,
      0.318,
      0.186,
      0.24,
      hairColor,
      0.52,
    );
  locks.oval(0.19, 0.49, -0.175, 0.51, 0.47, 0.5, hairColor);
  locks.oval(0.16, 0.399, -0.145, 0.48, 0.15, 0.51, "#f7b84c");
  for (const s of [-1, 1]) {
    hair.line(
      [
        [s * 0.415, 0.075, 0.127],
        [s * 0.435, 0.248, 0.2],
        [s * 0.315, 0.401, 0.218],
        [s * 0.1, 0.468, 0.158],
      ],
      0.046,
      hairColor,
    );
    hair.line(
      [
        [s * 0.302, 0.344, 0.255],
        [s * 0.227, 0.418, 0.28],
        [s * 0.13, 0.455, 0.227],
      ],
      0.011,
      index % 2 ? "#bf7843" : "#794659",
    );
  }
  const hat = sculpt();
  hat.add(
    profile(
      [
        [0, 0.265],
        [0.492, 0.262],
        [0.444, 0.426],
        [0.282, 0.583],
        [0, 0.642],
      ],
      0.94,
    ),
    "#137f79",
  );
  hat.oval(0, 0.287, 0.39, 0.83, 0.075, 0.54, "#0c5a57");
  hat.oval(0, 0.646, 0, 0.089, 0.069, 0.089, cream);
  hat.oval(0, 0.412, 0.428, 0.17, 0.16, 0.05, cream);
  const top = sculpt();
  top.add(
    profile(
      [
        [0, 0.294],
        [0.506, 0.284],
        [0.531, 0.335],
        [0.358, 0.36],
        [0.37, 0.72],
        [0.388, 0.79],
        [0, 0.793],
      ],
      0.92,
    ),
    "#282039",
  );
  top.add(
    new T.CylinderGeometry(0.365, 0.37, 0.103, 20).scale(1, 1, 0.945),
    "#ec6352",
    0,
    0.447,
  );
  const fringe = hair.build(face),
    bun = locks.build(face),
    specs = glasses.build(face),
    whiskers = stache.build(face),
    cap = hat.build(face),
    cylinder = top.build(face);
  const eyes = [-1, 1].map((s) => {
    const eye = sculpt();
    eye.oval(0, 0, 0, 0.083, 0.139, 0.06, "#23152c");
    eye.oval(-0.012, 0.032, 0.031, 0.022, 0.026, 0.01, "#fff9ea");
    const m = eye.build(face);
    m.position.set(s * 0.164, 0.038, 0.413);
    return m;
  });
  const grin = sculpt();
  grin.oval(0, 0, 0, 0.173, 0.128, 0.037, brown);
  grin.oval(0, -0.034, 0.015, 0.105, 0.052, 0.017, "#f87971");
  const smile = grin.build(face);
  smile.position.set(0, -0.183, 0.413);
  return (
    style: number,
    t: number,
    emote: number,
    gaze: number,
    leader: boolean,
  ) => {
    fringe.visible = !!(style & 12);
    bun.visible = !!(style & 8) && !(style & 3);
    specs.visible = !!(style & 16);
    whiskers.visible = !!(style & 32);
    cap.visible = (style & 3) === 1;
    cylinder.visible = (style & 3) === 2;
    prize.visible = leader;
    prize.position.y =
      (cylinder.visible ? 0.91 : bun.visible || cap.visible ? 0.805 : 0.652) +
      0.021 * Math.sin(t);
    prize.rotation.z = -0.13;
    eyes.forEach((e, i) => {
      e.position.x = (i ? 1 : -1) * 0.164 + 0.027 * gaze;
      e.scale.y = emote === 8 ? 1.46 : Math.sin(t * 0.32) > 0.993 ? 0.09 : 1;
    });
    smile.scale.x = emote === 8 ? 0.64 : 1;
    smile.scale.y =
      emote === 8
        ? 1.1
        : emote === 3 || emote === 4
          ? 1.25
          : emote === 5
            ? 0.15
            : 0.52;
    face.rotation.set(
      emote === 5 ? 0.4 : 0.038 * Math.sin(t),
      gaze + 0.043 * Math.sin(t * 0.35),
      0.046 * Math.cos(t * 0.49),
    );
  };
}

export function garments(root: T.Group, index: number) {
  const shirt = new T.Mesh(
    profile(
      [
        [0, -0.369],
        [0.322, -0.359],
        [0.406, -0.22],
        [0.362, 0.15],
        [0.319, 0.308],
        [0.173, 0.398],
        [0, 0.4],
      ],
      0.87,
    ),
    new T.MeshLambertMaterial(),
  );
  shirt.position.y = 0.85;
  root.add(shirt);
  const trim = sculpt();
  trim.oval(0, 1.187, -0.114, 0.816, 0.298, 0.618, "#402337");
  for (const s of [-1, 1]) {
    trim.line(
      [
        [0, 1.088, 0.299],
        [s * 0.21, 1.174, 0.24],
        [s * 0.33, 1.223, 0.065],
        [s * 0.19, 1.226, -0.18],
      ],
      0.063,
      index % 2 ? cream : "#27334a",
    );
    trim.line(
      [
        [s * 0.088, 1.12, 0.302],
        [s * 0.09, 1, 0.343],
        [s * 0.125, 0.89, 0.355],
      ],
      0.011,
      cream,
    );
    trim.oval(s * 0.125, 0.89, 0.356, 0.041, 0.066, 0.035, "#f2b347");
  }
  trim.line(
    [
      [-0.187, 0.815, 0.324],
      [-0.263, 0.642, 0.27],
      [0, 0.598, 0.347],
      [0.263, 0.642, 0.27],
      [0.187, 0.815, 0.324],
    ],
    0.013,
    "#383149",
  );
  trim.line(
    [
      [0, 0.56, 0.324],
      [0, 0.84, 0.346],
      [0, 1.071, 0.31],
    ],
    0.014,
    "#392439",
  );
  trim.oval(0, 0.985, 0.35, 0.047, 0.096, 0.026, "#ffc257");
  trim.build(root);
  return shirt;
}
export function sleeve(parent: T.Group) {
  const arm = sculpt();
  arm.add(
    profile([
      [0, -0.17],
      [0.129, -0.16],
      [0.139, 0.123],
      [0.092, 0.256],
      [0, 0.262],
    ]),
    "#fff1cb",
  );
  arm.add(
    new T.CylinderGeometry(0.139, 0.134, 0.074, 16),
    "#ffb247",
    0,
    -0.135,
  );
  arm.oval(0, -0.251, 0, 0.246, 0.244, 0.255, skin);
  for (const x of [-0.065, 0, 0.065])
    arm.oval(x, -0.325, 0.046, 0.092, 0.129, 0.152, skin);
  arm.oval(-0.1, -0.217, 0.06, 0.115, 0.15, 0.1, skin);
  return arm.build(parent);
}

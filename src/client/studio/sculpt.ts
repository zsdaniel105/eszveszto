import { finishUV, swatch, knit, furnishingMaterial } from "./finishes";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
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
const cloth = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 22,
  specular: 0x15131b,
});
const jersey = knit();
// Group rigid details into a single draw call, leaving joints free to animate.
export function sculpt(patterned = false) {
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
    if (patterned) finishUV(g, swatch(parseInt(hex.slice(1), 16)));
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
  function build(group: T.Object3D) {
    const m = new T.Mesh(
      mergeGeometries(parts),
      patterned ? furnishingMaterial : cloth,
    );
    group.add(m);
    return m;
  }
  return { add, oval, line, build };
}

const cream = "#ffe5b0",
  brown = "#482332",
  skin = "#ffa572";
export function buildCrown(face: T.Group) {
  const crown = sculpt();
  crown.add(new T.CylinderGeometry(0.235, 0.197, 0.097, 14), "#ffb92c");
  for (let i = 0; i < 6; i++) {
    const x = 0.205 * Math.sin((i * Math.PI) / 3),
      z = 0.205 * Math.cos((i * Math.PI) / 3);
    crown.add(new T.ConeGeometry(0.093, 0.17, 5), "#ffce51", x, 0.112, z);
    crown.oval(x, 0.196, z, 0.057, 0.057, 0.057, "#fff1a5");
  }
  return crown.build(face);
}
export function portrait(root: T.Group, index: number) {
  const face = new T.Group();
  face.position.y = 1.625;
  face.scale.set(1.115, 1.065, 1.07);
  const prize = buildCrown(face);

  root.add(face);
  const hairColor = ["#613a31", "#a55432", "#412b38", "#905131"][index % 4];
  const base = sculpt();
  // Dense rings around the cheeks allow the blush to follow the face without decals.
  const outline = new T.SplineCurve(
    [
      [0, -0.418],
      [0.235, -0.387],
      [0.405, -0.265],
      [0.475, -0.118],
      [0.469, 0.133],
      [0.389, 0.324],
      [0.219, 0.437],
      [0, 0.476],
    ].map(([x, y]) => new T.Vector2(x, y)),
  );
  const head = new T.LatheGeometry(outline.getPoints(34), 44).scale(1, 1, 0.93);
  const pos = head.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i);
    if (pos.getZ(i) > 0)
      pos.setZ(
        i,
        pos.getZ(i) +
          0.014 *
            Math.exp(
              -(
                ((Math.abs(x) - 0.232) / 0.13) ** 2 +
                ((y + 0.106) / 0.11) ** 2
              ),
            ),
      );
  }
  head.computeVertexNormals();
  base.add(head, "#ffbc91");
  base.oval(-0.011, -0.023, 0.479, 0.034, 0.016, 0.01, "#ffdaae");
  base.oval(0, -0.039, 0.448, 0.106, 0.077, 0.074, "#ff9e76");
  const glasses = sculpt(),
    stache = sculpt(),
    locks = sculpt();
  for (const s of [-1, 1]) {
    base.oval(0.466 * s, -0.027, 0, 0.18, 0.218, 0.145, skin);
    base.oval(0.497 * s, -0.024, 0.066, 0.07, 0.117, 0.025, "#df7256");
    for (let j = 0; j < 3; j++) {
      const x = 0.202 + j * 0.03;
      base.oval(
        s * x,
        -0.091 + (j % 2) * 0.027,
        0.93 * Math.sqrt(0.475 ** 2 - x * x) + 0.012,
        0.015,
        0.015,
        0.015,
        "#d77757",
      );
    }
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
        [s * 0.096, 0.157, 0.478],
        [s * 0.119, 0.171, 0.479],
        [s * 0.148, 0.177, 0.479],
      ],
      0.007,
      "#ffcb8b",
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
  const cheeks = base.build(face).geometry.attributes;
  const blush = new T.Color("#fa7770"),
    pigment = new T.Color();
  for (let i = 0; i < cheeks.position.count; i++) {
    const x = Math.abs(cheeks.position.getX(i)),
      y = cheeks.position.getY(i);
    if (cheeks.position.getZ(i) < 0.27) continue;
    const weight =
      0.67 *
      Math.exp(-(((x - 0.233) / 0.112) ** 2 + ((y + 0.101) / 0.078) ** 2));
    pigment.fromBufferAttribute(cheeks.color, i).lerp(blush, weight);
    cheeks.color.setXYZ(i, pigment.r, pigment.g, pigment.b);
  }
  const hair = sculpt();
  // A continuous hairline drops behind the ears and rolls under at the nape.
  const capShape = new T.SphereGeometry(1, 36, 24);
  const vertices = capShape.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    const edge = T.MathUtils.smoothstep(z, -0.55, 0.67);
    const low = -0.36 + 0.57 * edge;
    const u = (1 - y) * 0.5;
    const h = 0.555 - (0.555 - low) * u;
    const radius =
      Math.sqrt(Math.max(0, 1 - ((h - 0.03) / 0.527) ** 2)) *
      T.MathUtils.smoothstep(1 - u, 0, 0.065);
    const r = radius / (Math.hypot(x, z) || 1);
    vertices.setXYZ(i, x * r * 0.518, h, z * r * 0.5 - 0.044);
  }
  capShape.computeVertexNormals();
  hair.add(capShape, hairColor);
  // Curved, tapered locks share one silhouette with the cap.
  function tuft(
    x: number,
    y: number,
    z: number,
    width: number,
    length: number,
    sweep: number,
    depth: number,
  ) {
    const lock = new T.SphereGeometry(1, 14, 12),
      v = lock.attributes.position;
    for (let j = 0; j < v.count; j++) {
      const u = (1 - v.getY(j)) / 2;
      v.setXYZ(
        j,
        v.getX(j) * width * (1.24 - 0.83 * u) + sweep * u * u,
        -length * u,
        v.getZ(j) * depth * (1.2 - 0.64 * u) + 0.141 * Math.sin(u * 2.25),
      );
    }
    lock.computeVertexNormals();
    hair.add(lock, hairColor, x, y, z);
  }
  tuft(-0.114, 0.502, 0.253, 0.202, 0.31, 0.241, 0.12);
  tuft(0.157, 0.471, 0.227, 0.144, 0.273, 0.133, 0.116);
  tuft(-0.273, 0.409, 0.191, 0.133, 0.302, 0.02, 0.125);
  for (const side of [-1, 1]) {
    tuft(side * 0.388, 0.316, 0.104, 0.094, 0.365, side * 0.018, 0.081);
    tuft(side * 0.413, 0.119, -0.218, 0.105, 0.257, side * 0.146, 0.101);
    tuft(side * 0.31, -0.057, -0.303, 0.12, 0.235, side * 0.134, 0.087);
  }
  // Closed rims overlap the forehead on both bare and haired heads.
  // Dense, straight profile segments avoid spline overshoot on thin brims.
  function hatShell(rings: [number, number][]) {
    return new T.LatheGeometry(
      rings.map(([r, y]) => new T.Vector2(r, y)),
      44,
    ).scale(1, 1, 0.96);
  }
  const hat = sculpt();
  hat.add(
    hatShell([
      [0, 0.185],
      [0.46, 0.185],
      [0.491, 0.19],
      [0.508, 0.21],
      [0.513, 0.246],
      [0.508, 0.29],
      [0.489, 0.365],
      [0.451, 0.44],
      [0.397, 0.505],
      [0.328, 0.562],
      [0.233, 0.605],
      [0.128, 0.63],
      [0, 0.642],
    ]),
    "#177f79",
  );
  hat.add(
    hatShell([
      [0.45, 0.18],
      [0.495, 0.18],
      [0.511, 0.19],
      [0.516, 0.211],
      [0.514, 0.238],
      [0.507, 0.249],
      [0.483, 0.25],
    ]),
    "#105854",
  );
  // Curved peak, inset at its root so it stays connected in profile.
  const peak = new T.SphereGeometry(1, 36, 12);
  const edge = peak.attributes.position;
  for (let i = 0; i < edge.count; i++) {
    const x = edge.getX(i),
      y = edge.getY(i),
      z = edge.getZ(i);
    edge.setXYZ(
      i,
      x * 0.468,
      0.239 + 0.036 * y - 0.056 * x * x - 0.019 * z,
      0.403 + 0.288 * z,
    );
  }
  peak.computeVertexNormals();
  hat.add(peak, "#106963");
  hat.oval(0, 0.64, 0, 0.113, 0.061, 0.113, cream);
  hat.add(
    new T.CylinderGeometry(0.085, 0.085, 0.035, 22).rotateX(1.11),
    cream,
    0,
    0.399,
    0.451,
  );
  hat.oval(0, 0.409, 0.474, 0.062, 0.068, 0.026, "#e67a46");
  // Piped panel seams follow the crown of the baseball cap.
  for (const side of [-1, 1])
    hat.line(
      [
        [side * 0.306, 0.244, 0.397],
        [side * 0.293, 0.365, 0.379],
        [side * 0.238, 0.505, 0.308],
        [side * 0.14, 0.605, 0.181],
        [0, 0.642, 0],
      ],
      0.008,
      "#46aba0",
    );
  // Rounded peak piping with a contrast seam.
  hat.line(
    [
      [-0.374, 0.19, 0.556],
      [-0.21, 0.205, 0.653],
      [0, 0.218, 0.688],
      [0.21, 0.205, 0.653],
      [0.374, 0.19, 0.556],
    ],
    0.009,
    "#4bb49b",
  );
  const top = sculpt();
  top.add(
    hatShell([
      [0, 0.184],
      [0.46, 0.184],
      [0.533, 0.197],
      [0.563, 0.21],
      [0.573, 0.23],
      [0.566, 0.254],
      [0.54, 0.268],
      [0.473, 0.28],
      [0.454, 0.305],
      [0.403, 0.38],
      [0.366, 0.51],
      [0.389, 0.713],
      [0.395, 0.749],
      [0.383, 0.774],
      [0.347, 0.788],
      [0, 0.789],
    ]),
    "#302740",
  );
  top.add(
    hatShell([
      [0.439, 0.301],
      [0.464, 0.306],
      [0.462, 0.329],
      [0.413, 0.426],
      [0.403, 0.441],
      [0.36, 0.442],
    ]),
    "#ea604c",
  );
  top.oval(0.218, 0.379, 0.367, 0.107, 0.107, 0.062, cream);
  top.add(
    new T.TorusGeometry(0.053, 0.009, 6, 16).rotateY(0.5),
    "#f6a744",
    0.229,
    0.379,
    0.383,
  );
  const fringe = hair.build(face),
    bun = locks.build(face),
    specs = glasses.build(face),
    whiskers = stache.build(face),
    cap = hat.build(face),
    cylinder = top.build(face);
  // Store two poses of the same hair mesh. Keep sideburns and nape in place.
  const loose = fringe.geometry.attributes.position;
  const tucked = loose.clone();
  for (let i = 0; i < tucked.count; i++) {
    const y = loose.getY(i);
    const f = T.MathUtils.smoothstep(y, 0.155, 0.34);
    tucked.setXYZ(
      i,
      loose.getX(i) * (1 - 0.22 * f),
      y - Math.max(0, y - 0.19) * 0.39,
      loose.getZ(i) * (1 - 0.22 * f),
    );
  }
  fringe.geometry.morphAttributes.position = [tucked];
  fringe.updateMorphTargets();
  const happy = sculpt();
  const eyes = [-1, 1].map((s) => {
    const eye = sculpt();
    eye.oval(0, 0, 0, 0.112, 0.152, 0.069, "#35223a");
    eye.oval(0, 0.008, 0.014, 0.096, 0.126, 0.05, "#19172d");
    eye.oval(-0.014, 0.027, 0.033, 0.034, 0.038, 0.012, "#fff9e1");
    eye.oval(0.017, -0.028, 0.028, 0.012, 0.012, 0.01, "#e1ab83");
    const m = eye.build(face);
    m.position.set(s * 0.164, 0.029, 0.417);
    happy.line(
      [
        [s * 0.093, 0.013, 0.439],
        [s * 0.15, 0.065, 0.421],
        [s * 0.211, 0.042, 0.396],
        [s * 0.225, 0.012, 0.39],
      ],
      0.016,
      "#261c29",
    );
    return m;
  });
  const squint = happy.build(face);
  const grin = sculpt();
  const mouth = new T.SphereGeometry(0.5, 20, 12).scale(0.235, 0.148, 0.048);
  const lip = mouth.attributes.position;
  for (let i = 0; i < lip.count; i++) {
    const x = lip.getX(i);
    lip.setY(i, lip.getY(i) + 3.95 * x * x);
    lip.setZ(i, lip.getZ(i) - x * x);
  }
  mouth.computeVertexNormals();
  grin.add(mouth, "#542335");
  grin.oval(0.002, -0.034, 0.019, 0.123, 0.052, 0.015, "#f68b86");
  grin.add(
    new RoundedBoxGeometry(0.065, 0.036, 0.019, 2, 0.009),
    "#fff7df",
    -0.019,
    0.034,
    0.026,
    -0.086,
  );
  const smile = grin.build(face);
  smile.position.set(0.006, -0.177, 0.432);
  smile.rotation.z = 0.105;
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
    fringe.morphTargetInfluences![0] = cap.visible || cylinder.visible ? 1 : 0;
    prize.visible = leader;
    prize.position.y =
      (cylinder.visible ? 0.91 : bun.visible || cap.visible ? 0.805 : 0.652) +
      0.021 * Math.sin(t);
    prize.rotation.z = -0.13;
    squint.visible = emote === 3 || emote === 4;
    eyes.forEach((e, i) => {
      e.visible = !squint.visible;

      e.position.x = (i ? 1 : -1) * 0.164 + 0.021 * gaze;
      e.position.z = 0.443 - e.position.x ** 2;
      e.scale.y = emote === 8 ? 1.46 : Math.sin(t * 0.32) > 0.993 ? 0.09 : 1;
    });
    smile.rotation.z = emote === 5 ? Math.PI + 0.13 : 0.095;
    smile.scale.x = emote === 8 ? 0.64 : 1;
    smile.scale.y =
      emote === 8
        ? 1.1
        : emote === 3 || emote === 4
          ? 1.25
          : emote === 5
            ? 0.25
            : 0.78;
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
    new T.MeshLambertMaterial({ map: jersey }),
  );
  // Tuck the fabric at the waist, leaving the zip and pocket clear.
  const v = shirt.geometry.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const a = Math.atan2(v.getX(i), v.getZ(i)),
      y = v.getY(i);
    const fold =
      0.021 *
      Math.cos(9 * a + 3 * y) *
      Math.exp(-(((y + 0.224) / 0.11) ** 2)) *
      Math.min(1, Math.abs(a) * 2);
    v.setX(i, v.getX(i) * (1 + fold));
    v.setZ(i, v.getZ(i) * (1 + fold));
  }
  shirt.geometry.computeVertexNormals();
  shirt.position.y = 0.85;
  root.add(shirt);
  const trim = sculpt();
  trim.add(
    profile(
      [
        [0, -0.058],
        [0.337, -0.044],
        [0.36, 0.013],
        [0.347, 0.049],
        [0, 0.044],
      ],
      0.87,
    ),
    "#27334a",
    0,
    0.518,
  );
  trim.add(
    profile(
      [
        [0, 0],
        [0.303, 0.024],
        [0.371, 0.119],
        [0.348, 0.222],
        [0, 0.23],
      ],
      0.91,
    ),
    "#405a79",
    0,
    0.308,
  );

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
  trim.oval(0, 0.972, 0.364, 0.021, 0.032, 0.009, "#99523d");
  for (const side of [-1, 1]) {
    trim.line(
      [
        [side * 0.054, 0.636, 0.346],
        [side * 0.155, 0.652, 0.319],
        [side * 0.206, 0.674, 0.297],
      ],
      0.006,
      "#ffbc76",
    );
    trim.oval(side * 0.089, 1.066, 0.323, 0.05, 0.052, 0.02, "#d68c49");
  }
  // Enamel team badge and a double stitched hem.
  const pin = new T.CylinderGeometry(0.053, 0.053, 0.019, 20)
    .rotateX(Math.PI / 2)
    .rotateY(-0.56);
  trim.add(pin, "#ffbe59", -0.204, 0.939, 0.274);
  trim.oval(-0.21, 0.94, 0.284, 0.054, 0.052, 0.023, "#274457");
  for (const side of [-1, 1])
    for (let k = 0; k < 5; k++) {
      const a = 0.22 + k * 0.121;
      trim.oval(
        side * 0.349 * Math.sin(a),
        0.55,
        0.308 * Math.cos(a),
        0.022,
        0.009,
        0.012,
        "#8293a7",
      );
    }
  trim.build(root);
  return shirt;
}
// The fabric is batched with skin and trim. Preserve its baked shading on recolor.
export function fabricTint(
  geometry: T.BufferGeometry,
  start: number,
  count: number,
) {
  const colors = geometry.getAttribute("color");
  const shade = Float32Array.from({ length: count }, (_, i) =>
    colors.getX(start + i),
  );
  const previous = new T.Color(-1, -1, -1);
  return (color: T.Color) => {
    if (previous.equals(color)) return;
    previous.copy(color);
    for (let i = 0; i < count; i++) {
      const v = shade[i];
      colors.setXYZ(start + i, v * color.r, v * color.g, v * color.b);
    }
    colors.needsUpdate = true;
  };
}
export function sleeve(parent: T.Group) {
  const arm = sculpt();
  const fabric = profile([
    [0, -0.17],
    [0.129, -0.16],
    [0.139, 0.123],
    [0.092, 0.256],
    [0, 0.262],
  ]);
  arm.add(fabric, "#ffffff");
  arm.add(new T.CylinderGeometry(0.158, 0.15, 0.074, 22), "#ffb247", 0, -0.135);
  arm.oval(0, -0.251, 0, 0.246, 0.244, 0.255, skin);
  for (const x of [-0.065, 0, 0.065])
    arm.oval(x, -0.325, 0.046, 0.092, 0.129, 0.152, skin);
  arm.oval(-0.1, -0.217, 0.06, 0.115, 0.15, 0.1, skin);
  const mesh = arm.build(parent);
  return Object.assign(mesh, {
    dye: fabricTint(
      mesh.geometry,
      0,
      fabric.index?.count ?? fabric.attributes.position.count,
    ),
  });
}

export function sneaker(root: T.Group, side: number) {
  const leg = sculpt();
  leg.add(
    profile(
      [
        [0, -0.102],
        [0.119, -0.079],
        [0.142, 0.032],
        [0.161, 0.227],
        [0.149, 0.323],
        [0, 0.36],
      ],
      1.03,
    ),
    "#466987",
  );
  leg.add(new T.CylinderGeometry(0.16, 0.155, 0.055, 22), "#6486a2", 0, -0.025);
  leg.add(
    new RoundedBoxGeometry(0.306, 0.074, 0.451, 2, 0.036),
    "#e5bc90",
    0,
    -0.196,
    0.058,
  );
  leg.add(
    new RoundedBoxGeometry(0.301, 0.167, 0.437, 3, 0.081),
    "#fff1d4",
    0,
    -0.13,
    0.058,
  );
  for (const z of [0.139, 0.188])
    leg.line(
      [
        [-0.078, -0.067, z],
        [0, -0.042, z],
        [0.078, -0.067, z],
      ],
      0.012,
      "#cb7951",
    );
  // Contrast heel patch and a curved stripe on the outside of each sneaker.
  leg.line(
    [
      [side * 0.143, -0.125, -0.098],
      [side * 0.152, -0.145, 0.003],
      [side * 0.15, -0.109, 0.095],
    ],
    0.016,
    "#24827f",
  );
  leg.add(
    new RoundedBoxGeometry(0.125, 0.094, 0.035, 1, 0.017),
    "#298587",
    0,
    -0.125,
    -0.155,
  );
  for (let j = 0; j < 3; j++)
    leg.oval(
      side * 0.149,
      -0.183,
      0.011 + j * 0.048,
      0.016,
      0.012,
      0.024,
      "#bf7758",
    );
  leg.line(
    [
      [-0.098, -0.094, 0.253],
      [0, -0.084, 0.269],
      [0.098, -0.094, 0.253],
    ],
    0.009,
    "#edb582",
  );
  const shoe = leg.build(root);
  shoe.position.x = side * 0.174;
  shoe.rotation.y = side * 0.129;
  return shoe;
}

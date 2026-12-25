import { fabricTint } from "./sculpt";
import * as T from "three";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Fixed lens keeps the hands in frame independently of world FOV.
export function createHands() {
  const scene = new T.Scene();
  const lens = new T.PerspectiveCamera(60, 1, 0.02, 3);
  const key = new T.DirectionalLight(0xffead6, 2);
  key.position.set(-2, 4, 1);
  scene.add(key, new T.HemisphereLight(0xffeeee, 0xb796c4, 1.7));
  const hands = paws();
  hands.forEach((mesh) => scene.add(mesh));
  let previous = 0,
    tapAt = -1;
  function tap(time: number) {
    tapAt = time;
  }
  function render(
    renderer: T.WebGLRenderer,
    aspect: number,
    time: number,
    phase: number,
    stride: number,
    vy: number,
    landing: number,
    carried: T.Mesh,
  ) {
    if (aspect !== lens.aspect) {
      lens.aspect = aspect;
      lens.updateProjectionMatrix();
    }
    const dt = Math.min(0.08, time - previous);
    previous = time;
    const size = Math.min(1, aspect * 1.3);
    const holding = carried.visible;
    const ball = holding && carried.geometry.type === "SphereGeometry";
    if (carried.parent !== scene) scene.add(carried);
    const sway = Math.sin(phase) * stride * 0.012;
    if (holding) {
      carried.scale.setScalar(size * (ball ? 0.765 : 1));
      carried.position.set((ball ? 0 : 0.245) * size, -0.193 + sway, -0.69);
    }
    hands.forEach((mesh, index) => {
      const side = index * 2 - 1;
      const grip = holding && (ball || index === 1);
      const tap =
        !holding && index === 1 && time - tapAt < 0.32
          ? Math.sin(((time - tapAt) * Math.PI) / 0.32)
          : 0;
      const swing = side * Math.sin(phase) * stride;
      const sprint = T.MathUtils.smoothstep(stride, 1.02, 1.47);
      poseHand(
        mesh,
        grip ? "grab" : tap > 0 ? "point" : sprint > 0.3 ? "fist" : "rest",
        dt,
      );
      mesh.scale.set(side * size, size, size);
      if (grip) {
        mesh.position.set(
          (ball ? side * 0.19 : 0.347) * size,
          -0.225 + sway,
          -0.603,
        );
        mesh.rotation.set(0.35, side * 0.38, -side * 1.12);
      } else {
        mesh.position.set(
          side * (Math.min(0.595, aspect * 0.254) - tap * 0.232 * size),
          -0.304 +
            0.063 * size +
            0.004 * Math.sin(time * 2.1 + side * 0.37) +
            swing * 0.018 -
            vy * 0.004 -
            landing * 0.05 +
            tap * 0.106,
          -0.68 + side * Math.cos(phase) * stride * 0.035 - tap * 0.104,
        );
        mesh.rotation.set(
          0.51 + tap * 0.15 + swing * 0.091 + vy * 0.018,
          side * (0.25 + tap * 0.12),
          side * (0.28 + 0.028 * Math.sin(time * 1.8) - sprint * 0.16) +
            swing * 0.058,
        );
      }
    });
    renderer.clearDepth();
    renderer.render(scene, lens);
  }
  return Object.assign(render, { tap });
}

// Bake the skin once. A smooth union joins palm, wrist and curled digits
// without visible seams. The lobby and desk share the same geometry, with independent pose weights.
function makeHands() {
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  const field = new MarchingCubes(44, material, false, false, 26000);
  field.isolation = 0;
  const shapes = [
    // center, radii, blend width
    [0, 0, 0.01, 0.111, 0.072, 0.084, 0.015],
    [0, -0.007, 0.094, 0.062, 0.053, 0.09, 0.019],
    [-0.084, 0.002, 0.02, 0.054, 0.05, 0.063, 0.019],
    [-0.133, 0.013, -0.008, 0.045, 0.041, 0.061, 0.012],
    [-0.154, 0.018, -0.041, 0.035, 0.037, 0.041, 0.014],
  ];
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.072;
    shapes.push(
      [x * 0.87, 0.013, -0.044, 0.041, 0.047, 0.051, 0.014],
      [x, 0.012, -0.095 + Math.abs(i) * 0.01, 0.033, 0.037, 0.068, 0.007],
    );
  }
  const step = 0.44 / field.size;
  for (let k = 0; k < field.size; k++)
    for (let j = 0; j < field.size; j++)
      for (let i = 0; i < field.size; i++) {
        const x = (i - field.halfsize) * step,
          y = (j - field.halfsize) * step,
          z = (k - field.halfsize) * step;
        let d = 1;
        for (const [cx, cy, cz, rx, ry, rz, s] of shapes) {
          const delta =
            (Math.sqrt(
              ((x - cx) / rx) ** 2 +
                ((y - cy) / ry) ** 2 +
                ((z - cz) / rz) ** 2,
            ) -
              1) *
            Math.min(rx, ry, rz);
          const blend = Math.max(0, s - Math.abs(delta - d));
          d = Math.min(d, delta) - (blend * blend) / (4 * s);
        }
        field.setCell(i, j, k, -d);
      }
  field.update();
  const hand = new T.BufferGeometry();
  hand.setAttribute(
    "position",
    new T.BufferAttribute(field.positionArray.slice(0, field.count * 3), 3),
  );
  hand.setAttribute(
    "normal",
    new T.BufferAttribute(field.normalArray.slice(0, field.count * 3), 3),
  );
  hand.scale(0.22, 0.22, 0.22);
  hand.normalizeNormals();
  field.geometry.dispose();
  const pieces: T.BufferGeometry[] = [];
  function tint(shape: T.BufferGeometry, color: number, skin = false) {
    const mesh = shape.index ? shape.toNonIndexed() : shape;
    mesh.deleteAttribute("uv");
    const p = mesh.attributes.position,
      data = new Float32Array(3 * p.count),
      base = new T.Color(color),
      pink = new T.Color(0xff9479),
      c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      c.copy(base);
      if (skin)
        c.lerp(pink, 0.66 * T.MathUtils.smoothstep(-p.getZ(i), 0.05, 0.162));
      c.multiplyScalar(0.88 + 0.12 * mesh.attributes.normal.getY(i)).toArray(
        data,
        i * 3,
      );
    }
    mesh.setAttribute("color", new T.BufferAttribute(data, 3));
    pieces.push(mesh);
  }
  tint(hand, 0xffbb8a, true);
  function band(points: number[][], color: number) {
    const form = new T.LatheGeometry(
      points.map(([z, r]) => new T.Vector2(r, z)),
      32,
    );
    tint(
      form
        .rotateX(Math.PI / 2)
        .scale(1, 0.89, 1)
        .translate(0, -0.012, 0),
      color,
    );
  }
  band(
    [
      [0.12, 0.053],
      [0.123, 0.071],
      [0.137, 0.086],
      [0.156, 0.089],
      [0.174, 0.084],
      [0.176, 0.058],
    ],
    0xffbf62,
  );
  const fabricStart = pieces.reduce(
    (n, p) => n + p.attributes.position.count,
    0,
  );
  band(
    [
      [0.16, 0.059],
      [0.166, 0.086],
      [0.18, 0.101],
      [0.205, 0.104],
      [0.238, 0.098],
      [0.36, 0.112],
      [0.43, 0.114],
    ],
    0xffffff,
  );
  const fabricCount = pieces[pieces.length - 1].attributes.position.count;
  band(
    [
      [0.194, 0.103],
      [0.196, 0.105],
      [0.207, 0.105],
      [0.21, 0.103],
    ],
    0xffedc9,
  );
  band(
    [
      [0.216, 0.101],
      [0.22, 0.104],
      [0.223, 0.102],
    ],
    0x39263d,
  );
  // Two narrow ribs and a recessed enamel snap, baked into the shared mesh.
  for (const z of [0.14, 0.153]) {
    tint(
      new T.TorusGeometry(0.089, 0.0024, 6, 32)
        .scale(1, 0.89, 1)
        .translate(0, -0.012, z),
      0xffd98d,
    );
  }
  tint(
    new T.CylinderGeometry(0.021, 0.024, 0.015, 20).translate(
      -0.024,
      0.073,
      0.183,
    ),
    0x124554,
  );
  tint(
    new T.CylinderGeometry(0.017, 0.018, 0.006, 20).translate(
      -0.024,
      0.083,
      0.183,
    ),
    0xffc15f,
  );
  tint(
    new T.OctahedronGeometry(0.009)
      .scale(1, 0.4, 1)
      .translate(-0.024, 0.087, 0.183),
    0x17485a,
  );
  const geometry = mergeGeometries(pieces);
  // Bend the three fingers along circular arcs. The shared wrist never moves.
  const positions = geometry.attributes.position,
    normals = geometry.attributes.normal;
  const targets = [],
    normalTargets = [];
  for (const pose of ["fist", "point", "grab"]) {
    const p = positions.clone(),
      n = normals.clone();
    for (let i = 0; i < hand.attributes.position.count; i++) {
      const x = positions.getX(i),
        y = positions.getY(i),
        z = positions.getZ(i);
      const thumb = T.MathUtils.smoothstep(-x, 0.111, 0.174);
      if (thumb) {
        const fold = thumb * (pose === "grab" ? 0.35 : 1);
        p.setXYZ(i, x + 0.029 * fold, y - 0.037 * fold, z - 0.024 * fold);
        continue;
      }
      const root = -0.045;
      if (z >= root) continue;
      const curvature =
        pose === "point"
          ? 22 - 20 * T.MathUtils.smoothstep(-x, 0.016, 0.056)
          : pose === "grab"
            ? 13
            : 22;
      const angle = (root - z) * curvature,
        cos = Math.cos(angle),
        sin = Math.sin(angle);
      const radius = 1 / curvature;
      p.setXYZ(i, x, cos * (radius + y) - radius, root - sin * (radius + y));
      const ny = normals.getY(i),
        nz = normals.getZ(i);
      n.setXYZ(i, normals.getX(i), ny * cos + nz * sin, nz * cos - ny * sin);
    }
    targets.push(p);
    normalTargets.push(n);
  }
  geometry.morphAttributes.position = targets;
  geometry.morphAttributes.normal = normalTargets;
  return {
    mesh: new T.Mesh(geometry, material),
    dye: fabricTint(geometry, fabricStart, fabricCount),
  };
}
const weights = {
  rest: [0, 0, 0.44],
  fist: [1, 0, 0],
  point: [0, 1, 0],
  grab: [0, 0, 1],
  open: [0, 0, 0],
};
export function poseHand(hand: T.Mesh, pose: keyof typeof weights, dt: number) {
  const current = hand.morphTargetInfluences!;
  const goal = weights[pose];
  for (let i = 0; i < goal.length; i++)
    current[i] = T.MathUtils.damp(
      current[i],
      goal[i],
      pose === "rest" ? 14 : 43,
      dt,
    );
}
let prototypeHand: ReturnType<typeof makeHands> | undefined;
const shirt = new T.Color();
export function matchSleeves(hex: string) {
  shirt.set(hex);
  prototypeHand?.dye(shirt);
}
export function paws() {
  const source = (prototypeHand ??= makeHands());
  return [-1, 1].map((side) => {
    const hand = source.mesh.clone();
    hand.scale.x = side;
    poseHand(hand, "rest", 1);
    return hand;
  });
}

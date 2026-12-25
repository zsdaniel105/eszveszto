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
  return (
    renderer: T.WebGLRenderer,
    aspect: number,
    time: number,
    phase: number,
    stride: number,
    vy: number,
    landing: number,
  ) => {
    if (aspect !== lens.aspect) {
      lens.aspect = aspect;
      lens.updateProjectionMatrix();
    }
    hands.forEach((mesh, index) => {
      const side = index * 2 - 1;
      const swing = side * Math.sin(phase) * stride;
      const size = Math.min(1, aspect * 1.3);
      mesh.scale.set(side * size, size, size);
      mesh.position.set(
        side * Math.min(0.57, aspect * 0.236),
        -0.283 +
          0.103 * size +
          0.006 * Math.sin(time * 2.4) +
          swing * 0.022 -
          vy * 0.004 -
          landing * 0.058,
        -0.68 + side * Math.cos(phase) * stride * 0.042,
      );
      mesh.rotation.set(
        0.19 + swing * 0.11 + vy * 0.018,
        side * 0.23,
        -side * 0.16 + swing * 0.06,
      );
    });
    renderer.clearDepth();
    renderer.render(scene, lens);
  };
}

// Bake the skin once. A smooth union joins palm, wrist and curled digits
// without visible seams. The lobby and desk share this same static mesh.
function makeHands() {
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  const field = new MarchingCubes(44, material, false, false, 26000);
  field.isolation = 0;
  const shapes = [
    // center, radii, blend width
    [0, 0, 0, 0.102, 0.067, 0.112, 0.012],
    [0, -0.009, 0.105, 0.069, 0.052, 0.104, 0.022],
    [-0.071, 0.009, 0.024, 0.054, 0.047, 0.077, 0.017],
    [-0.111, 0.012, -0.016, 0.036, 0.037, 0.067, 0.013],
    [-0.122, 0.02, -0.061, 0.034, 0.034, 0.047, 0.012],
  ];
  for (let i = -1; i <= 1; i++) {
    const z = -0.093 + i * 0.008;
    shapes.push(
      [i * 0.064, 0.026, z, 0.037, 0.046, 0.071, 0.011],
      [i * 0.064, -0.011, z - 0.032, 0.036, 0.044, 0.037, 0.008],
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
    0x267f82,
  );
  band(
    [
      [0.194, 0.103],
      [0.196, 0.105],
      [0.207, 0.105],
      [0.21, 0.103],
    ],
    0x78ccba,
  );
  band(
    [
      [0.216, 0.101],
      [0.22, 0.104],
      [0.223, 0.102],
    ],
    0x123e50,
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
    new T.CylinderGeometry(0.021, 0.024, 0.006, 20).translate(
      -0.024,
      0.066,
      0.183,
    ),
    0x124554,
  );
  tint(
    new T.CylinderGeometry(0.017, 0.018, 0.006, 20).translate(
      -0.024,
      0.071,
      0.183,
    ),
    0xffc15f,
  );
  tint(
    new T.OctahedronGeometry(0.009)
      .scale(1, 0.4, 1)
      .translate(-0.024, 0.075, 0.183),
    0x17485a,
  );
  const geometry = mergeGeometries(pieces);
  return new T.Mesh(geometry, material);
}
let prototypeHand: ReturnType<typeof makeHands> | undefined;
export function paws() {
  const source = (prototypeHand ??= makeHands());
  return [-1, 1].map((side) => {
    const hand = source.clone();
    hand.scale.x = side;
    return hand;
  });
}

import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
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

export function paws() {
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  const parts: T.BufferGeometry[] = [];
  function piece(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    color: string,
    angle = 0,
  ) {
    const g = new RoundedBoxGeometry(w, h, d, 2, r);
    g.rotateZ(angle).translate(x, y, z);
    const tint = new T.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(g);
  }
  const skin = "#ff9763";
  piece(0, 0, 0, 0.214, 0.17, 0.21, 0.076, skin);
  for (let i = -1; i <= 1; i++)
    piece(
      i * 0.064,
      0.044,
      -0.061,
      0.082,
      0.124 - i * 0.009,
      0.127,
      0.04,
      skin,
    );
  piece(-0.101, 0.036, 0.006, 0.09, 0.146, 0.11, 0.044, skin, 0.48);
  piece(0, -0.022, 0.113, 0.15, 0.13, 0.12, 0.044, skin);
  piece(0, -0.028, 0.172, 0.196, 0.167, 0.054, 0.024, "#f5ba60");
  piece(0, -0.035, 0.29, 0.21, 0.19, 0.21, 0.05, "#298487");
  const geometry = mergeGeometries(parts);
  return [-1, 1].map((side) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.scale.x = side;
    return mesh;
  });
}

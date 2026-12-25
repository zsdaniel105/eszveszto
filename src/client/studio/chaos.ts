import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import type { AbilityId } from "../../shared/sabotage";
import type { PublicRoom } from "../../shared/game";
const box = new RoundedBoxGeometry(1, 1, 1, 1, 0.15),
  orb = new T.SphereGeometry(0.5, 16, 10),
  rim = new T.TorusGeometry(0.44, 0.055, 6, 20);
const colors = new Map<number, T.MeshLambertMaterial>();
const lime = 0xa2dc31,
  blue = 0x85e6ff,
  red = 0xed3549,
  yellow = 0xffce41,
  ink = 0x211535;
function piece(
  parent: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  shape: T.BufferGeometry = box,
) {
  if (!colors.has(color))
    colors.set(color, new T.MeshLambertMaterial({ color }));
  const m = new T.Mesh(shape, colors.get(color));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
const bucket = new T.CylinderGeometry(0.49, 0.33, 0.84, 24, 1, true);
function prop(kind: AbilityId) {
  const g = new T.Group();
  switch (kind) {
    case "freeze":
      piece(g, 0x47bedd, 0, -0.025, -0.036, 0.89, 0.9, 0.87).rotation.z = 0.18;
      piece(
        g,
        0xf1ffff,
        -0.307,
        0.24,
        0.417,
        0.049,
        0.18,
        0.035,
        orb,
      ).rotation.z = -0.44;
      for (const s of [-1, 1])
        piece(g, 0xc7faff, s * 0.19, 0.49, 0.05, 0.12, 0.12, 0.12, orb).name =
          "vapor";
      piece(g, blue, 0, 0, 0, 0.85, 0.85, 0.85).rotation.z = 0.18;
      for (let i = -1; i <= 1; i++)
        piece(g, 0xffffff, 0, 0, 0.46, 0.055, 0.69, 0.05).rotation.z =
          (i * Math.PI) / 3;
      break;
    case "roulette":
      piece(g, 0xb57138, 0, -0.24, 0, 0.16, 1.06, 0.16);
      piece(g, ink, 0, -0.594, 0, 0.19, 0.4, 0.19);
      piece(g, yellow, 0, -0.71, 0, 0.204, 0.066, 0.204);
      piece(g, yellow, 0, 0.35, 0, 0.23, 0.55, 0.53);
      piece(g, red, 0, 0.35, 0, 1.08, 0.52, 0.5);
      for (const s of [-1, 1])
        piece(g, 0xff7351, s * 0.49, 0.35, 0, 0.2, 0.61, 0.59);
      break;
    case "ink":
      piece(g, 0xdfad79, 0.074, 0.724, 0, 0.064, 0.33, 0.066).rotation.z =
        -0.47;
      piece(g, 0xff8725, 0.17, 0.89, 0, 0.154, 0.16, 0.16, orb).name = "spark";
      piece(g, 0x7242b5, 0.22, -0.28, 0.39, 0.15, 0.26, 0.13, orb).name =
        "drip";
      piece(g, ink, 0, 0, 0, 1.06, 1.06, 1.06, orb);
      piece(g, 0xfdf0ff, -0.305, 0.097, 0.425, 0.066, 0.066, 0.055, orb);
      piece(g, 0xb9a5fa, -0.18, 0.21, 0.473, 0.19, 0.13, 0.1, orb);
      piece(g, yellow, 0, 0.51, 0, 0.3, 0.21, 0.3);
      break;
    case "slime":
      piece(g, 0x27505a, 0, -0.396, 0, 0.774, 0.774, 0.774, rim).rotation.x =
        Math.PI / 2;
      piece(g, 0x419479, 0, 0, 0, 1, 1, 1, bucket);
      piece(g, 0xe4ff87, -0.18, 0.539, 0.086, 0.154, 0.154, 0.154, orb);
      piece(g, lime, 0, 0.4, 0, 0.95, 0.27, 0.95, orb);
      piece(g, yellow, 0, 0.41, 0, 1.1, 1.1, 1.1, rim).rotation.x = Math.PI / 2;
      for (let i = -1; i <= 1; i++)
        piece(g, lime, 0.21 * i, 0.19, 0.42, 0.2, 0.52 - 0.13 * i, 0.15, orb);
      break;
    case "shuffle":
      for (const s of [-1, 1]) {
        piece(g, 0xd06b36, 0, s * 0.21 - 0.028, -0.04, 0.96, 0.177, 0.18);
        piece(g, yellow, 0, s * 0.21, 0, 0.94, 0.14, 0.19);
        piece(
          g,
          yellow,
          s * 0.43,
          s * 0.21,
          0,
          0.34,
          0.42,
          0.34,
          new T.ConeGeometry(0.5, 1, 4),
        ).rotation.z = (-s * Math.PI) / 2;
      }
      break;
    case "upside-down":
      for (const side of [-1, 1])
        piece(g, 0x548692, 0, side * 0.44, -0.19, 0.887, 0.12, 0.48);
      piece(g, 0x214458, 0, 0, -0.19, 0.84, 1, 0.44);
      for (const s of [-1, 1]) {
        piece(g, 0xe3b674, s * 0.25, 0.55, -0.18, 0.15, 0.18, 0.18);
        piece(g, yellow, s * 0.39, 0.77, -0.16, 0.065, 0.24, 0.065).name =
          "spark";
      }
      for (let i = -1; i <= 1; i++)
        piece(g, yellow, i * 0.08, i * 0.34, 0, 0.24, 0.56, 0.24).rotation.z =
          i === 0 ? 1.28 : -0.63;
  }
  return g;
}
const templates = new Map<AbilityId, T.Group>();
export function model(k: AbilityId) {
  if (!templates.has(k)) templates.set(k, prop(k));
  return templates.get(k)!.clone();
}
const iceMaterial = new T.MeshBasicMaterial({
  color: blue,
  transparent: true,
  opacity: 0.47,
  depthWrite: false,
});
export function effects(parent: T.Object3D, local = false) {
  const root = new T.Group();
  parent.add(root);
  const hammer = model("roulette"),
    pail = model("slime"),
    bolt = model("upside-down");
  root.add(hammer, pail, bolt);
  const cap = piece(root, lime, 0, 2, 0, 1.04, 0.34, 0.94, orb);
  const ice = new T.Mesh(box, iceMaterial);
  ice.position.set(0, 1, 0.5);
  ice.scale.set(1.72, 0.75, 1);
  root.add(ice);
  const stain = piece(root, ink, 0, 1.55, 0.41, 0.82, 0.62, 0.18, orb);
  const hair = Array.from({ length: 5 }, (_, i) =>
    piece(root, ink, (i - 2) * 0.14, 2.15, 0, 0.12, 0.58, 0.11),
  );
  const stars = Array.from({ length: 4 }, () =>
    piece(
      root,
      yellow,
      0,
      0,
      0,
      0.18,
      0.18,
      0.18,
      new T.OctahedronGeometry(0.65),
    ),
  );
  const dust = Array.from({ length: 12 }, () =>
    piece(root, blue, 0, 0, 0, 0.11, 0.14, 0.1),
  );
  const smoke = Array.from({ length: 4 }, () =>
    piece(root, 0x736e82, 0, 0, 0, 0.3, 0.3, 0.3, orb),
  );
  let broken = -1,
    wasIce = false;
  return (r: PublicRoom, id: string, now: number) => {
    const g = r.game;
    const reveal = r.phase === "sabotage-reveal";
    const t = g
      ? (now - (reveal ? (g.deadline ?? now) : g.startedAt)) / 1000
      : 0;
    root.visible = !!g && (reveal || r.phase === "question");
    if (!root.visible) {
      wasIce = false;
      broken = -1;
      return 0;
    }
    const has = (kind: AbilityId) =>
      g!.sharedAttacks.some(
        (a) =>
          a.outcome === "applied" && a.targetId === id && a.abilityId === kind,
      );
    // Land before the reveal ends, while the whole cast is still visible.
    const impact = t + 0.48;
    const shock = has("upside-down") && impact > -0.3 && impact < 2.4;
    const slam = has("roulette") && impact > -0.72 && impact < 1.4;
    const slime = has("slime"),
      tint = has("ink");
    pail.visible = slime && t < 0.45;
    pail.position.set(-0.48, 2.85 + Math.max(0, -t - 0.65) * 3, 0);
    pail.rotation.z = Math.min(2.96, Math.max(0, (t + 0.95) * 3.9));
    cap.visible = slime && !local && t > -0.1;
    stain.visible = tint && !local && impact >= 0 && t < 4;
    hammer.visible = slam && t < 0.52;
    hammer.position.set(0.38, 2.36 + Math.abs(impact) * 2.6, 0.38);
    hammer.rotation.z = -0.22 + Math.min(1, Math.abs(impact) * 2);
    const squash = slam
      ? Math.max(0, 1 - Math.abs(impact - 0.06) * 4) -
        0.24 * Math.max(0, 1 - Math.abs(impact - 0.39) * 8)
      : 0;
    stars.forEach((m, i) => {
      m.visible = slam && impact >= 0;
      const a = t * 6 + (i * Math.PI) / 2;
      m.position.set(
        0.78 * Math.cos(a),
        2.32 + 0.12 * Math.sin(a * 2),
        0.75 * Math.sin(a),
      );
      m.rotation.z = a;
    });
    bolt.visible = shock && t < 1;
    bolt.position.set(0.4, 1.5, 0.7);
    bolt.rotation.z = Math.sin(t * 27) * 0.3;
    hair.forEach((m, i) => {
      m.visible = shock && !local;
      const lift =
        T.MathUtils.smoothstep(impact, -0.28, 0.04) *
        (1 - T.MathUtils.smoothstep(impact, 1.8, 2.4));
      m.position.y = 2.12 + 0.32 * lift;
      m.scale.y = 0.24 + 0.53 * lift;
      m.rotation.z = (2 - i) * 0.23 + 0.06 * Math.sin(t * 35 + i);
    });
    smoke.forEach((m, i) => {
      m.visible = shock && t > 0.24;
      const f = (t + i * 0.25) % 1;
      m.scale.setScalar(0.33 * f);
      m.position.set(0.32 * Math.sin(i + t), 2.15 + f, 0.08);
    });
    const frozen =
      has("freeze") &&
      !(g!.brokenIceIds ?? []).includes(id) &&
      t <
        (r.game!.sharedAttacks.filter((a) => a.targetId === id).length > 1
          ? 4
          : 15);
    const growth = T.MathUtils.smoothstep(t, -1.55, 0);
    ice.scale.set(1.72 * growth, 0.75 * growth, 1);
    ice.visible = frozen && !local && growth > 0;
    if (wasIce && !frozen) broken = now;
    wasIce = frozen;
    const burst = broken >= 0 ? (now - broken) / 750 : 2;
    dust.forEach((m, i) => {
      const shards = !local && burst < 1;
      const drip = slime && t > -0.48 && t < 0.55;
      const splat = tint && impact >= 0 && impact < 0.57;
      m.visible = shards || shock || drip || splat;
      if (!m.visible) return;
      const a = i * 2.4;
      m.material = colors.get(
        shards ? blue : drip ? lime : splat ? ink : yellow,
      )!;
      m.rotation.z = t * 9 + i;
      if (shards)
        m.position.set(
          Math.cos(a) * burst * 2,
          1 + burst * (3 + (i % 4)) - 7 * burst * burst,
          0.5 + Math.sin(a) * burst,
        );
      else if (drip)
        m.position.set(
          -0.28 + 0.37 * Math.cos(a),
          2.8 - 1.25 * ((t + 1 + i * 0.11) % 1),
          0.32 * Math.sin(a),
        );
      else {
        const radius = splat
          ? impact * 3.3
          : 0.55 + Math.sin(t * 21 + i) * 0.39;
        m.position.set(radius * Math.cos(a), 1.6 + radius * Math.sin(a), 0.53);
      }
    });
    return squash;
  };
}

export function foreground() {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  cam.position.z = 8;
  scene.add(new T.HemisphereLight(0xfffaff, 0xe4b6cb, 2));
  const key = new T.DirectionalLight(0xffefd2, 2);
  key.position.set(4, 5, 4);
  scene.add(key);
  const layer = new T.Group();
  scene.add(layer);
  const tick = effects(layer, true);
  return (
    renderer: T.WebGLRenderer,
    r: PublicRoom,
    id: string,
    now: number,
  ) => {
    const aspect = innerWidth / innerHeight;
    layer.scale.set(0.57 / aspect, 0.57, 0.57);
    layer.position.set(0, -1.04, 0);
    tick(r, id, now);
    if (layer.visible) {
      renderer.clearDepth();
      renderer.render(scene, cam);
    }
  };
}

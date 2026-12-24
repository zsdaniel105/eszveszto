import * as T from "three";
import {
  characterById,
  type Player,
  type Pose,
  type PublicGame,
} from "../../shared/game";
export const palette = [
  "#168888",
  "#ce354d",
  "#e9a838",
  "#534ea6",
  "#338ccb",
  "#ff7654",
];
export const gestures = [
  "Integetés",
  "Taps",
  "Nevetés",
  "Tánc",
  "Facepalm",
  "Mutatás",
  "Vállvonás",
];
export function avatar(parent: T.Group, index: number) {
  const root = new T.Group();
  parent.add(root);
  const ball = new T.SphereGeometry(0.5, 10, 7),
    cube = new T.BoxGeometry();
  const skin = "#ff9f67",
    ink = "#241a32";
  function make(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = skin,
    square = false,
  ) {
    const m = new T.Mesh(
      square ? cube : ball,
      new T.MeshLambertMaterial({ color }),
    );
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    root.add(m);
    return m;
  }
  const shirt = make(0, 0.84, 0, 0.74, 0.87, 0.61, ink);
  const head = make(0, 1.59, 0, 0.96, 0.94, 0.86);
  const hair = make(0, 1.92, -0.07, 1, 0.45, 0.89, ink);
  const cap = make(0, 2.09, 0, 0.78, 0.39, 0.73, "#cc3757");
  const brim = make(0, 2, 0.24, 1, 0.12, 0.76, "#ffbe55");
  const mouth = make(0, 1.43, 0.414, 0.19, 0.05, 0.05, ink);
  const sides = [-1, 1].map((s) => ({
    s,
    foot: make(s * 0.19, 0.23, 0, 0.26, 0.44, 0.31, ink),
    arm: make(s * 0.42, 0.96, 0, 0.24, 0.58, 0.28),
    eye: make(s * 0.17, 1.64, 0.405, 0.092, 0.144, 0.063, ink),
    glass: make(s * 0.17, 1.64, 0.438, 0.31, 0.22, 0.08, "#213451"),
    moustache: make(s * 0.093, 1.49, 0.44, 0.21, 0.072, 0.054, ink),
  }));
  const curls = Array.from({ length: 5 }, (_, i) =>
    make(
      0.17 * (i - 2),
      1.94 - 0.035 * Math.abs(i - 2),
      0.19,
      0.28,
      0.28,
      0.29,
      ink,
    ),
  );
  const collar = make(0, 1.19, 0, 0.74, 0.24, 0.68, ink);
  let prevX = 0,
    prevZ = 0,
    walk = 0;
  return (
    p: Player,
    pose: Pose | undefined,
    g: PublicGame | null,
    now: number,
  ) => {
    const style = pose?.style ?? 0;
    const hat = style & 3;
    curls.forEach((c) => (c.visible = !!(style & 12) && !hat));
    hair.visible = !!(style & 12);
    hair.scale.y = style & 8 ? 0.66 : 0.4;
    cap.visible = brim.visible = !!hat;
    cap.scale.y = hat === 2 ? 0.63 : 0.39;
    cap.position.y = hat === 2 ? 2.21 : 2.09;
    shirt.material.color.set(
      palette[style >> 6] ?? characterById(p.character).color,
    );
    collar.material.color.copy(shirt.material.color).multiplyScalar(0.57);
    const result = g?.result?.players.find((a) => a.playerId === p.id);
    const emote = result ? (result.correct ? 4 : 5) : (pose?.gesture ?? 0);
    const t = now * 0.006 + index;
    const distance = Math.hypot(
      parent.position.x - prevX,
      parent.position.z - prevZ,
    );
    walk = Math.min(1, walk * 0.75 + distance * 2);
    prevX = parent.position.x;
    prevZ = parent.position.z;
    const bounce = Math.abs(Math.sin(t * 2));
    const jump = !g && (pose?.y ?? 0) > 0.15;
    root.position.y =
      pose?.sit && !g
        ? -0.18
        : emote === 4
          ? 0.24 * bounce
          : emote === 3
            ? 0.1 * bounce
            : walk * 0.065 * bounce;
    root.rotation.z = emote === 4 ? 0.26 * Math.sin(t) : 0;
    head.rotation.x = emote === 5 ? 0.24 : 0;
    mouth.scale.y =
      emote === 3 || emote === 4 ? 0.18 : emote === 5 ? 0.018 : 0.058;
    for (const { s, foot, arm, eye, glass, moustache } of sides) {
      glass.visible = !!(style & 16);
      moustache.visible = !!(style & 32);
      moustache.rotation.z = -s * 0.29;
      eye.scale.y = Math.sin(t * 0.32) > 0.994 ? 0.015 : 0.144;
      foot.position.z =
        pose?.sit && !g ? 0.34 : s * Math.sin(t * 2) * walk * 0.21;
      foot.position.y = g ? 0.4 : jump ? 0.38 : 0.24;
      if (g) foot.position.z = 0.33;
      const answered = g?.answeredPlayerIds.includes(p.id);
      arm.position.set(
        s * 0.43,
        answered ? 1.21 : g ? 1.29 : 0.94,
        answered ? 0.52 : g ? 0.31 : -foot.position.z,
      );
      arm.rotation.x = answered ? 1.45 : g ? 0.96 : 0;
      arm.rotation.z = s * 0.21;
      // Only generic motions are relayed, never the selected button.
      if (g && !result && pose?.work) {
        const wipe = pose.work === 2;
        arm.position.set(
          s * 0.32 + (wipe ? 0.19 * Math.sin(t * 2) : 0),
          1.22 + (wipe ? 0 : 0.38 * bounce),
          0.5,
        );
        arm.rotation.x = wipe ? 1.48 : bounce;
      }
      if (emote === 1 && s > 0) {
        arm.position.y = 1.61;
        arm.rotation.z = Math.sin(t * 2) * 0.72;
      }
      if (emote === 2) arm.position.set(s * (0.12 + 0.29 * bounce), 1.1, 0.5);
      if (emote === 3) arm.position.set(s * 0.27, 0.91, 0.36);
      if (emote === 4 || jump) arm.position.y = 1.58;
      if (emote === 5 && s > 0) arm.position.set(0.04, 1.64, 0.5);
      if (emote === 6 && s > 0) {
        arm.position.set(0.39, 1.18, 0.51);
        arm.rotation.x = 1.57;
      }
      if (emote === 7) {
        arm.position.set(s * 0.55, 1.26, 0.17);
        arm.rotation.z = s * 1.12;
      }
    }
  };
}

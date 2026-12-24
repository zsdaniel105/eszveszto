import { portrait, garments, sleeve } from "./sculpt";
import * as T from "three";
import {
  characterById,
  type Player,
  type Pose,
  type PublicGame,
} from "../../shared/game";
export const outfits = [5, 88, 168, 230, 265, 340];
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
  const ball = new T.SphereGeometry(0.5, 16, 10);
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
  ) {
    const m = new T.Mesh(ball, new T.MeshLambertMaterial({ color }));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    root.add(m);
    return m;
  }
  const portraitUpdate = portrait(root, index);
  const shirt = garments(root, index);
  root.scale.x = [1, 1.045, 0.96, 1.075][index % 4];
  let gaze = 0;
  const sides = [-1, 1].map((s) => ({
    s,
    foot: make(s * 0.19, 0.23, 0, 0.285, 0.412, 0.378, ink),
    arm: sleeve(root),
    upper: make(0, 0, 0, 0.26, 0.5, 0.26, "#fff1cb"),
  }));
  let prevX = 0,
    prevZ = 0,
    walk = 0;
  return (
    p: Player,
    pose: Pose | undefined,
    g: PublicGame | null,
    now: number,
    targetAngle = 0,
    alarmed = false,
  ) => {
    const style = pose?.style ?? outfits[index % outfits.length];
    shirt.material.color.set(
      palette[style >> 6] ?? characterById(p.character).color,
    );

    const result = g?.result?.players.find((a) => a.playerId === p.id);
    const emote = alarmed
      ? 8
      : result
        ? result.correct
          ? 4
          : 5
        : (pose?.gesture ?? 0);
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
    gaze += (T.MathUtils.clamp(targetAngle, -0.79, 0.79) - gaze) * 0.12;
    const standing = g?.ranking.find((a) => a.id === p.id);
    portraitUpdate(
      style,
      t,
      emote,
      gaze,
      standing?.rank === 1 && standing.score > 0,
    );
    for (const { s, foot, arm, upper } of sides) {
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
      arm.rotation.x = answered ? -1.45 : g ? -0.96 : 0;
      arm.rotation.z = s * 0.21;
      // Only generic motions are relayed, never the selected button.
      if (g && !result && pose?.work) {
        const wipe = pose.work === 2;
        arm.position.set(
          s * 0.32 + (wipe ? 0.19 * Math.sin(t * 2) : 0),
          1.22 + (wipe ? 0 : 0.38 * bounce),
          0.5,
        );
        arm.rotation.x = wipe ? -1.48 : -bounce;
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
        arm.rotation.x = -1.57;
      }
      if (emote === 7) {
        arm.position.set(s * 0.55, 1.26, 0.17);
        arm.rotation.z = s * 1.12;
      }
      if (emote === 8 || emote === 4) {
        arm.position.set(
          s * (0.53 + 0.055 * Math.sin(t * 3)),
          1.54 + 0.095 * Math.sin(t * 2 + s),
          0.31,
        );
        arm.rotation.z = s * (2.72 + 0.34 * Math.sin(t * 3));
      }
      if (emote === 5 && s > 0) {
        arm.rotation.z = 2.5;
        arm.position.set(0.174, 1.55, 0.506);
      }
      const shoulder = s * 0.336;
      const dx = arm.position.x - shoulder,
        dy = arm.position.y - 1.1,
        dz = arm.position.z;
      upper.position.set(shoulder + dx / 2, 1.1 + dy / 2, dz / 2);
      upper.scale.y = Math.hypot(dx, dy, dz) + 0.21;
      upper.rotation.set(
        Math.atan2(dz, dy),
        0,
        -Math.atan2(dx, Math.hypot(dy, dz)),
      );
    }
  };
}

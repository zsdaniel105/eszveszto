import { portrait, garments, sleeve, sneaker } from "./sculpt";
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
  const upperShape = new T.CapsuleGeometry(0.132, 0.28, 5, 12);
  const cloth = new T.MeshLambertMaterial({ color: 0xfff1cb });
  function shoulder() {
    const m = new T.Mesh(upperShape, cloth);
    root.add(m);
    return m;
  }
  const portraitUpdate = portrait(root, index);
  const shirt = garments(root, index);

  let gaze = 0;
  const sides = [-1, 1].map((s) => ({
    s,
    foot: sneaker(root, s),
    arm: sleeve(root),
    upper: shoulder(),
  }));
  let prevX = parent.position.x,
    prevZ = parent.position.z,
    walk = 0;
  return (
    p: Player,
    pose: Pose | undefined,
    g: PublicGame | null,
    now: number,
    targetAngle = 0,
    alarmed = false,
    hideCrown = false,
  ) => {
    const style = pose?.style ?? outfits[index % outfits.length];
    shirt.material.color.set(
      palette[style >> 6] ?? characterById(p.character).color,
    );

    cloth.color.copy(shirt.material.color);
    for (const { arm } of sides) arm.dye(cloth.color);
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
      emote === 5 ? 0 : gaze,
      !hideCrown && standing?.rank === 1 && standing.score > 0,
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
        arm.position.set(0.65, 1.38, 0.24);
        arm.rotation.set(0, 0, 2.73 + Math.sin(t * 2) * 0.46);
      }
      if (emote === 2) {
        arm.position.set(s * (0.33 + 0.16 * bounce), 1.05, 0.46);
        arm.rotation.set(-1.5, 0, -s * 0.72);
      }
      if (emote === 3) {
        arm.position.set(s * 0.33, 0.91, 0.32);
        arm.rotation.set(-1.75, 0, -s * 0.56);
      }
      if (emote === 5 && s > 0) {
        // Cradle the cheek below the visor, including when seated.
        arm.position.set(0.39, 1.2, 0.53);
        arm.rotation.set(0.2, 0, -2.73);
      }
      if (emote === 6 && s > 0) {
        arm.position.set(0.39, 1.18, 0.51);
        arm.rotation.set(-1.57, 0, 0);
      }
      if (emote === 7) {
        arm.position.set(s * 0.51, 1.14, 0.23);
        arm.rotation.set(0.55, 0, s * 1.98);
      }
      if (emote === 8 || emote === 4 || (jump && !emote)) {
        arm.position.set(
          s * (0.64 + 0.04 * Math.sin(t * 3)),
          1.43 + 0.07 * Math.sin(t * 2 + s),
          0.27,
        );
        arm.rotation.set(0, 0, s * (2.56 + 0.31 * Math.sin(t * 3)));
      }
      const shoulder = s * 0.336;
      const dx = arm.position.x - shoulder,
        dy = arm.position.y - 1.1,
        dz = arm.position.z;
      upper.position.set(shoulder + dx / 2, 1.1 + dy / 2, dz / 2);
      upper.scale.y = (Math.hypot(dx, dy, dz) + 0.21) / 0.544;
      arm.scale.x = s;
      upper.rotation.set(
        Math.atan2(dz, dy),
        0,
        -Math.atan2(dx, Math.hypot(dy, dz)),
      );
    }
  };
}

import { finishUV, swatch, furnishingMaterial } from "./finishes";
import { badge, expression } from "./dial";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { PublicRoom } from "../../shared/game";

import { furnish } from "./show";
import type { AbilityId } from "../../shared/sabotage";
const tips: Record<AbilityId, string> = {
  freeze: "Jég • Ütésekkel kell feltörni a pultot.",
  slime: "Slime • Le kell törölni a ragacsot.",
  ink: "Tintabomba • Pacák takarják a válaszokat.",
  roulette: "Kalapács • Megszédíti a játékost.",
  shuffle: "Gombcsere • Összekeveri a válaszokat.",
  "upside-down": "Áramütés • Vissza kell kapcsolni az áramot.",
};
const quarter = Math.PI / 2;
export function seat(room: PublicRoom, id: string) {
  const index = Math.max(
    0,
    room.players.findIndex((p) => p.id === id),
  );
  const side = [0, 1, 3, 2][index % 4];
  const paired = index >= 4 || room.players.length > index + 4;
  const yaw = side * quarter + (paired ? (index >= 4 ? 0.28 : -0.28) : 0);
  return { x: 4.55 * Math.sin(yaw), z: 4.55 * Math.cos(yaw), yaw };
}

export function buildClub(stage: T.Group) {
  // Keep scenery and light strips in two batches.
  const show = furnish(stage);
  const batches: T.BufferGeometry[][] = [[], []];
  const pivot = new T.Object3D();
  function paint(
    shape: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    color: number,
    lit = false,
    tilt = 0,
  ) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    if (!lit) finishUV(g, swatch(color));
    g.rotateZ(tilt).translate(x, y, z);
    pivot.updateMatrix();
    g.applyMatrix4(pivot.matrix);
    const c = new T.Color(color),
      pos = g.attributes.position;
    const data = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const light = lit ? 1 : 0.76 + 0.22 * Math.min(1, pos.getY(i) / 2);
      data.set([c.r * light, c.g * light, c.b * light], i * 3);
    }
    g.setAttribute("color", new T.BufferAttribute(data, 3));
    batches[Number(lit)].push(g);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    round = 0,
    lit = false,
  ) {
    paint(
      round
        ? new RoundedBoxGeometry(w, h, d, 1, round)
        : new T.BoxGeometry(w, h, d),
      x,
      y,
      z,
      c,
      lit,
    );
  }
  function disc(
    y: number,
    r: number,
    h: number,
    c: number,
    lit = false,
    z = 0,
  ) {
    paint(new T.CylinderGeometry(r, r, h, 48), 0, y, z, c, lit);
  }
  const cream = 0xffdcab,
    wood = 0xac6342;
  disc(-0.05, 8.4, 0.1, 0x634350);
  disc(0.012, 3.18, 0.02, 0xe09b63);
  disc(0.025, 3.12, 0.015, 0x953e50);
  disc(0.045, 2.22, 0.03, 0x582637);
  disc(0.18, 2.05, 0.3, 0x315056);
  disc(0.34, 1.98, 0.04, cream);
  disc(5.95, 8.5, 0.1, 0x392635);
  disc(5.78, 3.6, 0.22, 0x633747);
  disc(5.65, 3.39, 0.06, cream, true);
  disc(5.59, 3.29, 0.07, 0x392534);
  disc(5.47, 1.65, 0.16, 0xffe0b0, true);
  for (let i = 0; i < 32; i++) {
    pivot.rotation.y = (i * Math.PI) / 16;
    box(0, 2.96, -8.03, 1.61, 6, 0.22, 0x422b42, 0.045);
    box(0, 0.55, -7.86, 1.59, 1.1, 0.16, wood);
    if (i % 2 === 1) {
      for (const side of [-1, 1]) {
        box(side * 0.687, 3.26, -7.89, 0.035, 3.89, 0.05, 0x925948);
        box(side * 0.386, 5.17, -7.89, 0.57, 0.035, 0.04, 0x925948);
      }
      paint(
        new T.OctahedronGeometry(0.135).scale(1, 0.57, 0.4),
        0,
        5.17,
        -7.86,
        0xd8974c,
      );
    }
    box(0, 5.33, -7.83, 1.584, 0.07, 0.1, wood);
    box(0, 5.246, -7.82, 1.584, 0.026, 0.1, 0xd8974c);
    box(0, 5.54, -7.87, 1.6, 0.12, 0.15, cream, 0, true);
    if (i % 4 === 0)
      for (let j = -3; j <= 3; j++)
        box(j * 0.19, 2.87, -7.78, 0.12, 5.52, 0.21, wood, 0.035);
    if (i % 4 === 2) {
      box(0, 3.22, -7.78, 0.092, 2.4, 0.09, 0x98ecdc, 0.04, true);
      for (const side of [-1, 1]) {
        box(0.15 * side, 3.22, -7.79, 0.034, 1.6, 0.056, 0xfab975, 0.016);
        paint(
          new T.OctahedronGeometry(0.115).scale(1, 1.55, 0.5),
          0,
          3.22 + side * 1.45,
          -7.76,
          cream,
          true,
        );
      }
    }
    box(0, 1.1, -7.768, 1.578, 0.042, 0.043, 0xe2a056);
    box(0, 0.103, -7.76, 1.578, 0.18, 0.062, 0x392538);
  }
  for (let i = 0; i < 4; i++) {
    pivot.rotation.y = quarter * i + 0.76;
    box(0, 0.29, -6.78, 3.74, 0.52, 1.35, 0x713044, 0.2);
    box(0, 0.91, -7.22, 3.78, 1.23, 0.54, 0xa64756, 0.23);
    for (let k = -1; k <= 1; k++)
      box(k * 1.18, 0.62, -6.61, 1.16, 0.33, 1.06, 0xb85a5f, 0.14);
    box(-1, 0.99, -6.83, 0.74, 0.56, 0.26, 0xffac4e, 0.12);
    box(1, 0.99, -6.83, 0.74, 0.56, 0.26, 0x317c76, 0.12);
    for (const side of [-1, 1]) {
      box(side * 1.8, 0.708, -6.599, 0.262, 0.581, 1.054, 0x893047, 0.127);
      box(side * 1.8, 0.988, -6.599, 0.252, 0.068, 1.012, 0xe48164, 0.034);
      for (let j = 0; j < 3; j++)
        paint(
          new T.SphereGeometry(0.046, 10, 7),
          side * (0.23 + j * 0.48),
          1.361,
          -6.953,
          0x792940,
        );
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++)
        paint(
          new T.SphereGeometry(0.039, 8, 6).scale(1, 0.9, 0.5),
          side * (0.9 + i * 0.2),
          0.994,
          -6.699,
          0x693046,
        );
    }
    pivot.rotation.y += 0.38;
    disc(0.36, 0.39, 0.72, 0x204853, false, -6.68);
    disc(0.76, 0.53, 0.09, wood, false, -6.68);
    disc(0.822, 0.199, 0.038, 0xd8974c, false, -6.68);
    disc(1.058, 0.343, 0.03, 0xd8974c, false, -6.68);
    disc(1.39, 0.174, 0.025, 0xdd9148, false, -6.68);
    disc(0.95, 0.065, 0.36, cream, false, -6.68);
    paint(
      new T.CylinderGeometry(0.17, 0.33, 0.33, 18),
      0,
      1.22,
      -6.68,
      cream,
      true,
    );
    pivot.rotation.y -= 0.78;
    disc(0.42, 0.38, 0.84, cream, false, -6.9);
    for (let j = -2; j <= 2; j++)
      paint(
        new T.SphereGeometry(1, 8, 6).scale(0.18, 0.69, 0.15),
        j * 0.19,
        1.26,
        -6.9 + 0.08 * Math.cos(j),
        j % 2 ? 0x527746 : 0x49804d,
        false,
        -j * 0.38,
      );
  }
  pivot.rotation.y = 0;

  const display = new T.Group();
  stage.add(display);
  const shell = new T.Mesh(
    new RoundedBoxGeometry(2.68, 2.06, 2.68, 3, 0.26),
    new T.MeshPhongMaterial({ color: 0xffdeb8, shininess: 24 }),
  );
  display.add(shell);
  const foot = new RoundedBoxGeometry(0.29, 0.34, 0.29, 2, 0.1);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const stand = new T.Mesh(foot, shell.material);
      stand.position.set(x, -1.105, z);
      display.add(stand);
    }
  for (const side of [-1, 1]) {
    const bevel = new T.Mesh(
      new RoundedBoxGeometry(2.536, 0.068, 2.536, 2, 0.034),
      new T.MeshPhongMaterial({ color: 0xde8c51, shininess: 32 }),
    );
    bevel.position.y = side * 1.005;
    display.add(bevel);
  }
  display.position.y = 1.595;
  const decor = furnishingMaterial.clone();
  const strips = new T.MeshBasicMaterial({ vertexColors: true });
  const walls = new T.Mesh(mergeGeometries(batches[0]), decor);
  walls.receiveShadow = true;
  stage.add(walls, new T.Mesh(mergeGeometries(batches[1]), strips));
  const track = new T.MeshBasicMaterial({ color: 0x95ebd8 });
  const rails = Array.from({ length: 4 }, (_, i) => {
    const guide = new T.Group();
    guide.rotation.y = i * quarter;
    display.add(guide);
    const lamp = new T.Mesh(
      new RoundedBoxGeometry(2.05, 0.038, 0.035, 1, 0.016).translate(
        1.025,
        0,
        0,
      ),
      track,
    );
    lamp.position.set(-1.025, -0.943, 1.325);
    guide.add(lamp);
    return lamp;
  });
  const shadow = document.createElement("canvas");
  shadow.width = shadow.height = 128;
  const brush = shadow.getContext("2d")!,
    fade = brush.createRadialGradient(64, 64, 1, 64, 64, 64);
  fade.addColorStop(0, "#180e23ab");
  fade.addColorStop(0.54, "#170a205b");
  fade.addColorStop(1, "#170a2000");
  brush.fillStyle = fade;
  brush.fillRect(0, 0, 128, 128);
  const footprint = new T.PlaneGeometry(3.35, 3.35);
  const shade = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadow),
    transparent: true,
    depthWrite: false,
  });
  const shadows = Array.from({ length: 8 }, () => {
    const m = new T.Mesh(footprint, shade);
    m.rotation.x = -quarter;
    stage.add(m);
    return m;
  });
  const canvas = document.createElement("canvas");
  canvas.width = 1152;
  canvas.height = 960;
  const ctx = canvas.getContext("2d")!,
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshBasicMaterial({ map, alphaTest: 0.45 });
  const panel = new T.PlaneGeometry(2.39, 1.81);
  for (let i = 0; i < 4; i++) {
    const face = new T.Mesh(panel, mat);
    face.rotation.y = i * quarter;
    face.translateZ(1.344);
    display.add(face);
  }
  let last = "",
    seating = "";
  return (
    r: PublicRoom,
    now: number,
    aiming: boolean,
    offer?: AbilityId,
    id = "",
  ) => {
    show(r, now);
    const g = r.game;
    display.visible = !!g && !aiming;
    const layout = r.players.map((p) => p.id).join("/" + Number(aiming));
    if (layout !== seating) {
      seating = layout;
      shadows.forEach((m, i) => {
        const p = r.players[i];
        m.visible = !!p;
        if (p) {
          const { x, z } = seat(r, p.id);
          m.position.set(0.9 * x, 0.029, 0.9 * z);
        }
      });
    }
    if (!g) return;
    const timeLeft = (g.deadline ?? now) - now;
    const urgent = r.phase === "question" && timeLeft <= 3000;
    const result = g.result?.players.find((p) => p.playerId === id);
    const wrong = r.phase === "results" && !result?.correct;
    const pulse = urgent ? 0.5 + 0.5 * Math.cos(timeLeft * 0.009) : 0;
    decor.color.setHex(g.isFinale ? 0x967996 : 0xffffff);
    strips.color
      .setHex(urgent ? 0xff853c : g.isFinale ? 0xffc260 : 0xffffff)
      .multiplyScalar(1 + pulse * 0.7);
    if (aiming) return;
    const fraction = T.MathUtils.clamp(
      timeLeft / Math.max(1, (g.deadline ?? now) - g.startedAt),
      0,
      1,
    );
    track.color.setHex(urgent ? 0xff8b46 : g.isFinale ? 0xffbf59 : 0x95ebd8);
    for (const rail of rails) {
      rail.visible = fraction > 0;
      rail.scale.x = Math.max(0.001, fraction);
    }

    const sec = g.deadline
      ? Math.max(0, Math.ceil((g.deadline - now) / 1000))
      : 0;
    const age = Math.max(0, now - g.startedAt);
    display.position.y =
      1.595 -
      (r.phase === "question" ? 0.23 : 0) *
        (1 - T.MathUtils.smoothstep(age, 0, 360));
    display.position.x =
      wrong && age < 390 ? 0.067 * Math.sin(age * 0.065) * (1 - age / 390) : 0;
    const key = g.phaseId + "/" + sec + "/" + (offer ?? "");
    if (last === key) return;
    last = key;
    const prompt =
      g.question?.prompt ??
      ({
        "category-vote": "Melyik témát válasszuk?",
        "sabotage-selection": offer ? tips[offer] : "Mivel szívatsz?",
        "sabotage-reveal": "Vigyázz!",
        "final-results": "Végeredmény",
        leaderboard: "Állás",
        finale: "Döntő",
      }[r.phase as string] ||
        "Észvesztő");
    ctx.clearRect(0, 0, 1152, 960);
    ctx.beginPath();
    ctx.roundRect(0, 0, 1152, 960, 88);
    const bg = ctx.createLinearGradient(0, 0, 0, 960);
    bg.addColorStop(0, "#24324a");
    bg.addColorStop(1, "#17192d");
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = "#405266";
    ctx.fillRect(72, 164, 1008, 5);
    if (g.categoryId) badge(ctx, g.categoryId);
    ctx.textBaseline = "alphabetic";
    ctx.font = "bold 59px sans-serif";
    ctx.fillStyle = "#91e9d8";
    ctx.textAlign = "left";
    ctx.fillText(g.round + " / " + g.totalQuestions, 72, 118);
    ctx.textAlign = "right";
    ctx.fillStyle = sec <= 4 ? "#ffac73" : "#ffe4bb";
    ctx.fillText(g.deadline ? sec + " mp" : "ÉSZVESZTŐ", 1080, 118);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff5df";
    if (r.phase === "leaderboard" || r.phase === "results") {
      const ok = !!result?.correct;
      expression(ctx, ok);
      ctx.font = "900 68px system-ui,sans-serif";
      ctx.fillText(
        ok
          ? "Szép volt!"
          : result?.optionIndex == null
            ? "Lejárt az idő!"
            : "Majd a következő!",
        576,
        804,
        1010,
      );
      map.needsUpdate = true;
      return;
    }
    let lines: string[] = [],
      size = offer ? 77 : 100;
    for (; size >= 32; size -= 4) {
      ctx.font = "800 " + size + "px system-ui,sans-serif";
      lines = [""];
      for (const word of prompt.split(/\s+/)) {
        const line = lines.at(-1)!;
        if (line && ctx.measureText(line + " " + word).width > 1010)
          lines.push(word);
        else lines[lines.length - 1] = (line + " " + word).trim();
      }
      if (lines.length * size * 1.21 < 690) break;
    }
    lines.forEach((line, i) =>
      ctx.fillText(
        line,
        576,
        533 + (i - (lines.length - 1) / 2) * size * 1.2,
        1010,
      ),
    );
    map.needsUpdate = true;
  };
}

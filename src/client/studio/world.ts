import { scenery } from "./scenery";
import { lighting } from "./lighting";
import { broadcast, wideShot } from "./broadcast";
import { entrance } from "./entrance";
import { furnishLobby } from "./furniture";
import { dressingMirror } from "./dressing";
import { sculpt } from "./sculpt";
import { buildClub, seat } from "./club";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { effects } from "./chaos";
import { avatar, palette, outfits } from "./avatar";
import * as T from "three";
import { type PublicRoom, type Pose } from "../../shared/game";
import { floor } from "./floor";
const gold = "#ffbf56",
  red = "#b72941",
  dark = "#241731",
  wood = "#773f34";
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(0.5, 12, 8);
const matte = new T.MeshLambertMaterial({ vertexColors: false });
function part(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  round = false,
) {
  const obj = new T.Mesh(
    round ? ball : cube,
    new T.MeshLambertMaterial({ color }),
  );
  obj.position.set(x, y, z);
  obj.scale.set(w, h, d);
  parent.add(obj);
  return obj;
}
function sign(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = Math.max(96, Math.round((1024 * h) / w));
  const ctx = canvas.getContext("2d")!,
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, alphaTest: 0.45 }),
  );
  panel.position.set(x, y, z);
  parent.add(panel);
  let last = "";
  return (label: string) => {
    if (label === last) return;
    last = label;
    ctx.clearRect(0, 0, 1024, canvas.height);
    ctx.beginPath();
    ctx.roundRect(
      6,
      6,
      1012,
      canvas.height - 12,
      Math.min(canvas.height * 0.32, 74),
    );
    ctx.fillStyle = label.includes("ON AIR") ? "#b9203e" : "#1a2037";
    ctx.fill();
    ctx.strokeStyle = label.endsWith("✓") ? "#95ffdd" : gold;
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.fillStyle = "#fff0bc";
    ctx.font =
      "italic 900 " + Math.floor(canvas.height * 0.58) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (label.length > 34) {
      const words = label.split(" ");
      const lines = [""];
      for (const word of words) {
        if (lines[lines.length - 1].length + word.length > 42) lines.push("");
        lines[lines.length - 1] += " " + word;
      }
      ctx.font =
        "bold " +
        Math.min(49, Math.floor((canvas.height * 0.88) / lines.length)) +
        "px sans-serif";
      lines.forEach((l, i) =>
        ctx.fillText(l, 512, (canvas.height * (i + 0.5)) / lines.length, 960),
      );
    } else if (label.startsWith("⚡ ")) {
      ctx.fillText(label.slice(2), 580, canvas.height / 2, 795);
      ctx.fillStyle = gold;
      ctx.fill(
        new Path2D("M100 25 L165 25 115 90 162 90 58 181 88 114 43 114 Z"),
      );
    } else ctx.fillText(label, 512, canvas.height / 2, 940);
    map.needsUpdate = true;
  };
}
export const obstacles = [
  { x: -5, z: -2, w: 4, d: 1.3, h: 1.1 },
  { x: 2.3, z: -5.4, w: 1, d: 1, h: 1.2 },
  { x: 6, z: -5.85, w: 3.6, d: 1.5, h: 2.5 },
  { x: 7, z: 0, w: 1.6, d: 4, h: 1.4 },
  { x: 5, z: 0, w: 1.3, d: 2.7, h: 0.62 },
  { x: -7.4, z: 2, w: 1, d: 3, h: 3.14 },
];
export function world() {
  const scene = new T.Scene(),
    fixed = new T.Group(),
    lobby = new T.Group(),
    stage = new T.Group();
  scene.add(lobby, stage, new T.HemisphereLight(0xfff3df, 0x987ba2, 1.39));
  const key = new T.DirectionalLight(0xffe5ce, 1.93);

  scene.add(key);
  stage.visible = false;
  lobby.add(floor(obstacles));
  const box = (
    ...args: Parameters<typeof part> extends [unknown, ...infer P] ? P : never
  ) => part(fixed, ...args);
  box(0, 6.05, 0, 16, 0.1, 14, dark);
  box(0, 3, 7.05, 16, 6, 0.1, dark);
  for (const s of [-1, 1]) {
    box(s * 8.05, 3, 0, 0.1, 6, 14, "#493055");
    box(s * 5, 3, -7.06, 6, 6, 0.12, dark);
    box(s * 7.94, 5.6, 0, 0.05, 0.07, 14, gold);
    box(s * 3.6, 5.93, 0, 0.15, 0.08, 12, "#fff0be");
    for (let i = -5; i <= 5; i += 2)
      box(s * 7.96, 3, i, 0.05, 3, 0.07, "#79eee0");
    for (let i = 0; i < 5; i++)
      box(
        s * (2.83 + i * 0.23),
        2.9,
        -6.78,
        0.22,
        5.8,
        0.32,
        i % 2 ? red : "#801831",
      );
  }
  box(0, 4.75, -7, 4, 2.5, 0.2, dark);
  scenery(lobby);
  const ready = sign(lobby, 0, 3.85, -6.36, 3, 0.54);
  scene.background = new T.Color("#ffdf94");
  const gate = entrance(lobby);
  const shellSize = fixed.children.length;
  furnishLobby(lobby);
  sign(lobby, -5.5, 3, -6.7, 3.2, 0.73)("RECEPCIÓ");
  sign(lobby, 2.3, 0.68, -4.88, 0.85, 0.28)("READY");
  for (let i = 0; i < 3; i++)
    sign(
      lobby,
      4.8 + i * 1.2,
      2.14,
      -5.06,
      1,
      0.28,
    )(["PIXEL", "KÁOSZ", "SODA"][i]);
  box(-7.4, 0.054, 2, 1, 0.108, 3, wood);
  box(-7.84, 1.58, 2, 0.18, 3.1, 3.12, gold);
  box(-7.741, 1.58, 2, 0.05, 2.91, 2.82, "#354962");
  const reflect = dressingMirror(lobby);
  const plaque = new T.Group();
  lobby.add(plaque);
  plaque.position.set(-7.67, 3.49, 2);
  plaque.rotation.y = Math.PI / 2;
  sign(plaque, 0, 0, 0, 3.12, 0.46)("ÖLTÖZŐ  ·  TÜKÖR");
  for (const side of [-1, 1])
    for (let i = 0; i < 8; i++)
      box(
        -7.68,
        0.32 + i * 0.36,
        2 + side * 1.485,
        0.113,
        0.113,
        0.113,
        "#fff4c7",
        true,
      );

  box(0, 5.43, 0, 0.54, 0.28, 0.54, wood, true);
  box(0, 5.32, 0, 0.38, 0.17, 0.38, "#ffe0a2", true);
  const fan = new T.Group();
  lobby.add(fan);
  for (let i = 0; i < 3; i++) {
    const blade = part(fan, 0, 5.45, 0, 0.26, 0.09, 1.6, gold);
    blade.geometry = new RoundedBoxGeometry(1, 1, 1, 2, 0.32);
    blade.rotation.y = i * 2.094;
    blade.translateZ(0.8);
  }
  box(0, 5.7, 0, 0.13, 0.6, 0.13, wood);
  fixed.updateMatrixWorld();
  for (const target of [scene, lobby])
    for (const shape of [cube, ball]) {
      const list = fixed.children.filter(
        (o, index) =>
          (target === scene) === index < shellSize &&
          o instanceof T.Mesh &&
          o.geometry === shape,
      ) as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>[];
      const batch = new T.InstancedMesh(shape, matte, list.length);
      list.forEach((o, i) => {
        batch.setMatrixAt(i, o.matrixWorld);
        batch.setColorAt(i, o.material.color);
      });
      if (list.length) lobby.add(batch);
    }
  const screen = buildClub(stage);
  // Bake the fixed parts once for all seats. Moving keys stay independent.
  const bodywork = sculpt();
  function casing(
    w: number,
    h: number,
    d: number,
    r: number,
    y: number,
    z: number,
    color: string,
    x = 0,
  ) {
    bodywork.add(new RoundedBoxGeometry(w, h, d, 2, r), color, x, y, z);
  }
  const plinth = new RoundedBoxGeometry(1.49, 0.85, 0.71, 3, 0.149);
  const vertices = plinth.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i);
    vertices.setX(i, vertices.getX(i) * (0.9 + 0.23 * y));
    vertices.setZ(i, vertices.getZ(i) * (0.94 + 0.136 * y));
  }
  plinth.computeVertexNormals();
  plinth.translate(0, 0.516, 0.75);
  casing(1.423, 0.155, 0.808, 0.074, 0.096, 0.75, "#122f40");
  casing(1.37, 0.052, 0.756, 0.024, 0.17, 0.75, "#de9553");
  casing(1.701, 0.169, 0.932, 0.084, 0.906, 0.75, "#163b46");
  casing(1.716, 0.051, 0.936, 0.025, 0.974, 0.75, "#ffbe67");
  casing(1.77, 0.121, 0.956, 0.06, 1.038, 0.75, "#338983");
  casing(1.618, 0.415, 0.138, 0.066, 0.71, 1.129, "#ffbc65");
  casing(1.57, 0.372, 0.119, 0.058, 0.71, 1.161, "#172137");
  for (const side of [-1, 1]) {
    casing(0.109, 0.233, 0.827, 0.054, 1.015, 0.737, "#b46441", side * 0.84);
    for (let j = 0; j < 4; j++)
      casing(
        0.035,
        0.201,
        0.046,
        0.017,
        0.352,
        1.089,
        "#113842",
        side * (0.35 + 0.069 * j),
      );
  }
  for (let i = 0; i < 4; i++)
    casing(0.338, 0.048, 0.383, 0.024, 1.1, 0.64, "#153345", (i - 1.5) * 0.35);
  for (let i = 0; i < 3; i++)
    bodywork.add(
      new T.OctahedronGeometry(0.058, 0),
      "#ffbf60",
      (i - 1) * 0.139,
      0.357,
      1.102,
    );
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      casing(
        0.078 - i * 0.015,
        0.02,
        0.026,
        0.009,
        0.768 - i * 0.056,
        1.058,
        "#edb06a",
        s * 0.657,
      );
    casing(0.093, 0.037, 0.75, 0.017, 1.041, 0.733, "#ffbc73", s * 0.893);
  }
  const counter = bodywork.build(new T.Group());
  const keyShape = new RoundedBoxGeometry(0.298, 0.116, 0.312, 3, 0.051);
  const keyFinish = new T.MeshPhongMaterial({ color: 0xffb046, shininess: 19 });
  const podium = new T.Group();
  stage.add(podium);
  const places = [0, -1.86, 1.86].map((x, i) => {
    const height = [1.07, 0.81, 0.59][i];
    const group = new T.Group();
    podium.add(group);
    group.position.set(x, 0.36, 0);
    const block = new T.Mesh(
      new RoundedBoxGeometry(1.83, height, 1.52, 2, 0.085),
      new T.MeshPhongMaterial({ color: 0x18505a }),
    );
    block.position.y = height / 2;
    group.add(block);
    const rim = new T.Mesh(
      new RoundedBoxGeometry(1.85, 0.102, 1.55, 2, 0.043),
      new T.MeshPhongMaterial({ color: [0xffbd55, 0xb3d8e6, 0xd8875e][i] }),
    );
    rim.position.y = height;
    group.add(rim);
    const name = sign(group, 0, height * 0.5, 0.77, 1.72, 0.385);
    return { group, name, x, y: height + 0.411 };
  });
  const confetti = new T.InstancedMesh(
    new T.PlaneGeometry(0.067, 0.153),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    105,
  );
  confetti.frustumCulled = false;
  const paper = new T.Object3D();
  for (let i = 0; i < confetti.count; i++)
    confetti.setColorAt(
      i,
      new T.Color([0xffc456, 0x94ebd0, 0xff7b67, 0xfff1ca][i % 4]),
    );
  podium.add(confetti);
  const poses = new Map<string, Pose>();
  // All seats share the same moulded shell, piping and swivel base.
  const upholstery = sculpt();
  upholstery.add(
    new T.CylinderGeometry(0.29, 0.38, 0.09, 24),
    "#192637",
    0,
    0.055,
    0,
  );
  upholstery.add(
    new T.CylinderGeometry(0.087, 0.13, 0.44, 16),
    gold,
    0,
    0.27,
    0,
  );
  upholstery.add(
    new RoundedBoxGeometry(1.06, 0.26, 0.94, 3, 0.128),
    red,
    0,
    0.54,
    0,
  );
  upholstery.add(
    new RoundedBoxGeometry(1.07, 0.049, 0.95, 2, 0.024),
    "#ffa665",
    0,
    0.518,
    0,
  );
  upholstery.add(
    new RoundedBoxGeometry(1.07, 0.94, 0.26, 3, 0.129).rotateX(-0.14),
    red,
    0,
    0.96,
    -0.4,
  );
  upholstery.add(
    new RoundedBoxGeometry(0.94, 0.76, 0.214, 3, 0.105).rotateX(-0.14),
    "#df5861",
    0,
    1,
    -0.336,
  );
  for (const s of [-1, 1])
    upholstery.oval(s * 0.228, 1.15, -0.25, 0.07, 0.07, 0.046, "#ac3445");
  const seatShell = upholstery.build(new T.Group());
  const slots = Array.from({ length: 8 }, (_, i) => {
    const group = new T.Group(),
      desk = new T.Group(),
      body = new T.Group();
    scene.add(group);
    group.add(desk, body);
    const animate = avatar(body, i);
    const enamel = new T.MeshPhongMaterial({ shininess: 22 });
    desk.add(counter.clone(), new T.Mesh(plinth, enamel));
    const buttons = Array.from({ length: 4 }, () => {
      const key = new T.Mesh(keyShape, keyFinish);
      desk.add(key);
      return key;
    });
    const chair = new T.Group();
    group.add(chair);
    chair.add(seatShell.clone());
    group.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });

    const tag = new T.Group();
    group.add(tag);
    const label = sign(tag, 0, 2.64, 0, 1.465, 0.295);
    const effect = effects(group);
    const halo = new T.Mesh(
      new T.TorusGeometry(0.83, 0.045, 6, 32),
      new T.MeshBasicMaterial({ color: 0xffdc58 }),
    );
    halo.position.y = 1.44;
    halo.scale.y = 1.2;
    group.add(halo);
    group.visible = false;
    return {
      buttons,
      enamel,
      chair,
      tag,
      group,
      animate,
      body,
      desk,
      label,
      halo,
      effect,
    };
  });
  const rig = lighting(scene, lobby, stage, key);
  const actors = slots.map((s) => s.group);
  const lights = broadcast(stage, key);
  return {
    scene,
    quality: rig.quality,
    reflect,
    poses,
    target(r: PublicRoom, camera: T.Camera, x: number, y: number) {
      camera.updateMatrixWorld();
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
        camera,
      );
      let best: PublicRoom["players"][number] | undefined,
        distance = Infinity;
      const hit = new T.Vector3();
      r.players.forEach((p, i) => {
        const slot = slots[i];
        if (
          !slot.group.visible ||
          !r.game?.sabotage?.targets.some((t) => t.id === p.id && t.connected)
        )
          return;
        const box = new T.Box3().setFromCenterAndSize(
          slot.group.position.clone().add(new T.Vector3(0, 1.44, 0)),
          new T.Vector3(1.48, 2.58, 1.25),
        );
        if (ray.ray.intersectBox(box, hit)) {
          const d = hit.distanceToSquared(ray.ray.origin);
          if (d < distance) {
            best = p;
            distance = d;
          }
        }
      });
      return best;
    },

    idle() {
      lobby.visible = true;
      stage.visible = false;
      slots.forEach((s) => (s.group.visible = false));
      key.color.setHex(0xffe5ce);
      key.intensity = 1.93;
      rig.contacts(actors);
      gate();
      ready("READY");
    },
    update(
      r: PublicRoom,
      id: string,
      now: number,
      opening: number,
      aiming = false,
      hover = "",
      offer?: import("../../shared/sabotage").AbilityId,
    ) {
      const g = r.game;
      lobby.visible = !g;
      stage.visible = !!g;
      fan.rotation.y = now * 0.001;
      if (!g) {
        gate(r, id, now, opening);
        ready(opening || r.countdown ? "●  ON AIR" : "STÚDIÓ  01");
      }
      const final = r.phase === "final-results";
      podium.visible = final;
      if (final && g) {
        places.forEach(({ group, name }, i) => {
          const winner = g.ranking[i];
          group.visible = !!winner;
          if (winner)
            name(winner.rank + ". " + winner.nickname + " · " + winner.score);
        });
        const t = (now - g.startedAt) / 1000;
        confetti.visible = t < 9;
        if (confetti.visible) {
          for (let i = 0; i < confetti.count; i++) {
            const fall = t * (1.1 + (i % 6) * 0.11) - (i % 19) * 0.21;
            paper.position.set(
              3.6 * Math.sin(i * 5.3) + 0.24 * Math.sin(i + t * 2),
              5 - fall,
              Math.cos(i * 7.6) * 1.43,
            );
            paper.rotation.set(i + t * 4, i + t * 3, t * 2 + i);
            paper.updateMatrix();
            confetti.setMatrixAt(i, paper.matrix);
          }
          confetti.instanceMatrix.needsUpdate = true;
        }
      }
      const wide = wideShot(r, now);
      const age = g ? now - g.startedAt : 0;
      const recap = wide && r.phase === "results";
      const best = recap
        ? Math.min(
            ...(g?.result?.players ?? [])
              .filter((a) => a.correct)
              .map((a) => a.responseTimeMs ?? Infinity),
          )
        : Infinity;
      const former =
        recap &&
        g?.ranking.find(
          (a) =>
            a.previousRank === 1 &&
            a.score >
              (g.result?.players.find((b) => b.playerId === a.id)?.total ?? 0),
        );
      const transfer =
        former && former.rank !== 1 && former.connected && age < 1910;
      screen(r, now, aiming || wide, offer, id);
      slots.forEach(
        (
          {
            buttons,
            enamel,
            chair,
            tag,
            group,
            animate,
            desk,
            body,
            label,
            halo,
            effect,
          },
          i,
        ) => {
          const p = r.players[i];
          tag.visible = !final;
          if (final && g) {
            const index = g.ranking.findIndex((a) => a.id === p?.id);
            const place = places[index];
            group.visible = !!place;
            if (!place) return;
            chair.visible = desk.visible = halo.visible = false;
            group.position.set(place.x, place.y, 0);
            group.rotation.y = -place.x * 0.092;
            body.scale.setScalar(1);
            body.rotation.z = 0;
            effect(r, p.id, now);
            animate(
              p,
              {
                x: 0,
                y: 0,
                z: 0,
                yaw: 0,
                style: poses.get(p.id)?.style,
                gesture: index === 0 ? 4 : 2,
              },
              g,
              now,
            );
            return;
          }
          group.visible = !!p && (wide || p.id !== id) && p.connected;
          if (!group.visible) return;

          const rank = g?.ranking.find((a) => a.id === p.id);
          const station = seat(r, p.id);
          const pose = poses.get(p.id);
          const answer = g?.result?.players.find((a) => a.playerId === p.id);
          const style = pose?.style ?? outfits[i % outfits.length];
          enamel.color.set(palette[style >> 6] ?? palette[0]);
          enamel.emissive.setHex(recap && answer?.correct ? 0xffbd52 : 0);
          enamel.emissiveIntensity = 0.35 * (1 + Math.sin(age * 0.009));
          if (wide) {
            const x = (i - (r.players.length - 1) / 2) * 1.86;
            group.position.set(x, 0.36, -1.82 + 0.019 * x * x);
          } else if (g) group.position.set(station.x, 0, station.z);
          else
            group.position.lerp(
              new T.Vector3(pose?.x ?? i - 3, pose?.y ?? 0, pose?.z ?? 4),
              0.28,
            );
          group.rotation.y = wide
            ? -group.position.x * 0.028
            : g
              ? Math.PI + station.yaw
              : Math.PI + (pose?.yaw ?? 0);
          if (aiming) {
            const self = seat(r, id);
            halo.rotation.y =
              Math.atan2(self.x - station.x, self.z - station.z) -
              group.rotation.y;
          }
          halo.visible = aiming && hover === p.id;
          chair.visible = desk.visible = !!g;
          tag.position.y = wide ? 0.17 : g && !aiming ? -1.93 : 0;
          tag.scale.setScalar(wide ? 1.17 : 1);

          tag.position.z = g && !aiming && !wide ? 1.226 : 0;
          const alarmed = aiming && hover === p.id;
          const focus = alarmed
            ? id
            : r.players[
                (i +
                  1 +
                  (Math.floor(now / 3400) %
                    Math.max(1, r.players.length - 1))) %
                  r.players.length
              ]?.id;
          const peer = g && focus ? seat(r, focus) : null;
          const angle = peer
            ? Math.atan2(peer.x - station.x, peer.z - station.z) -
              group.rotation.y
            : 0;
          animate(
            p,
            pose,
            g,
            now,
            wide ? 0 : Math.atan2(Math.sin(angle), Math.cos(angle)),
            alarmed,
            !!transfer,
          );
          tag.rotation.y = aiming ? halo.rotation.y : g ? 0 : -group.rotation.y;
          const fastest = answer?.correct && answer.responseTimeMs === best;
          label(
            recap && answer
              ? (fastest ? "⚡ " : "") +
                  (answer.correct ? "✓ " : "× ") +
                  p.nickname +
                  " +" +
                  answer.total
              : p.nickname + (rank ? " · " + rank.score : p.ready ? " ✓" : ""),
          );
          const squash = effect(r, p.id, now);
          body.scale.set(1 + squash * 0.28, 1 - squash * 0.47, 1);
          body.rotation.z = squash * 0.16;
          buttons.forEach((key, k) => {
            const t = g ? (now - g.startedAt) / 1000 : 0;
            const swap =
              r.phase === "question" &&
              t < 1.6 &&
              g?.sharedAttacks.some(
                (a) => a.targetId === p.id && a.abilityId === "shuffle",
              );
            key.position.y = 1.158 + (swap ? 0.5 * Math.sin(t * 1.96) : 0);
            key.position.x =
              (k - 1.5) * 0.35 * (swap ? Math.cos(t * 3.927) : 1);
          });
        },
      );
      lights(r, now, wide, actors);
      rig.contacts(actors);
    },
  };
}

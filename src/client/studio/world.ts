import { effects } from "./chaos";
import { avatar } from "./avatar";
import * as T from "three";
import { type PublicRoom, type Pose } from "../../shared/game";
import { floor } from "./floor";
const gold = "#ffbf56",
  red = "#b72941",
  teal = "#157b81",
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
    new T.MeshBasicMaterial({ map }),
  );
  panel.position.set(x, y, z);
  parent.add(panel);
  let last = "";
  return (label: string) => {
    if (label === last) return;
    last = label;
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, 1024, canvas.height);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 12;
    ctx.strokeRect(0, 0, 1024, canvas.height);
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
  { x: -7.4, z: 2, w: 1, d: 3, h: 1.4 },
];
export function world() {
  const scene = new T.Scene(),
    fixed = new T.Group(),
    lobby = new T.Group(),
    stage = new T.Group();
  scene.add(lobby, stage, new T.HemisphereLight(0xffefed, 0xbd93d4, 1.95));
  const key = new T.DirectionalLight(0xffe5ce, 1.65);
  key.position.set(4, 7, 4);
  scene.add(key);
  stage.visible = false;
  scene.add(floor([]));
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
  sign(scene, 0, 4.8, -6.49, 5.7, 1.1)("ÉSZVESZTŐ");
  const ready = sign(lobby, 0, 3.85, -6.53, 3, 0.54);
  scene.background = new T.Color("#ffdf94");
  const doors = [-1, 1].map((s) => {
    const g = new T.Group();
    lobby.add(g);
    g.position.z = -6.65;
    part(g, 0, 1.75, 0, 1.99, 3.5, 0.15, teal);
    part(g, 0, 2.45, 0.1, 0.8, 0.8, 0.11, gold, true);
    part(g, 0, 2.45, 0.14, 0.69, 0.69, 0.11, dark, true);
    part(g, -s * 0.79, 1.3, 0.13, 0.09, 0.48, 0.12, gold);
    return g;
  });
  const shellSize = fixed.children.length;
  box(-5, 0.53, -2, 4, 1.06, 1.3, wood);
  box(-5, 1.08, -2, 4.1, 0.1, 1.4, gold);
  box(-5, 1.56, -2, 1, 0.86, 0.76, "#dbb78c");
  box(-5, 1.56, -1.6, 0.85, 0.65, 0.07, dark);
  box(-4, 1.22, -1.7, 0.35, 0.23, 0.35, gold, true);
  sign(lobby, -5.5, 3, -6.7, 3.2, 0.73)("RECEPCIÓ");
  box(2.3, 0.56, -5.4, 1, 1.12, 1, gold);
  box(2.3, 1.18, -5.4, 0.8, 0.38, 0.8, "#ff2437", true);
  sign(lobby, 2.3, 0.68, -4.88, 0.85, 0.28)("READY");
  for (let i = 0; i < 3; i++) {
    const x = 4.8 + i * 1.2;
    box(x, 1.17, -5.85, 1.13, 2.34, 1.5, [red, teal, "#ec5437"][i]);
    box(x, 1.53, -5.07, 0.98, 0.98, 0.09, dark);
    box(x, 0.93, -4.98, 1, 0.13, 0.32, gold);
    sign(lobby, x, 2.14, -5.06, 1, 0.28)(["PIXEL", "KÁOSZ", "SODA"][i]);
  }
  box(7, 0.38, 0, 1.6, 0.76, 4, red);
  box(7.6, 1, 0, 0.48, 1, 4, red);
  for (let i = -1; i <= 1; i++)
    box(7, 0.77, i * 1.28, 1.56, 0.21, 1.22, "#da4654");
  box(5, 0.55, 0, 1.3, 0.14, 2.7, wood);
  box(5, 0.26, 0, 0.72, 0.52, 1.5, wood);
  box(5, 0.79, 0.4, 0.2, 0.34, 0.2, "#fff7cb");
  box(-7.4, 0.66, 2, 1, 1.32, 3, wood);
  box(-7.85, 2.36, 2, 0.12, 2, 2.7, "#81a3bc");
  for (let i = 0; i < 8; i++)
    box(-7.72, 3.34, 0.72 + i * 0.36, 0.17, 0.17, 0.17, gold, true);
  const fan = new T.Group();
  lobby.add(fan);
  for (let i = 0; i < 3; i++) {
    const blade = part(fan, 0, 5.45, 0, 0.26, 0.09, 1.6, gold);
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
      if (list.length) target.add(batch);
    }
  const mount = new T.Group();
  stage.add(mount);
  const screen = sign(mount, 0, 0, 0, 8.5, 1.86);
  const backdrop = part(stage, 0, 2, -6.6, 5, 5, 0.05, dark);
  backdrop.position.y = 2.5;
  const poses = new Map<string, Pose>();
  const slots = Array.from({ length: 8 }, (_, i) => {
    const group = new T.Group(),
      desk = new T.Group(),
      body = new T.Group();
    scene.add(group);
    group.add(desk, body);
    const animate = avatar(body, i);
    part(desk, 0, 0.55, 0.45, 1.61, 1.1, 0.76, teal);
    for (let k = 0; k < 4; k++)
      part(desk, (k - 1.5) * 0.35, 1.12, 0.64, 0.3, 0.13, 0.32, gold);
    const tag = new T.Group();
    group.add(tag);
    const label = sign(tag, 0, 2.64, 0, 1.72, 0.39);
    const effect = effects(group);
    const halo = new T.Mesh(
      new T.TorusGeometry(0.83, 0.045, 6, 32),
      new T.MeshBasicMaterial({ color: 0xffdc58 }),
    );
    halo.position.y = 1.44;
    halo.scale.y = 1.2;
    group.add(halo);
    group.visible = false;
    return { tag, group, animate, body, desk, label, halo, effect };
  });
  return {
    scene,
    poses,
    target(r: PublicRoom, camera: T.Camera, x: number, y: number) {
      camera.updateMatrixWorld();
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
        camera,
      );
      return r.players.find((p, i) => {
        const slot = slots[i];
        return (
          slot.group.visible &&
          r.game?.sabotage?.targets.some((t) => t.id === p.id && t.connected) &&
          ray.ray.intersectsBox(
            new T.Box3().setFromCenterAndSize(
              slot.group.position.clone().add(new T.Vector3(0, 1.44, 0)),
              new T.Vector3(1.78, 2.9, 1.2),
            ),
          )
        );
      });
    },

    idle() {
      doors.forEach((d, i) => (d.position.x = i ? 1 : -1));
      ready("READY");
    },
    update(
      r: PublicRoom,
      id: string,
      now: number,
      opening: number,
      aiming = false,
      hover = "",
    ) {
      const g = r.game;
      lobby.visible = !g;
      stage.visible = !!g;
      fan.rotation.y = now * 0.001;
      doors.forEach(
        (d, i) => (d.position.x = (i ? 1 : -1) * (1 + 2 * opening)),
      );
      ready(
        opening
          ? "ON AIR"
          : r.countdown
            ? "ON AIR · " + Math.max(0, Math.ceil((r.countdown - now) / 1000))
            : "READY " +
              r.players.filter((p) => p.ready).length +
              "/" +
              r.players.length,
      );
      if (g) {
        // Face the same private projection toward each seat, avoiding side-wall clipping.
        const view = seat(r, id);
        const distance = Math.min(
          8.2,
          (view.z + 6.25) /
            (Math.cos(view.yaw) + 0.52 * Math.abs(Math.sin(view.yaw))),
        );
        mount.scale.setScalar(distance / 8.2);
        mount.rotation.y = view.yaw;
        mount.position.set(
          view.x - distance * Math.sin(view.yaw),
          1.85 + distance * 0.217,
          view.z - distance * Math.cos(view.yaw),
        );
      }
      mount.visible = !aiming;
      if (g)
        screen(
          g.question?.prompt ??
            (r.phase === "category-vote" ? "KATEGÓRIA" : "ÉSZVESZTŐ"),
        );
      slots.forEach(
        ({ tag, group, animate, desk, body, label, halo, effect }, i) => {
          const p = r.players[i];
          group.visible = !!p && p.id !== id && p.connected;
          if (!group.visible) return;

          const rank = g?.ranking.find((a) => a.id === p.id);
          const angle =
            ((i - (r.players.length - 1) / 2) * Math.PI) /
            Math.max(2, r.players.length);
          const pose = poses.get(p.id);
          if (aiming) {
            const candidates = r.players.filter(
              (candidate) => candidate.id !== id && candidate.connected,
            );
            const slot = candidates.findIndex(
              (candidate) => candidate.id === p.id,
            );
            group.position.set(
              (slot - (candidates.length - 1) / 2) * 1.97,
              0,
              -1.4,
            );
          } else if (g)
            group.position.set(
              6.8 * Math.sin(angle * 0.86),
              0,
              -5.9 + 10.7 * Math.cos(angle * 0.86),
            );
          else
            group.position.lerp(
              new T.Vector3(pose?.x ?? i - 3, pose?.y ?? 0, pose?.z ?? 4),
              0.28,
            );
          group.rotation.y = g
            ? Math.PI + angle * 0.86
            : Math.PI + (pose?.yaw ?? 0);
          if (aiming) group.rotation.y = 0;
          halo.visible = aiming && hover === p.id;
          desk.visible = !!g;
          animate(p, pose, g, now);
          tag.rotation.y = aiming
            ? 0
            : -group.rotation.y + (g ? seat(r, id).yaw : 0);
          label(p.nickname + (rank ? " · " + rank.score : p.ready ? " ✓" : ""));
          const squash = effect(r, p.id, now);
          body.scale.set(1 + squash * 0.28, 1 - squash * 0.47, 1);
          body.rotation.z = squash * 0.16;
          desk.children.slice(1).forEach((key, k) => {
            const t = g ? (now - g.startedAt) / 1000 : 0;
            const swap =
              r.phase === "question" &&
              t < 1.6 &&
              g?.sharedAttacks.some(
                (a) => a.targetId === p.id && a.abilityId === "shuffle",
              );
            key.position.y = 1.12 + (swap ? 0.5 * Math.sin(t * 1.96) : 0);
            key.position.x =
              (k - 1.5) * 0.35 * (swap ? Math.cos(t * 3.927) : 1);
          });
        },
      );
    },
  };
}

export function seat(r: PublicRoom, id: string) {
  const angle =
    ((r.players.findIndex((p) => p.id === id) - (r.players.length - 1) / 2) *
      Math.PI *
      0.86) /
    Math.max(2, r.players.length);
  const x = 6.8 * Math.sin(angle),
    z = -5.9 + 10.7 * Math.cos(angle);
  return { x, z, yaw: Math.atan2(x, z + 6.39) };
}

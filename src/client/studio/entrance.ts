import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { sculpt } from "./sculpt";
import type { PublicRoom } from "../../shared/game";

function display(
  parent: T.Group,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = Math.round((768 * h) / w);
  const ctx = c.getContext("2d")!,
    map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const panel = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, alphaTest: 0.4 }),
  );
  panel.position.set(x, y, z);
  parent.add(panel);
  ctx.translate(c.width / 2, c.height / 2);
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  return { ctx, panel, map };
}

const brass = "#ffc473",
  cream = "#fff0c5",
  ink = "#192039",
  mint = "#94ffe0";
export function entrance(lobby: T.Group) {
  const frame = sculpt();
  for (const s of [-1, 1]) {
    frame.add(
      new RoundedBoxGeometry(0.25, 3.68, 0.34, 2, 0.09),
      ink,
      s * 2.075,
      1.84,
      -6.53,
    );
    frame.add(
      new RoundedBoxGeometry(0.095, 3.46, 0.09, 1, 0.044),
      brass,
      s * 2.048,
      1.75,
      -6.343,
    );
    for (let j = 0; j < 8; j++)
      frame.oval(s * 2.05, 0.25 + j * 0.427, -6.29, 0.115, 0.115, 0.09, cream);
  }
  frame.add(
    new RoundedBoxGeometry(4.39, 0.71, 0.33, 2, 0.13),
    "#b53849",
    0,
    3.85,
    -6.55,
  );
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      frame.add(
        new RoundedBoxGeometry(0.42 - j * 0.085, 0.043, 0.05, 1, 0.021),
        brass,
        s * 1.83,
        3.97 - j * 0.12,
        -6.375,
      );
  }
  // Short brass supports behind the buzzer.
  for (const s of [-1, 1])
    frame.add(
      new T.CylinderGeometry(0.034, 0.041, 0.84, 12),
      brass,
      2.3 + s * 0.24,
      1.43,
      -5.75 + s * 0.046,
    );
  frame.add(
    new RoundedBoxGeometry(1.54, 0.716, 0.115, 2, 0.057).rotateY(-0.19),
    ink,
    2.3,
    1.92,
    -5.75,
  );
  frame.build(lobby);
  const doors = [-1, 1].map((s) => {
    const door = sculpt();
    door.add(new RoundedBoxGeometry(1.995, 3.5, 0.18, 2, 0.065), "#105259");
    door.add(
      new RoundedBoxGeometry(1.82, 3.31, 0.12, 2, 0.06),
      "#298888",
      0,
      0,
      0.064,
    );
    door.add(
      new RoundedBoxGeometry(1.63, 1.18, 0.072, 2, 0.035),
      "#17666d",
      0,
      -0.94,
      0.118,
    );
    for (let i = -2; i <= 2; i++)
      door.add(
        new RoundedBoxGeometry(0.09, 0.77 - Math.abs(i) * 0.13, 0.06, 1, 0.03),
        "#288084",
        i * 0.23,
        -0.94,
        0.157,
      );
    for (const [r, z, c] of [
      [0.49, 0.15, ink],
      [0.442, 0.195, brass],
      [0.357, 0.217, "#26314e"],
    ] as const)
      door.add(
        new T.CylinderGeometry(r, r, 0.06, 36).rotateX(Math.PI / 2),
        c,
        0,
        0.65,
        z,
      );
    door.add(
      new T.TorusGeometry(0.288, 0.02, 6, 20, 1.12),
      "#88dfdf",
      0,
      0.65,
      0.251,
      1.66,
    );
    door.oval(0.21, 0.765, 0.252, 0.068, 0.068, 0.017, cream);
    for (const y of [-0.52, -0.05])
      door.oval(-s * 0.73, y, 0.17, 0.19, 0.19, 0.18, "#82463a");
    door.add(
      new T.CapsuleGeometry(0.061, 0.53, 5, 12),
      brass,
      -s * 0.73,
      -0.285,
      0.274,
    );
    const m = door.build(lobby);
    m.position.set(s, 1.75, -6.65);
    return m;
  });
  const board = display(lobby, 1.52, 0.69, 2.3, 1.92, -5.679);
  board.panel.rotation.y = -0.19;
  const clock = display(lobby, 2.37, 2.37, 0, 1.84, -6.24);
  let last = "";
  return (room?: PublicRoom, id = "", now = 0, opening = 0) => {
    doors.forEach(
      (door, i) => (door.position.x = (i ? 1 : -1) * (1 + 2 * opening)),
    );
    const players = room?.players ?? [];
    const ready = players.filter((p) => p.ready && p.connected).length;
    const mine = players.some((p) => p.id === id && p.connected && p.ready);
    const seconds =
      room?.countdown && !opening
        ? Math.max(0, Math.min(5, Math.ceil((room.countdown - now) / 1000)))
        : 0;
    const label = players.length
      ? ready + "/" + players.length + " READY"
      : "READY";
    const key = label + mine + seconds;
    if (last === key) return;
    last = key;
    const b = board.ctx;
    b.clearRect(-384, -175, 768, 350);
    b.beginPath();
    b.roundRect(-374, -164, 748, 328, 72);
    b.fillStyle = ink;
    b.fill();
    b.lineWidth = 15;
    b.strokeStyle = mine ? mint : brass;
    b.stroke();
    b.fillStyle = cream;
    b.font = "900 125px sans-serif";
    b.fillText(label, 0, -46, 670);
    b.fillStyle = mine ? mint : brass;
    b.font = "bold 59px sans-serif";
    b.fillText(mine ? "✓  KÉSZEN ÁLLSZ" : "▼  NYOMD MEG", 0, 85, 650);
    board.map.needsUpdate = true;
    clock.panel.visible = seconds > 0;
    if (!seconds) return;
    const c = clock.ctx;
    c.clearRect(-384, -384, 768, 768);
    c.fillStyle = ink;
    c.beginPath();
    c.arc(0, 0, 371, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 13;
    c.strokeStyle = cream;
    c.stroke();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 0.4;
      c.beginPath();
      c.arc(0, 0, 327, a + 0.034, a + Math.PI * 0.4 - 0.034);
      c.lineWidth = 38;
      c.strokeStyle = i < seconds ? brass : "#434667";
      c.stroke();
    }
    c.fillStyle = mint;
    c.font = "900 70px sans-serif";
    c.fillText("INDULÁS", 0, -154);
    c.fillStyle = cream;
    c.font = "900 406px sans-serif";
    c.fillText(String(seconds), 0, 91);
    clock.map.needsUpdate = true;
  };
}

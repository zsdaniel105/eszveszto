import { drawBrand } from "./brand";
import * as T from "three";
import type { PublicRoom } from "../../shared/game";
import { sculpt } from "./sculpt";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

function texture(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return { ctx: c.getContext("2d")!, map };
}
export function furnish(stage: T.Group) {
  const { ctx: c, map } = texture(1024, 1024);
  c.translate(512, 512);
  c.fillStyle = "#644250";
  c.fillRect(-512, -512, 1024, 1024);
  for (let y = -512; y < 512; y += 32)
    for (let x = -512; x < 512; x += 32) {
      c.beginPath();
      c.moveTo(x, y - 9);
      c.lineTo(x + 9, y);
      c.lineTo(x, y + 9);
      c.lineTo(x - 9, y);
      c.closePath();
      c.strokeStyle = (x + y) % 64 ? "#794e56" : "#885858";
      c.lineWidth = 2;
      c.stroke();
    }
  function pool(x: number, y: number, w: number, h: number, color: string) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const gradient = c.createRadialGradient(0, 0, 0.12, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "transparent");
    c.fillStyle = gradient;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  const glow = texture(64, 64),
    fade = glow.ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "white");
  fade.addColorStop(1, "#ffffff00");
  glow.ctx.fillStyle = fade;
  glow.ctx.fillRect(0, 0, 64, 64);
  const board = texture(768, 360),
    brand = texture(768, 220);
  const b = brand.ctx;
  b.fillStyle = "#301e34";
  b.fillRect(0, 0, 768, 220);
  b.textAlign = "center";
  drawBrand(b, 768, 150);
  b.font = "bold 46px sans-serif";
  b.fillStyle = "#ff886d";
  b.fillText("●   ON AIR", 384, 188);
  const lenses = new T.InstancedMesh(
    new T.CylinderGeometry(0.29, 0.29, 0.026, 20).rotateX(-0.76),
    new T.MeshBasicMaterial({ color: 0xffe0a5 }),
    8,
  );
  stage.add(lenses);
  const crowd: T.Group[] = [],
    cams: T.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const bay = new T.Group();
    stage.add(bay);
    bay.rotation.y = (i * Math.PI) / 2 + 0.76;
    c.save();
    c.rotate(-bay.rotation.y);
    pool(0, -398, 167, 69, "#170f22fa");
    c.rotate(-0.38);
    pool(0, -392, 103, 104, "#ffad5370");
    pool(0, -410, 53, 39, "#231025ef");
    c.rotate(0.78);
    pool(0, -420, 51, 42, "#211022ee");
    c.restore();
    const lamp = new T.PointLight(0xffac5b, 2.5, 2.65, 1.65);
    lamp.position.set(-2.48, 1.1, -6.2);
    bay.add(lamp);
    function haze(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      color: number,
    ) {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          map: glow.map,
          color,
          transparent: true,
          opacity: 0.32,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      );
      m.position.set(x, y, z);
      bay.add(m);
    }
    haze(-2.48, 1.2, -6.15, 1.7, 1.6, 0xffae64);
    for (const side of [-1, 1])
      haze(
        -Math.sin(side * 0.393 + 0.025) * 7.7,
        3.2,
        -7.04,
        1.5,
        4.5,
        0x67f9f1,
      );
    const sign = new T.Mesh(
      new T.PlaneGeometry(3.25, i % 2 ? 1.53 : 0.93),
      new T.MeshBasicMaterial({ map: i % 2 ? board.map : brand.map }),
    );
    sign.position.set(0, 3.47, -7.46);
    bay.add(sign);
    const frame = new T.Mesh(
      new RoundedBoxGeometry(3.41, i % 2 ? 1.69 : 1.09, 0.14, 2, 0.07),
      new T.MeshPhongMaterial({ color: 0xd49055 }),
    );
    frame.position.copy(sign.position);
    frame.position.z -= 0.08;
    bay.add(frame);
    const kit = sculpt(true);
    kit.add(
      new T.CylinderGeometry(0.072, 0.063, 0.19, 12),
      "#f8be68",
      -2.16,
      0.91,
      -6.13,
    );
    kit.add(
      new T.TorusGeometry(0.051, 0.014, 6, 12),
      "#f8be68",
      -2.09,
      0.91,
      -6.13,
    );
    kit.add(
      new T.CylinderGeometry(0.062, 0.062, 0.237, 12),
      "#de6153",
      -2.42,
      0.93,
      -5.93,
    );
    kit.add(
      new T.CylinderGeometry(0.063, 0.063, 0.018, 12),
      "#eee1c1",
      -2.42,
      1.05,
      -5.93,
    );
    for (const s of [-1, 1]) {
      const light = new T.CylinderGeometry(0.29, 0.35, 0.55, 12).rotateX(-0.76);
      kit.add(light, "#282035", s * 1.37, 4.96, -5.7);
      lenses.setMatrixAt(
        i * 2 + (s > 0 ? 1 : 0),
        new T.Matrix4()
          .makeTranslation(s * 1.37, 4.75, -5.5)
          .premultiply(new T.Matrix4().makeRotationY(bay.rotation.y)),
      );
      kit.add(
        new T.TorusGeometry(0.312, 0.019, 6, 24).rotateX(0.81),
        "#d49055",
        s * 1.37,
        4.75,
        -5.5,
      );
      kit.add(
        new T.CylinderGeometry(0.04, 0.04, 0.9, 8),
        "#262335",
        s * 1.37,
        5.48,
        -5.88,
      );
    }
    kit.build(bay);
    const guest = new T.Group();
    guest.position.set(0, 1.07, -6.53);
    bay.add(guest);
    crowd.push(guest);
    const fan = sculpt();
    fan.oval(
      0,
      0,
      0,
      0.59,
      0.65,
      0.44,
      ["#469b92", "#e69048", "#7666a6", "#cb5464"][i],
    );
    fan.oval(0, 0.43, 0, 0.71, 0.62, 0.59, "#ffa576");
    for (const s of [-1, 1]) {
      fan.oval(0.114 * s, 0.44, 0.281, 0.059, 0.098, 0.044, "#251b30");
      fan.oval(0.288 * s, 0.12, 0.224, 0.156, 0.174, 0.16, "#ffac79");
    }
    fan.oval(0, 0.32, 0.28, 0.103, 0.063, 0.033, "#6e3140");
    fan.oval(0, 0.677, 0, 0.735, 0.211, 0.641, i % 2 ? "#543542" : "#2b7778");
    fan.oval(0.12, 0.79, 0, 0.23, 0.19, 0.21, "#ffbb56");
    fan.build(guest);
    const camera = new T.Group();
    bay.add(camera);
    camera.position.set(2, 2.42, -6.74);
    cams.push(camera);
    const rig = sculpt();
    rig.add(new RoundedBoxGeometry(0.53, 0.43, 0.62, 1, 0.06), "#292438");
    rig.add(
      new T.CylinderGeometry(0.14, 0.17, 0.31, 12).rotateX(Math.PI / 2),
      "#121523",
      0,
      0,
      0.4,
    );
    rig.oval(0, 0.254, 0, 0.126, 0.097, 0.13, "#ff6244");
    rig.build(camera);
    const rod = new T.Mesh(
      new T.CylinderGeometry(0.042, 0.042, 3.4, 8),
      new T.MeshLambertMaterial({ color: 0x292438 }),
    );
    rod.position.set(2, 4.18, -6.74);
    bay.add(rod);
  }
  const carpet = new T.Mesh(
    new T.CircleGeometry(8.4, 64),
    new T.MeshBasicMaterial({ map }),
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.y = 0.001;
  carpet.receiveShadow = true;
  stage.add(carpet);
  let last = "";
  return (r: PublicRoom, now: number) => {
    const g = r.game;
    if (!g) return;
    const hurry =
      r.phase === "question" && g.deadline !== null && g.deadline - now < 3000;
    lenses.material.color.setHex(
      hurry ? 0xff994e : g.isFinale ? 0xffce74 : 0xffebbd,
    );
    const key = g.ranking
      .map((p) => [p.rank, p.nickname, p.score].join("/"))
      .join("|");
    if (key !== last) {
      last = key;
      const ctx = board.ctx;
      ctx.fillStyle = "#1b2136";
      ctx.fillRect(0, 0, 768, 360);
      ctx.font = "bold 43px sans-serif";
      ctx.fillStyle = "#89e2c4";
      ctx.fillText("TOP 3", 50, 65);
      g.ranking.slice(0, 3).forEach((p, i) => {
        ctx.fillStyle = i ? "#fff2d7" : "#ffbe5a";
        ctx.font = "bold 57px sans-serif";
        ctx.fillText(p.rank + ".  " + p.nickname, 50, 149 + 82 * i, 480);
        ctx.fillText(String(p.score), 565, 149 + 82 * i, 180);
      });
      board.map.needsUpdate = true;
    }
    const cheer = ["results", "final-results", "sabotage-reveal"].includes(
      r.phase,
    );
    crowd.forEach((fan, i) => {
      fan.position.y =
        1.07 +
        (cheer
          ? 0.18 * Math.abs(Math.sin(now * 0.009 + i))
          : 0.015 * Math.sin(now * 0.002 + i));
      fan.rotation.z = (cheer ? 0.22 : 0.04) * Math.sin(now * 0.006 + i);
      cams[i].rotation.y = -0.26 + 0.38 * Math.sin(now * 0.00065 + i);
    });
  };
}

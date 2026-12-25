import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { presentationAt } from "../../shared/sabotage";
import type { PublicGame } from "../../shared/game";
import { paws, poseHand } from "./hands";

const W = 896,
  H = 336;
const px = (x: number) => W * (0.5 + x / 1.76);
const py = (y: number) => H * (0.5 - y / 0.66);
function layer(parent: T.Group, z: number) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(1.76, 0.66), material);
  plane.position.z = z;
  plane.renderOrder = 4;
  parent.add(plane);
  return { ctx, map, plane, material };
}
export function surface(
  parent: T.Group,
  tone: (hz: number, duration?: number) => void,
) {
  const hands = paws();
  parent.add(...hands);
  const ray = new T.Raycaster();
  const frost = new T.Mesh(
    new RoundedBoxGeometry(1.78, 0.68, 0.165, 2, 0.046),
    new T.MeshPhongMaterial({
      color: 0x90deff,
      transparent: true,
      opacity: 0.32,
      shininess: 90,
      depthWrite: false,
    }),
  );
  frost.position.z = 0.09;
  parent.add(frost);
  const cracks = layer(parent, 0.177),
    dirt = layer(parent, 0.103);
  const panel = new T.Group();
  parent.add(panel);
  const back = new T.Mesh(
    new RoundedBoxGeometry(1.77, 0.68, 0.06, 1, 0.03),
    new T.MeshLambertMaterial({ color: 0x141626 }),
  );
  back.position.z = 0.131;
  panel.add(back);
  const switches = [-0.51, 0, 0.51].map((x) => {
    const m = new T.Mesh(
      new RoundedBoxGeometry(0.26, 0.31, 0.123, 1, 0.024),
      new T.MeshLambertMaterial({ color: 0xfc7041 }),
    );
    m.position.set(x, 0, 0.24);
    panel.add(m);
    return m;
  });
  const runoff = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 5),
    new T.MeshLambertMaterial({ color: 0x9acc32 }),
    8,
  );
  runoff.frustumCulled = false;
  parent.add(runoff);
  const drops = Array.from({ length: 8 }, () => ({ x: 0, y: 0, age: 2 }));
  let nextDrop = 0,
    lastDrop = 0;
  const shards = new T.InstancedMesh(
    new T.OctahedronGeometry(0.04),
    new T.MeshLambertMaterial({ color: 0xa6eeff }),
    24,
  );
  shards.frustumCulled = false;
  parent.add(shards);
  const particles = Array.from({ length: 24 }, () => ({
    pos: new T.Vector3(),
    vel: new T.Vector3(),
    life: 0,
  }));
  const temp = new T.Object3D();
  let index = 0;
  const impact = new T.Vector3();
  function spray(count: number) {
    for (let i = 0; i < count; i++) {
      const particle = particles[index++ % particles.length];
      particle.pos.copy(impact);
      particle.pos.z = 0.188;
      particle.vel.set(
        Math.random() * 3 - 1.5,
        Math.random() * 1.9 - 0.5,
        0.8 + Math.random() * 1.6,
      );
      particle.life = 1.16;
    }
  }
  function simulate(dt: number) {
    let count = 0;
    for (const d of drops) {
      if (d.age >= 0.86) continue;
      d.age += dt;
      const y = d.y - d.age * d.age * 2;
      const below = Math.max(0, -0.35 - y);
      temp.position.set(d.x, y, 0.118 - below * 1.12);
      const scale = Math.max(0.001, 1 - d.age / 0.86);
      temp.scale.set(
        0.058 * scale,
        (0.044 + 0.09 * d.age) * scale,
        0.03 * scale,
      );
      temp.rotation.set(0, 0, 0);
      temp.updateMatrix();
      runoff.setMatrixAt(count++, temp.matrix);
    }
    runoff.visible = count > 0;
    runoff.count = count;
    if (count) runoff.instanceMatrix.needsUpdate = true;
    let n = 0;
    for (const p of particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      // Gravity projected onto the tilted desk's local Y and Z axes.
      p.vel.y -= 7.86 * dt;
      p.vel.z -= 5.86 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const top = frost.visible ? 0.187 : 0.105;
      if (
        Math.abs(p.pos.x) < 0.9 &&
        Math.abs(p.pos.y) < 0.36 &&
        p.pos.z < top &&
        p.vel.z < 0
      ) {
        p.pos.z = top;
        p.vel.z *= -0.5;
        p.vel.x *= 0.82;
      }
      const height = 1 + 0.598 * p.pos.y + 0.802 * p.pos.z;
      if (height < 0.042) {
        const v = p.vel.y * 0.598 + p.vel.z * 0.802;
        if (v < 0) {
          p.vel.y -= 1.32 * v * 0.598;
          p.vel.z -= 1.32 * v * 0.802;
        }
        p.pos.y += (0.042 - height) * 0.598;
        p.pos.z += (0.042 - height) * 0.802;
      }
      temp.position.copy(p.pos);
      temp.rotation.set(p.life * 12, n * 7, p.life * 6);
      temp.scale.set(0.72, 1.35, 0.64).multiplyScalar(Math.min(1, p.life * 3));
      temp.updateMatrix();
      shards.setMatrixAt(n++, temp.matrix);
    }
    shards.visible = n > 0;
    shards.count = n;
    if (n) shards.instanceMatrix.needsUpdate = true;
  }
  function fracture(x: number, y: number) {
    const c = cracks.ctx;
    c.strokeStyle = "#edffff";
    c.lineWidth = 3;
    c.shadowBlur = 5;
    c.shadowColor = "#26658f";
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + Math.random() * 0.4;
      let u = px(x),
        v = py(y);
      c.beginPath();
      c.moveTo(u, v);
      for (let k = 0; k < 5; k++) {
        u += Math.cos(a) * 26 + Math.random() * 21 - 10;
        v += Math.sin(a) * 26 + Math.random() * 21 - 10;
        c.lineTo(u, v);
        if (k === 2) {
          c.lineTo(u + Math.cos(a + 1) * 31, v + Math.sin(a + 1) * 31);
          c.moveTo(u, v);
        }
      }
      c.stroke();
    }
    cracks.map.needsUpdate = true;
  }
  function splatter(slime: number, ink: number) {
    const c = dirt.ctx;
    c.clearRect(0, 0, W, H);
    for (let i = 0; i < slime + ink; i++) {
      const x = (W * (i + 0.5)) / (slime + ink),
        y = 96 + 42 * Math.sin(i * 5);
      c.fillStyle = i < slime ? "#9aca29" : "#201535";
      for (let k = 0; k < 23; k++) {
        const a = k * 2.4;
        c.beginPath();
        c.arc(
          x + Math.cos(a) * k * 6,
          y + Math.sin(a) * k * 3,
          Math.max(7, 114 - k * 5),
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      c.fillStyle = i < slime ? "#cbf651" : "#52456a";
      c.beginPath();
      c.ellipse(x - 28, y - 48, 44, 11, -0.3, 0, Math.PI * 2);
      c.fill();
    }
    dirt.map.needsUpdate = true;
  }
  let phase = "",
    active = false,
    fuses = 7,
    hold = false,
    work = 0,
    until = 0,
    last = performance.now(),
    lastHit = -1000,
    hitSide = 0,
    defend = 0,
    hasSlime = false;
  let hint = "";
  const pointer = new T.Vector2(-4, -4),
    target = new T.Vector3(),
    prev = new T.Vector3();
  let over = false,
    offers = false;
  const rests = hands.map(
    (_, i) => new T.Vector3(i ? 0.83 : -0.83, -0.3, 0.15),
  );
  const sleeve = new T.CylinderGeometry(0.098, 0.137, 0.44, 12).rotateX(
    -Math.PI / 2,
  );
  const fabric = new T.MeshLambertMaterial({ color: 0x298487 });
  hands.forEach((hand) => {
    const arm = new T.Mesh(sleeve, fabric);
    arm.position.set(0, -0.035, 0.54);
    hand.add(arm);
  });
  function slotAtAim() {
    const i = Math.floor((target.x + 0.86) / 0.43);
    return over &&
      active &&
      !frost.visible &&
      !panel.visible &&
      target.y >= -0.256 &&
      target.y <= (offers ? 0.54 : 0.28) &&
      Math.abs(target.x - (i - 1.5) * 0.43) < 0.196
      ? i
      : -1;
  }
  const plane = new T.Plane(new T.Vector3(0, 0, 1));
  const inverse = new T.Matrix4();
  function aim(camera: T.Camera, x: number, y: number) {
    pointer.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight);
    camera.updateMatrixWorld();
    parent.updateWorldMatrix(true, false);
    ray.setFromCamera(pointer, camera);
    ray.ray.applyMatrix4(inverse.copy(parent.matrixWorld).invert());
    plane.constant = -(panel.visible ? 0.24 : frost.visible ? 0.178 : 0.103);
    over =
      !!ray.ray.intersectPlane(plane, target) &&
      Math.abs(target.x) < 0.88 &&
      target.y > -0.33 &&
      target.y < (offers ? 0.54 : 0.33);
    return over;
  }
  function wipe() {
    const c = dirt.ctx;
    if (hasSlime && performance.now() - lastDrop > 110) {
      const drop = drops[nextDrop++ % drops.length];
      drop.x = target.x;
      drop.y = target.y;
      drop.age = 0;
      lastDrop = performance.now();
      tone(95 + Math.random() * 50, 0.065);
    }
    c.globalCompositeOperation = "destination-out";
    c.strokeStyle = "#000";
    c.lineCap = "round";
    c.lineWidth = hasSlime ? 97 : 69;
    c.beginPath();
    c.moveTo(px(prev.x), py(prev.y));
    c.lineTo(px(target.x), py(target.y));
    c.stroke();
    c.globalCompositeOperation = "source-over";
    prev.copy(target);
    dirt.map.needsUpdate = true;
    impact.copy(target);
    until = performance.now() + 95;
    work = 2;
  }
  function begin(kind: number) {
    impact.copy(target);
    hitSide = Number(target.x >= 0);
    work = kind;
    until = performance.now() + 260;
  }
  return {
    aim,
    fabric,
    press(slot: number) {
      if (!active || panel.visible) return;
      // Mouse ice hits already have the exact pointer coordinates.
      if (frost.visible && performance.now() - lastHit < 95) return;
      begin(frost.visible ? 1 : 3);
      impact.set((slot - 1.5) * 0.43, -0.135, 0.09);
      hitSide = Number(impact.x >= 0);
    },
    get hint() {
      return hint;
    },
    motion() {
      return active && performance.now() < until ? work : 0;
    },
    release() {
      hold = false;
    },
    get hover() {
      return slotAtAim();
    },
    down(buttons: HTMLButtonElement[]) {
      if (!active || !over) return;
      if (panel.visible) {
        const slot = switches.findIndex(
          (s) =>
            Math.abs(target.x - s.position.x) < 0.17 &&
            Math.abs(target.y) < 0.205,
        );
        if (slot >= 0 && !(fuses & (1 << slot))) {
          fuses |= 1 << slot;
          begin(3);
          tone(310 + slot * 100);
        }
        return;
      }
      if (frost.visible) {
        if (performance.now() - lastHit < 95) return;
        lastHit = performance.now();
        begin(1);
        fracture(target.x, target.y);
        spray(4);
        tone(590, 0.105);
        buttons[0]?.click();
        return;
      }
      if (
        dirt.plane.visible &&
        dirt.ctx.getImageData(
          Math.floor(px(target.x)),
          Math.floor(py(target.y)),
          1,
          1,
        ).data[3] > 12
      ) {
        prev.copy(target);
        hold = true;
        begin(2);
        tone(133);
        return;
      }
      const slot = slotAtAim();
      const b = buttons[slot];
      if (!b || b.disabled || b.style.visibility === "hidden") return;
      b.click();
    },
    drag() {
      if (!hold) return;
      if (!over) {
        hold = false;
        return;
      }
      if (target.distanceToSquared(prev) > 0.00002) wipe();
    },
    update(g: PublicGame | null, now: number, showOffers: boolean) {
      offers = showOffers;
      const clock = performance.now(),
        dt = Math.min(0.05, (clock - last) / 1000);
      last = clock;
      const fx = g?.sabotage?.effects;
      const elapsed = g ? now - g.startedAt : 0;
      if (phase !== (g?.phaseId ?? "")) {
        phase = g?.phaseId ?? "";
        for (const d of drops) d.age = 2;
        hold = false;
        until = 0;
        over = false;
        lastHit = -1000;
        fuses = fx?.counts["upside-down"] ? 0 : 7;
        cracks.ctx.clearRect(0, 0, W, H);
        cracks.map.needsUpdate = true;
        hasSlime = !!fx?.slimePatches;
        splatter(fx?.slimePatches ?? 0, fx?.inkPatches ?? 0);
        frost.visible = false;
      }
      active = !!g;
      const stacked =
        fx && Object.values(fx.counts).reduce((a, b) => a + b, 0) > 1;
      panel.visible = active && fuses !== 7 && (!stacked || elapsed < 4000);
      switches.forEach((s, i) => {
        const on = fuses & (1 << i);
        s.rotation.x = T.MathUtils.damp(
          s.rotation.x,
          on ? 0.54 : -0.54,
          25,
          dt,
        );
        s.material.color.set(on ? 0x72efc8 : 0xff7948);
      });
      const frozen = !!g && presentationAt(fx ?? null, now, 4, g.myIce).frozen;
      if (frost.visible && !frozen) {
        spray(21);
        tone(1030, 0.36);
      }
      frost.visible = cracks.plane.visible = frozen && !panel.visible;
      const end = stacked ? 4000 : 6200;
      dirt.plane.visible =
        !!(fx?.slimePatches || fx?.inkPatches) &&
        !panel.visible &&
        !frozen &&
        elapsed < end;
      dirt.material.opacity = Math.min(
        1,
        Math.max(0, (end - elapsed) / (hasSlime ? 650 : 3000)),
      );
      if (!dirt.plane.visible) hold = false;
      defend = fx?.counts.roulette ? Math.max(0, 1 - elapsed / 850) : 0;
      hint = panel.visible
        ? "Kapcsold fel a három biztosítékot!"
        : frozen
          ? "Jég · " + g?.myIce?.acceptedTaps + " / " + g?.myIce?.requiredTaps
          : dirt.plane.visible
            ? "Bal gomb nyomva · törlés"
            : "";
      simulate(dt);
      hands.forEach((hand, i) => {
        const side = i ? 1 : -1;
        const t = 1 - (until - clock) / 260;
        const wiping = work === 2 && hold;
        const touching = i === hitSide && (wiping || t < 1);
        const reach = touching
          ? wiping
            ? 1
            : Math.sin(Math.PI * Math.sqrt(Math.max(0, t)))
          : 0;
        const follow = over && active && target.x * side >= 0;
        poseHand(
          hand,
          touching
            ? work === 1
              ? "fist"
              : work === 2
                ? "open"
                : "point"
            : follow && frozen
              ? "fist"
              : "rest",
          dt,
        );
        const rest = rests[i],
          ease = 1 - Math.exp(-22 * dt);
        rest.x +=
          ((follow ? target.x * 0.81 + side * 0.135 : side * 0.83) - rest.x) *
          ease;
        rest.y += ((follow ? -0.234 + target.y * 0.12 : -0.3) - rest.y) * ease;
        rest.z += ((follow ? 0.211 : 0.15) - rest.z) * ease;
        const height =
          (work === 1 ? 0.282 : work === 2 ? 0.182 : 0.227) +
          (work === 1 ? 0.12 * (1 - reach) : 0);
        hand.position.set(
          T.MathUtils.lerp(
            rest.x,
            impact.x + (work === 3 ? side * 0.066 : 0),
            reach,
          ),
          T.MathUtils.lerp(
            rest.y,
            impact.y - (work === 3 ? 0.094 : 0.035),
            reach,
          ) +
            defend * 0.38,
          T.MathUtils.lerp(rest.z, height, reach) + defend * 0.41,
        );
        hand.rotation.set(
          0.87 + reach * (work === 2 ? 0.61 : -0.45),
          side * 0.12,
          -side * (0.32 + defend * 0.4),
        );
        hand.scale.set(side * 0.93, 0.93, 0.93);
      });
    },
  };
}

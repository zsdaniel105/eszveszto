import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// Private controls share the world camera and stay anchored to the seat.
export function createDesk(world: T.Scene) {
  const anchor = new T.Group(),
    scene = new T.Group();
  world.add(anchor);
  anchor.add(scene);
  scene.position.set(0, 1, -1.11);
  scene.rotation.x = -0.93;
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    const m = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, 0.035),
      new T.MeshLambertMaterial({ color }),
    );
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }
  block(0, 0, -0.11, 1.82, 0.73, 0.22, 0x27736f);
  block(0, 0.32, 0.003, 1.63, 0.015, 0.01, 0x89e2c4);
  const base = block(0, 0, 0, 1.57, 0.88, 0.49, 0x165450);
  anchor.add(base);
  base.position.set(0, 0.46, -0.95);
  function display(
    x: number,
    y: number,
    w: number,
    h: number,
    width: number,
    height: number,
  ) {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    const ctx = c.getContext("2d")!,
      tex = new T.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: tex }),
    );
    m.position.set(x, y, 0.009);
    scene.add(m);
    let last = "";
    return {
      m,
      write(value: string) {
        if (last === value) return;
        last = value;
        ctx.fillStyle = width === 220 ? "#ffae3b" : "#161931";
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = width === 220 ? "#28182c" : "#fff2c7";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const lines = [""];
        for (const word of value.split(" ")) {
          if (lines.at(-1)!.length + word.length > 21 && lines.at(-1))
            lines.push("");
          lines[lines.length - 1] += " " + word;
        }
        ctx.font =
          "bold " +
          Math.min(width === 220 ? 148 : 85, (height * 0.87) / lines.length) +
          "px sans-serif";
        lines.forEach((line, i) =>
          ctx.fillText(
            line,
            width / 2,
            (height * (i + 0.5)) / lines.length,
            width - 22,
          ),
        );
        tex.needsUpdate = true;
      },
    };
  }
  const slots = Array.from({ length: 4 }, (_, i) => {
    const x = (i - 1.5) * 0.43;
    const key = block(x, -0.88, 0.17, 0.378, 0.198, 0.078, 0xffae3b);
    const text = display(x, -0.655, 0.395, 0.258, 640, 192);
    const badge = display(x, -0.873, 0.11, 0.105, 220, 160);
    const hit = new T.Mesh(
      new T.PlaneGeometry(0.422, 0.59),
      new T.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(x, 0, 0.09);
    scene.add(hit);
    return { key, text, badge, x, hit };
  });
  const hand = new T.Group();
  scene.add(hand);
  const piece = (x: number, y: number, w: number, h: number, c: number) => {
    const m = block(x, y, 0.42, w, h, 0.12, c);
    hand.add(m);
  };
  piece(0, -0.15, 0.14, 0.27, 0x197578);
  piece(0, -0.075, 0.15, 0.05, 0xffb456);
  piece(0, 0, 0.14, 0.16, 0xff9459);
  piece(-0.064, 0.014, 0.06, 0.09, 0xff9459);
  for (let i = -1; i <= 1; i++) piece(i * 0.042, 0.066, 0.046, 0.08, 0xffa36a);
  const other = hand.clone();
  scene.add(other);
  other.scale.x = -1;
  const ray = new T.Raycaster();
  let pressed = -1,
    start = 0;
  return {
    press(i: number) {
      pressed = i;
      start = performance.now();
    },
    pick(camera: T.Camera, x: number, y: number) {
      ray.setFromCamera(
        new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
        camera,
      );
      return slots.findIndex(
        (s) => s.key.visible && ray.intersectObject(s.hit, false).length > 0,
      );
    },
    hide() {
      anchor.visible = false;
    },
    update(
      station: { x: number; z: number; yaw: number },
      buttons: HTMLButtonElement[],
      aspect: number,
      fov: number,
    ) {
      anchor.visible = true;
      anchor.position.set(station.x, 0, station.z);
      anchor.rotation.y = station.yaw;
      scene.scale.x = Math.min(
        1,
        aspect * Math.tan((fov * Math.PI) / 360) * 1.08,
      );
      const t = Math.min(1, (performance.now() - start) / 320);
      const reach = Math.sin(t * Math.PI);
      const right = pressed >= 2;
      for (const [i, m] of [other, hand].entries()) {
        const side = i ? 1 : -1;
        const amount = pressed >= 0 && !!i === right ? reach : 0;
        m.position.set(
          side * 0.81 * (1 - amount) + amount * (pressed - 1.5) * 0.43,
          -0.31 + 0.11 * amount,
          -0.28 - 0.025 * amount,
        );
        m.rotation.z = -side * 0.32 * (1 - amount);
      }
      slots.forEach(({ key, text, badge, x }, i) => {
        const button = buttons[i],
          v = button?.textContent || "";
        const visible = !!v && button.style.visibility !== "hidden";
        key.visible = text.m.visible = badge.m.visible = visible;
        if (!visible) return;
        const anim = button.getAnimations()[0];
        const lift = anim
          ? Math.sin(
              Math.PI * Number(anim.effect?.getComputedTiming().progress ?? 0),
            ) * 0.105
          : 0;
        text.m.position.y = 0.142 + lift;
        const shift = i === pressed ? reach * 0.045 : 0;
        const left = button.getBoundingClientRect().left;
        const px = (left / innerWidth) * 2 - 1 + 0.215;
        key.position.x =
          text.m.position.x =
          badge.m.position.x =
            Number.isFinite(px) ? px : x;
        key.position.y = -0.135 + lift;
        key.position.z = 0.055 - shift * 0.63;
        badge.m.position.y = -0.135 + lift;
        badge.m.position.z = key.position.z + 0.041;
        text.write(v.slice(8));
        badge.write(v.charAt(4));
      });
    },
  };
}

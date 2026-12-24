import { model } from "./chaos";
import type { AbilityId } from "../../shared/sabotage";
import { surface } from "./surface";
import type { PublicGame } from "../../shared/game";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// Private controls share the world camera and stay anchored to the seat.
export function createDesk(
  world: T.Scene,
  tone: (hz: number, duration?: number) => void,
) {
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
  block(0, -0.306, 0.001, 1.68, 0.022, 0.018, 0xf6bd71);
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
    block(x, -0.135, 0.004, 0.41, 0.241, 0.023, 0x123344);
    block(x, 0.142, -0.007, 0.422, 0.283, 0.03, 0x143941);
    const key = block(x, -0.88, 0.17, 0.378, 0.198, 0.078, 0xffae3b);
    const text = display(x, 0.142, 0.395, 0.258, 640, 192);
    const badge = display(x, -0.135, 0.11, 0.105, 220, 160);
    return { key, text, badge, x };
  });
  let icons: T.Group[] = [],
    offerKey = "";
  const top = surface(scene, tone);
  let pressed = -1,
    start = 0;
  return {
    press(i: number) {
      pressed = i;
      start = performance.now();
    },
    top,
    hide() {
      anchor.visible = false;
    },
    update(
      station: { x: number; z: number; yaw: number },
      buttons: HTMLButtonElement[],
      aspect: number,
      fov: number,
      game: PublicGame | null,
      now: number,
      choices: readonly AbilityId[],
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
      top.update(game, now, choices.length > 0);
      if (offerKey !== choices.join(",")) {
        offerKey = choices.join(",");
        for (const item of icons) scene.remove(item);
        icons = choices.map((k, i) => {
          const icon = model(k);
          icon.position.set((i - 1.5) * 0.43, 0.408, 0.115);
          icon.scale.setScalar(0.172);
          scene.add(icon);
          return icon;
        });
      }
      icons.forEach((item, i) =>
        item.rotation.set(0.78, 0.42 * Math.sin(now * 0.003 + i), 0),
      );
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
        text.m.position.z = 0.009 + lift;
        const shift = i === pressed ? reach * 0.045 : 0;
        const left = button.getBoundingClientRect().left;
        const px = (left / innerWidth) * 2 - 1 + 0.215;
        key.position.x =
          text.m.position.x =
          badge.m.position.x =
            Number.isFinite(px) ? px : x;
        key.position.y = -0.135;
        const aimed = top.hover === i && !button.disabled;
        key.material.emissive.setHex(aimed ? 0x724010 : 0);
        key.position.z = 0.055 - shift * 0.63 + lift + (aimed ? 0.017 : 0);
        badge.m.position.y = -0.135;
        badge.m.position.z = key.position.z + 0.041;
        text.write(v.slice(8));
        badge.write(v.charAt(4));
      });
    },
  };
}

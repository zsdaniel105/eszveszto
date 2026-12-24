import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// A private view model. Neither the displayed answers nor the pressed index travel on the pose channel.
export function createDesk() {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  cam.position.z = 4;
  scene.add(new T.HemisphereLight(0xfff4e5, 0x755f9c, 1.8));
  const light = new T.DirectionalLight(0xfff2ca, 2);
  light.position.set(1, 3, 3);
  scene.add(light);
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
  block(0, -0.79, 0, 1.86, 0.63, 0.2, 0x126166);
  block(0, -0.493, 0.11, 1.78, 0.018, 0.02, 0xffbb53);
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
    tex.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: tex }),
    );
    m.position.set(x, y, 0.258);
    scene.add(m);
    let last = "";
    return {
      m,
      write(value: string) {
        if (last === value) return;
        last = value;
        ctx.fillStyle = "#161931";
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#fff2c7";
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
          Math.min(66, (height * 0.87) / lines.length) +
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
    const key = block(x, -0.88, 0.17, 0.395, 0.158, 0.14, 0xffae3b);
    const text = display(x, -0.655, 0.404, 0.235, 640, 192);
    const badge = display(x, -0.873, 0.154, 0.087, 220, 70);
    return { key, text, badge, x };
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
  let pressed = -1,
    start = 0;
  return {
    press(i: number) {
      pressed = i;
      start = performance.now();
    },
    render(renderer: T.WebGLRenderer, buttons: HTMLButtonElement[]) {
      const t = Math.min(1, (performance.now() - start) / 320);
      const reach = Math.sin(t * Math.PI);
      hand.visible = t < 1 && pressed >= 0;
      hand.scale.x = (innerHeight / innerWidth) * 1.6;
      hand.position.set((pressed - 1.5) * 0.43, -1.27 + 0.34 * reach, 0);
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
        text.m.position.y = -0.655 + lift;
        const shift = i === pressed ? reach * 0.045 : 0;
        const left = button.getBoundingClientRect().left;
        const px = (left / innerWidth) * 2 - 1 + 0.215;
        key.position.x =
          text.m.position.x =
          badge.m.position.x =
            Number.isFinite(px) ? px : x;
        key.position.y = -0.88 - shift + lift;
        badge.m.position.y = -0.873 - shift + lift;
        text.write(v.slice(8));
        badge.write(v.slice(0, 5));
      });
      renderer.clearDepth();
      renderer.render(scene, cam);
    },
  };
}

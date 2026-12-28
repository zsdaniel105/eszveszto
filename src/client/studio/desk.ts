import { sculpt } from "./sculpt";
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
      new T.MeshPhongMaterial({ color, shininess: 24, specular: 0x393434 }),
    );
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }
  const shell = block(0, -0.04, -0.11, 1.84, 0.832, 0.22, 0x27736f);
  // Wrapped side rails and recessed instrument surrounds leave the hit plane unchanged.
  const hardware = sculpt();
  function trimPart(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    tint: string,
  ) {
    hardware.add(new RoundedBoxGeometry(w, h, d, 2, r), tint, x, y, z);
  }
  trimPart(0, -0.043, -0.175, 1.922, 0.886, 0.148, 0.073, "#123343");
  trimPart(0, -0.043, -0.123, 1.93, 0.884, 0.071, 0.035, "#f4b365");
  for (const side of [-1, 1]) {
    trimPart(
      side * 0.936,
      -0.044,
      -0.046,
      0.108,
      0.879,
      0.173,
      0.053,
      "#ac5939",
    );
    trimPart(
      side * 0.941,
      -0.044,
      0.026,
      0.062,
      0.779,
      0.042,
      0.021,
      "#dc8652",
    );
    for (const y of [-0.384, 0.299])
      hardware.add(
        new T.CylinderGeometry(0.016, 0.016, 0.009, 10).rotateX(Math.PI / 2),
        "#ffcf82",
        side * 0.939,
        y,
        0.047,
      );
  }
  trimPart(0, 0.316, 0.001, 1.731, 0.057, 0.008, 0.004, "#12303e");
  trimPart(0, -0.365, 0.001, 1.089, 0.143, 0.012, 0.006, "#da9352");
  trimPart(0, -0.365, 0.004, 1.067, 0.128, 0.009, 0.004, "#112839");
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.43;
    trimPart(x, -0.135, 0.003, 0.415, 0.249, 0.032, 0.016, "#102d39");
    trimPart(x, -0.135, 0.017, 0.397, 0.218, 0.015, 0.007, "#a36438");
    trimPart(x, 0.142, -0.007, 0.422, 0.283, 0.03, 0.015, "#112f3d");
  }
  for (const side of [-1, 1]) {
    for (const y of [-0.384, 0.299])
      trimPart(side * 0.939, y, 0.052, 0.022, 0.004, 0.003, 0.001, "#8f4b33");
    for (let j = 0; j < 3; j++)
      trimPart(
        side * 0.819,
        -0.371 + j * 0.018,
        0.005,
        0.063 - j * 0.012,
        0.008,
        0.007,
        0.003,
        "#ffc17a",
      );
  }
  hardware.build(scene);
  const wear = document.createElement("canvas");
  wear.width = 512;
  wear.height = 256;
  const paint = wear.getContext("2d")!;
  paint.fillStyle = "#fafafa";
  paint.fillRect(0, 0, 512, 256);
  paint.fillStyle = "#7776";
  for (let i = 0; i < 860; i++)
    paint.fillRect(
      (i * 83.1) % 512,
      128 + 126 * Math.cos(i * 3.23),
      i % 7,
      0.7,
    );
  shell.material.bumpMap = new T.CanvasTexture(wear);
  shell.material.bumpScale = 0.006;

  const leds = new T.InstancedMesh(
    new RoundedBoxGeometry(0.074, 0.026, 0.014, 1, 0.006),
    new T.MeshBasicMaterial(),
    20,
  );
  const color = new T.Color();
  scene.add(leds);
  for (let i = 0; i < 20; i++)
    leds.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation((i - 9.5) * 0.084, 0.316, 0.009),
    );
  let lit = -1;
  const trim = new T.InstancedMesh(
    new T.CylinderGeometry(0.012, 0.012, 0.008, 10).rotateX(Math.PI / 2),
    new T.MeshPhongMaterial({ color: 0x132536 }),
    28,
  );
  scene.add(trim);
  for (let i = 0; i < 28; i++) {
    const j = i % 14;
    trim.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(
        (i < 14 ? -1 : 1) * (j < 12 ? 0.57 + 0.041 * (j % 6) : 0.886),
        j < 12 ? -0.35 - 0.036 * Math.floor(j / 6) : j === 12 ? 0.296 : -0.378,
        0.004,
      ),
    );
  }

  block(0, -0.287, 0.001, 1.68, 0.022, 0.018, 0xf6bd71);
  const base = block(0, 0, 0, 1.34, 0.69, 0.49, 0x165450);
  anchor.add(base);
  base.position.set(0, 0.35, -0.95);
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
      new T.MeshBasicMaterial({ map: tex, alphaTest: 0.35 }),
    );
    m.position.set(x, y, 0.009);
    scene.add(m);
    let last = "";
    return {
      m,
      write(value: string) {
        if (last === value) return;
        last = value;
        ctx.clearRect(0, 0, width, height);
        if (width !== 220) {
          const glow = ctx.createLinearGradient(0, 0, 0, height);
          glow.addColorStop(0, "#273e54");
          glow.addColorStop(1, "#13192e");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.roundRect(0, 0, width, height, 22);
          ctx.fill();
          ctx.strokeStyle = width === 180 ? "#f3bc71" : "#64978e";
          ctx.lineWidth = 4;
          ctx.stroke();
        }
        ctx.fillStyle = width === 220 ? "#28182c" : "#fff2c7";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (width === 960) {
          ctx.font = "800 50px system-ui, sans-serif";
          ctx.fillStyle = "#a1f5df";
          ctx.fillText(value, 480, 42, 894);
          tex.needsUpdate = true;
          return;
        }
        const lines = [""];
        for (const word of value.split(" ")) {
          if (lines.at(-1)!.length + word.length > 15 && lines.at(-1))
            lines.push("");
          lines[lines.length - 1] += (lines.at(-1) ? " " : "") + word;
        }
        ctx.font =
          "800 " +
          Math.min(width === 220 ? 139 : 66, (height * 0.83) / lines.length) +
          "px system-ui, sans-serif";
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
    key.material.shininess = 46;
    key.material.specular.setHex(0x68553a);
    // Inset finger grips follow the key through swaps and presses.
    const grips = sculpt();
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++) {
        grips.add(
          new RoundedBoxGeometry(0.006, 0.049 - j * 0.008, 0.004, 1, 0.002),
          "#dc802e",
          side * (0.108 + j * 0.012),
          0,
          0.039,
        );
      }
    grips.build(key);
    const text = display(x, 0.142, 0.395, 0.25, 480, 224);
    const badge = display(x, -0.135, 0.11, 0.105, 220, 160);
    return { key, text, badge, x };
  });
  const drum = display(-0.443, -0.365, 0.122, 0.092, 180, 130);
  const status = display(0.075, -0.365, 0.895, 0.105, 960, 80);
  let score = 0,
    owner = "",
    scoreFrom = 0,
    scoreTo = 0,
    since = 0;
  const docks = slots.map(({ x }) => {
    const mount = block(x, 0.377, 0.017, 0.265, 0.158, 0.083, 0x173449);
    const rim = block(x, 0.385, 0.061, 0.215, 0.118, 0.018, 0xf8b454);
    return [mount, rim];
  });
  let icons: T.Group[] = [],
    offerKey = "";
  const top = surface(scene, tone);
  let pressed = -1,
    start = 0;
  return {
    press(i: number) {
      top.press(i);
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
      state: PublicGame,
      id: string,
      outfit: string,
      results: boolean,
    ) {
      anchor.visible = true;
      anchor.position.set(station.x, 0, station.z);
      anchor.rotation.y = station.yaw;
      scene.scale.setScalar(0.85);
      scene.scale.x =
        0.85 * Math.min(1, aspect * Math.tan((fov * Math.PI) / 360) * 1.08);
      const me = state.ranking.find((p) => p.id === id);
      const result = results
        ? state.result?.players.find((a) => a.playerId === id)
        : null;
      shell.material.color.set(outfit);
      base.material.color.set(outfit).multiplyScalar(0.53);
      shell.material.emissive.setHex(result?.correct ? 0xffc162 : 0);
      shell.material.emissiveIntensity = Math.max(
        0,
        1 - (now - state.startedAt) / 440,
      );
      if (me) {
        const flip =
          results && me.rank !== me.previousRank
            ? T.MathUtils.smoothstep(now - state.startedAt, 0, 420)
            : 1;
        drum.m.position.z = 0.011;
        drum.m.scale.y = Math.max(0.04, Math.abs(Math.cos(flip * Math.PI)));
        drum.write("#" + (flip < 0.5 ? me.previousRank : me.rank));
        if (owner !== id) {
          owner = id;
          score = scoreFrom = scoreTo = me.score;
        }
        if (scoreTo !== me.score) {
          scoreFrom = score;
          scoreTo = me.score;
          since = now;
        }
        const p = Math.min(1, Math.max(0, (now - since) / 660));
        score = Math.round(
          scoreFrom + (scoreTo - scoreFrom) * (1 - (1 - p) ** 3),
        );
        status.write(
          me.nickname +
            "   •   " +
            score +
            " pont   •   " +
            state.round +
            "/" +
            state.totalQuestions,
        );
      }
      const count = state.deadline
        ? T.MathUtils.clamp(
            Math.ceil(
              (20 * (state.deadline - now)) /
                Math.max(1, state.deadline - state.startedAt),
            ),
            0,
            20,
          )
        : 0;
      if (lit !== count) {
        lit = count;
        for (let i = 0; i < 20; i++)
          leds.setColorAt(
            i,
            color.setHex(
              i >= count ? 0x143044 : count <= 5 ? 0xff9356 : 0x87f3d0,
            ),
          );
        leds.instanceColor!.needsUpdate = true;
      }
      docks.forEach((pair, i) =>
        pair.forEach((m) => (m.visible = i < choices.length)),
      );
      const t = Math.min(1, (performance.now() - start) / 320);
      const reach = Math.sin(Math.sqrt(t) * Math.PI);
      top.update(game, now, choices.length > 0);
      if (offerKey !== choices.join(",")) {
        offerKey = choices.join(",");
        for (const item of icons) scene.remove(item);
        icons = choices.map((k, i) => {
          const icon = model(k);
          icon.position.set((i - 1.5) * 0.43, 0.42, 0.148);
          icon.scale.setScalar(0.145);
          scene.add(icon);
          return icon;
        });
      }
      icons.forEach((item, i) => {
        const phase = now * 0.005 + i,
          kind = choices[i],
          hot = i === top.hover;
        item.position.z = T.MathUtils.lerp(
          item.position.z,
          0.148 +
            (hot ? 0.048 : 0) +
            (kind === "roulette" ? 0.019 * Math.abs(Math.sin(phase)) : 0),
          0.3,
        );
        item.rotation.set(
          0.86,
          0.22 * Math.sin(phase),
          kind === "shuffle"
            ? phase * 0.48
            : kind === "slime"
              ? 0.17 * Math.sin(phase)
              : 0,
        );
        item.children.forEach((m, j) => {
          if (m.name === "spark") m.visible = Math.sin(phase * 4 + j) > -0.2;
          if (m.name === "vapor") {
            const v = (phase * 0.24 + j * 0.47) % 1;
            m.position.y = 0.38 + 0.47 * v;
            m.scale.setScalar(0.11 * (1 - v));
          }
          if (m.name === "drip")
            m.position.y = -0.27 - 0.41 * ((phase * 0.3) % 1);
        });
      });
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
        const aimed = top.hover === i && !button.disabled;
        text.m.position.z = 0.009 + lift + (aimed ? 0.021 : 0);
        text.m.scale.setScalar(aimed ? 1.035 : 1);
        const shift = i === pressed ? reach * 0.045 : 0;
        const left = button.getBoundingClientRect().left;
        const px = (left / innerWidth) * 2 - 1 + 0.215;
        key.position.x =
          text.m.position.x =
          badge.m.position.x =
            Number.isFinite(px) ? px : x;
        key.position.y = -0.135;
        key.material.emissive.setHex(aimed ? 0x724010 : 0);
        key.position.z =
          0.055 - shift * 1.05 + lift + (aimed ? 0.017 * (1 - reach) : 0);
        badge.m.position.y = -0.135;
        badge.m.position.z = key.position.z + 0.041;
        text.write(v.slice(8));
        badge.write(v.charAt(4));
      });
    },
  };
}

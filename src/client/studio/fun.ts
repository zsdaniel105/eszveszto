import * as T from "three";
import type { Pose, PublicRoom } from "../../shared/game";
import { gestures, palette, outfits } from "./avatar";
import type { Player } from "./movement";

export function fun(
  scene: T.Scene,
  player: Player,
  camera: T.Camera,
  warn: (s: string) => void,
  audio: () => AudioContext | undefined,
) {
  let held = 0,
    event = 0,
    gesture = 0,
    until = 0,
    sit = false,
    style = outfits[Math.floor(Math.random() * outfits.length)],
    step = 0,
    lastPhase = "",
    lastCount = 0,
    lastTick = "",
    muted = false;
  try {
    if (localStorage.studioStyle != null)
      style = Number(localStorage.studioStyle) || 0;
  } catch {
    // Keep the session outfit when storage is disabled.
  }
  function tone(
    hz: number,
    duration = 0.1,
    delay = 0,
    volume = 0.055,
    pan?: number,
  ) {
    const a = audio();
    if (!a || muted) return;
    const osc = a.createOscillator(),
      gain = a.createGain(),
      t = a.currentTime + delay;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(hz * 0.78, t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    if (pan == null) gain.connect(a.destination);
    else {
      const stereo = a.createStereoPanner();
      stereo.pan.value = pan;
      gain.connect(stereo).connect(a.destination);
    }
    osc.start(t);
    osc.stop(t + duration);
  }
  const hits = new Map<string, number>();
  function hit(id: string, x: number, z: number, kind: number) {
    const now = performance.now();
    if (now - (hits.get(id) ?? -500) < 180) return;
    hits.set(id, now);
    const relative = new T.Vector3(x, 1.4, z)
      .sub(camera.position)
      .applyQuaternion(camera.quaternion.clone().invert());
    const distance = Math.max(1, relative.length());
    tone(
      kind === 1 ? 1040 : kind === 2 ? 230 : 135,
      0.092,
      0,
      0.105 / distance,
      relative.x / distance,
    );
  }
  const wheel = document.createElement("div");
  wheel.id = "wheel";
  wheel.hidden = true;
  document.body.appendChild(wheel);
  function choose(i: number) {
    gesture = i;
    until = performance.now() + 2400;
    wheel.hidden = true;
    warn(gestures[i - 1]);
    tone(550);
  }
  gestures.forEach((s, i) => {
    const b = document.createElement("button");
    const angle = (i * Math.PI * 2) / 7;
    b.textContent = i + 1 + " " + s;
    b.style.left = 50 + 36 * Math.sin(angle) + "%";
    b.style.top = 50 - 36 * Math.cos(angle) + "%";
    b.onclick = () => choose(i + 1);
    wheel.appendChild(b);
  });
  const mirror = document.createElement("dialog");
  document.body.appendChild(mirror);
  mirror.id = "wardrobe";
  mirror.innerHTML = "<h2>Öltöző</h2>";
  for (const [label, shift, options] of [
    ["Kalap", 0, ["Nincs", "Sapka", "Cilinder"]],
    ["Haj", 2, ["Kopasz", "Rövid", "Dús"]],
    ["Szemüveg", 4, ["Nincs", "Kerek keret"]],
    ["Bajusz", 5, ["Nincs", "Van"]],
    ["Felső", 6, ["Türkiz", "Piros", "Sárga", "Lila", "Kék", "Narancs"]],
  ] as const) {
    const row = document.createElement("label"),
      sel = document.createElement("select");
    row.textContent = label;
    for (const name of options) sel.add(new Option(name));
    const mask = options.length === 2 ? 1 : options.length === 3 ? 3 : 7;
    sel.selectedIndex = (style >> shift) & mask;
    sel.onchange = () => {
      style = (style & ~(mask << shift)) | (sel.selectedIndex << shift);
      sel.style.borderColor = palette[style >> 6];
      try {
        localStorage.studioStyle = String(style);
      } catch {
        warn("A stílus csak erre a partira érvényes.");
      }
    };
    row.appendChild(sel);
    mirror.appendChild(row);
  }
  const randomize = document.createElement("button");
  randomize.textContent = "Lepj meg!";
  randomize.onclick = () => {
    for (const sel of mirror.querySelectorAll("select")) {
      sel.selectedIndex = Math.floor(Math.random() * sel.options.length);
      sel.dispatchEvent(new Event("change"));
    }
  };
  mirror.appendChild(randomize);
  const poseButton = document.createElement("button");
  poseButton.textContent = "Póz!";
  poseButton.onclick = () =>
    choose(1 + Math.floor(Math.random() * gestures.length));
  mirror.appendChild(poseButton);
  const done = document.createElement("button");
  done.textContent = "Kész";
  done.onclick = () => mirror.close();
  mirror.appendChild(done);
  const props = new T.Group();
  scene.add(props);
  const bin = new T.Mesh(
    new T.CylinderGeometry(0.48, 0.37, 0.85, 12, 1, true),
    new T.MeshLambertMaterial({ color: 0x358e8e, side: T.DoubleSide }),
  );
  bin.position.set(3.4, 0.425, -2.6);
  props.add(bin);
  const canShape = new T.LatheGeometry(
    [
      [0, -0.14],
      [0.073, -0.14],
      [0.077, -0.13],
      [0.072, -0.125],
      [0.09, -0.106],
      [0.09, 0.104],
      [0.075, 0.125],
      [0.078, 0.135],
      [0.078, 0.14],
      [0.069, 0.14],
      [0.069, 0.133],
      [0, 0.133],
    ].map(([x, y]) => new T.Vector2(x, y)),
    18,
  );
  function paint(ball: boolean) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = ball ? "#ffd574" : "#cfdbdd";
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = ["#1a909d", "#fff0bc", "#fa6948", "#ffce59"][i % 4];
      if (ball) ctx.fillRect(i * 64, 0, 64, 256);
    }
    if (!ball) {
      ctx.fillStyle = "#d93552";
      ctx.fillRect(0, 116, 512, 52);
      ctx.font = "italic 900 40px sans-serif";
      ctx.fillStyle = "#fff6ca";
      ctx.fillText("PSSZT!    PSSZT!", 45, 156, 440);
    }
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshLambertMaterial({ map });
  }
  const soda = paint(false);
  const items = Array.from({ length: 10 }, (_, i) => {
    const ball = i === 0;
    const mesh = new T.Mesh(
      ball ? new T.SphereGeometry(0.23, 16, 10) : canShape,
      ball ? paint(true) : soda,
    );
    mesh.visible = ball;
    mesh.position.set(1, 0.23, 2);
    props.add(mesh);
    return { mesh, v: new T.Vector3(), radius: ball ? 0.23 : 0.12 };
  });
  let can = 1;
  function receive(p: Pose) {
    if (p.event === 1) {
      tone(1320, 0.7);
      tone(1760, 0.6, 0.04);
    }
    if (p.event === 4) {
      items[0].mesh.visible = false;
      window.setTimeout(() => {
        if (!items[0].mesh.visible && held !== 2) items[0].mesh.visible = true;
      }, 12000);
    }
    if (p.event === 2 || p.event === 3) {
      const item = items[p.event === 2 ? 0 : can];
      if (p.event === 3) can = 1 + (can % 9);
      const pitch = p.pitch ?? 0;
      item.mesh.visible = true;
      item.v.set(
        -Math.sin(p.yaw) * Math.cos(pitch) * 8,
        3 + Math.sin(pitch) * 8,
        -Math.cos(p.yaw) * Math.cos(pitch) * 8,
      );
      item.mesh.position.set(p.x, p.y + 1.35, p.z);
      tone(215);
    }
  }
  function near() {
    if (sit) return "Felállás";
    if (held) return "Dobás";
    const d = (x: number, z: number) => Math.hypot(x - player.x, z - player.z);
    if (d(-4, -1.7) < 1.12) return "Csengő";
    const machine = Math.max(
      0,
      Math.min(2, Math.round((player.x - 4.8) / 1.2)),
    );
    if (d(4.8 + machine * 1.2, -5) < 1.75)
      return ["Pixel", "Pózrulett", "Üdítő"][machine];
    if (d(6.7, 0) < 2.3) return "Leülés";
    const b = items[0].mesh;
    if (b.visible && d(b.position.x, b.position.z) < 1.35) return "Labda";
    return "";
  }
  // Each machine uses its own display, redrawn only when the content changes.
  function cabinet(x: number) {
    const panel = document.createElement("canvas");
    panel.width = panel.height = 256;
    const ctx = panel.getContext("2d")!,
      map = new T.CanvasTexture(panel);
    map.colorSpace = T.SRGBColorSpace;
    const screen = new T.Mesh(
      new T.PlaneGeometry(0.9, 0.9),
      new T.MeshBasicMaterial({ map }),
    );
    screen.position.set(x, 1.525, -5.016);
    props.add(screen);
    let previous = "";
    return (title: string, sub: string, marker?: number) => {
      const key = [title, sub, marker].join("|");
      if (previous === key) return;
      previous = key;
      ctx.fillStyle = "#171934";
      ctx.fillRect(0, 0, 256, 256);
      ctx.textAlign = "center";
      ctx.fillStyle = "#98ecd1";
      ctx.font = "bold 32px sans-serif";
      ctx.fillText(title, 128, 67, 234);
      ctx.fillStyle = "#fff0c7";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(sub, 128, 219, 229);
      if (marker != null) {
        ctx.fillStyle = "#425069";
        ctx.fillRect(18, 121, 220, 22);
        ctx.fillStyle = "#ffb84f";
        ctx.fillRect(100, 110, 56, 44);
        ctx.fillStyle = "#fff";
        ctx.fillRect(123 + marker, 97, 10, 70);
      } else {
        ctx.font = "bold 72px sans-serif";
        ctx.fillStyle = "#ffba63";
        ctx.fillText(x === 6 ? "?!" : "✦", 128, 162);
      }
      map.needsUpdate = true;
    };
  }
  const pixel = cabinet(4.8),
    roulette = cabinet(6);
  const pointer = () =>
    Math.round(100 * Math.sin((performance.now() - arcade) * 0.004));
  let best = 0,
    lastHit = -1,
    prankUntil = 0,
    prank = "";
  let arcade = 0,
    points = 0;
  function use() {
    if (arcade) {
      const current = performance.now();
      const pass = Math.round(((current - arcade) * 0.004) / Math.PI);
      if (pass === lastHit) return true;
      lastHit = pass;
      const hit = Math.abs(pointer()) < 28;
      points += Number(hit);
      best = Math.max(best, points);
      tone(hit ? 850 : 130);
      if (!hit) {
        arcade = 0;
        warn("Arcade · " + points + " pont");
      }
      return true;
    }
    switch (near()) {
      case "Csengő":
        event = 1;
        receive({ x: 0, y: 0, z: 0, yaw: 0, event });
        break;
      case "Üdítő":
        held = 3;
        tone(730);
        break;
      case "Labda":
        held = 2;
        event = 4;
        items[0].mesh.visible = false;
        break;
      case "Dobás":
        event = held;
        held = 0;
        receive({ ...pose(), event });
        break;
      case "Leülés":
        sit = true;
        player.x = 6.62;
        player.z = Math.max(-1.65, Math.min(1.65, player.z));
        camera.rotation.y = Math.PI / 2;
        break;
      case "Felállás":
        sit = false;
        player.x = 5.91;
        player.z = 1.74;
        break;
      case "Pózrulett": {
        if (performance.now() < prankUntil) return true;
        const pick = Math.floor(Math.random() * gestures.length);
        prank = gestures[pick];
        prankUntil = performance.now() + 2400;
        choose(pick + 1);
        tone(740, 0.14, 0.09);
        tone(985, 0.2, 0.19);
        break;
      }
      case "Pixel":
        lastHit = 0;
        arcade = performance.now();
        points = 0;
        break;
      default:
        return false;
    }
    return true;
  }
  function pose(): Pose {
    return {
      x: player.x,
      y: player.y,
      z: player.z,
      yaw: camera.rotation.y,
      pitch: camera.rotation.x,
      style,
      gesture: performance.now() < until ? gesture : 0,
      sit,
      event,
    };
  }
  const carriedMesh = new T.Mesh(
    items[0].mesh.geometry,
    items[0].mesh.material,
  );
  props.add(carriedMesh);
  function tick(
    dt: number,
    r: PublicRoom,
    id: string,
    now: number,
    pace: number,
  ) {
    props.visible = !r.game;
    if (lastPhase !== r.phase) {
      lastPhase = r.phase;
      if (r.game) {
        if (mirror.open) mirror.close();
        sit = false;
        arcade = 0;
        items[0].mesh.visible = true;
        held = 0;
      }
      if (
        r.phase === "question" &&
        r.game?.sharedAttacks.some((a) => a.outcome === "applied")
      ) {
        tone(103, 0.34, 0, 0.08);
        tone(66, 0.32, 0.08);
      }
      if (r.phase === "results") {
        const good = r.game?.result?.players.find(
          (p) => p.playerId === id,
        )?.correct;
        (good ? [523, 659, 784] : [240, 154]).forEach((f, i) =>
          tone(f, 0.32, i * 0.12),
        );
        for (let i = 0; i < 22; i++)
          tone(350 + Math.random() * 420, 0.068, Math.random() * 0.85, 0.018);
      }
      if (r.phase === "category-vote") tone(102, 0.6);
    }
    const seconds = Math.ceil(
      ((r.countdown ?? r.game?.deadline ?? 0) - now) / 1000,
    );
    if (seconds !== lastCount && seconds > 0 && seconds <= 5) {
      tone(720, 0.095);
    }
    if (r.game?.deadline && seconds > 0 && seconds <= 3) {
      const left = r.game.deadline - now;
      const tick = Math.floor(
        left / (seconds === 3 ? 500 : seconds === 2 ? 333 : 250),
      );
      const key = r.game.phaseId + "/" + seconds + "/" + tick;
      if (lastTick !== key) {
        lastTick = key;
        if (seconds === lastCount) tone(875, 0.059, 0, 0.03);
      }
    }
    lastCount = seconds;
    if (r.game) return;
    step += pace * dt;
    if (step > 1.75 && player.grounded) {
      step = 0;
      tone(96, 0.1);
    }
    if (arcade && near() !== "Pixel") arcade = 0;
    pixel(
      arcade ? points + " pont" : "Telibe!",
      arcade ? "E • Középen!" : "Rekord: " + best,
      arcade ? pointer() : 0,
    );
    roulette(
      "Pózrulett",
      performance.now() < prankUntil ? prank : "E • Pörgetés",
    );
    carriedMesh.visible = !!held;
    if (held) {
      const m = items[held === 2 ? 0 : 1].mesh;
      carriedMesh.geometry = m.geometry;
      carriedMesh.material = m.material;
      carriedMesh.position
        .set(0.18, -0.13, -0.64)
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
    }
    for (const { mesh, v, radius } of items) {
      if (!mesh.visible) continue;
      const p = mesh.position;
      if (v.lengthSq() < 0.002 && p.y <= radius) continue;
      v.y -= 14 * dt;
      p.addScaledVector(v, dt);
      if (p.y < 0.88 && v.y < 0 && Math.hypot(p.x - 3.4, p.z + 2.6) < 0.43) {
        tone(980, 0.4);
        warn("Kosár!");
        mesh.visible = radius > 0.2;
        p.set(1, radius, 2);
        v.setScalar(0);
        continue;
      }
      for (const axis of ["x", "z"] as const) {
        const edge = (axis === "x" ? 8 : 7) - radius;
        if (Math.abs(p[axis]) > edge) {
          p[axis] = Math.sign(p[axis]) * edge;
          v[axis] *= -0.68;
          tone(140);
        }
      }
      if (p.y < radius) {
        p.y = radius;
        if (v.y < -1.6) tone(165, 0.1);
        v.y = Math.abs(v.y) > 1 ? -v.y * (radius > 0.2 ? 0.7 : 0.33) : 0;
        v.x *= 0.79;
        v.z *= 0.79;
      }
      mesh.rotation.x += v.z * dt;
    }
  }
  return {
    muted: () => muted,
    tick,
    pose,
    receive,
    near,
    use,
    mirror,
    done,
    wheel,
    tone,
    hit,
    seat: () => sit,
    clear: () => (event = 0),
    hint: () =>
      arcade
        ? "E · középen! " +
          points +
          "   " +
          "─".repeat(
            Math.round(
              10 + 10 * Math.sin((performance.now() - arcade) * 0.004),
            ),
          ) +
          "●"
        : near()
          ? "E · " + near()
          : "",
    key(code: string) {
      if (code === "KeyM") {
        muted = !muted;
        warn(muted ? "Hang kikapcsolva" : "Hang bekapcsolva");
        return true;
      }
      if (code === "KeyR") {
        wheel.hidden = !wheel.hidden;
        return true;
      }
      if (!wheel.hidden && /^Digit[1-7]$/.test(code)) {
        choose(Number(code.at(-1)));
        return true;
      }
      return false;
    },
  };
}

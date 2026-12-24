import * as T from "three";
import { Player } from "./movement";
import { buildRoom } from "./room";
import { createHands } from "./hands";
import "./studio.css";

const renderer = new T.WebGLRenderer({ antialias: true });
const canvas = renderer.domElement;
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(72, 1, 0.07, 32);
const setAccents = buildRoom(scene);
const renderHands = createHands();
renderer.autoClear = false;
renderer.info.autoReset = false;
const gl = renderer.getContext();
const debug = gl.getExtension("WEBGL_debug_renderer_info");
const gpu = debug
  ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  : "GPU adat nem elérhető";

const player = new Player();
const root = document.querySelector("#root")!;
root.innerHTML = `<aside><small>ÉSZVESZTŐ &nbsp; / &nbsp; 01</small>
<h1>Próbastúdió</h1>
<p>WASD · Mozgás &nbsp; Egér · Nézelődés<br>Shift · Sprint<br>Szóköz · Ugrás &nbsp; Esc · Szünet</p>
<label>Grafika <select><option value=".7">Alacsony</option><option value="1" selected>Közepes</option><option value="1.6">Magas</option></select></label>
<label>Látószög <span id="degrees">72°</span><input id="fov" type="range" min="60" max="100" value="72"></label>
<label>Egérérzékenység<input id="sense" type="range" min="25" max="250" value="100"></label>
<label>Kameramozgás<input id="bob" type="checkbox" checked></label>
<label>Diagnosztika<input id="stats" type="checkbox"></label>
<label>FPS kijelzés (F)<input type="checkbox"></label>
<button>Belépés →</button><div role="alert"></div>
<a href="/">Vissza a kvízhez</a></aside><output hidden></output><i hidden></i>`;
root.insertBefore(canvas, root.firstChild);
const menu = document.querySelector("aside")!;
const start = document.querySelector("button")!;
const quality = document.querySelector("select")!;
const counter = document.querySelector("output")!;
const toggle = document.querySelector<HTMLInputElement>(
  "label:last-of-type input",
)!;
const dot = document.querySelector("i")!;
const error = document.querySelector("[role=alert]")!;
const keys = new Set<string>();
let active = false,
  phase = 0,
  stride = 0,
  last = 0,
  frames = 0,
  since = 0,
  frame = 0;
const input = (id: string) =>
  document.querySelector<HTMLInputElement>("#" + id)!;
const fov = input("fov"),
  sense = input("sense"),
  bob = input("bob"),
  stats = input("stats");
let vx = 0,
  vz = 0,
  landing = 0,
  time = 0;
function draw() {
  const offset = bob.checked
    ? Math.sin(phase * 2) * 0.016 * stride - landing * 0.048
    : 0;
  renderer.info.reset();
  renderer.clear();

  camera.position.set(player.x, player.y + 1.58 + offset, player.z);

  renderer.render(scene, camera);
  renderHands(
    renderer,
    camera.aspect,
    time,
    phase,
    stride,
    player.speedY,
    landing,
  );
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const scale = Number(quality.value);
  setAccents(scale >= 1);
  const budget = scale < 1 ? 1100000 : scale === 1 ? 2100000 : 4200000;
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio * scale,
      scale === 1 ? 1.25 : scale < 1 ? 0.85 : 2,
      Math.sqrt(budget / (innerWidth * innerHeight)),
    ),
  );
  renderer.setSize(innerWidth, innerHeight);
  draw();
}
function loop(now: number) {
  if (!active) return;
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  const x = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
  const z = Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
  const speed =
    (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 7.2 : 4.6) /
    Math.max(1, Math.hypot(x, z));
  const c = Math.cos(camera.rotation.y),
    s = Math.sin(camera.rotation.y);
  const steps = Math.ceil(dt * 120);
  const beforeX = player.x,
    beforeZ = player.z;
  for (let i = 0; i < steps; i++) {
    const step = dt / steps;
    vx = T.MathUtils.damp(vx, (x * c + z * s) * speed, 16, step);
    vz = T.MathUtils.damp(vz, (z * c - x * s) * speed, 16, step);
    const falling = player.speedY;
    player.step(vx, vz, step);
    // Keep the near plane clear of the curtain and sign.
    player.z = Math.max(-6.46, player.z);
    if (player.grounded && falling < -2) landing = 1;
    else landing *= Math.exp(-14 * step);
  }
  const pace =
    Math.hypot(player.x - beforeX, player.z - beforeZ) / Math.max(dt, 0.001);
  stride = T.MathUtils.damp(stride, player.grounded ? pace / 4.6 : 0, 12, dt);
  phase += dt * (5 + pace);
  time += dt;
  draw();
  frames++;
  if (now - since >= 500) {
    if (!counter.hidden) {
      const ms = (now - since) / frames;
      counter.textContent =
        Math.round(1000 / ms) +
        " FPS" +
        (stats.checked
          ? ` · ${ms.toFixed(1)} ms · ${renderer.info.render.calls} draw calls · ${canvas.width}×${canvas.height}\n${gpu}`
          : "");
    }
    frames = 0;
    since = now;
  }
  frame = requestAnimationFrame(loop);
}
function fail() {
  error.textContent =
    "Az egér rögzítése sikertelen. Nyisd meg a játékot külön lapon, és próbáld újra.";
}
start.onclick = () => {
  error.textContent = "";
  try {
    canvas.requestPointerLock()?.catch(fail);
  } catch {
    fail();
  }
};
document.addEventListener("pointerlockerror", fail);
document.addEventListener("pointerlockchange", () => {
  active = document.pointerLockElement === canvas;
  menu.hidden = active;
  dot.hidden = !active;
  start.textContent = "Folytatás →";
  keys.clear();
  vx = vz = 0;
  cancelAnimationFrame(frame);
  if (active) {
    last = since = performance.now();
    frames = 0;
    frame = requestAnimationFrame(loop);
  }
});
window.addEventListener("blur", () => {
  keys.clear();
  vx = vz = 0;
  if (active) document.exitPointerLock();
});
camera.rotation.order = "YXZ";
document.addEventListener("mousemove", (e) => {
  if (!active) return;
  camera.rotation.y -= e.movementX * sensitivity;
  camera.rotation.x = T.MathUtils.clamp(
    camera.rotation.x - e.movementY * sensitivity,
    -1.45,
    1.45,
  );
});
document.addEventListener("keydown", (e) => {
  if (!active || e.repeat) return;
  keys.add(e.code);
  if (e.code === "Space") {
    e.preventDefault();
    player.jump();
  }
  if (e.code === "KeyF") {
    toggle.checked = !toggle.checked;
    counter.hidden = !toggle.checked;
  }
});
document.addEventListener("keyup", (e) => keys.delete(e.code));
toggle.onchange = () => (counter.hidden = !toggle.checked);
let sensitivity = 0.002;
sense.oninput = () => (sensitivity = Number(sense.value) * 0.00002);
fov.oninput = () => {
  camera.fov = Number(fov.value);
  document.querySelector("#degrees")!.textContent = fov.value + "°";
  camera.updateProjectionMatrix();
  draw();
};
stats.onchange = () => {
  if (stats.checked) {
    toggle.checked = true;
    counter.hidden = false;
  }
};
quality.onchange = resize;
window.addEventListener("resize", resize);
resize();

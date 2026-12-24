import * as T from "three";
import { Player } from "./movement";
import { buildRoom } from "./room";
import "./studio.css";

const renderer = new T.WebGLRenderer({ antialias: true });
const canvas = renderer.domElement;
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(72, 1, 0.03, 45);
const animateHands = buildRoom(scene, camera);
const player = new Player();
const root = document.querySelector("#root")!;
root.innerHTML = `<aside><small>ÉSZVESZTŐ &nbsp; / &nbsp; 01</small>
<h1>Próbastúdió</h1>
<p>WASD · Mozgás &nbsp; Egér · Nézelődés<br>Szóköz · Ugrás &nbsp; Esc · Szünet</p>
<label>Grafika <select><option value=".7">Alacsony</option><option value="1" selected>Közepes</option><option value="1.6">Magas</option></select></label>
<label>FPS kijelzés (F)<input type="checkbox"></label>
<button>Belépés →</button><div role="alert"></div>
<a href="/">Vissza a kvízhez</a></aside><output hidden></output><i hidden></i>`;
root.insertBefore(canvas, root.firstChild);
const menu = document.querySelector("aside")!;
const start = document.querySelector("button")!;
const quality = document.querySelector("select")!;
const counter = document.querySelector("output")!;
const toggle = document.querySelector("input")!;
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
function draw() {
  camera.position.set(player.x, player.y + 1.58, player.z);
  animateHands(phase, stride, player.speedY);
  renderer.render(scene, camera);
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, Number(quality.value)));
  renderer.setSize(innerWidth, innerHeight);
  draw();
}
function loop(now: number) {
  if (!active) return;
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  const x = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
  const z = Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
  const speed = 4.6 / Math.max(1, Math.hypot(x, z));
  const c = Math.cos(camera.rotation.y),
    s = Math.sin(camera.rotation.y);
  const steps = Math.ceil(dt * 120);
  for (let i = 0; i < steps; i++)
    player.step((x * c + z * s) * speed, (z * c - x * s) * speed, dt / steps);
  stride = T.MathUtils.damp(
    stride,
    (x || z) && player.grounded ? 1 : 0,
    12,
    dt,
  );
  phase += dt * 10;
  draw();
  frames++;
  if (now - since >= 500) {
    counter.textContent = Math.round((frames * 1000) / (now - since)) + " FPS";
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
  cancelAnimationFrame(frame);
  if (active) {
    last = since = performance.now();
    frames = 0;
    frame = requestAnimationFrame(loop);
  }
});
window.addEventListener("blur", () => {
  keys.clear();
  if (active) document.exitPointerLock();
});
camera.rotation.order = "YXZ";
document.addEventListener("mousemove", (e) => {
  if (!active) return;
  camera.rotation.y -= e.movementX * 0.002;
  camera.rotation.x = T.MathUtils.clamp(
    camera.rotation.x - e.movementY * 0.002,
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
quality.onchange = resize;
window.addEventListener("resize", resize);
resize();

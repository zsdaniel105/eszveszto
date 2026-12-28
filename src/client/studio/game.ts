import { brandCanvas } from "./brand";
import { frameCast, wideShot } from "./broadcast";
import { partySettings } from "./party";
import { SABOTAGE_BALANCE } from "../../shared/sabotage";
import { foreground } from "./chaos";
import { fun } from "./fun";
import { createDesk } from "./desk";
import * as T from "three";
import { Player } from "./movement";
import { seat } from "./club";
import { CODE_PATTERN } from "../../shared/game";
import { world, obstacles } from "./world";
import { match } from "./match";
import {
  CHARACTERS,
  DIFFICULTIES,
  type PublicRoom,
  type Action,
  type QuestionCount,
  type Difficulty,
  type Session,
} from "../../shared/game";
import { RoomConnection, newCredential } from "../transport";
import { createHands, matchSleeves } from "./hands";
import "./studio.css";

const renderer = new T.WebGLRenderer({ antialias: true });
const canvas = renderer.domElement;
const world3d = world(),
  scene = world3d.scene;
const camera = new T.PerspectiveCamera(72, 1, 0.07, 32);

const director = new T.PerspectiveCamera(50, 1, 0.07, 32);
let wide = false;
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
root.innerHTML = `<aside aria-label="Játékmenü">
<header><h1 aria-label="Észvesztő"></h1></header>
<nav aria-label="Menüpontok"><button aria-controls="roomPage">Szoba</button><button aria-controls="controlPage">Irányítás</button><button aria-controls="videoPage">Grafika</button></nav>
<section id="roomPage">
<div id="setup"><label>Játékosnév<input id="nick" maxlength="20" placeholder="Beceneved"></label><label>Szobakód<input id="code" maxlength="7" placeholder="Kód megadása"></label><small>Új szobához hagyd üresen a kódot.</small><button id="join">Szoba nyitása</button><button id="resume" hidden>Visszacsatlakozás</button></div>
<div id="settings" hidden><h2>Partibeállítások</h2><label>Kérdések<select id="count"><option>6</option><option>12</option><option>18</option></select></label><label>Nehézség<select id="difficulty"><option value="easy">Könnyed</option><option value="normal">Normál</option><option value="hard">Nehéz</option></select></label><button id="save">Beállítások mentése</button></div>
</section>
<section id="controlPage" hidden>
<label>Egérérzékenység<input id="sense" type="range" min="25" max="250" value="100"></label>
<label>Célkereszt<input id="reticle" type="range" min="3" max="16" value="7"></label>
<label>Kameramozgás<input id="bob" type="checkbox" checked></label>
<dl><dt>Mozgás</dt><dd>WASD</dd><dt>Sprint / ugrás</dt><dd>Shift / Szóköz</dd>
<dt>Használat</dt><dd>E / bal klikk</dd><dt>Gesztusok</dt><dd>R</dd>
<dt>Hang</dt><dd>M</dd><dt>Menü a lobbiban</dt><dd>Esc</dd></dl>
</section>
<section id="videoPage" hidden>
<label>Minőség<select id="quality"><option value=".7">Alacsony</option><option value="1" selected>Közepes</option><option value="1.6">Magas</option></select></label>
<label>Látószög <span id="degrees">72°</span><input id="fov" type="range" min="60" max="100" value="72"></label>
<label>FPS kijelzés (F)<input id="fpsToggle" type="checkbox"></label>
<label>Diagnosztika<input id="stats" type="checkbox"></label>
<small>${/basic render|swiftshader|llvmpipe/i.test(gpu) ? "Szoftveres renderelés · Ellenőrizd a böngésző grafikus gyorsítását és indítsd újra." : ""}</small>
</section>
<div role="alert"></div><button id="start" hidden>Belépés →</button>
<footer><button id="leave" hidden>Kilépés a szobából</button><a href="/">Vissza a kvízhez</a></footer></aside><output hidden></output><i hidden></i>`;
root.insertBefore(canvas, root.firstChild);
const menu = document.querySelector("aside")!;
menu.querySelector("h1")!.appendChild(brandCanvas());
const welcome = new T.PerspectiveCamera(62, 1, 0.07, 32);
welcome.position.set(1.76, 1.74, 1.76);
const start = document.querySelector<HTMLButtonElement>("#start")!;
const quality = document.getElementById(
  "quality",
) as unknown as HTMLSelectElement;
const counter = document.querySelector("output")!;
const toggle = document.querySelector<HTMLInputElement>("#fpsToggle")!;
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
let room: PublicRoom | undefined,
  id = "",
  offset = 0,
  link: RoomConnection | undefined,
  opened = 0,
  lastMove = 0,
  lastPose = "",
  lastSent = 0;
let audio: AudioContext | undefined;
const hud = document.createElement("div"),
  toast = document.createElement("div");
hud.id = "hud";
toast.id = "toast";
document.body.appendChild(hud);
document.body.appendChild(toast);
let timeout = 0;
function warn(msg: string) {
  toast.textContent = msg;
  pop(toast);
  clearTimeout(timeout);
  timeout = window.setTimeout(() => (toast.textContent = ""), 4000);
}
function send(a: Action) {
  link?.send(a).catch((e) => {
    warn(e.message);
  });
}
const social = fun(scene, player, camera, warn, () => audio);
social.mirror.addEventListener("close", () => {
  if (room && !room.game && !active) menu.hidden = false;
});
social.done.addEventListener("click", () => {
  if (room && !room.game) grab();
});
const desk = createDesk(scene, social.tone);
const overlay = foreground();
const cursor = new T.Vector2(-100, -100);
canvas.addEventListener("pointermove", (e) => cursor.set(e.clientX, e.clientY));
canvas.addEventListener("pointerleave", () => cursor.set(-100, -100));
function grab() {
  if (active) return;
  try {
    canvas.requestPointerLock()?.catch(fail);
  } catch {
    fail();
  }
}
function aimDesk() {
  return desk.top.aim(
    camera,
    active ? innerWidth / 2 : cursor.x,
    active ? innerHeight / 2 : cursor.y,
  );
}
function targetPlayer(r: PublicRoom) {
  return world3d.target(
    r,
    camera,
    active ? innerWidth / 2 : cursor.x,
    active ? innerHeight / 2 : cursor.y,
  );
}
canvas.addEventListener("mousedown", (e) => {
  if (!room || !social.wheel.hidden) return;
  if (!room.game) {
    if (active && e.button === 0) interact();
    return;
  }
  if (e.button === 2) {
    look = tilt = 0;
    desk.top.release();
    return;
  }
  if (e.button !== 0) return;
  cursor.set(e.clientX, e.clientY);
  if (!gamePanel.physical()) {
    if (!active && room.phase !== "final-results") grab();
    return;
  }
  const onDesk = aimDesk();
  if (gamePanel.aim && !onDesk) {
    const p = targetPlayer(room);
    if (p) {
      social.tone(640);
      gamePanel.aim(p.id);
      look = tilt = 0;
    }
    return;
  }
  if (onDesk) desk.top.down(gamePanel.controls);
  else if (!active) grab();
});
window.addEventListener("mouseup", () => desk.top.release());
const feed = document.createElement("div");
feed.id = "studioFeed";
feed.setAttribute("role", "status");
const corner = document.createElement("div");
corner.id = "corner";
document.body.appendChild(corner);
corner.appendChild(hud);
corner.appendChild(feed);
let lastHint = "";
function hintCard(label: string, lobby = false) {
  if (lastHint === label) return;
  lastHint = label;
  hud.replaceChildren();
  if (!label) return;
  for (const [i, line] of label.split("\n").entries()) {
    const row = document.createElement("div");
    if (lobby && i === 1) {
      row.className = "roster";
      for (const name of line.split("  ")) {
        const tag = document.createElement("span");
        tag.textContent = name;
        row.appendChild(tag);
      }
    } else {
      for (const piece of line.split("   ")) {
        const key = piece.match(/^(Jobb klikk|[A-Z]) · (.+)$/);
        if (key) {
          const k = document.createElement("kbd");
          k.textContent = key[1];
          row.appendChild(k);
          row.appendChild(document.createTextNode(key[2]));
        } else row.appendChild(document.createTextNode(piece));
      }
    }
    hud.appendChild(row);
  }
}

function pop(el: HTMLElement) {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    el.animate(
      [
        { opacity: 0, transform: "translateY(-7px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 195, easing: "ease-out" },
    );
}
function events(r: PublicRoom, now: number) {
  const g = r.game;
  if (!g || !["question", "sabotage-reveal"].includes(r.phase)) {
    feed.textContent = "";
    return;
  }
  const elapsed =
    r.phase === "question"
      ? now - g.startedAt + SABOTAGE_BALANCE.revealMs
      : now - g.startedAt;
  const a = g.sharedAttacks.filter((a) => a.outcome === "applied")[
    Math.floor(elapsed / 950)
  ];
  if (!a) {
    if (feed.textContent) feed.textContent = "";
    return;
  }
  const player = (id: string) =>
    g.ranking.find((p) => p.id === id)?.nickname ?? "Valaki";
  const messages = {
    freeze: "Jégkorszak",
    slime: "Ingyenes hajmosás",
    ink: "Tintafürdő",
    roulette: "Kopp!",
    shuffle: "Gombcsere",
    "upside-down": "Áramszünet",
  };
  const text =
    messages[a.abilityId] +
    "!" +
    player(a.attackerId) +
    " → " +
    player(a.targetId);
  if (feed.textContent !== text) {
    feed.replaceChildren();
    pop(feed);
    const tag = document.createElement("strong");
    tag.textContent = messages[a.abilityId] + "!";
    feed.appendChild(tag);
    feed.appendChild(
      document.createTextNode(
        player(a.attackerId) + " → " + player(a.targetId),
      ),
    );
  }
}

const gamePanel = match(send, (i) => {
  social.tone(
    room?.phase === "category-vote"
      ? 540
      : room?.phase === "sabotage-selection"
        ? 270
        : 340,
  );
  if (i >= 0) desk.press(i);
});
const play = gamePanel.update;
let look = 0,
  tilt = 0;

const setup = document.querySelector<HTMLElement>("#setup")!;
const join = document.querySelector<HTMLButtonElement>("#join")!;
const settings = document.querySelector<HTMLElement>("#settings")!;
const count = document.getElementById("count") as unknown as HTMLSelectElement;
const difficulty = document.getElementById(
  "difficulty",
) as unknown as HTMLSelectElement;
const party = partySettings(settings, count);
const resume = document.querySelector<HTMLButtonElement>("#resume")!;
let saved: Session | undefined;
try {
  saved = JSON.parse(sessionStorage.studio);
} catch {
  saved = undefined;
}
const tools = document.createElement("div");
tools.id = "invite";
tools.hidden = true;
tools.innerHTML = `<header><div>Szobakód<strong></strong></div><span></span></header><div><button>Kód másolása</button><button>Meghívólink</button></div><small role="status"></small><input readonly hidden aria-label="Másolható meghívó">`;
const roomPage = document.getElementById("roomPage")!;
roomPage.insertBefore(tools, settings);
const leave = document.querySelector<HTMLButtonElement>("#leave")!;
const tabs = menu.querySelectorAll<HTMLButtonElement>("nav button");
function openPage(id = "roomPage") {
  for (const tab of tabs) {
    const panel = document.getElementById(tab.getAttribute("aria-controls")!)!;
    panel.hidden = panel.id !== id;
    tab.setAttribute("aria-pressed", String(!panel.hidden));
  }
  menu.scrollTop = 0;
}
for (const tab of tabs)
  tab.onclick = () => openPage(tab.getAttribute("aria-controls")!);
openPage();
const invitation = new URLSearchParams(location.search)
  .get("room")
  ?.trim()
  .toUpperCase();
if (invitation && CODE_PATTERN.test(invitation)) {
  input("code").value = invitation;
  join.textContent = "Csatlakozás · " + invitation;
}
input("code").oninput = () => {
  join.textContent = input("code").value.trim()
    ? "Csatlakozás"
    : "Szoba nyitása";
};
const feedback = tools.querySelector("small")!;
const fallback = tools.querySelector("input")!;
async function copyRoom(url: boolean) {
  if (!room || room.game) return;
  const value = url
    ? new URL("/3d?room=" + room.code, location.origin).href
    : room.code;
  fallback.hidden = true;
  try {
    await navigator.clipboard.writeText(value);
    feedback.textContent = url ? "Meghívólink másolva ✓" : "Szobakód másolva ✓";
    if (active) warn(feedback.textContent);
  } catch {
    if (active) document.exitPointerLock();
    openPage();
    fallback.value = value;
    fallback.hidden = false;
    fallback.focus();
    fallback.select();
    feedback.textContent = "A kijelölt szöveget Ctrl+C-vel másolhatod.";
  }
}
tools
  .querySelectorAll("button")
  .forEach((b, i) => (b.onclick = () => copyRoom(i === 1)));

resume.hidden = !saved || !!(invitation && invitation !== saved.code);
function cue() {
  if (!audio || social.muted()) return;
  const context = audio;
  [262, 330, 392, 523, 392, 523, 784].forEach((hz, i) => {
    const osc = context.createOscillator(),
      gain = context.createGain(),
      t = context.currentTime + i * 0.115;
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.075, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.31);
    osc.connect(gain).connect(context.destination);
    osc.start(t);
    osc.stop(t + 0.32);
  });
}
function connect(session: Session) {
  link?.stop();
  link = new RoomConnection(session, {
    clock: (v) => (offset = v),
    error: warn,
    connection: (v) => {
      if (v === "expired" || v === "replaced") {
        join.disabled = false;
        error.textContent = "A kapcsolat lezárult. Lépj be újra.";
        setup.hidden = false;
        start.hidden = true;
        room = undefined;
        social.mirror.close();
        tools.hidden = true;
        leave.hidden = true;
        settings.hidden = true;
        openPage();
        document.exitPointerLock();
        menu.hidden = false;
        document.querySelector<HTMLElement>("#console")!.hidden = true;
      } else if (v !== "online") warn("Kapcsolódás…");
    },
    pose: (who, pose) => {
      if (
        room?.game &&
        who !== id &&
        pose.work &&
        room.players.some((p) => p.id === who)
      ) {
        const s = seat(room, who);
        social.hit(who, s.x, s.z, pose.work);
      }
      world3d.poses.set(who, pose);
      if (pose.event) social.receive(pose);
    },
    state: (next, who) => {
      const first = !room;
      if (!next.game) feed.replaceChildren();
      if (next.game && !room?.game) {
        social.mirror.close();
        opened = performance.now();
        look = tilt = 0;
        social.wheel.hidden = true;
        cue();
        settings.hidden = true;
        menu.hidden = true;
        dot.hidden = !active;
        keys.clear();
        vx = vz = 0;
        run();
      } else if (!next.game && room?.game) {
        opened = 0;
        menu.hidden = false;
        Object.assign(player, new Player());
        camera.rotation.set(0, 0, 0);
        cancelAnimationFrame(frame);
      }
      tools.hidden = !!next.game;
      tools.querySelector("strong")!.textContent = next.code;
      tools.querySelector("span")!.textContent =
        next.players.filter((p) => p.ready && p.connected).length +
        "/" +
        next.players.length +
        " kész";
      if (first || room?.game) {
        openPage();
        leave.hidden = false;
        feedback.textContent = "C · kód   L · meghívólink";
        fallback.hidden = true;
      }
      if (next.phase !== room?.phase) {
        desk.top.release();
        if (
          next.phase === "question" ||
          next.phase === "category-vote" ||
          next.phase === "sabotage-selection"
        )
          look = tilt = 0;
        if (!next.game || next.phase === "final-results") {
          look = tilt = 0;
          if (room?.game && document.pointerLockElement === canvas)
            document.exitPointerLock();
        }
      }
      room = next;
      id = who;
      setup.hidden = true;
      start.hidden = false;
      error.textContent = "";
      if (first) {
        player.x = (next.players.findIndex((p) => p.id === who) - 3.5) * 0.85;
        try {
          sessionStorage.studio = JSON.stringify(session);
        } catch {
          warn("A munkamenet nem menthető.");
        }
      }
      if (!next.game) {
        play(next, id, Date.now() + offset);
        draw();
      }
    },
  });
  link.start();
}
resume.onclick = () => {
  if (saved) connect(saved);
};
join.onclick = async () => {
  const code = input("code").value.trim().toUpperCase(),
    credential = newCredential();
  join.disabled = true;
  try {
    const response = await fetch(
      code ? "/api/rooms/" + encodeURIComponent(code) + "/join" : "/api/rooms",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studio: true,
          role: "player",
          nickname: input("nick").value.trim(),
          credential,
          character:
            CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].id,
        }),
      },
    );
    const data = (await response.json()) as { code: string; error?: string };
    if (!response.ok) throw Error(data.error || "Sikertelen belépés");
    connect({ code: data.code, credential, role: "player" });
  } catch (e) {
    join.disabled = false;
    error.textContent = e instanceof Error ? e.message : "Hálózati hiba";
  }
};
document.querySelector<HTMLButtonElement>("#save")!.onclick = () => {
  const custom = party.read();
  if (!custom) return;
  send({
    type: "settings",
    value: {
      ...custom,
      difficulty: difficulty.value as Difficulty,
      questionCount: Number(count.value) as QuestionCount,
    },
  });
  settings.hidden = true;
};
leave.onclick = async () => {
  try {
    await link?.send({ type: "leave" });
    sessionStorage.removeItem("studio");
    location.reload();
  } catch {
    warn("A kilépés sikertelen.");
  }
};
function nearby() {
  if (Math.hypot(player.x - 2.3, player.z + 5.4) < 2.25) return "ready";
  if (Math.hypot(player.x + 5, player.z + 2) < 2.5 && room?.hostId === id)
    return "host";
  if (Math.hypot(player.x + 7.4, player.z - 2) < 2.2) return "look";
  return "";
}
function interact() {
  if (!room || room.game) return;
  const p = room.players.find((p) => p.id === id)!;
  if (social.use()) return;
  switch (nearby()) {
    case "ready":
      renderHands.tap(time);
      send({
        type: "ready",
        value: !p.ready,
        settingsRevision: room.settingsRevision,
      });
      break;
    case "host":
      count.value = String(room.settings.questionCount);
      difficulty.value = room.settings.difficulty;
      party.show(room.settings);
      openPage();
      settings.hidden = false;
      document.exitPointerLock();
      break;
    case "look":
      player.x = -5.98;
      player.z = 2;
      camera.rotation.set(-0.1, Math.PI / 2, 0);
      keys.clear();
      vx = vz = 0;
      menu.hidden = true;
      social.mirror.showModal();
      document.exitPointerLock();
      run();
      break;
  }
}
function run() {
  cancelAnimationFrame(frame);
  last = since = performance.now();
  frames = 0;
  frame = requestAnimationFrame(loop);
}
function sync() {
  const r = room;
  if (!r) {
    world3d.idle();
    return false;
  }
  const now = Date.now() + offset,
    age = performance.now() - opened;
  const opening = r.game && age < 850;
  if ((active || social.mirror.open || r.game) && now - lastMove > 155) {
    const pose = social.pose();
    if (r.game) {
      pose.x = pose.y = pose.z = pose.pitch = pose.yaw = 0;
      pose.event = 0;
      pose.work = desk.top.motion();
      pose.sit = false;
    }
    const key = JSON.stringify(pose);
    if (key !== lastPose || now - lastSent > 1800) {
      link?.move(pose);
      social.clear();
      lastSent = now;
      lastPose = key;
    }
    lastMove = now;
  }
  if (opening) {
    camera.position.set(0, 1.7, 1);
    camera.rotation.set(0, 0, 0);
    world3d.update({ ...r, game: null }, id, now, age / 850);
    hintCard("ON AIR");
    return true;
  }
  events(r, now);
  if (r.game) play(r, id, now);
  const aiming = !!gamePanel.aim && r.phase === "sabotage-selection";

  canvas.style.cursor = aiming ? "crosshair" : "default";
  const p = r.players.find((p) => p.id === id);
  if (r.game && r.phase === "final-results") {
    const distance =
      Math.max(3.7, 2.85 / camera.aspect) /
      Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, 1.48, distance);
    camera.rotation.set(-0.13, 0, 0);
    world3d.poses.set(id, social.pose());
    world3d.update(r, id, now, 0, true);
    hintCard("");
    return true;
  }
  if (wideShot(r, now)) {
    wide = true;
    frameCast(director, r, now, camera.aspect, bob.checked);
    world3d.poses.set(id, social.pose());
    world3d.update(r, id, now, 0);
    hintCard("");
    return true;
  }
  if (r.game) {
    const station = seat(r, id);
    camera.position.set(station.x, 1.67, station.z);
    camera.rotation.set(-0.183 + tilt, station.yaw + look, 0);
    const impact = now - r.game.startedAt;
    if (
      r.phase === "question" &&
      r.game.sabotage?.effects?.counts.roulette &&
      impact >= 0 &&
      impact < 1200
    ) {
      const fade = 1 - impact / 1200;
      camera.rotation.x += Math.sin(impact * 0.041) * 0.044 * fade;
      camera.rotation.z = Math.sin(impact * 0.017) * 0.089 * fade;
    }
    const hovered = aiming ? targetPlayer(r) : undefined;
    world3d.update(
      r,
      id,
      now,
      0,
      aiming,
      hovered?.id,
      gamePanel.choices[desk.top.hover],
    );
    const label = aiming
      ? hovered
        ? "Célpont · " + hovered.nickname
        : "Célozz egy játékosra · Vissza a pulton"
      : gamePanel.physical()
        ? [
            desk.top.hint,
            active
              ? "Jobb klikk · középre"
              : impact < 2800
                ? "F · szabad nézet"
                : "",
          ]
            .filter(Boolean)
            .join("   ·   ")
        : "";
    hintCard(label);
    return true;
  }
  world3d.update(r, id, now, 0);
  world3d.reflect(
    p,
    r.players.findIndex((item) => item.id === id),
    social.pose(),
    now,
    Number(quality.value),
  );
  if (social.mirror.open) {
    hintCard("");
    return false;
  }
  const hint = {
    ready: p?.ready ? "✓ Készen állsz · E · Visszavonás" : "E · Készen állok!",
    host: "E · Játékbeállítások",
    look: "E · Öltöző   R · Pózok",
    "": p?.ready ? "✓ Készen állsz" : "READY → piros gomb",
  }[nearby()];
  const text =
    (p ? CHARACTERS.find((c) => c.id === p.character)?.name + " · " : "") +
    r.code +
    " · " +
    r.players.filter((p) => p.ready && p.connected).length +
    "/" +
    r.players.length +
    " kész" +
    " · " +
    r.settings.questionCount +
    " kérdés · " +
    DIFFICULTIES[r.settings.difficulty] +
    "\n" +
    r.players
      .map((p) => (p.ready ? "✓ " : p.connected ? "○ " : "× ") + p.nickname)
      .join("  ") +
    "\n" +
    (r.countdown
      ? "Indulás " +
        Math.max(0, Math.ceil((r.countdown - now) / 1000)) +
        " mp · "
      : "") +
    (social.hint() || hint) +
    "\nC · Kód másolása   L · Meghívólink   R · Gesztusok   M · Hang";
  hintCard(text, true);
  return false;
}

function draw() {
  wide = false;
  const cameraBob = bob.checked
    ? Math.sin(phase * 2) * 0.016 * stride - landing * 0.048
    : 0;
  renderer.info.reset();
  renderer.clear();

  camera.position.set(
    player.x,
    player.y + (social.seat() ? 1.15 : 1.58) + cameraBob,
    player.z,
  );

  matchSleeves(social.shirtColor);
  const seated = sync();
  if (
    !wide &&
    seated &&
    room?.game &&
    room.phase !== "final-results" &&
    performance.now() - opened >= 850
  ) {
    desk.top.fabric.color.set(social.shirtColor);
    desk.update(
      seat(room, id),
      gamePanel.physical() ? gamePanel.controls : [],
      camera.aspect,
      camera.fov,
      gamePanel.physical() ? room.game : null,
      Date.now() + offset,
      gamePanel.choices,
      room.game,
      id,
      social.shirtColor,
      room.phase === "results",
    );
    if (gamePanel.physical()) {
      aimDesk();
      desk.top.drag();
    }
  } else desk.hide();
  if (wide) dot.hidden = true;
  else dot.hidden = !active;
  if (!room) {
    welcome.aspect = camera.aspect;
    welcome.rotation.set(0.102, camera.aspect > 1.23 ? 0.515 : 0.22, 0);
    welcome.updateProjectionMatrix();
    renderer.render(scene, welcome);
    return;
  }
  renderer.render(scene, wide ? director : camera);
  if (seated) {
    if (
      !wide &&
      room?.game &&
      room.phase !== "final-results" &&
      performance.now() - opened >= 850
    )
      overlay(renderer, room, id, Date.now() + offset);
    return;
  }
  if (social.mirror.open) return;
  renderHands(
    renderer,
    camera.aspect,
    time,
    phase,
    stride,
    player.speedY,
    landing,
    social.carriedMesh,
  );
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const scale = Number(quality.value);
  renderer.shadowMap.enabled = scale > 1;
  renderer.shadowMap.type = T.PCFShadowMap;
  world3d.quality(scale);

  const budget =
    scale === 1 && /basic render|swiftshader|llvmpipe/i.test(gpu)
      ? 950000
      : scale < 1
        ? 1100000
        : scale === 1
          ? 2100000
          : 4200000;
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
  if (!active && !room?.game && !social.mirror.open) return;
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  const x = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
  const z = Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
  const speed =
    social.seat() || room?.game
      ? 0
      : (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 7.2 : 4.6) /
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
    if (!social.seat() && !room?.game) player.step(vx, vz, step, obstacles);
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
  if (room) social.tick(dt, room, id, Date.now() + offset, pace);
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
  if (room?.game) {
    warn("Szabad nézet helyett jobb egérgombbal nézhetsz körbe.");
    return;
  }
  error.textContent =
    "Az egér rögzítése sikertelen. Nyisd meg a játékot külön lapon, és próbáld újra.";
}
start.onclick = () => {
  openPage();
  settings.hidden = true;
  audio ??= new AudioContext();
  void audio.resume();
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
  desk.top.release();
  if (!active && room?.game) look = tilt = 0;
  menu.hidden = active || !!room?.game || social.mirror.open;
  dot.hidden = !active;
  start.textContent = "Folytatás →";
  keys.clear();
  vx = vz = 0;
  cancelAnimationFrame(frame);
  if (!active) social.wheel.hidden = true;
  if (active || room?.game || social.mirror.open) {
    last = since = performance.now();
    frames = 0;
    frame = requestAnimationFrame(loop);
  }
});
window.addEventListener("blur", () => {
  keys.clear();
  vx = vz = 0;
  look = tilt = 0;
  desk.top.release();
  if (active) document.exitPointerLock();
});
camera.rotation.order = "YXZ";
document.addEventListener("contextmenu", (e) => {
  if (room?.game) e.preventDefault();
});
window.addEventListener("mouseup", (e) => {
  if (e.button === 2) look = tilt = 0;
});
document.addEventListener("mousemove", (e) => {
  if (room?.game && (active || e.buttons === 2)) {
    if (e.buttons === 2 && active) return;
    if (!social.wheel.hidden) return;
    look -= e.movementX * sensitivity;
    tilt = T.MathUtils.clamp(tilt - e.movementY * sensitivity, -1.1, 1.1);
    return;
  }
  if (!active) return;
  camera.rotation.y -= e.movementX * sensitivity;
  camera.rotation.x = T.MathUtils.clamp(
    camera.rotation.x - e.movementY * sensitivity,
    -1.45,
    1.45,
  );
});
document.addEventListener("keydown", (e) => {
  if (e.repeat || (!active && !room?.game)) return;
  if (
    !room?.game &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    (e.code === "KeyC" || e.code === "KeyL")
  ) {
    void copyRoom(e.code === "KeyL");
    return;
  }
  if (room?.game && room.phase !== "final-results" && e.code === "KeyF") {
    grab();
    return;
  }
  if (social.key(e.code) || room?.game) return;
  if (e.code === "KeyE") interact();
  keys.add(e.code);
  if (e.code === "Space" && !social.seat()) {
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
input("reticle").oninput = () =>
  (dot.style.width = dot.style.height = input("reticle").value + "px");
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

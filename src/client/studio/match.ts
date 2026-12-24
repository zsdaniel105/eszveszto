import { categoryById, type PublicRoom, type Action } from "../../shared/game";
import { presentationAt, type AbilityId } from "../../shared/sabotage";
const names: Record<AbilityId, string> = {
  freeze: "Jég",
  shuffle: "Gombcsere",
  ink: "Tintabomba",
  slime: "Slime",
  "upside-down": "Áramütés",
  roulette: "Kalapács",
};
export function match(
  send: (a: Action) => void,
  press: (index: number) => void,
) {
  const panel = document.createElement("section");
  panel.id = "console";
  document.body.appendChild(panel);
  let phase = "",
    selected: AbilityId | undefined,
    fuses = 7,
    lastIce = 0;
  let aim: ((targetId: string) => void) | undefined,
    choices: AbilityId[] = [];
  let previous = "",
    patches = 0;
  const hand = document.createElement("div");
  hand.id = "punch";
  document.body.appendChild(hand);
  const controls: HTMLButtonElement[] = [];
  window.addEventListener("keydown", (e) => {
    if (
      !document.getElementById("wheel")?.hidden ||
      panel.hidden ||
      e.repeat ||
      e.ctrlKey ||
      e.altKey
    )
      return;
    if (/^[1-4]$/.test(e.key)) controls[Number(e.key) - 1]?.click();
  });
  function update(r: PublicRoom, id: string, now: number) {
    const g = r.game;
    panel.hidden = !g;
    if (!g) {
      phase = "";
      previous = "";
      aim = undefined;
      choices = [];
      controls.length = 0;
      return;
    }
    const me = g.ranking.find((p) => p.id === id);
    const fx = g.sabotage?.effects ?? null;
    const q = g.question;
    const view = presentationAt(fx, now, q?.options.length ?? 4, g.myIce);
    const context = {
      sessionId: g.sessionId,
      phaseId: g.phaseId,
      round: g.round,
    };
    const sec = g.deadline
      ? Math.max(0, Math.ceil((g.deadline - now) / 1000))
      : 0;
    if (phase !== g.phaseId) {
      phase = g.phaseId;
      selected = undefined;
      fuses = fx?.counts["upside-down"] ? 0 : 7;
      patches = 0;
    }
    const elapsed = now - g.startedAt;
    const stacked = attackCount(fx?.counts ?? {}) > 1;
    const obscured = elapsed < (stacked ? 4000 : 6200);
    const powered = fuses === 7 || (stacked && elapsed >= 4000);
    const key = [
      r.phase === "question"
        ? [
            g.myIce?.acceptedTaps,
            g.myAnswer,
            g.myFinale?.wrongAttempts,
            g.myFinale?.finished,
            obscured,
          ].join(":")
        : r.revision,
      phase,
      selected,
      fuses,
      powered,
      view.frameIndex,
      view.locked,
      view.frozen,
    ].join("/");
    const timer = panel.querySelector("time");
    if (timer && timer.textContent !== sec + " mp")
      timer.textContent = sec + " mp";
    if (key === previous) return;
    previous = key;
    aim = undefined;
    choices = [];
    panel.classList.remove("physical", "choosing", "blackout", "aiming");

    controls.length = 0;
    panel.replaceChildren();
    function line(text: string) {
      const el = document.createElement("div");
      el.textContent = text;
      panel.appendChild(el);
      return el;
    }
    const header = line(
      (me?.nickname ?? "") +
        "   ·   " +
        (me?.score ?? 0) +
        " pont   ·   " +
        (me?.rank ?? "–") +
        ". hely   ·   " +
        g.round +
        "/" +
        g.totalQuestions +
        (g.isFinale ? "  DÖNTŐ" : ""),
    );
    const clock = document.createElement("time");
    clock.textContent = sec + " mp";
    if (g.deadline) header.appendChild(clock);
    const buttons = line("");
    buttons.className = "pad";
    function button(label: string, fn: () => void, slot?: number) {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => {
        press(slot ?? -1);
        if (panel.classList.contains("physical")) {
          fn();
          return;
        }
        const rect = b.getBoundingClientRect();
        hand.style.left = rect.left + rect.width / 2 + "px";
        hand.style.top = rect.top + "px";
        hand.animate(
          [
            { transform: "translate(-50%,40vh)" },
            { transform: "translate(-50%,12px)", offset: 0.45 },
            { transform: "translate(-50%,40vh)" },
          ],
          { duration: 310 },
        );
        fn();
      };
      buttons.appendChild(b);
      if (slot !== undefined) controls[slot] = b;
      return b;
    }
    const s = g.sabotage;
    switch (r.phase) {
      case "category-vote":
        g.categoryOptions.forEach((categoryId) =>
          button(
            (g.myVote === categoryId ? "✓ " : "") +
              (categoryById(categoryId)?.name ?? categoryId),
            () => send({ ...context, type: "vote", categoryId }),
          ),
        );
        break;
      case "sabotage-selection":
        if (s?.myChoice) {
          line("Választás rögzítve");
          break;
        }
        if (selected) {
          const abilityId = selected;
          panel.classList.add("aiming");
          aim = (targetId) =>
            send({ ...context, type: "attack", abilityId, targetId });
          line("Célozz a játékosra, majd kattints!");
          s?.targets
            .filter((t) => t.connected)
            .forEach((t) =>
              button(t.nickname, () =>
                send({ ...context, type: "attack", abilityId, targetId: t.id }),
              ),
            );
          button("Vissza", () => (selected = undefined));
        } else {
          choices = s?.offers ?? [];
          panel.classList.add("choosing");
          choices.forEach((a, i) =>
            button(i + 1 + " · " + names[a], () => (selected = a), i),
          );
          button("Kihagyom", () => send({ ...context, type: "skip-attack" }));
        }
        break;
      case "sabotage-reveal":
        line(
          s?.incoming.map((a) => names[a.abilityId]).join(" + ") ||
            "Megúsztad!",
        );
        break;
      case "question": {
        if (!q) break;
        if (g.myAnswer != null || g.myFinale?.finished) {
          line("Válasz rögzítve");
          break;
        }
        if (!powered) {
          panel.classList.add("blackout");
          line("Áramszünet · Kapcsold vissza mindhárom biztosítékot!");
          for (let i = 0; i < 3; i++) {
            const on = !!(fuses & (1 << i));
            const b = button(
              i + 1 + (on ? " · BE" : " · KI"),
              () => (fuses |= 1 << i),
              i,
            );
            b.className = on ? "fuse on" : "fuse";
            b.disabled = on;
          }
          break;
        }
        const tap = () => {
          if (Date.now() - lastIce >= 90) {
            lastIce = Date.now();
            send({ ...context, type: "ice-tap" });
          }
        };
        panel.classList.add("physical");
        view.order.forEach((optionIndex, i) => {
          const gone = g.myFinale?.eliminatedOptions.includes(optionIndex);
          const b = button(
            gone
              ? ""
              : i +
                  1 +
                  " · " +
                  "ABCD"[optionIndex] +
                  "   " +
                  q.options[optionIndex],
            view.frozen
              ? tap
              : () => send({ ...context, type: "answer", optionIndex }),
            i,
          );
          b.disabled = !!gone || (view.locked && !view.frozen);
          if (gone) b.style.visibility = "hidden";
          const old =
            view.frameIndex > 1
              ? fx?.frames[view.frameIndex - 2].order.indexOf(optionIndex)
              : optionIndex;
          if (
            view.frameIndex &&
            view.locked &&
            fx &&
            now - fx.frames[view.frameIndex - 1].at < 200
          )
            b.animate(
              [
                { transform: "translateX(" + ((old ?? i) - i) * 100 + "%)" },
                { transform: "none" },
              ],
              {
                duration: 185,
                delay: -(now - fx.frames[view.frameIndex - 1].at),
              },
            );
        });
        if (view.frozen) {
          const taps = g.myIce?.acceptedTaps ?? 0;
          const ice = line(
            "Jég · " +
              taps +
              " / " +
              g.myIce?.requiredTaps +
              "  –  kattints a töréshez!",
          );
          ice.className = "iceShell";
          ice.onclick = () => {
            press(0);
            tap();
          };
          for (let j = 0; j < taps; j++) {
            const crack = document.createElement("span");
            crack.className = "crack";
            crack.style.transform = "rotate(" + j * 137 + "deg)";
            ice.appendChild(crack);
          }
          break;
        }
        if (!obscured) break;
        const count = (fx?.slimePatches ?? 0) + (fx?.inkPatches ?? 0);
        for (let i = 0; i < count; i++) {
          if (patches & (1 << i)) continue;
          const slime = i < (fx?.slimePatches ?? 0);
          const blob = line(slime ? "Húzd le!" : "Tinta");
          blob.className = "blob " + (slime ? "slime" : "ink");
          blob.style.left = 5 + ((i * 53) % 64) + "%";
          blob.style.top =
            (slime ? 12 + (i % 2) * 9 : i % 2 === 0 ? -156 : 20) + "%";
          blob.style.animationDelay = -elapsed + "ms";
          blob.style.animationDuration = (stacked ? 4000 : 6200) + "ms";
          let distance = 0;
          blob.onpointerdown = (e) => {
            blob.setPointerCapture(e.pointerId);
            if (!slime) distance += 55;
          };
          blob.onpointermove = (e) => {
            if (e.buttons) {
              distance += Math.hypot(e.movementX, e.movementY);
              blob.style.transform =
                "scale(" + Math.max(0.22, 1 - distance / 125) + ")";
            }
            if (distance > 100) {
              patches |= 1 << i;
              blob.remove();
            }
          };
          blob.onpointerup = () => {
            if (distance > 100) {
              patches |= 1 << i;
              blob.remove();
            }
          };
        }
        break;
      }
      case "results":
        line(
          "Helyes válasz · " +
            (q?.options[g.result?.correctIndex ?? 0] ?? "") +
            " " +
            (g.result?.explanation ?? ""),
        );
        break;
      default:
        line(
          g.ranking
            .map((p) => p.rank + ". " + p.nickname + " " + p.score)
            .join("   •   "),
        );
        if (r.phase === "final-results" && r.hostId === id)
          button("Új parti", () =>
            send({
              type: "rematch",
              phaseId: g.phaseId,
              sessionId: g.sessionId,
            }),
          );
    }
  }
  panel.hidden = true;
  return {
    update,
    controls,
    get aim() {
      return aim;
    },
    get choices() {
      return choices;
    },
    physical: () => !panel.hidden && panel.classList.contains("physical"),
  };
}

function attackCount(counts: Record<string, number>) {
  return Object.values(counts).reduce((sum, n) => sum + n, 0);
}

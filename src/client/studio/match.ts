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
    power = true,
    lastIce = 0;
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
      power = !fx?.counts["upside-down"];
      patches = 0;
    }
    const key = [
      r.revision,
      phase,
      selected,
      power,
      view.frameIndex,
      view.locked,
      view.frozen,
    ].join("/");
    const timer = panel.querySelector("time");
    if (timer && timer.textContent !== sec + " mp")
      timer.textContent = sec + " mp";
    if (key === previous) return;
    previous = key;
    panel.classList.remove("physical");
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
          s?.targets.forEach((t) =>
            button(t.nickname, () =>
              send({ ...context, type: "attack", abilityId, targetId: t.id }),
            ),
          );
          button("Vissza", () => (selected = undefined));
        } else {
          s?.offers.forEach((a) => button(names[a], () => (selected = a)));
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
        if (!power) {
          button("⚡ Áramszünet · Újraindítás", () => (power = true));
          break;
        }
        if (view.frozen) {
          button(
            "Jég! Üsd meg · " +
              (g.myIce?.acceptedTaps ?? 0) +
              " / " +
              g.myIce?.requiredTaps,
            () => {
              if (Date.now() - lastIce >= 90) {
                lastIce = Date.now();
                send({ ...context, type: "ice-tap" });
              }
            },
            0,
          ).className = "ice";
          line(q.options.join("   ·   "));
          break;
        }
        const hit = !!fx?.counts.roulette && now - g.startedAt < 1200;
        if (hit) {
          line("Kalapács!");
          panel.animate(
            [{ transform: "rotate(3deg)" }, { transform: "rotate(-3deg)" }],
            { duration: 120, iterations: 8, direction: "alternate" },
          );
        }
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
            () => send({ ...context, type: "answer", optionIndex }),
            i,
          );
          b.disabled = !!gone || view.locked;
          if (gone) b.style.visibility = "hidden";
          const old =
            view.frameIndex > 1
              ? fx?.frames[view.frameIndex - 2].order.indexOf(optionIndex)
              : optionIndex;
          if (view.frameIndex && view.locked)
            b.animate(
              [
                { transform: "translateX(" + ((old ?? i) - i) * 100 + "%)" },
                { transform: "none" },
              ],
              { duration: 185 },
            );
        });
        const count = (fx?.slimePatches ?? 0) + (fx?.inkPatches ?? 0);
        for (let i = 0; i < count; i++) {
          if (patches & (1 << i)) continue;
          const slime = i < (fx?.slimePatches ?? 0);
          const blob = line(slime ? "Húzd le!" : "Tinta");
          blob.className = "blob " + (slime ? "slime" : "ink");
          blob.style.left = 5 + ((i * 53) % 64) + "%";
          blob.style.top = (slime ? 15 : 32) + "%";
          let distance = 0;
          blob.onpointerdown = (e) => {
            blob.setPointerCapture(e.pointerId);
            if (!slime) distance += 55;
          };
          blob.onpointermove = (e) => {
            if (e.buttons) distance += Math.hypot(e.movementX, e.movementY);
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
    physical: () => !panel.hidden && panel.classList.contains("physical"),
  };
}

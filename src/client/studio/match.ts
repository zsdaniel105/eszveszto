import { symbols } from "./dial";
import { ceremony } from "./party";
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
    lastIce = 0;
  let aim: ((targetId: string) => void) | undefined,
    choices: AbilityId[] = [];
  let previous = "";
  const hand = document.createElement("div");
  hand.id = "punch";
  document.body.appendChild(hand);
  const controls: HTMLButtonElement[] = [];
  window.addEventListener("keydown", (e) => {
    if (
      !document.getElementById("wheel")?.hidden ||
      panel.hidden ||
      panel.classList.contains("physical") ||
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
    panel.dataset.phase = r.phase;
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
    }
    const key = [
      r.phase === "question"
        ? [
            g.myIce?.acceptedTaps,
            g.myAnswer,
            g.myFinale?.wrongAttempts,
            g.myFinale?.finished,
          ].join(":")
        : r.revision,
      phase,
      selected,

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
    panel.classList.toggle("ceremony", r.phase === "final-results");
    if (r.phase === "final-results") {
      ceremony(panel, g, id, r.hostId === id, () =>
        send({ type: "rematch", phaseId: g.phaseId, sessionId: g.sessionId }),
      );
      return;
    }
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
    if (r.phase === "question" && q) {
      const category = categoryById(q.categoryId);
      header.textContent = category?.name ?? "Kvíz";
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "-36 -36 72 72");
      const icon = document.createElementNS(svg.namespaceURI, "path");
      icon.setAttribute("d", symbols[category?.id ?? "mixed"] ?? symbols.mixed);
      svg.appendChild(icon);
      header.insertBefore(svg, header.firstChild);
      if (g.isFinale) header.append(" · Döntő");
    }
    const buttons = line("");
    buttons.className = "pad";
    function button(label: string, fn: () => void, slot?: number) {
      const b = document.createElement("button");
      b.textContent = label;
      if (panel.classList.contains("physical")) b.tabIndex = -1;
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
    function option(i: number, title: string, fn: () => void) {
      panel.classList.add("physical");
      return button(i + 1 + " · " + "ABCD"[i] + "   " + title, fn, i);
    }
    switch (r.phase) {
      case "category-vote":
        g.categoryOptions.forEach((categoryId, i) =>
          option(
            i,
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
          aim = (targetId) =>
            send({ ...context, type: "attack", abilityId, targetId });
          option(0, "Vissza", () => (selected = undefined));
        } else {
          choices = s?.offers ?? [];

          choices.forEach((a, i) => option(i, names[a], () => (selected = a)));
          option(3, "Kihagyom", () =>
            send({ ...context, type: "skip-attack" }),
          );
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
        break;
      }
      case "results": {
        const mine = g.result?.players.find((a) => a.playerId === id);
        header.replaceChildren();
        const chip = document.createElement("strong");
        chip.className = mine?.correct ? "scored" : "missed";
        chip.textContent = mine?.correct
          ? "✓  +" + mine.total + " pont"
          : mine?.optionIndex == null
            ? "Időn túl"
            : "×  Rossz válasz";
        if (mine?.correct)
          for (let i = 0; i < 4; i++) {
            const star = document.createElement("span");
            star.textContent = "✦";
            star.setAttribute("aria-hidden", "true");
            chip.appendChild(star);
          }
        header.appendChild(chip);
        header.append(
          (me?.score ?? 0) + " pont · " + (me?.rank ?? "–") + ". hely",
        );
        line(
          "Helyes válasz · " +
            (q?.options[g.result?.correctIndex ?? 0] ?? "") +
            " " +
            (g.result?.explanation ?? ""),
        );
        break;
      }
      default:
        line(
          g.ranking
            .map((p) => p.rank + ". " + p.nickname + " " + p.score)
            .join("   •   "),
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

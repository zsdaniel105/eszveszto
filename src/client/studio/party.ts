import {
  CATEGORIES,
  FINALE_LENGTH,
  PACES,
  type Settings,
  type Ranking,
  type PublicGame,
  type QuestionCount,
} from "../../shared/game";

export function partySettings(panel: HTMLElement, count: HTMLSelectElement) {
  const options = document.createElement("div");
  options.id = "partySettings";
  options.innerHTML = `
 <label>Tempó<select id="pace">${Object.entries(PACES)
   .map(
     ([id, p]) =>
       `<option value="${id}">${p.label} · ${p.question / 1000} mp</option>`,
   )
   .join("")}</select></label>
 <label>Döntő<select id="finaleLength"></select></label>
 <label>Szabotázsok<input type="checkbox" id="sabotageEnabled"></label>
 <details><summary>Témák <span></span></summary>
 <div><button type="button">Mind</button><button type="button">Törlés</button></div>
 ${CATEGORIES.map((c) => `<label>${c.name}<input type="checkbox" name="topics" value="${c.id}"></label>`).join("")}</details>
 <small role="status"></small>`;
  panel.insertBefore(options, panel.querySelector("#save"));
  const pace = document.getElementById("pace") as unknown as HTMLSelectElement;
  const finale = document.getElementById(
    "finaleLength",
  ) as unknown as HTMLSelectElement;
  const attacks = options.querySelector<HTMLInputElement>("#sabotageEnabled")!;
  const topics = Array.from(
    options.querySelectorAll<HTMLInputElement>("[name=topics]"),
  );
  const selected = () => topics.filter((t) => t.checked).map((t) => t.value);
  const note = options.querySelector("small")!;
  function refresh() {
    const n = selected().length;
    options.querySelector("summary span")!.textContent =
      n + " / " + topics.length;
    note.textContent = n ? "" : "Legalább egy témát válassz!";
  }
  options.onchange = refresh;
  options.querySelectorAll("button").forEach(
    (button, i) =>
      (button.onclick = () => {
        topics.forEach((t) => (t.checked = !i));
        refresh();
      }),
  );
  function lengths(value?: number) {
    const n = Number(count.value) as QuestionCount;
    finale.replaceChildren();
    for (let i = 1; i <= Math.min(6, n - 1); i++)
      finale.add(new Option(i + " kérdés", String(i)));
    finale.value = String(value ?? FINALE_LENGTH[n]);
  }
  count.onchange = () => lengths();
  return {
    show(s: Settings) {
      pace.value = s.pace ?? "normal";
      lengths(s.finaleLength);
      attacks.checked = s.sabotageEnabled !== false;
      topics.forEach(
        (t) => (t.checked = s.categories?.includes(t.value) ?? true),
      );
      options.querySelector("details")!.open = false;
      refresh();
    },
    read() {
      const categories = selected();
      if (!categories.length) {
        options.querySelector("details")!.open = true;
        refresh();
        return;
      }
      return {
        categories,
        pace: pace.value as Settings["pace"],
        sabotageEnabled: attacks.checked,
        finaleLength: Number(finale.value),
      };
    },
  };
}

const seconds = (ms: number) =>
  (ms / 1000).toFixed(2).replace(".", ",") + " mp";
type Prize = [string, string, (p: Ranking) => number | undefined];
const prizes: Prize[] = [
  ["A professzor", "helyes válasz", (p) => p.correctAnswers],
  ["Villámagy", "leggyorsabb jó válasz", (p) => p.fastestCorrectMs],
  ["A szemétláda", "sikeres támadás", (p) => p.attacksSent],
  ["Közellenség", "kapott támadás", (p) => p.attacksReceived],
  [
    "Internet Explorer",
    "leglassabb átlag",
    (p) =>
      p.answeredQuestions
        ? p.responseTimeTotalMs / p.answeredQuestions
        : undefined,
  ],
  ["Vak tyúk", "hibás tipp után talált célba", (p) => p.comebackMistakes],
];
export function ceremony(
  panel: HTMLElement,
  g: PublicGame,
  id: string,
  host: boolean,
  again: () => void,
) {
  const board = document.createElement("article");
  const nav = document.createElement("nav");
  const content = document.createElement("section");
  panel.appendChild(board);
  board.appendChild(nav);
  board.appendChild(content);
  const player = g.ranking.find((p) => p.id === id);
  function row(title: string, value: string, caption: string) {
    const cell = document.createElement("div");
    for (const [tag, label] of [
      ["small", title],
      ["strong", value],
      ["span", caption],
    ]) {
      const el = document.createElement(tag);
      el.textContent = label;
      cell.appendChild(el);
    }
    content.appendChild(cell);
  }
  const tabs = ["Különdíjak", "Saját statok", "Rangsor"];
  function show(i: number) {
    nav
      .querySelectorAll("button")
      .forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    content.replaceChildren();
    if (i === 0) {
      prizes.forEach(([title, caption, metric], index) => {
        const entries = g.ranking.filter((p) => metric(p) != null);
        if (!entries.length) return;
        const values = entries.map((p) => metric(p)!);
        const value = index === 1 ? Math.min(...values) : Math.max(...values);
        if (!value && index !== 1 && index !== 4) return;
        const winners = entries
          .filter((p) => metric(p) === value)
          .map((p) => p.nickname);
        row(
          title,
          winners.join(", "),
          (index === 1 || index === 4 ? seconds(value) : value) +
            " · " +
            caption,
        );
      });
      if (!content.childElementCount)
        content.textContent = "Ezúttal senki sem szerzett különdíjat.";
    } else if (i === 1 && player) {
      row("Helyezés", player.rank + ". hely", player.score + " pont");
      row(
        "Találatok",
        player.correctAnswers + " / " + g.totalQuestions,
        player.answeredQuestions + " megválaszolt kérdés",
      );
      row(
        "Átlagidő",
        player.answeredQuestions
          ? seconds(player.responseTimeTotalMs / player.answeredQuestions)
          : "–",
        "Megválaszolt kérdések",
      );
      row(
        "Leggyorsabb",
        player.fastestCorrectMs != null
          ? seconds(player.fastestCorrectMs)
          : "–",
        "Helyes válasz",
      );
      row("Szívatások", String(player.attacksSent ?? 0), "Sikeres támadás");
      row(
        "Célkeresztben",
        String(player.attacksReceived ?? 0),
        "Kapott támadás",
      );
    } else
      for (const p of g.ranking)
        row(p.rank + ". hely", p.nickname, p.score + " pont");
  }
  tabs.forEach((t, i) => {
    const b = document.createElement("button");
    b.textContent = t;
    b.onclick = () => show(i);
    nav.appendChild(b);
  });
  if (host) {
    const back = document.createElement("button");
    back.textContent = "Vissza a lobbyba";
    back.onclick = again;
    nav.appendChild(back);
  } else {
    const msg = document.createElement("small");
    msg.textContent = "A házigazda visz vissza a lobbyba.";
    nav.appendChild(msg);
  }
  show(0);
}

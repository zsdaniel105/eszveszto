// A single hand-lettered master for the menu, marquee and broadcast signs.
export function drawBrand(c: CanvasRenderingContext2D, w: number, h: number) {
  c.save();
  c.translate(w / 2, h / 2);
  const scale = Math.min(w / 1000, h / 210);
  c.scale(scale, scale);
  c.translate(-500, -105);
  c.lineJoin = c.lineCap = "round";
  const ink = "#181831",
    gold = "#ffbe56",
    ivory = "#fff0c4";
  function stroke(shape: string, color: string, width: number) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(new Path2D(shape));
  }
  function fill(shape: string, color: string) {
    c.fillStyle = color;
    c.fill(new Path2D(shape));
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  c.save();
  c.translate(111, 111);
  c.rotate(-0.115);
  stroke("M-36 -87L-4 -49L38 -89", ink, 19);
  stroke("M-36 -87L-4 -49L38 -89", ivory, 9);
  for (const x of [-38, 38]) box(x - 9, -97, 18, 18, 9, gold);
  box(-100, -62, 200, 145, 42, ink);
  box(-93, -59, 186, 131, 36, "#ca6942");
  box(-93, -64, 186, 126, 36, gold);
  box(-80, -52, 139, 101, 28, ink);
  box(-74, -46, 127, 89, 23, "#157976");
  box(-49, -24, 14, 28, 7, ivory);
  stroke("M3 -6 Q14 -26 27 -10 M-32 15 Q-13 32 5 13", ivory, 9);
  for (const y of [-21, 11]) box(65, y, 19, 19, 10, ink);
  c.restore();
  c.translate(246, 64);
  c.transform(1, 0, -0.105, 1, 0, 0);
  const glyphs: Record<string, string> = {
    E: "M60 0H0V99H62 M0 48H49",
    S: "M58 8C33 -9 0 0 0 23C0 52 62 44 62 73C62 101 26 106 0 90",
    Z: "M0 0H64L0 99H65",
    V: "M-2 0L30 99H37L68 0",
    T: "M-4 0H65 M30 0V99",
    O: "M32 0C-13 0 -13 99 32 99C78 99 78 0 32 0Z",
  };
  const word = new Path2D();
  [..."ESZVESZTO"].forEach((letter, i) =>
    word.addPath(
      new Path2D(glyphs[letter]),
      new DOMMatrix().translate(i * 83, Math.sin(i * 1.39) * 3),
    ),
  );
  word.addPath(new Path2D("M25 -30L46 -44 M678 -30L690 -45 M709 -30L721 -45"));
  for (const [width, dy, color] of [
    [39, 11, ink],
    [34, 7, "#a44343"],
    [26, 4, gold],
    [21, 0, ivory],
  ] as const) {
    c.save();
    c.translate(0, dy);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(word);
    c.restore();
  }
  c.restore();
}
export function brandCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 336;
  drawBrand(canvas.getContext("2d")!, 1600, 336);
  return canvas;
}

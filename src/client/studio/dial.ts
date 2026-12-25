// Line drawings use the same stroke weight regardless of platform emoji fonts.
export const symbols: Record<string, string> = {
  geography:
    "M0 -27 A27 27 0 1 0 .1 -27 M0 -27 C-20 -19 -20 19 0 27 C20 19 20 -19 0 -27 M-26 -7 H26 M-26 8 H26",
  history:
    "M-28 -11 L0 -27 28 -11 Z M-20 -5 V17 M0 -5 V17 M20 -5 V17 M-27 24 H27",
  film: "M-27 -7 H27 V24 H-27 Z M-27 -7 L-29 -18 22 -29 25 -18 Z M-13 -21 L-4 -13 M6 -25 L15 -17 M-5 1 L8 8 -5 16 Z",
  music:
    "M-10 15 V-17 L22 -25 V8 M-10 -7 L22 -15 M-10 15 A9 7 0 1 0 -10 16 M22 8 A9 7 0 1 0 22 9",
  science:
    "M-12 -26 H12 M-8 -26 V-6 L-25 19 Q-27 25 -18 25 H18 Q27 25 25 19 L8 -6 V-26 M-14 5 Q-6 0 0 5 T14 5",
  animals:
    "M-4 0 Q0 -4 4 0 L20 15 Q25 27 9 24 Q0 20 -9 24 Q-25 27 -20 15 Z M-22 -9 a4 6 0 1 0 .1 0 M22 -9 a4 6 0 1 0 .1 0 M-8 -25 a4 6 0 1 0 .1 0 M8 -25 a4 6 0 1 0 .1 0",
  food: "M-23 -25 V-9 Q-23 2 -13 2 T-3 -9 V-25 M-13 -25 V25 M20 25 V-25 Q7 -18 8 6 H20",
  sport:
    "M-23 -22 H23 Q22 9 0 12 Q-22 9 -23 -22 M-23 -15 H-31 Q-30 3 -15 3 M23 -15 H31 Q30 3 15 3 M0 12 V24 M-13 25 H13",
  games:
    "M-17 -17 H17 Q27 -17 30 13 Q31 28 13 12 H-13 Q-31 28 -30 13 Q-27 -17 -17 -17 Z M-19 -3 H-7 M-13 -9 V3 M10 1 H11 M17 -6 H18",
  hungary: "M-22 27 V-25 H24 V12 H-22 M-22 -13 H24 M-22 0 H24",
  culture: "M0 -28 L8 -8 29 -6 13 8 18 27 0 16 -18 27 -13 8 -29 -6 -8 -8 Z",
  mixed:
    "M-9 13 C-9 4 -21 4 -21 -8 A21 20 0 1 1 21 -8 C21 4 9 4 9 13 Z M-7 22 H7",
};
const paths = new Map<string, Path2D>();
export function badge(c: CanvasRenderingContext2D, category: string) {
  if (!paths.has(category))
    paths.set(category, new Path2D(symbols[category] ?? symbols.mixed));
  c.save();
  c.translate(576, 90);
  c.strokeStyle = "#ffd089";
  c.lineJoin = c.lineCap = "round";
  c.lineWidth = 5;
  c.stroke(paths.get(category)!);
  c.restore();
}
export function expression(c: CanvasRenderingContext2D, happy: boolean) {
  c.save();
  c.translate(576, 518);
  c.strokeStyle = happy ? "#98f3d8" : "#ffb27b";
  c.lineWidth = 32;
  c.lineCap = "round";
  c.beginPath();
  for (const x of [-138, 138]) {
    c.moveTo(x - 53, -36);
    c.quadraticCurveTo(x, happy ? -121 : -66, x + 53, happy ? -36 : -82);
  }
  c.moveTo(-81, 68);
  c.quadraticCurveTo(0, happy ? 172 : -12, 81, 68);
  c.stroke();
  c.restore();
}

import { el } from "./text.js";

const COLORS = ["#ff4d4d", "#ffffff", "#ffd84d"];
export function drawOver(src) {
  const canvas = el("canvas", { class: "sheet", "aria-label": "Drawing surface. Drag to draw." });
  const g = canvas.getContext("2d");
  const img = new Image();
  const lines = [];
  let color = COLORS[0];
  let now = null;
  const paint = () => {
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    g.lineCap = g.lineJoin = "round";
    for (const l of lines) {
      for (const [style, extra] of [["rgba(0,0,0,.55)", 1.7], [l.color, 1]]) {
        g.strokeStyle = style;
        g.lineWidth = (canvas.width / 180) * extra;
        g.beginPath();
        l.points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        if (l.points.length === 1) g.lineTo(l.points[0][0] + 0.1, l.points[0][1]);
        g.stroke();
      }
    }
  };
  const spot = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height];
  };
  canvas.onpointerdown = (e) => {
    if (e.button) return;
    canvas.setPointerCapture(e.pointerId);
    now = { color, points: [spot(e)] };
    lines.push(now);
    paint();
  };
  canvas.onpointermove = (e) => {
    if (!now) return;
    now.points.push(spot(e));
    paint();
  };
  canvas.onpointerup = canvas.onpointercancel = () => (now = null);
  const inks = el("div", { class: "inks", role: "group", "aria-label": "Pen color" });
  const inkNames = ["Red", "White", "Yellow"];
  const drawInks = () => inks.replaceChildren(...COLORS.map((c, i) => {
    const b = el("button", { type: "button", "aria-pressed": String(c === color), "aria-label": inkNames[i], title: inkNames[i], onclick: () => ((color = c), drawInks()) });
    b.style.setProperty("--c", c);
    return b;
  }), el("button", { type: "button", text: "Undo", onclick: () => (lines.pop(), paint()) }), el("button", { type: "button", text: "Clear", onclick: () => ((lines.length = 0), paint()) }));
  drawInks();
  const ready = (async () => {
    img.src = src;
    await img.decode();
    const scale = Math.min(1, 1600 / img.naturalWidth);
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    paint();
  })();
  return { node: el("div", { class: "drawing" }, canvas, inks), ready, used: () => lines.length > 0, png: () => Uint8Array.from(atob(canvas.toDataURL("image/png").split(",")[1]), (c) => c.charCodeAt(0)) };
}

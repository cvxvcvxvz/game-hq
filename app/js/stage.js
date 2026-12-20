import { app, is3d } from "./state.js";
import { $ } from "./parts.js";
import { look, moving, onLook } from "./look.js";

const root = document.documentElement;
const EASE = "cubic-bezier(.22,.8,.24,1)";
const small = () => root.classList.contains("small");
export function tones(img) {
  const c = document.createElement("canvas");
  c.width = 48;
  c.height = 16;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0, 48, 16);
  const d = g.getImageData(0, 0, 48, 16).data;
  const heap = new Map();
  for (let i = 0; i < d.length; i += 4) {
    const [r, b, k] = [d[i], d[i + 1], d[i + 2]];
    const hi = Math.max(r, b, k);
    const lo = Math.min(r, b, k);
    const span = hi - lo;
    if (span < 34 || hi < 40) continue;
    const hue = hi === r ? ((b - k) / span + 6) % 6 : hi === b ? (k - r) / span + 2 : (r - b) / span + 4;
    const id = Math.round(hue * 2.5) % 15;
    const was = heap.get(id) || { n: 0, h: 0, s: 0 };
    was.n += span / hi;
    was.h = hue * 60;
    was.s = Math.max(was.s, span / hi);
    heap.set(id, was);
  }
  const best = [...heap.values()].sort((a, b) => b.n - a.n).slice(0, 3);
  while (best.length && best.length < 3) best.push({ ...best[best.length - 1], h: (best[best.length - 1].h + 34) % 360 });
  return best.map((x) => `hsl(${Math.round(x.h)} ${Math.round(58 + x.s * 34)}% 58%)`);
}
export function paintStage(img) {
  const set = () => {
    const list = img ? tones(img) : [];
    for (let i = 0; i < 3; i++) root.style.setProperty(`--p${i + 1}`, list[i] || ["var(--n)", "var(--m)", "var(--n)"][i]);
  };
  if (!img || (img.complete && img.naturalWidth)) return set();
  img.addEventListener("load", set, { once: true });
}
export function setStage(x) {
  rouse();
  $("stage").dataset.deep = x && x.f && is3d(x.f) ? "yes" : "no";
  if (!x || !x.f || is3d(x.f)) paintStage(null);
  else paintStage($("show") && $("show").querySelector("img"));
}
export function swapShow(old, next) {
  const flew = app.flew;
  app.flew = false;
  if (!moving() || small()) return;
  const box = $("screen");
  const opt = { duration: 620, easing: EASE, delay: old && !flew ? 180 : 0 };
  if (old && !flew && !old.classList.contains("deep")) {
    const was = old.cloneNode(true);
    was.id = "was";
    was.className = "was";
    was.inert = true;
    box.prepend(was);
    was.animate([{ clipPath: "inset(0 0 0 0)", filter: "none", opacity: 1 }, { clipPath: "inset(0 0 100% 0)", filter: "brightness(2.4)", opacity: 0.2 }], { duration: 300, easing: EASE }).onfinish = () => was.remove();
  }
  if (next.classList.contains("deep")) return next.animate([{ opacity: 0 }, { opacity: 1 }], 400);
  next.animate([{ clipPath: "inset(100% 0 0 0)", filter: "brightness(2.6) saturate(.2)" }, { clipPath: "inset(0 0 0 0)", filter: "brightness(1.5) saturate(.8)", offset: 0.8 }, { clipPath: "inset(0 0 0 0)", filter: "none" }], { ...opt, fill: "backwards" });
  $("scan").animate([{ top: "342px", opacity: 1 }, { top: "42px", opacity: 1, offset: 0.8 }, { top: "42px", opacity: 0 }], opt);
}
const loops = () => [...$("stage").getAnimations({ subtree: true }), ...($("show") ? $("show").getAnimations() : [])].filter((a) => a.animationName && a.effect.getTiming().iterations === Infinity);
export const resting = () => !document.hasFocus() || root.classList.contains("idle");
const awake = () => moving() && !small() && !app.full && !app.panel && !document.hidden && !resting() && !root.classList.contains("mini");
let clock = 0;
let speed = 0;
let timer = 0;
let last = 0;
function beat() {
  timer = 0;
  const now = performance.now();
  const step = Math.min(120, now - last);
  last = now;
  const want = awake() ? 1 : 0;
  speed += Math.max(-step / 900, Math.min(step / 900, want - speed));
  clock += step * speed;
  for (const a of loops()) a.currentTime = clock;
  if (speed || want) timer = setTimeout(beat, look.motion === "Full" ? 30 : 48);
}
export function rouse() {
  if (timer || !awake()) return;
  last = performance.now();
  beat();
}
onLook(rouse);
addEventListener("focus", rouse);
document.addEventListener("visibilitychange", rouse);
addEventListener("pointermove", (e) => {
  const show = $("show");
  if (!show || !moving() || small() || app.full) return;
  const b = $("screen").getBoundingClientRect();
  const k = (v) => Math.max(-1, Math.min(1, v));
  show.style.setProperty("--tx", k((e.clientX - b.left - b.width / 2) / (b.width * 0.8)).toFixed(3));
  show.style.setProperty("--ty", k((e.clientY - b.top - b.height / 2) / (b.height * 0.9)).toFixed(3));
}, { passive: true });

import { hq } from "./engine.js";

const full = new Map();
const small = new Map();
const line = [];
let loading = 0;
const typeOf = (path) => path.split(".").pop().toLowerCase().replace("jpg", "jpeg");
const read = (path) => hq.desktop.fs.readFile(path, "base64").then((b) => `data:image/${typeOf(path)};base64,${b}`);
export function picture(path, stamp = "") {
  const key = path + stamp;
  if (!full.has(key)) {
    while (full.size >= 8) full.delete(full.keys().next().value);
    const one = read(path);
    full.set(key, one);
    one.catch(() => full.delete(key));
  }
  return full.get(key);
}
const mark = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};
export async function shrink(src, width, height, type = "image/webp", quality = 0.84) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const scale = Math.min(1, width / img.naturalWidth, height / img.naturalHeight);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * scale));
  c.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL(type, quality);
}
async function make(g, f) {
  const path = `${g.P.work}/${f.name}`;
  const fs = hq.desktop.fs;
  const dir = `${g.P.data}/small`;
  const file = f.at ? `${dir}/${mark(f.name + "|" + f.at + "|" + f.size)}.webp` : "";
  if (file) {
    const had = await fs.readFile(file, "base64").catch(() => "");
    if (had) return `data:image/webp;base64,${had}`;
  }
  const url = await shrink(await read(path), 460, 360);
  if (file && url.startsWith("data:image/webp")) {
    const bytes = Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));
    fs.mkdir(dir, { recursive: true }).then(() => fs.writeFile(file, bytes)).catch(() => {});
  }
  return url;
}
async function next() {
  if (loading >= 3 || !line.length) return;
  const job = line.shift();
  if (!job.img.isConnected) return next();
  loading += 1;
  try {
    const key = `${job.g.P.work}/${job.f.name}|${job.f.at || ""}`;
    if (!small.has(key)) {
      if (small.size > 400) small.delete(small.keys().next().value);
      small.set(key, make(job.g, job.f));
      small.get(key).catch(() => small.delete(key));
    }
    job.img.src = await small.get(key);
  } catch {
    job.img.alt = job.f.name + " can't be shown";
    job.img.classList.add("broken");
  }
  loading -= 1;
  next();
}
const wanted = new WeakMap();
const watch = new IntersectionObserver((list) => {
  for (const e of list) {
    if (!e.isIntersecting) continue;
    watch.unobserve(e.target);
    line.push({ img: e.target, ...wanted.get(e.target) });
    next();
    next();
    next();
  }
}, { rootMargin: "200px" });
export function preview(img, g, f) {
  wanted.set(img, { g, f });
  watch.observe(img);
  return img;
}

import { hq, hide, hooks } from "./engine.js";
import { el } from "./text.js";
import { ico } from "./icons.js";
import { preview, picture } from "./pictures.js";
import { is3d } from "./state.js";
import { pictureBox } from "./boxes.js";

export const $ = (id) => document.getElementById(id);
const KINDS = { main: "go btn", quiet: "line btn" };
export const button = (text, onclick, kind, icon) => el("button", { type: "button", class: KINDS[kind] || "alt btn", onclick }, icon ? ico(icon, 22) : "", text);
export const square = (icon, label, onclick, size = 22) => el("button", { type: "button", class: "alt sq", "aria-label": label, title: label, onclick }, ico(icon, size));
export const act = (icon, label, onclick, kind, text) => el("button", { type: "button", class: `${kind === "main" ? "go" : "alt"} act${text ? " wide" : ""}`, "aria-label": text ? null : label, title: label, onclick }, ico(icon, kind === "main" ? 27 : 25), text || "");
export const meter = (part, label, color) => {
  const bar = el("div", { class: "meter", role: "img", "aria-label": label }, el("span"));
  bar.firstChild.style.width = Math.max(0, Math.min(100, part * 100)) + "%";
  if (color) bar.style.setProperty("--c", color);
  return bar;
};
const SVG = {
  zombie: '<svg aria-hidden="true" viewBox="0 0 280 142" preserveAspectRatio="xMidYMid slice"><rect width="280" height="142" fill="#12251d"/><circle cx="206" cy="48" r="32" fill="#cfe9b0"/><path d="M0 108Q60 82 130 100T280 90V142H0z" fill="#0c1813"/><path d="M92 112V66q0-6 5-6t5 6v16-26q0-6 5-6t5 6v24-28q0-6 5-6t5 6v28-22q0-5 5-5t5 5v36q0 16-8 22H98z" fill="#7cc46a"/></svg>',
  valley: '<svg aria-hidden="true" viewBox="0 0 280 142" preserveAspectRatio="xMidYMid slice"><rect width="280" height="142" fill="#f0a8b8"/><circle cx="84" cy="52" r="26" fill="#ffe9d2"/><path d="M0 92L52 50l40 34 48-50 62 58 30-24 48 40V142H0z" fill="#8d6fae"/><path d="M0 116q70-30 140-6t140-10v42H0z" fill="#3f3a6b"/><path d="M176 110V74m36 36V74m-46 0q28 7 56 0m-52 14h48" stroke="#e2475c" stroke-width="7" fill="none"/></svg>'
};
export function cover(g, kind = "face") {
  const box = el("span", { class: kind + (g.icon && !g.pixel ? " real" : ""), "aria-hidden": "true" });
  if (g.icon && !g.pixel) box.style.backgroundImage = `url(${g.icon})`;
  else if (SVG[g.art]) box.innerHTML = SVG[g.art];
  else box.textContent = g.name[0].toUpperCase();
  return box;
}
export const thumbPic = (g, f) => (is3d(f) ? el("span", { class: "pic solid", text: "3D" }) : el("span", { class: "pic" }, preview(el("img", { alt: "" }), g, f)));
export function thumb(g, f, action) {
  const onclick = action || (() => pictureBox(g, f));
  if (is3d(f)) return el("button", { type: "button", class: "thumb solid", title: f.name, onclick }, el("span", {}, el("b", { text: "3D" }), el("span", { text: f.name.split("/").pop() })));
  return el("button", { type: "button", class: "thumb", title: f.name, onclick }, preview(el("img", { alt: f.name }), g, f));
}
export function dialog(id, title, mid, foot = []) {
  const d = $(id);
  d.replaceChildren(el("header", {}, el("h2", { text: title }), square("x", "Close", () => d.close())), mid, ...(foot.length ? [el("footer", {}, ...foot)] : []));
  if (!d.open) d.showModal();
  return d;
}
export const tick = (label, small, on, set) => {
  const box = el("input", { type: "checkbox", onchange: () => set(box.checked) });
  box.checked = on;
  return el("label", { class: "tick" }, box, el("span", {}, label, small ? el("small", { text: small }) : ""));
};
export const seg = (label, list, now, pick) => {
  const box = el("div", { class: "seg", role: "group", "aria-label": label });
  const draw = () => box.replaceChildren(...list.map(([id, text]) => el("button", { type: "button", class: "alt btn", "aria-pressed": String(now === id), text, onclick: () => ((now = id), draw(), pick(id)) })));
  draw();
  return box;
};

export const viewer = { stage: null, at: "", turn: 0 };
export function closeStage() {
  viewer.turn += 1;
  if (viewer.stage) viewer.stage.end();
  viewer.stage = null;
  viewer.at = "";
}
export async function put3d(g, f, into, options = {}) {
  closeStage();
  const mine = viewer.turn;
  into.replaceChildren(el("p", { class: "soft", text: "Loading the model" }));
  try {
    const [{ view3d }, b64] = await Promise.all([import("./viewer.js"), hq.desktop.fs.readFile(`${g.P.work}/${f.name}`, "base64")]);
    const next = await view3d(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), { label: f.name.split("/").pop(), ...options });
    if (mine !== viewer.turn || !into.isConnected) {
      next.end();
      return null;
    }
    viewer.stage = next;
    into.replaceChildren(next.node);
    next.start();
    return next;
  } catch (err) {
    if (mine === viewer.turn) into.replaceChildren(el("p", { class: "soft", text: "This model can't be shown: " + hide(err.message) }));
    return null;
  }
}
export function wholePic(g, f, alt) {
  const img = el("img", { alt });
  picture(`${g.P.work}/${f.name}`, String(f.at || "")).then((src) => (img.src = src), () => (img.alt = alt + " can't be shown"));
  return img;
}
export { el, ico, hooks };

import { hq, saveSettings } from "./engine.js";

export const NEON = { violet: ["#a57bff", "#5b8cff"], pink: ["#ff5cb8", "#9a70ff"], blue: ["#4aa5ff", "#35e0e6"], mint: ["#36e3a9", "#4aa5ff"], red: ["#ff5a6c", "#ff9248"], white: ["#f4f5ff", "#c9d6f6"], xmas: ["#ff4b5e", "#35d98f"] };
export const NORMAL = { neon: "violet", hue: 262, sat: 100, glow: 60, light: 100, scene: "Snow", motion: "Calm", text: "Medium", bubbles: true, season: "In December", rainKind: "Light rain", rain: 40, muffle: 35, fire: 35, menu: true, menuVol: 50, chime: "Soft", music: true, musicVol: 40, musicFile: "" };
const SIZES = { Small: "18px", Medium: "20px", Large: "24px" };
export const look = { ...NORMAL };
const still = matchMedia("(prefers-reduced-motion: reduce)");
const changed = new Set();
export function onLook(f) {
  changed.add(f);
  return () => changed.delete(f);
}
export const pcStill = () => still.matches;
export const moving = () => look.motion !== "Off" && !still.matches;
export const jolly = () => look.season === "Always" || (look.season === "In December" && new Date().getMonth() === 11);
export function color() {
  if (NEON[look.neon]) return NEON[look.neon];
  const hex = (h) => {
    const w = look.sat / 100;
    const l = 0.71 + 0.29 * (1 - w);
    const a = w * Math.min(l, 1 - l);
    const part = (n) => {
      const k = (n + h / 30) % 12;
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0");
    };
    return "#" + part(0) + part(8) + part(4);
  };
  return [hex(look.hue), hex((look.hue + 330) % 360)];
}
export function wear() {
  const root = document.documentElement;
  const [n, m] = color();
  const own = !NEON[look.neon];
  for (const [k, v] of Object.entries({ "--n": n, "--m": m, "--g": look.glow + "%", "--t": SIZES[look.text] || SIZES.Medium, "--light": look.light / 100, "--fade": own ? look.sat / 100 : 1, "--turn": own ? `${look.hue - 262}deg` : "0deg"})) root.style.setProperty(k, v);
  root.dataset.motion = moving() ? look.motion : "Off";
  root.dataset.own = own ? "yes" : "no";
  root.dataset.wall = own ? "violet" : look.neon;
  root.dataset.season = jolly() ? "christmas" : "none";
  for (const f of changed) f();
}
export function setLook(values) {
  Object.assign(look, values);
  hq.settings.look = { ...look };
  saveSettings();
  wear();
}
export function readLook() {
  const s = hq.settings;
  const had = s.look || {};
  if (!s.look) {
    if (s.theme) had.season = s.theme === "christmas" ? "Always" : "Off";
    if (s.size > 17) had.text = "Large";
    if (s.size < 16) had.text = "Small";
  }
  Object.assign(look, NORMAL, had);
  wear();
}
still.addEventListener("change", wear);

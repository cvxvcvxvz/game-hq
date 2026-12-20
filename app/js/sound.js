import { hq, saveSettings } from "./engine.js";
import { look, onLook } from "./look.js";

const FILES = { light: "sound/rain-light.mp4", window: "sound/rain-window.mp4", fire: "sound/fire.mp4", music: "sound/music.mp3" };
const tracks = {};
export const here = { light: true, window: true, fire: true, music: true };
let ctx = null;
let resting = 0;
const ownMusic = () => `${hq.root}/data/music/${look.musicFile}`;
function open() {
  try {
    ctx ||= new AudioContext();
  } catch {
    ctx = null;
  }
  return ctx;
}
const within = (job, ms) => Promise.race([job, new Promise((r) => setTimeout(r, ms))]);
async function running() {
  if (!open()) return false;
  if (ctx.state !== "running") await within(ctx.resume().catch(() => {}), 400);
  return ctx.state === "running";
}
async function bytesOf(kind) {
  if (kind === "music" && look.musicFile) {
    const raw = atob(await hq.desktop.fs.readFile(ownMusic(), "base64"));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes.buffer;
  }
  return (await fetch(FILES[kind])).arrayBuffer();
}
const want = () => {
  const rain = look.scene === "Rain" ? (look.rain / 100) ** 1.5 * 1.7 : 0;
  const music = look.music ? (look.musicVol / 100) ** 1.5 * 1.2 : 0;
  const light = look.rainKind === "Light rain";
  return { light: light ? rain : 0, window: light ? 0 : rain * 0.75, music, fire: music > 0 && !(tracks.music && tracks.music.bad) ? 0 : (look.fire / 100) ** 1.5 * 2.4 };
};
function make(kind, cut) {
  const g = ctx.createGain();
  const f = ctx.createBiquadFilter();
  g.gain.value = 0;
  f.type = "lowpass";
  f.Q.value = 0.4;
  f.frequency.value = /light|window/.test(kind) ? cut : 20000;
  f.connect(g);
  g.connect(ctx.destination);
  const t = (tracks[kind] = { g, f, file: kind === "music" ? look.musicFile : "", to: 0 });
  bytesOf(kind).then((b) => ctx.decodeAudioData(b)).then((b) => {
    if (tracks[kind] !== t) return;
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.loop = true;
    if (kind !== "music") {
      s.loopStart = 0.2;
      s.loopEnd = 0.2 + Math.round(b.duration - 0.5);
    }
    s.connect(f);
    s.start(0, kind === "music" ? 0 : 0.2);
    Object.assign(t, { source: s, ready: true });
    mix();
  }).catch(() => {
    t.bad = true;
    mix();
  });
}
function drop(kind) {
  const t = tracks[kind];
  if (!t) return;
  delete tracks[kind];
  if (!t.ready) return;
  t.g.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  t.source.stop(ctx.currentTime + 1);
}
function mix() {
  if (!ctx || ctx.state !== "running") return;
  const list = want();
  const cut = 18000 * 0.028 ** (look.muffle / 100);
  if (tracks.music && tracks.music.file !== look.musicFile) drop("music");
  for (const [kind, loud] of Object.entries(list)) {
    const t = tracks[kind];
    if (!t) {
      if (loud) make(kind, cut);
      continue;
    }
    if (t.ready && t.to !== loud) {
      const now = ctx.currentTime;
      t.g.gain.cancelScheduledValues(now);
      t.g.gain.setValueAtTime(t.g.gain.value, now);
      if (kind === "music" && !t.begun && loud) t.g.gain.linearRampToValueAtTime(loud, now + 2);
      else t.g.gain.setTargetAtTime(loud, now, 0.4);
      t.begun = true;
      t.to = loud;
    }
    if (/light|window/.test(kind)) t.f.frequency.setTargetAtTime(cut, ctx.currentTime, 0.2);
    clearTimeout(t.over);
    if (!loud) t.over = setTimeout(() => tracks[kind] === t && !t.to && drop(kind), 8000);
  }
  clearTimeout(resting);
  if (!Object.values(list).some(Boolean)) resting = setTimeout(() => ctx.suspend().catch(() => {}), 10000);
}
export const findSounds = () => Promise.all(Object.entries(FILES).map(async ([kind, url]) => {
  const got = await fetch(url).catch(() => null);
  if (got && got.body) got.body.cancel().catch(() => {});
  here[kind] = !got || got.status !== 404;
}));
export async function startSound() {
  const own = await running();
  hq.settings.sound = { at: Date.now(), start: own ? "by itself" : "needs a click" };
  saveSettings();
  if (own) return mix();
  const first = async () => {
    if (!(await running())) return;
    for (const n of ["pointerdown", "keydown"]) removeEventListener(n, first, true);
    hq.settings.sound = { at: Date.now(), start: "after the first click" };
    saveSettings();
    mix();
  };
  for (const n of ["pointerdown", "keydown"]) addEventListener(n, first, true);
}
onLook(() => ctx && running().then((ok) => ok && mix()));
const voices = (list, type, loud) => {
  const at = ctx.currentTime + 0.02;
  for (const [tone, from, to = tone, long = 0.34] of list) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(tone, at + from);
    if (to !== tone) o.frequency.exponentialRampToValueAtTime(to, at + from + 0.1);
    g.gain.setValueAtTime(0.0001, at + from);
    g.gain.exponentialRampToValueAtTime(loud, at + from + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + from + long - 0.02);
    o.connect(g).connect(ctx.destination);
    o.start(at + from);
    o.stop(at + from + long);
  }
};
export async function chime() {
  if (look.chime === "Off") return "off";
  if (!(await running())) return false;
  if (look.chime === "Bright") voices([[660, 0], [990, 0.13]], "triangle", 0.22);
  else voices([[523, 0, 523, 0.5], [784, 0.16, 784, 0.6]], "sine", 0.14);
  mix();
  return true;
}
export function beep(a, b) {
  if (!look.menu || !look.menuVol || !ctx || ctx.state !== "running") return;
  voices([[a, 0, b, 0.22]], "sine", 0.001 + (look.menuVol / 100) * 0.08);
}
export async function keepMusic(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!open()) throw new Error("Sound doesn't work here.");
  await ctx.decodeAudioData(bytes.slice().buffer).catch(() => {
    throw new Error("The app can't play that file. Try an mp3 or wav.");
  });
  const name = file.name.replace(/[\\/:*?"<>|]/g, "").slice(-80) || "music.mp3";
  await hq.desktop.fs.mkdir(`${hq.root}/data/music`, { recursive: true });
  await hq.desktop.fs.writeFile(`${hq.root}/data/music/${name}`, bytes);
  return name;
}
export const soundNow = () => ({ state: ctx ? ctx.state : "none", tracks: Object.fromEntries(Object.entries(tracks).map(([k, t]) => [k, { ready: Boolean(t.ready), to: t.to, gain: t.g.gain.value, long: t.source ? t.source.buffer.duration : 0, whole: t.source ? !t.source.loopEnd : null }])) });

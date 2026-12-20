import { look, moving, jolly, onLook } from "./look.js";

const LAMPS = [[355, 164, "#ffd35c", 2], [361, 166, "#4fb4ff", 2], [367, 165, "#59e08f", 2], [373, 168, "#ff8ad8", 2], [353, 177, "#ff8ad8", 2], [359, 179, "#ff4d5e", 2], [365, 178, "#ffd35c", 2], [371, 181, "#4fb4ff", 2], [377, 179, "#59e08f", 2], [347, 191, "#4fb4ff", 2], [353, 193, "#59e08f", 2], [359, 192, "#ff8ad8", 2], [365, 195, "#ff4d5e", 2], [371, 193, "#ffd35c", 2], [377, 196, "#4fb4ff", 2], [346, 198, "#ffd35c", 2], [352, 196, "#4fb4ff", 2], [358, 199, "#59e08f", 2], [364, 198, "#ff8ad8", 2], [370, 200, "#ff4d5e", 2], [376, 199, "#ffd35c", 2], [382, 201, "#4fb4ff", 2], [363, 139, "#ffe9a8", 3], [103, 25, "#ff4d5e", 2], [111, 27, "#ffd35c", 2], [119, 28, "#4fb4ff", 2], [127, 27, "#59e08f", 2], [135, 25, "#ff8ad8", 2], [143, 25, "#ff4d5e", 2], [151, 27, "#ffd35c", 2], [159, 28, "#4fb4ff", 2], [167, 27, "#59e08f", 2], [175, 25, "#ff8ad8", 2], [183, 24, "#ff4d5e", 2], [191, 27, "#ffd35c", 2], [199, 28, "#4fb4ff", 2], [207, 27, "#59e08f", 2], [215, 25, "#ff8ad8", 2], [223, 24, "#ff4d5e", 2], [231, 26, "#ffd35c", 2], [239, 28, "#4fb4ff", 2], [247, 27, "#59e08f", 2], [255, 26, "#ff8ad8", 2], [263, 24, "#ff4d5e", 2], [271, 26, "#ffd35c", 2], [279, 28, "#4fb4ff", 2], [287, 27, "#59e08f", 2], [295, 26, "#ff8ad8", 2], [311, 26, "#ffd35c", 2], [319, 27, "#4fb4ff", 2], [327, 28, "#59e08f", 2], [335, 26, "#ff8ad8", 2], [343, 24, "#ff4d5e", 2], [351, 26, "#ffd35c", 2], [359, 27, "#4fb4ff", 2], [367, 28, "#59e08f", 2], [375, 26, "#ff8ad8", 2], [383, 24, "#ff4d5e", 2], [9, 30, "#ff4d5e", 2], [16, 32, "#ffd35c", 2], [23, 35, "#4fb4ff", 2], [30, 32, "#59e08f", 2], [37, 30, "#ff8ad8", 2], [44, 32, "#ff4d5e", 2], [51, 35, "#ffd35c", 2], [58, 32, "#4fb4ff", 2], [65, 30, "#59e08f", 2], [72, 32, "#ff8ad8", 2], [79, 35, "#ff4d5e", 2], [86, 32, "#ffd35c", 2], [93, 30, "#4fb4ff", 2]];
const BOX = [[172, 140, 40, 70], [268, 140, 40, 70], [16, 140, 28, 50], [54, 140, 28, 50], [398, 140, 28, 50], [436, 140, 30, 50]];
const ZONES = [[4, 26, 96, 16], [98, 20, 292, 14], [342, 135, 46, 72]];
const WIDE = 480;
const TALL = 270;
const picture = (name) => {
  const img = new Image();
  img.src = `art/${name}.png`;
  return img;
};
const loaded = (img) => img.complete && img.naturalWidth > 0;
const rand = (n) => Math.random() * n;

const slab = ([x, y, w, h]) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.className = "px";
  Object.assign(c.style, { left: x * 4 + "px", top: y * 4 + "px", width: w * 4 + "px", height: h * 4 + "px" });
  return c;
};
export function room({ sky, crew, busy, shown, calm }) {
  const art = Object.fromEntries(["outside", "outside-snow", "crew", "crew-xmas", "xmas"].map((n) => [n, picture(n)]));
  const drops = Array.from({ length: 54 }, () => ({ x: rand(190), y: rand(204), l: 4 + rand(6), v: 1.1 + rand(1.3) }));
  const beads = Array.from({ length: 26 }, () => ({ x: rand(168), y: rand(204), r: Math.random() < 0.3 ? 2 : 1, hold: rand(260), v: 0 }));
  const flakes = Array.from({ length: 70 }, () => ({ x: rand(168), y: rand(204), v: 0.12 + rand(0.26), p: rand(6) }));
  const minds = BOX.map((_, i) => ({ t: i * 5, next: 30 + i * 13, act: 0, kind: 0 }));
  const decor = slab([0, 0, WIDE, TALL]);
  const strings = ZONES.map(slab);
  const seats = BOX.map(slab);
  crew.replaceChildren(decor, ...strings, ...seats);
  const drawn = [];
  const todo = new Map();
  let dressed = null;
  function paint() {
    for (const [key, job] of [...todo].slice(0, moving() && todo.size < 12 ? 1 : todo.size)) {
      todo.delete(key);
      job();
    }
  }
  let clock = 0;
  let beat = 0;
  let cheer = 0;
  let timer = 0;

  const steps = () => (look.motion === "Full" || look.scene === "Rain" ? 1 : 2) * (calm() ? 2 : 1);
  function outside() {
    const img = art[look.scene === "Snow" ? "outside-snow" : "outside"];
    if (!loaded(img)) return;
    const x = sky.getContext("2d");
    const t = clock * 0.38;
    x.globalAlpha = 1;
    x.drawImage(img, 0, 0);
    for (const [a, b, y, w, h] of [[0.1, 0.11, 96, 120, 12], [0.08, 0.07, 124, 150, 16]]) {
      const m = ((t * b + y) % 330) - 160;
      const g = x.createLinearGradient(m, 0, m + w, 0);
      g.addColorStop(0, "rgba(130,152,186,0)");
      g.addColorStop(0.5, `rgba(130,152,186,${a})`);
      g.addColorStop(1, "rgba(130,152,186,0)");
      x.fillStyle = g;
      x.fillRect(0, y, 168, h);
    }
    [[69, 98], [157, 117], [82, 123], [100, 121], [49, 118]].forEach(([a, b], i) => {
      x.fillStyle = "#ff8a80";
      x.globalAlpha = 0.25 + 0.5 * Math.max(0, Math.sin(t * 0.07 + i * 1.7));
      x.fillRect(a, b, 1, 1);
    });
    x.fillStyle = "#cfdaf6";
    for (let i = 0; i < 9; i++) {
      x.globalAlpha = 0.1 + 0.16 * Math.max(0, Math.sin(t * 0.05 + i * 2.1));
      x.fillRect(100 + ((i * 23) % 40), 163 + i * 3, 3 + (i % 3), 1);
    }
    if (look.scene === "Rain") rain(x);
    if (look.scene === "Snow") snow(x, t);
    x.globalAlpha = 1;
  }
  function rain(x) {
    x.strokeStyle = "#c3d2ee";
    x.globalAlpha = 0.17;
    x.lineWidth = 1;
    x.beginPath();
    for (const d of drops) {
      d.y += d.v * 2;
      d.x -= d.v * 0.21;
      if (d.y > 204) Object.assign(d, { y: -10, x: rand(190) });
      x.moveTo(d.x, d.y);
      x.lineTo(d.x - d.l * 0.11, d.y + d.l);
    }
    x.stroke();
    x.fillStyle = "#dfe8fb";
    for (const b of beads) {
      if (b.hold > 0) b.hold -= 0.6;
      else {
        b.v = Math.min(0.9, b.v + 0.016);
        b.y += b.v;
        if (Math.random() < 0.028) Object.assign(b, { hold: 20 + rand(90), v: 0 });
        if (b.y > 206) Object.assign(b, { y: -3, x: rand(168), hold: 60 + rand(220), v: 0 });
      }
      if (b.v > 0.1) {
        x.globalAlpha = 0.1;
        x.fillRect(Math.round(b.x), Math.round(b.y) - 14, 1, 14);
      }
      x.globalAlpha = 0.34;
      x.fillRect(Math.round(b.x), Math.round(b.y), b.r, b.r + 1);
      x.globalAlpha = 0.7;
      x.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
    }
  }
  function snow(x, t) {
    x.fillStyle = "#eef2ff";
    for (const f of flakes) {
      f.y += f.v * 0.95 * steps();
      f.x += Math.sin(t * 0.03 + f.p) * 0.09 * steps();
      if (f.y > 204) Object.assign(f, { y: -2, x: rand(168) });
      const big = f.v > 0.28 ? 2 : 1;
      x.globalAlpha = 0.35 + f.v;
      x.fillRect(Math.round(f.x), Math.round(f.y), big, big);
    }
  }
  function dress(merry) {
    if (dressed === merry || (merry && !loaded(art.xmas))) return;
    dressed = merry;
    drawn.length = 0;
    const x = decor.getContext("2d");
    x.clearRect(0, 0, WIDE, TALL);
    if (merry) x.drawImage(art.xmas, 0, 0);
    for (const c of strings) c.hidden = !merry;
  }
  function twinkle(n) {
    const [left, top, w, h] = ZONES[n];
    const x = strings[n].getContext("2d");
    x.clearRect(0, 0, w, h);
    LAMPS.forEach(([a, b, c, size], i) => {
      if (a < left || a >= left + w || b < top || b >= top + h) return;
      const k = 0.5 + 0.5 * Math.sin(beat * 0.11 + i * 2.4);
      x.fillStyle = c;
      for (const [out, low, more] of [[2, 0.1, 0.16], [1, 0.14, 0.2], [0, 0.5, 0.5]]) {
        x.globalAlpha = low + more * k;
        x.fillRect(a - out - left, b - out - top, size + out * 2, size + out * 2);
      }
    });
  }
  function seat(img, i, f) {
    const [, , w, h] = BOX[i];
    const x = seats[i].getContext("2d");
    x.clearRect(0, 0, w, h);
    x.drawImage(img, i * 240 + f * 40, 0, w, h, 0, 0, w, h);
  }
  function people() {
    const merry = jolly();
    const img = art[merry ? "crew-xmas" : "crew"];
    if (!loaded(img)) return;
    dress(merry);
    const every = calm() ? 18 : look.motion === "Full" ? 3 : 6;
    if (merry) ZONES.forEach((_, n) => (beat % every === n * (every / 3) || !moving()) && todo.set("zone" + n, () => twinkle(n)));
    const at = busy();
    minds.forEach((m, i) => {
      m.t += 1;
      const hero = i < 2;
      if (m.act > 0) m.act -= 1;
      if (m.t >= m.next) {
        const r = Math.random();
        m.kind = !hero ? 2 : at[i] ? (r < 0.4 ? 2 : 3) : r < 0.5 ? 2 : r < 0.72 ? 3 : r < 0.88 ? 4 : 5;
        m.act = { 2: 2, 3: 22, 4: 20, 5: 18 }[m.kind];
        m.next = m.t + m.act + 24 + rand(look.motion === "Full" ? 26 : 60);
      }
      const breathe = Math.sin(m.t * 0.16 + i * 1.3) > 0.2 ? 1 : 0;
      let f = at[i] && !hero ? (m.t % 5 < 2 ? 1 : 0) : breathe;
      if (m.act > 0) f = m.kind === 3 ? (m.t % 4 < 2 ? 3 : breathe) : m.kind;
      if (cheer > 0 && hero) f = m.t % 6 < 3 ? 3 : 5;
      if (drawn[i] === f) return;
      drawn[i] = f;
      todo.set("seat" + i, () => seat(img, i, f));
    });
    if (cheer > 0) cheer -= 1;
  }
  function tick() {
    timer = 0;
    if (document.hidden || !shown()) return;
    outside();
    if (steps() > 1 || clock % 2 === 0) people();
    clock += steps();
    if (steps() > 1 || clock % 2 === 0) beat += 1;
    const gap = (look.motion === "Full" ? 33 : 42) * steps();
    if (moving()) timer = setTimeout(tick, gap);
    if (todo.size) setTimeout(paint, moving() ? gap / 2 : 0);
  }
  const wake = () => {
    if (timer) return;
    clock += clock % 2;
    tick();
  };
  Promise.all(Object.values(art).map((img) => img.decode().catch(() => {}))).then(wake);
  document.addEventListener("visibilitychange", wake);
  onLook(wake);
  return {
    wake,
    cheer() {
      cheer = 26;
      wake();
    }
  };
}

export function fitRoom(width, height, ratio) {
  const wide = width * ratio;
  const tall = height * ratio;
  const whole = Math.floor(Math.min(wide / WIDE + 0.02, tall / (TALL * 0.86)));
  if (whole >= 3) return { small: false, scale: whole, zoom: whole / (4 * ratio) };
  const cover = Math.max(2, Math.ceil(Math.max(wide / WIDE, tall / TALL)));
  return { small: true, scale: cover, zoom: cover / (4 * ratio) };
}

export async function appIcon(tone) {
  const img = picture("crew");
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#0b0b11";
  g.beginPath();
  g.roundRect(8, 8, 240, 240, 52);
  g.fill();
  g.save();
  g.clip();
  const glow = g.createRadialGradient(128, 60, 10, 128, 60, 190);
  glow.addColorStop(0, tone + "99");
  glow.addColorStop(1, tone + "00");
  g.fillStyle = glow;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = tone;
  g.shadowColor = tone;
  g.shadowBlur = 18;
  g.fillRect(44, 40, 168, 10);
  g.shadowBlur = 0;
  g.drawImage(img, 0, 0, 40, 72, 4, 84, 120, 216);
  g.drawImage(img, 240, 0, 40, 72, 130, 84, 120, 216);
  g.restore();
  return c.toDataURL("image/png");
}

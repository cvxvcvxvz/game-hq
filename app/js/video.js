const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const stamp = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}${s % 1 > 0.04 ? "." + Math.floor((s % 1) * 10) : ""}`;
export const seconds = (t) => t.split(":").reduce((a, b) => a * 60 + Number(b), 0);
const once = (node, name, ms) => new Promise((resolve, reject) => {
  const end = (done, value) => {
    clearTimeout(timer);
    node.removeEventListener(name, good);
    node.removeEventListener("error", bad);
    done(value);
  };
  const good = () => end(resolve);
  const bad = () => end(reject, new Error("This PC can't play that kind of video here. Save it as an MP4 and add it again."));
  const timer = setTimeout(() => end(reject, new Error("The video took too long to open.")), ms);
  node.addEventListener(name, good);
  node.addEventListener("error", bad);
});
async function load(blob) {
  const v = document.createElement("video");
  v.muted = true;
  v.preload = "auto";
  v.playsInline = true;
  const url = URL.createObjectURL(blob);
  const ready = once(v, "loadeddata", 30000);
  v.src = url;
  const close = () => {
    v.removeAttribute("src");
    v.load();
    URL.revokeObjectURL(url);
  };
  try {
    await ready;
    if (!Number.isFinite(v.duration)) {
      const found = once(v, "seeked", 20000);
      v.currentTime = 1e7;
      await found;
      v.dataset.length = v.currentTime;
    }
    const length = Number(v.dataset.length) || v.duration;
    if (!v.videoWidth || !length) throw new Error("There's no picture in that video.");
    return { v, length, close };
  } catch (err) {
    close();
    throw err;
  }
}
export async function watchVideo(blob, { from = 0, to = Infinity, close = false, onStep = () => {} } = {}) {
  const { v, length, close: end } = await load(blob);
  try {
    const a = Math.max(0, Math.min(from, length - 0.05));
    const b = Math.min(length, Math.max(to, a + 0.2));
    const span = b - a;
    const tall = v.videoHeight > v.videoWidth * 1.1;
    const cols = tall ? 5 : 3;
    const rows = tall ? 2 : 3;
    const each = cols * rows;
    const count = close ? Math.min(each * 2, Math.max(4, Math.ceil(span * 12))) : Math.min(each * (span > 180 ? 7 : 5), Math.max(each, Math.ceil(span * 3)));
    const w = Math.min(v.videoWidth, tall ? 320 : close ? 640 : 520);
    const h = Math.round((w * v.videoHeight) / v.videoWidth);
    const sheets = [];
    let canvas = null;
    let g = null;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? a : a + (span * (i + 0.5)) / count;
      const there = once(v, "seeked", 12000);
      v.currentTime = t;
      await there;
      const spot = i % each;
      if (!spot) {
        const here = Math.min(each, count - i);
        canvas = document.createElement("canvas");
        canvas.width = Math.min(cols, here) * (w + 6) - 6;
        canvas.height = Math.ceil(here / cols) * (h + 6) - 6;
        g = canvas.getContext("2d");
        g.fillStyle = "#000";
        g.fillRect(0, 0, canvas.width, canvas.height);
      }
      const x = (spot % cols) * (w + 6);
      const y = Math.floor(spot / cols) * (h + 6);
      g.drawImage(v, x, y, w, h);
      g.font = "600 20px sans-serif";
      const label = stamp(t);
      const wide = g.measureText(label).width + 14;
      g.fillStyle = "rgba(0,0,0,.78)";
      g.fillRect(x, y, wide, 28);
      g.fillStyle = "#fff";
      g.fillText(label, x + 7, y + 21);
      if (spot === each - 1 || i === count - 1) {
        const image = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.86));
        sheets.push(new Uint8Array(await image.arrayBuffer()));
      }
      onStep(i + 1, count);
      if (i % 6 === 5) await wait(0);
    }
    return { sheets, count, length, from: a, to: b, width: v.videoWidth, height: v.videoHeight };
  } finally {
    end();
  }
}

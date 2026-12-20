import { hq, hooks, VERSION, rooms, readText, saveSettings, back, hide } from "./engine.js";

export const PAGE = "https://github.com/cvxvcvxvz/game-hq";
export const PASTE = `Update my own Game HQ app to the newest version from ${PAGE}. Read its README first. Change only my own private artifact, and tell me before you do anything else.`;
const RAW = "https://raw.githubusercontent.com/cvxvcvxvz/game-hq";
const OWNER = { name: "cvxvcvxvz", email: "88121909+cvxvcvxvz@users.noreply.github.com" };
const HELD = ["sound/fire.mp4", "sound/rain-light.mp4", "sound/rain-window.mp4"];
const EVERY = 6 * 36e5;
const SOON = 6 * 60000;
const CURVE = { name: "ECDSA", namedCurve: "P-256" };
const SIGN = { name: "ECDSA", hash: "SHA-256" };
const SAFE = /^(?:[\w-]+\/)*[\w-][\w.-]*\.\w+$/;
export const update = { owner: false, ready: null, bad: false, busy: "", waiting: false, saved: "", after: null, needs: [] };

const spot = () => hq.root + "/data/update";
const keys = () => hq.root + "/keys";
const friends = () => hq.root + "/friends";
const raw = (text) => new TextEncoder().encode(text);
const plain = (bytes) => new TextDecoder("utf-8", { ignoreBOM: true, fatal: true }).decode(bytes);
const latin = (bytes) => new TextDecoder("latin1").decode(bytes);
const hex = async (bytes) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((x) => x.toString(16).padStart(2, "0")).join("");
const bytesOf = async (path) => Uint8Array.from(atob(await hq.desktop.fs.readFile(path, "base64")), (c) => c.charCodeAt(0));
const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};
const fault = (text, more = {}) => Object.assign(new Error(text), more);
export const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => String(v).split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};
export const working = () => rooms().filter((x) => x.busy && !x.resting);

const run = (file, args, { cwd = hq.root, ms = 30000 } = {}) => new Promise((done) => {
  const child = hq.desktop.childProcess.spawn(file, args, { cwd });
  let out = "";
  let err = "";
  const end = (code, why = "") => {
    clearTimeout(late);
    done({ code, out, err: err || why });
  };
  const late = setTimeout(() => {
    child.kill("SIGKILL").catch(() => {});
    end(null, "It took too long.");
  }, ms);
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (err = (err + d).slice(-4000)));
  child.on("close", (code) => end(code));
  child.on("error", (e) => end(null, e.message));
  child.stdin.end().catch(() => {});
});
const get = async (url, file, secs = 15) => (await run("curl.exe", ["-sSfL", "--max-time", String(secs), "-o", back(file), url], { ms: secs * 1000 + 5000 })).code;

function bare(bytes) {
  if (latin(bytes.subarray(1, 4)) !== "PNG") return bytes;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const parts = [bytes.subarray(0, 8)];
  for (let i = 8; i + 12 <= bytes.length; ) {
    const next = i + 12 + view.getUint32(i);
    if (latin(bytes.subarray(i + 4, i + 8)) !== "caBX") parts.push(bytes.subarray(i, next));
    i = next;
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
const exact = async (bytes, [size, sum]) => bytes.length === size && (await hex(bytes)) === sum;
const alike = async (bytes, want) => Boolean(bytes) && ((await exact(bytes, want)) || (Boolean(want[2]) && (await hex(bare(bytes))) === want[2]));
const sumOf = async (path, bytes) => [bytes.length, await hex(bytes), ...(/\.png$/.test(path) ? [await hex(bare(bytes))] : [])];
function holds(page, text) {
  let at = 0;
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    at = page.indexOf(line, at);
    if (at < 0) return false;
    at += line.length;
  }
  return true;
}
async function served(path) {
  const got = await fetch(path, { cache: "no-store" });
  if (got.status === 404) return null;
  if (!got.ok) throw fault(`${path} couldn't be read.`);
  return new Uint8Array(await got.arrayBuffer());
}
async function own(path) {
  if (path !== "index.html") return served(path);
  const [bytes, page] = await Promise.all([served(path).catch(() => null), served("index.txt")]);
  return page && (!bytes || holds(latin(bytes), latin(page))) ? page : bytes;
}

const publicPart = ({ kty, crv, x, y }) => ({ kty, crv, x, y });
async function sealOf(path) {
  const bytes = await own(path).catch(() => null);
  const key = bytes && (parse(plain(bytes)) || {}).key;
  return key && key.x ? key : null;
}
const fits = async (key, bytes, sig) => {
  try {
    return await crypto.subtle.verify(SIGN, await crypto.subtle.importKey("jwk", publicPart(key), CURVE, false, ["verify"]), Uint8Array.from(atob(sig.trim()), (c) => c.charCodeAt(0)), bytes);
  } catch {
    return false;
  }
};
const privateKey = async () => {
  const path = keys() + "/private.json";
  if (!(await hq.desktop.fs.exists(path))) return null;
  const key = parse(await readText(path));
  if (!key || !key.d) throw fault(`The key in ${back(hide(path))} can't be read. Put your copy of it back first.`);
  return key;
};
async function makeKey() {
  const pair = await crypto.subtle.generateKey(CURVE, true, ["sign", "verify"]);
  const key = await crypto.subtle.exportKey("jwk", pair.privateKey);
  await hq.desktop.fs.mkdir(keys(), { recursive: true });
  await hq.desktop.fs.writeFile(keys() + "/private.json", JSON.stringify(key), "utf8");
  return key;
}

function listOf(bytes) {
  const n = parse(latin(bytes)) && parse(new TextDecoder().decode(bytes));
  const sound = n && /^\d+\.\d+\.\d+$/.test(n.version) && n.files && Object.keys(n.files).length && Object.entries(n.files).every(([path, f]) => SAFE.test(path) && Array.isArray(f) && Number.isInteger(f[0]) && f.slice(1).every((x) => /^[0-9a-f]{64}$/.test(x)) && f.length > 1) && [n.gone, n.news, n.needs].every(Array.isArray) && n.gone.every((p) => SAFE.test(p) && !n.files[p]);
  return sound ? { ...n, news: n.news.map(String) } : null;
}
let looked = 0;
export async function look(seal) {
  const key = seal || (await sealOf("seal.json"));
  if (!key) return "none";
  const dir = spot();
  await hq.desktop.fs.mkdir(dir, { recursive: true });
  const [list, sig] = await Promise.all(["newest.json", "newest.sig"].map((f) => get(`${RAW}/main/${f}`, `${dir}/${f}`)));
  if (list === 22 && !update.saved) update.ready = null;
  if (list || sig) {
    hooks.update();
    return list === 22 ? "newest" : "away";
  }
  const bytes = await bytesOf(dir + "/newest.json");
  if (!(await fits(key, bytes, await readText(dir + "/newest.sig")))) return "seal";
  update.bad = false;
  const n = listOf(bytes);
  if (!update.saved && !update.busy) update.ready = n && newer(n.version, VERSION) ? n : null;
  hooks.update();
  return update.ready ? "ready" : "newest";
}
async function watch(key) {
  const said = await look(key).catch(() => "away");
  looked = said === "seal" ? looked + 1 : 0;
  if (looked === 1) setTimeout(() => watch(key), SOON * (hq.settings.pace || 1));
  if (looked === 2) {
    update.bad = true;
    hooks.update();
  }
}
export function notNow() {
  if (!update.ready) return;
  hq.settings.later = update.ready.version;
  saveSettings();
  hooks.update();
}

const within = (job, ms) => Promise.race([job, new Promise((r) => setTimeout(() => r(null), ms))]);
const saver = () => (window.claude ? within(window.claude.use("artifact").catch(() => null), 20000) : null);
export const canSave = async (n) => n.needs.every((x) => update.needs.includes(x)) && Boolean(await saver());
async function backup() {
  const to = `${hq.root}/data/backup-${VERSION}`;
  const copy = async (from, dir, name) => {
    if (!(await hq.desktop.fs.exists(from))) return;
    await hq.desktop.fs.mkdir(dir, { recursive: true });
    await hq.desktop.fs.copyFile(from, `${dir}/${name}`);
  };
  await copy(hq.root + "/data/settings.json", to, "settings.json");
  for (const g of rooms()) if (g !== hq.test) await copy(g.P.state, `${to}/${g.id}`, "state.json");
}
const WHY = {
  conflict: "The app was changed somewhere else at the same moment. Close Game HQ, open it again and try once more.",
  rate_limited: "Claude says it was saved too often. Try again in a few minutes.",
  upstream_error: "Claude couldn't save it right now. Try again in a minute.",
  too_large: "Claude says the update is too big to save.",
  invalid_content: "Claude didn't take the files.",
  transform_error: "Claude didn't take the files."
};
export async function install(tell = () => {}) {
  const n = update.ready;
  if (!n || update.busy) return;
  const step = (text) => {
    update.busy = text;
    tell(text);
    hooks.update();
  };
  try {
    step("Looking at what's different");
    const artifact = (await canSave(n)) && (await saver());
    if (!artifact) throw fault("This copy can't put this version in by itself.", { paste: true });
    await backup();
    const list = [];
    for (const [path, want] of Object.entries(n.files)) if (!(await alike(await own(path), want))) list.push(path);
    const gone = [];
    for (const path of n.gone) if (await served(path)) gone.push(path);
    const files = Object.fromEntries(gone.map((path) => [path, null]));
    for (const [i, path] of list.entries()) {
      step(`Getting file ${i + 1} of ${list.length}`);
      const to = `${spot()}/${n.version}/${path}`;
      await hq.desktop.fs.mkdir(to.split("/").slice(0, -1).join("/"), { recursive: true });
      if (await get(`${RAW}/v${n.version}/app/${path}`, to, 240)) throw fault("The files couldn't be downloaded. Look if your internet works, then try again.");
      const bytes = await bytesOf(to);
      if (!(await exact(bytes, n.files[path]))) throw fault(`${path} didn't arrive whole, so nothing was changed.`);
      files[path] = /\.(html|css|js|json|txt|md)$/.test(path) ? plain(bytes) : new Blob([bytes]);
    }
    if (!list.length && !gone.length) throw fault("There was nothing left to change. Close Game HQ and open it again.");
    step("Putting it in");
    const note = { from: VERSION, newest: n, list, gone, opened: 0 };
    await hq.desktop.fs.writeFile(spot() + "/saved.json", JSON.stringify({ ...note, done: false }), "utf8");
    try {
      await artifact.publish(files);
    } catch (err) {
      throw WHY[err.code] ? fault(WHY[err.code]) : fault("This copy isn't allowed to change itself.", { paste: true });
    }
    update.saved = n.version;
    await hq.desktop.fs.writeFile(spot() + "/saved.json", JSON.stringify({ ...note, done: true }), "utf8").catch(() => {});
  } finally {
    update.busy = "";
    hooks.update();
  }
}
let turn = 0;
export function whenDone(go) {
  const list = working();
  const mine = ++turn;
  update.waiting = true;
  const timer = setInterval(() => {
    if (mine !== turn) return clearInterval(timer);
    if (list.some((x) => x.busy && !x.resting)) return;
    clearInterval(timer);
    stopWaiting();
    go();
  }, 1000);
  hooks.update();
}
export function stopWaiting() {
  turn += 1;
  update.waiting = false;
  hooks.update();
}
async function landed() {
  const file = spot() + "/saved.json";
  const s = parse(await readText(file));
  if (!s || !s.newest) return;
  const over = () => hq.desktop.fs.rm(spot(), { recursive: true, force: true }).catch(() => {});
  if (s.newest.version !== VERSION) {
    if (!s.done || s.from !== VERSION || s.opened > 2) return over();
    await hq.desktop.fs.writeFile(file, JSON.stringify({ ...s, opened: s.opened + 1 }), "utf8");
    update.after = { kind: "old", newest: s.newest };
    return;
  }
  const wrong = [];
  for (const path of s.list) if (!(await alike(await own(path), s.newest.files[path]))) wrong.push(path);
  for (const path of s.gone) if (await served(path)) wrong.push(path);
  if (wrong.length) {
    update.ready = s.newest;
    update.after = { kind: "wrong", newest: s.newest, wrong };
    return;
  }
  await over();
  update.after = { kind: "new", newest: s.newest };
}
export async function startUpdates() {
  const key = await sealOf("seal.json");
  update.owner = !key || (await hq.desktop.fs.exists(keys() + "/private.json").catch(() => false));
  const list = await own("files.json").catch(() => null);
  update.needs = (list && (parse(plain(list)) || {}).needs) || [];
  await landed().catch(() => {});
  hooks.update();
  if (update.owner || (update.after && update.after.kind === "wrong")) return;
  watch(key);
  setInterval(() => watch(key), EVERY);
}

let gitAt = "";
async function findGit() {
  for (const path of ["C:/Program Files/Git/cmd/git.exe", "C:/Program Files (x86)/Git/cmd/git.exe", hq.home + "/AppData/Local/Programs/Git/cmd/git.exe"]) if (await hq.desktop.fs.exists(path).catch(() => false)) return path;
  throw fault("Git isn't on this PC. Install it from git-scm.com, then try again.");
}
const git = (args, ms) => run(gitAt, args, { cwd: friends(), ms });
async function must(args, ms) {
  const out = await git(args, ms);
  if (out.code === 0) return out.out.trim();
  const text = out.err;
  if (/denied|403|not permitted/i.test(text)) throw fault(`GitHub didn't let this PC in. Sign in as ${OWNER.name} when Git asks.`);
  if (/could not resolve|timed out|failed to connect|unable to access/i.test(text)) throw fault("GitHub can't be reached. Look if your internet works.");
  throw fault(`Git stopped at "${args[0]}": ${hide(text.trim().split(/\r?\n/).pop() || "no reason given")}`);
}
async function mine() {
  const list = await own("files.json");
  const want = list && parse(plain(list));
  if (!want || want.version !== VERSION) throw fault("The list of this version's files is missing, so nothing can be sent.");
  const files = new Map([["files.json", list]]);
  for (const [path, sum] of Object.entries(want.files)) {
    const bytes = await own(path);
    if (!(await alike(bytes, sum))) throw fault(`${path} isn't the one that was tested, so nothing was sent.`);
    if (!HELD.includes(path)) files.set(path, bytes);
  }
  return { files, needs: want.needs };
}
const SECRETS = [[/-----BEGIN [A-Z ]*PRIVATE KEY|"d"\s*:\s*"[\w-]{40,}"|gh[pousr]_\w{30,}|github_pat_\w{20,}|sk-[\w-]{24,}|AKIA[0-9A-Z]{16}/, "A key"], [/\b[A-Z]:[\\/]+Users[\\/]+\w+/i, "A folder of this PC"], [/claude\.ai\/(artifact|chat|code|project)/i, "A link to something in your Claude"], [/[\w.+-]+@(gmail|outlook|hotmail|live|icloud|yahoo|proton)\w*\.\w+/i, "An email address"]];
async function slips(files) {
  const extra = (await readText(keys() + "/never-send.txt")).split(/\r?\n/);
  const you = String(hq.settings.you || "").toLowerCase();
  const names = [...new Set([...hq.games.map((g) => g.name), ...extra, (hq.home.match(/\/Users\/([^/]+)$/i) || ["", ""])[1]].map((x) => x.trim()).filter((x) => x.length > 2 && x.toLowerCase() !== you))];
  const tests = [...names.map((x) => [new RegExp(`(?<!\\w)${latin(raw(x)).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ +/g, "[ _-]?")}(?!\\w)`, "i"), `"${x}"`]), ...SECRETS];
  for (const [path, bytes] of files) {
    const text = latin(bytes);
    const hit = tests.find(([find]) => find.test(text) || find.test(path));
    if (hit) throw fault(`${hit[1]} is in ${path}. Nothing was sent. Tell the chat that builds Game HQ.`);
  }
}
const TRACK = "refs/remotes/origin/main";
const there = async (ref) => (await git(["rev-parse", "-q", "--verify", ref])).code === 0;
async function fetchAll() {
  gitAt = await findGit();
  await hq.desktop.fs.mkdir(spot(), { recursive: true });
  const page = await get(PAGE, spot() + "/page.txt");
  if (page === 22) throw fault(`The page isn't on GitHub yet. Make it at github.com/new: name game-hq, public, with nothing in it.`);
  if (page) throw fault("GitHub can't be reached. Look if your internet works.");
  await hq.desktop.fs.mkdir(friends(), { recursive: true });
  await must(["init", "-q"]);
  await must(["symbolic-ref", "HEAD", "refs/heads/main"]);
  for (const [k, v] of Object.entries({ "user.name": OWNER.name, "user.email": OWNER.email, "core.autocrlf": "false", "core.safecrlf": "false", "core.fileMode": "false", "core.hooksPath": ".git/no-hooks", "commit.gpgSign": "false", "tag.gpgSign": "false", "remote.origin.url": PAGE + ".git", "remote.origin.fetch": "+refs/heads/*:refs/remotes/origin/*" })) await must(["config", "--local", k, v]);
  await hq.desktop.fs.mkdir(friends() + "/.git/info", { recursive: true });
  await hq.desktop.fs.writeFile(friends() + "/.git/info/attributes", "* -text\n", "utf8");
  await must(["fetch", "-q", "--prune", "origin", "+refs/heads/*:refs/remotes/origin/*", "+refs/tags/*:refs/tags/*"], 300000);
  if (await there(TRACK)) await must(["reset", "-q", "--hard", TRACK]);
  else {
    await git(["update-ref", "-d", "refs/heads/main"]);
    await must(["read-tree", "--empty"]);
  }
  await must(["clean", "-fdxq"]);
}
async function newestAt(ref) {
  const out = await git(["show", `${ref}:newest.json`]);
  return out.code === 0 ? listOf(raw(out.out)) : null;
}
export async function prepare() {
  const { files, needs } = await mine();
  await slips(files);
  await fetchAll();
  const was = await newestAt(TRACK);
  const key = await privateKey();
  const seal = (parse((await git(["show", `${TRACK}:app/seal.json`])).out) || {}).key;
  const lost = Boolean(seal && !(key && key.x === seal.x && key.y === seal.y));
  if (key) files.set("seal.json", raw(JSON.stringify({ key: publicPart(key) })));
  const sums = {};
  for (const [path, bytes] of files) sums[path] = await sumOf(path, bytes);
  const old = was ? was.files : {};
  const changed = Object.keys(sums).filter((p) => !old[p] || old[p][1] !== sums[p][1]).length;
  const dropped = Object.keys(old).filter((p) => !sums[p]).length;
  return { files, needs, was, lost, changed: changed + dropped, all: Object.keys(sums).length };
}
async function mail() {
  const who = [OWNER.name, OWNER.email].join("|");
  const list = (await must(["log", ...((await there(TRACK)) ? [`${TRACK}..HEAD`] : ["HEAD"]), "--format=%an|%ae%n%cn|%ce"])).split(/\r?\n/).filter(Boolean);
  if (list.some((x) => x !== who)) throw fault("Git wanted to put another name or email on it, so nothing was sent.");
}
async function commit(text) {
  await must(["add", "-A", "-f"]);
  if ((await git(["diff", "--cached", "--quiet"])).code !== 0) await must(["commit", "-q", "-m", text]);
  await mail();
}
const push = (...refs) => must(["push", "-q", "--atomic", "origin", ...refs], 300000);
export async function sendOut(p, words, tell = () => {}) {
  const news = words.split(/\r?\n/).map((x) => x.replace(/^\s*[-*]\s+/, "").trim()).filter(Boolean);
  if (!news.length) throw fault("Write what's new first.");
  if (p.was && !newer(VERSION, p.was.version)) throw fault(`Your friends already have ${p.was.version}. The next one needs a higher number.`);
  await slips(new Map([["what's new", raw(news.join("\n"))]]));
  tell("Getting it ready");
  await fetchAll();
  let key = p.lost ? null : await privateKey();
  if (p.lost && (await hq.desktop.fs.exists(keys() + "/private.json"))) await hq.desktop.fs.rename(keys() + "/private.json", `${keys()}/private-old-${Date.now()}.json`);
  const fresh = !key;
  key ||= await makeKey();
  const files = new Map(p.files).set("seal.json", raw(JSON.stringify({ key: publicPart(key) })));
  await must(["rm", "-rqf", "--ignore-unmatch", "app"]);
  for (const [path, bytes] of files) {
    const to = `${friends()}/app/${path}`;
    await hq.desktop.fs.mkdir(to.split("/").slice(0, -1).join("/"), { recursive: true });
    await hq.desktop.fs.writeFile(to, bytes);
  }
  await hq.desktop.fs.writeFile(friends() + "/README.md", files.get("README.md"));
  await commit(VERSION);
  const tag = "v" + VERSION;
  const tree = await must(["rev-parse", "HEAD:app"]);
  if (!(await there(`refs/tags/${tag}`))) await must(["tag", tag]);
  else if ((await must(["rev-parse", `${tag}:app`])) !== tree) throw fault(`${VERSION} was sent once before with other files in it. The next one needs a higher number.`);
  const want = [...[...files.keys()].map((f) => "app/" + f), "README.md", ...(p.was ? ["newest.json", "newest.sig"] : [])].sort().join("\n");
  const have = (await must(["ls-tree", "-r", "--name-only", "HEAD"])).split(/\r?\n/).sort().join("\n");
  if (want !== have) throw fault("There are other files in the folder than the app's, so nothing was sent.");
  tell("Sending the files. Git may ask you to sign in to GitHub");
  await push("main", `refs/tags/${tag}`);
  tell("Sealing it");
  const gone = new Set();
  for (const t of (await must(["tag", "--list", "v*"])).split(/\r?\n/).filter(Boolean)) for (const f of (await must(["ls-tree", "-r", "--name-only", t, "app/"])).split(/\r?\n/)) if (f && !files.has(f.slice(4))) gone.add(f.slice(4));
  const sums = {};
  for (const [path, bytes] of files) sums[path] = await sumOf(path, bytes);
  const list = raw(JSON.stringify({ version: VERSION, date: new Date().toLocaleDateString("en-CA"), news, needs: p.needs, gone: [...gone], files: sums }, null, 1));
  const sig = await crypto.subtle.sign(SIGN, await crypto.subtle.importKey("jwk", key, CURVE, false, ["sign"]), list);
  await hq.desktop.fs.writeFile(friends() + "/newest.json", list);
  await hq.desktop.fs.writeFile(friends() + "/newest.sig", btoa(String.fromCharCode(...new Uint8Array(sig))), "utf8");
  await commit(`${VERSION} is out`);
  await push("main");
  hq.settings.sent = { version: VERSION, at: Date.now() };
  await saveSettings();
  const at = await must(["rev-parse", "HEAD"]);
  const shown = !(await get(`${RAW}/${at}/newest.json`, spot() + "/check.json")) && (await exact(await bytesOf(spot() + "/check.json"), [list.length, await hex(list)]));
  return { fresh, shown };
}
export async function takeBack() {
  await fetchAll();
  const now = await newestAt(TRACK);
  if (!now) throw fault("There is no version out right now.");
  const steps = (await must(["log", "--format=%H", TRACK, "--", "newest.json"])).split(/\r?\n/).filter(Boolean);
  let before = "";
  let left = null;
  for (const c of steps) {
    left = await newestAt(c);
    if (left && !newer(now.version, left.version)) continue;
    before = left ? c : "";
    break;
  }
  if (before) await must(["checkout", "-q", before, "--", "newest.json", "newest.sig"]);
  else await must(["rm", "-qf", "newest.json", "newest.sig"]);
  await commit(`${now.version} taken back`);
  await push("main");
  hq.settings.sent = before ? { version: left.version, at: Date.now() } : null;
  await saveSettings();
  return { from: now.version, to: before ? left.version : "" };
}

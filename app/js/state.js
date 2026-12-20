import { paints, codes, changeScript, deptOf, deptsOf, waitingLooks, IS_PICTURE, goodPicture, undoPicture, changePicture, setMark, sendMarks, approve, keepPicture, heStopped, lockedStep, carryOn, back } from "./engine.js";

export const app = { game: null, chat: null, panel: "", page: {}, full: false, tray: false, reel: "wait", key: "", mode: "", note: "", sheet: null, shot: "", starting: true, team: {}, to: {} };
export const face = {};
export const clock = (at) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
export const dayOf = (at) => {
  const d = new Date(at);
  const now = new Date();
  const away = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return away === 0 ? "Today" : away === 1 ? "Yesterday" : d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
};
export const cap = (t) => t[0].toUpperCase() + t.slice(1);
export const homeOf = (x) => (x.job ? x.job.parent : x);
export const needsOf = (g) => (g.job ? g.state.needs.map((n) => ({ ...n, from: g })) : [g, ...g.jobs].flatMap((x) => x.state.needs.map((n) => ({ ...n, from: x }))));
export const is3d = (f) => /\.glb$/i.test(f.name);
export const seen = (f) => IS_PICTURE.test(f.name) || is3d(f);
export const inState = (j, s) => (j.state.job.items || []).filter((x) => x.state === s).length;
export const picked = (j) => {
  const all = j.state.job.items.length;
  return [`${all - inState(j, "wait") - inState(j, "failed")} of ${all} made`, inState(j, "look") ? `${inState(j, "look")} waiting on you` : "", inState(j, "ok") ? `${inState(j, "ok")} approved` : "", inState(j, "failed") ? `${inState(j, "failed")} didn't work` : ""].filter(Boolean).join(", ");
};
export const jobState = (j) => (j.busy ? j.doing || "Working" : j.state.needs.length ? "Has a question" : j.state.job.done ? (codes(j) && j.state.job.change ? { ready: "Ready for you to read", in: j.state.job.ok ? "In Studio" : "In Studio, waiting for your yes", left: "Left out" }[j.state.job.change.state] : "Done") : "Stopped");
export const deptOfJob = (j) => deptOf(j, j.state.job.dept) || deptsOf(j).find((d) => d.kind === j.state.job.kind && !d.locked && d.kind !== "other") || null;
export const jobsOf = (g, id) => g.jobs.filter((j) => (deptOfJob(j) || {}).id === id);
export const stepState = (g, plan, step) => {
  const room = g.jobs.find((x) => x.id === step.room);
  if (step.status === "done") return step.approved ? "Approved" : "Done";
  if (step.status === "look") return "Waiting for your OK";
  if (step.status === "left") return "You left it out";
  if (lockedStep(g, plan, step)) return "Its team is closed";
  if (step.status === "running") return room ? jobState(room) : "Its room is gone";
  return plan.status === "stopped" ? "Not started" : "Waiting for " + (step.needs.map((n) => (deptOf(g, plan.steps.find((x) => x.id === n).dept) || { name: "the step before" }).name).join(" and ") || "its turn");
};
export const savedCount = (j) => {
  if (codes(j)) {
    const list = (j.state.job.scripts || []).length;
    return list ? `${list} ${list === 1 ? "script" : "scripts"}` : "No scripts yet";
  }
  const n = (j.state.saved || []).length;
  return n ? `${n} ${n === 1 ? "file" : "files"} saved` : "Nothing saved yet";
};
export const resume = (j) => carryOn(j, j.state.job.next || "claude");
export const savedAs = (g, f) => {
  const s = (g.state.saved || []).find((x) => x.file === f.name);
  if (g.torn.has(f.name)) return "The file is cut off, so it can't be saved";
  if (s && (g.state.job.items || []).some((x) => x.file === f.name && x.later)) return "Goes to your notes folder once you say it looks good";
  return !s ? "Not saved to your notes folder yet" : !g.state.job.save ? "Stays in the job, it has no folder to save to" : s.size === f.size && s.at === f.at ? `Saved in ${back(g.state.job.save)} as ${s.as}` : "Changed since it was saved";
};

const changeLook = (room) => ({ room, as: "", f: null, change: room.state.job.change, key: room.id + "|change", at: room.state.job.change.at, mark: room.state.job.ok ? { ok: true } : null });
const folderOf = (name) => name.split("/").slice(0, -1).join("/");
export function looksOf(room) {
  const j = room.state.job;
  if (codes(room)) return j.change ? [changeLook(room)] : [];
  if (paints(room) && j.items) return j.items.filter((x) => /look|ok/.test(x.state) && x.as).map((x) => ({ room, as: x.as, f: room.files.find((f) => f.name === x.file), key: room.id + "|" + x.name, at: x.at, mark: x.state === "ok" ? { ok: true } : null, item: x })).filter((x) => x.f);
  const list = (room.state.saved || []).map((s) => ({ room, as: s.as, f: room.files.find((f) => f.name === s.file), key: room.id + "|" + s.as, at: s.at, mark: j.ok ? { ok: true } : [(room.state.marks || {})[s.as]].find((m) => m && m.at === s.at) })).filter((x) => x.f && seen(x.f));
  const has = models(list);
  const shown = list.filter((x) => is3d(x.f) || !folderOf(x.as) || !has.has(folderOf(x.as)));
  return shown.length ? shown : [{ room, as: "", f: null, key: room.id + "|", mark: j.ok ? { ok: true } : null }];
}
export const looksFirst = (g) => waitingLooks(g).sort((a, b) => (b.state.job.at || 0) - (a.state.job.at || 0));
export const waiting = (g) => looksFirst(g).flatMap(looksOf);
export const open = (g) => waiting(g).filter((x) => !x.mark);
const models = (list) => new Set(list.filter((x) => x.f && is3d(x.f)).map((x) => folderOf(x.as)));
export function approved(g) {
  const list = (g.state.good || []).map((x) => {
    const room = g.jobs.find((j) => j.id === x.room) || g.past.find((j) => j.id === x.room);
    if (room && codes(room)) return room.state.job.change && { ...changeLook(room), at: x.ok, mark: { ok: true }, kept: true };
    const item = room && g.jobs.includes(room) && (room.state.job.items || []).find((y) => y.state === "ok" && y.as === x.as);
    return { room, as: x.as, f: room && room.files.find((f) => f.name === x.file), key: `${x.room}|ok|${x.as}`, at: x.ok, mark: { ok: true }, ...(item ? { item } : { kept: true }) };
  }).filter((x) => x && (x.change || (x.f && seen(x.f))));
  const shown = new Map();
  for (const x of list) shown.set(x.room, [...(shown.get(x.room) || []), x]);
  return [...shown.values()].flatMap((one) => {
    const has = models(one);
    return one.filter((x) => x.change || is3d(x.f) || !folderOf(x.as) || !has.has(folderOf(x.as)));
  }).sort((a, b) => b.at - a.at);
}
export const reel = () => (app.reel === "done" ? approved(app.game) : waiting(app.game));
export const nameOf = (x) => (x.change ? x.room.state.job.title : x.item ? x.item.name : x.as ? (is3d(x.f) && folderOf(x.as) ? folderOf(x.as).split("/").pop() : x.as.split("/").pop().replace(/\.[^.]+$/, "")) : x.room.state.job.title);
export const bellCount = (g) => needsOf(g).filter((n) => !/^(look|approve)$/.test(n.kind || "")).length;
export function current() {
  const items = reel();
  let at = items.findIndex((x) => x.key === app.key);
  if (at < 0) at = Math.max(0, items.findIndex((x) => !x.mark));
  const item = items[at] || null;
  app.key = item ? item.key : "";
  return { items, at, item };
}
export const reset = () => Object.assign(app, { mode: "", note: "", sheet: null, shot: "" });
export function go(n) {
  const { items, at } = current();
  if (!items.length) return;
  reset();
  app.key = items[(at + n + items.length) % items.length].key;
  face.work();
}
export async function judge(x, value) {
  if (x.change && x.change.state !== "in") return;
  const all = waiting(app.game);
  const at = all.findIndex((y) => y.key === x.key);
  const next = [...all.slice(at + 1), ...all.slice(0, Math.max(0, at))].find((y) => !y.mark);
  reset();
  app.key = next ? next.key : "";
  face.fly(value.ok ? "good" : "change");
  if (value.ok) face.cheer();
  if (x.item) {
    if (value.ok) await goodPicture(x.room, x.item);
    else await changePicture(x.room, x.item, value.note, value.pics);
  } else if (!x.f) await approve(x.room);
  else {
    await setMark(x.room, x.as, { ...value, at: x.at });
    const own = looksOf(x.room);
    if (own.every((y) => y.mark)) await sendMarks(x.room, own.map((y) => y.as));
  }
  face.work();
}
export async function unjudge(x) {
  if (x.item) await undoPicture(x.room, x.item);
  else await setMark(x.room, x.as, null);
  face.work();
}
export const canUndo = (x) => Boolean(x.mark) && !x.kept && !x.room.state.job.ok;
export async function approveAll(room) {
  reset();
  app.key = "";
  face.cheer();
  await approve(room);
  face.work();
}
export async function saveChange(x) {
  const note = app.note.trim();
  const drew = app.sheet && app.sheet.used();
  if (!note && !drew) return;
  if (x.change) {
    reset();
    if (app.full) face.small();
    await changeScript(x.room, note);
    return face.work();
  }
  const pics = drew ? [await keepPicture(x.room, "drawn.png", app.sheet.png())] : undefined;
  await judge(x, { note, pics });
}
export function teamState(g, id) {
  const jobs = jobsOf(g, id);
  const on = jobs.find((j) => j.busy && !j.resting) || jobs.find((j) => j.busy);
  if (on) {
    const items = on.state.job.items;
    const made = items ? items.filter((x) => x.state !== "wait").length : 0;
    const text = on.resting ? (/plan limit/.test(on.doing) ? "Waiting for usage" : "Trying again soon") : on.state.job.title;
    const many = jobs.filter((j) => j.busy).length;
    const count = [!on.resting && items && items.length ? `drawing ${Math.min(items.length, made + 1)} of ${items.length}` : "", many > 1 ? `and ${many - 1} more` : ""].filter(Boolean).join(", ");
    return { kind: "busy", job: on, text, count, part: items && items.length ? made / items.length : 0.08, many };
  }
  const looks = looksFirst(g).find((j) => jobs.includes(j));
  const halted = [...jobs].reverse().find((j) => !j.state.job.done);
  const asks = jobs.find((j) => j.state.needs.length);
  if (asks) return { kind: "look", ask: true, job: asks, text: "Has a question for you", part: 0 };
  if (looks) return { kind: "look", job: looks, text: codes(looks) && looks.state.job.change.state === "ready" ? "Ready to read" : "Waiting for your yes", part: 1 };
  if (halted) return { kind: "stopped", job: halted, text: heStopped(halted) ? "Stopped" : "Got stuck", part: 0 };
  return { kind: "free", job: jobs[jobs.length - 1] || null, text: "Free", part: 0 };
}
const ORDER = ["art", "modeling", "animation", "vfx", "ui", "scripting"];
const place = (d) => (ORDER.indexOf(d.id) + 1 || 99);
export const teams = (g) => deptsOf(g).filter((d) => !d.locked).sort((a, b) => place(a) - place(b));

import { hq, nameFrom, setYou, hooks, NAMES, AGENTS, boot, ready, send, stopAll, stopOne, work, swap, keepPicture, keepVideo, rooms, approve, deptOf, auto, waitingLooks, paints, codes, progress, refreshFiles, isClosed, meterOf, saveSettings, findStudio, hide, back } from "./engine.js";
import { el, rich, copyButton } from "./text.js";
import { ico } from "./icons.js";
import { picture, preview } from "./pictures.js";
import { drawOver } from "./draw.js";
import { watchVideo, stamp } from "./video.js";
import { look, readLook, onLook, color, moving } from "./look.js";
import { room as makeRoom, fitRoom, appIcon } from "./room.js";
import { startSound, findSounds, chime, beep, soundNow } from "./sound.js";
import { update, startUpdates, notNow } from "./update.js";
import { app, face, clock, dayOf, cap, needsOf, is3d, seen, jobState, deptOfJob, jobsOf, savedCount, resume, looksOf, open, waiting, nameOf, bellCount, current, reset, go, judge, unjudge, canUndo, saveChange, approveAll, teamState, teams, homeOf } from "./state.js";
import { $, button, square, act, meter, thumb, thumbPic, cover, dialog, seg, viewer, closeStage, put3d, wholePic } from "./parts.js";
import { openCount, openJob, openGame, openWiki, openFiles, openBrief, openNewDept, openDept, openUpdate, afterUpdate } from "./boxes.js";
import * as pages from "./pages.js";
import { studioHelp, pickWindow, cardOf, isText, putIn, takeOut, tryOut, leave, lookAgain } from "./studio.js";
import { setStage, swapShow, rouse, resting } from "./stage.js";

const SHOWN = 120;
const drafts = {};
let pics = [];
let all = false;
let scene = null;
let filesNow = null;
const root = document.documentElement;
const target = () => (app.panel === "chat" ? app.chat : app.game);
const feedRoom = () => (app.panel === "chat" ? (app.teamOpen ? null : app.chat) : app.panel === "check" ? hq.test : null);
const once = (f, ms) => {
  let soon = 0;
  return () => {
    if (soon) return;
    soon = setTimeout(() => {
      soon = 0;
      f();
    }, ms);
  };
};
const same = (node, sign) => {
  const text = JSON.stringify(sign);
  if (node.sign === text) return true;
  node.sign = text;
  return false;
};

function fit() {
  const r = fitRoom(innerWidth, innerHeight, devicePixelRatio);
  const zoom = r.small ? (innerWidth < 900 ? 0.75 : 0.85) : r.zoom;
  const W = innerWidth / zoom;
  const left = Math.round(((innerWidth - 1920 * r.zoom) / 2) * devicePixelRatio) / devicePixelRatio / (r.small ? r.zoom : zoom);
  root.classList.toggle("small", r.small);
  root.dataset.edges = W > 1922 ? "yes" : "no";
  for (const [k, v] of Object.entries({ "--W": W, "--H": innerHeight / zoom, "--left": left + "px", "--rz": r.small ? r.zoom / zoom : 1 })) root.style.setProperty(k, v);
  $("app").style.zoom = zoom;
  const crew = $("crew");
  if (r.small && crew.parentNode !== $("room")) $("room").append(crew);
  if (!r.small && crew.parentNode !== $("home")) $("desks").before(crew);
  if (r.small) crew.style.left = "0";
  else crew.style.left = "";
  if (viewer.stage) viewer.stage.start();
}

let miniHad = 1e9;
function drawTop() {
  const g = app.game;
  const p = progress(g);
  const codex = AGENTS.filter((who) => meterOf(who).length);
  const asks = bellCount(g);
  const fresh = Boolean(update.ready || update.bad);
  const count = asks + (fresh ? 1 : 0);
  const mini = Boolean(hq.settings.mini);
  const left = mini ? open(g) : [];
  $("tube").firstChild.style.width = p ? (p.done / p.total) * 100 + "%" : "0";
  if (same($("top"), [g.id, g.name, Boolean(g.icon), g.pixel, g.state.goal, p && [p.done, p.waiting, p.total, p.unit], count, fresh, codex.map(meterOf), mini, left.length, left[0] && left[0].key])) return;
  const text = p ? `${p.done} of ${p.total} ${p.unit}` : g.state.goal ? "Nothing made yet" : "Set a goal";
  $("top").replaceChildren(
    square("menu", "Open the menu", () => face.show("guide"), 26),
    el("button", { id: "gameButton", type: "button", class: "line", title: "Your games", onclick: () => face.show("guide") }, cover(g), el("span", { id: "gameName", text: g.name }), ico("down", 20)),
    el("span", { class: "grow" }),
    mini ? el("button", { id: "mini", type: "button", class: "alt" + (left.length > miniHad ? " hit" : ""), title: "Bring the big screen back (M)", onclick: () => face.mini(false) }, left.length && left[0].f ? thumbPic(left[0].room, left[0].f) : "", el("span", { text: left.length ? `${left.length} to look at` : "Big screen" }), ico("expand", 22)) : "",
    el("button", { id: "goal", type: "button", class: "line", title: g.state.goal || "Set a goal", onclick: () => openCount(g) }, el("span", { text })),
    codex.length ? el("button", { id: "usage", type: "button", class: "line", "aria-label": "Usage", onclick: () => face.show("usage") }, ...codex.map((who) => {
      const now = meterOf(who)[0];
      return el("span", {}, el("span", { class: "ends" }, el("span", { text: NAMES[who] }), el("span", { class: "soft", text: now.used + "%" })), meter(now.used / 100, `${NAMES[who]}, ${now.used}% used`, `var(--${who})`));
    })) : "",
    count ? el("button", { id: "bell", type: "button", class: "alt sq", "aria-label": [fresh ? "Update ready" : "", asks === 1 ? "One question for you" : asks ? `${asks} questions for you` : ""].filter(Boolean).join(", "), title: fresh ? (asks ? "Questions for you, and an update" : "Update ready") : "Questions for you", onclick: () => face.show("needs") }, ico("bell", 25), el("span", { class: "count", text: count })) : "");
  miniHad = mini ? left.length : 1e9;
}

const isNew = (g) => !g.log.length && !g.jobs.length;
function calm(g) {
  const on = g.jobs.filter((j) => j.busy);
  const off = g.jobs.filter((j) => !j.busy && !j.state.job.done);
  const box = (title, text, ...more) => el("div", { class: "calm" }, el("h1", { text: title }), el("p", { text }), el("div", { class: "choices" }, ...more));
  const start = (label) => button(label, () => face.room(g), "main");
  if (isNew(g)) return box(`Welcome to ${g.name}`, g.notes ? "Claude and Codex can read its notes, so you don't have to explain where things are. Say what you want to make first." : "Pick its notes folder first, so Claude and Codex know what they're working on.", g.notes ? start("Start something") : button("Pick its notes folder", () => openGame(g), "main"), g.notes ? "" : button("Start without one", () => face.room(g)));
  if (on.length) return box("You're all caught up", `${on.length === 1 ? `The crew is on "${on[0].state.job.title}"` : `The crew is on ${on.length} jobs`}. New work shows up here by itself.`, button("Watch them work", () => face.room(on[0]), "main"), button("See what you approved", () => face.show("work", "done")));
  if (off.length) return box("Nothing is running", `${off.length === 1 ? `"${off[0].state.job.title}" is stopped` : `${off.length} jobs are stopped`}. Start ${off.length === 1 ? "it" : "them"} again, or tell the head developer what's next.`, button("See the jobs", () => face.show("jobs", "jobs"), "main"), button("Tell the head developer", () => face.room(g)));
  return box("Nothing is waiting for you", `Tell the head developer what ${g.name} needs next, and the crew gets started.`, start("Start something"), g.jobs.length ? button("See what you approved", () => face.show("work", "done")) : "");
}
function changeRow(x, where) {
  const note = el("textarea", { id: "wallNote", rows: 1, placeholder: "What should be different? Enter sends it.", "aria-label": "What should be different", oninput: () => (app.note = note.value), onkeydown: (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      saveChange(x);
    }
  } });
  note.value = app.note;
  setTimeout(() => note.isConnected && note.focus(), 0);
  return [note, app.mode === "draw" || !x.f ? "" : button("Draw on it", () => startDraw(x), "", "palette"), button("Cancel", () => (reset(), face.work())), button(where === "full" ? "Send the change" : "Send", () => saveChange(x), "main")];
}
function startDraw(x) {
  app.shot = is3d(x.f) && viewer.stage ? viewer.stage.shot() : "";
  app.mode = "draw";
  if (!app.full) app.full = true;
  face.work();
}
const choicesFor = (x) => (x.change ? scriptChoices(x) : x.mark ? [el("span", { class: "okay" }, ico(x.mark.ok ? "check" : "pen", 27), x.mark.ok ? "You approved this" : "You want this changed"), canUndo(x) ? button("Undo", () => unjudge(x), "quiet") : ""] : [x.f ? act("pen", "Change something (C)", () => ((app.mode = "change"), face.work()), "", "Change something") : "", act("check", "Looks good (Enter)", () => judge(x, { ok: true }), "main", "Looks good")]);
function scriptChoices(x) {
  const { room, change: c } = x;
  if (room.working) return [el("span", { class: "okay", role: "status" }, el("span", { class: "bars" }, el("i"), el("i"), el("i")), room.working)];
  const inside = (room.state.job.scripts || []).some((s) => s.now);
  const undo = inside ? button("Undo", () => takeOut(room), x.mark || c.state === "ready" ? "quiet" : "") : "";
  if (undo) undo.title = "Takes out everything this job put in Studio, and puts the old lines back";
  if (x.mark) return [el("span", { class: "okay" }, ico("check", 27), c.state === "in" ? "You put this in" : "You left this out"), undo];
  const change = act("pen", "Change something (C)", () => ((app.mode = "change"), face.work()), "", "Change something");
  if (c.state === "in") return [undo, button("Test it", () => tryOut(room), "", "play"), change, act("check", "Looks good", () => judge(x, { ok: true }), "main", "Looks good")];
  const go = act("check", "Put it in Studio", () => putIn(room), "main", "Put it in");
  go.disabled = !cardOf(room) || cardOf(room).lost;
  return [undo, button("Leave it", () => leave(room), "quiet"), change, go];
}
const bare = (t) => t.replace(/\r$/, "").replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, (c) => `[U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}]`);
function diffOf(rows, most = Infinity) {
  const box = el("div", { class: "diff" });
  const line = ([kind, n, text]) => el("div", { class: { was: "old", now: "new" }[kind] || "" }, el("i", { text: n }), el("b", { text: { was: "-", now: "+" }[kind] || "", "aria-label": { was: "Old line", now: "New line" }[kind] || null }), el("code", { text: bare(text) }));
  const near = rows.map(() => false);
  rows.forEach((r, i) => r[0] && near.fill(true, Math.max(0, i - 3), i + 4));
  let shown = 0;
  for (let i = 0; i < rows.length && shown < most; ) {
    let end = i;
    while (end < rows.length && !near[end]) end += 1;
    if (end - i > 1) {
      const hidden = rows.slice(i, end);
      const note = `${hidden.length} lines that stay the same`;
      const gap = most === Infinity ? el("button", { type: "button", class: "gap", title: "Show them", text: note, onclick: () => gap.replaceWith(...hidden.map(line)) }) : el("span", { class: "gap", text: note });
      box.append(gap);
      i = end;
      shown += 1;
      continue;
    }
    box.append(line(rows[i]));
    shown += 1;
    i += 1;
  }
  return box;
}
const placeOf = (x) => (x.made ? `New ${x.class} in ${x.place}` : x.place);
function changeFacts(card) {
  const made = card.items.filter((x) => x.made).length;
  const rest = card.items.length - made;
  return [rest ? `${rest} ${rest === 1 ? "script changes" : "scripts change"}` : "", made ? `${made} ${made === 1 ? "is" : "are"} new` : ""].filter(Boolean).join(", ");
}
const wordsOf = (c) => (c.state === "in" ? (c.done || []).join(" ") || c.what : c.what);
function scriptCard(x) {
  const card = cardOf(x.room);
  const c = x.change;
  if (!card) return el("p", { class: "soft", text: "Getting the lines" });
  const first = card.items.find((y) => y.rows.length);
  return el("span", { class: "scriptcard" }, el("span", { class: "about" }, el("b", { text: wordsOf(c) }), el("span", { class: "soft", text: card.items.length ? `${changeFacts(card)}. ${c.state === "in" ? "In" : "Goes into"} ${c.window.name} in Studio` : "" }), ...card.risks.map((k) => el("span", { class: "risk", text: k.title }))), first ? diffOf(first.rows, 14) : el("span", { class: "soft", text: card.items.map((y) => `${y.name}: ${placeOf(y)}`).join(". ") }));
}
let script = 0;
function drawChange(x, items, at) {
  const box = $("full");
  const { room, change: c } = x;
  const card = cardOf(room);
  if (!card && $("change") && box.of === x.key) return;
  box.of = x.key;
  if (same(box, [x.key, c, x.mark, app.mode, app.reel, room.working, card && card.sign, script, items.length, at])) return;
  closeStage();
  const old = $("change") && $("change").of === `${x.key}${script}` ? $("change").querySelector(".diff") : null;
  const scroll = old ? old.scrollTop : 0;
  const changing = app.mode === "change";
  const list = card ? card.items : [];
  const now = list.find((y) => y.id === script) || list[0];
  const step = (n) => () => ((script = 0), go(n));
  const head = el("div", { class: "head" }, act("left", "Back (Esc)", () => face.small(), "", "Back"), el("div", { class: "words" }, el("h2", { text: nameOf(x) }), el("span", { id: "about", text: `${items.length > 1 ? `${at + 1} of ${items.length}. ` : ""}${c.state === "in" ? "In" : c.state === "left" ? "Was for" : "Goes into"} the Studio window ${c.window.name}` })), ...(items.length > 1 ? [act("left", "Previous", step(-1)), act("right", "Next", step(1))] : []), ...(changing ? [] : scriptChoices(x)));
  const seen = (c.look || {}).off ? `Claude wrote it. Codex ${c.look.off}, so it got no second look.` : (c.look || {}).fine ? "Claude wrote it. Codex looked it over." : "Claude wrote it. Codex found something, and Claude went through it.";
  const what = el("aside", { id: "what", class: "glass" },
    c.note ? el("div", { class: "told", role: "status" }, el("span", { text: c.note }), c.again ? button("Let Claude look again", () => (face.small(), lookAgain(room)), "main") : "", ...(c.studio || []).map((w) => button(w.name, () => (pickWindow(room, w), delete c.note, delete c.studio, face.work())))) : "",
    c.tested ? el("div", { class: c.tested.errors ? "risky" : "told" }, el("b", { text: c.tested.errors ? `The test brought ${c.tested.errors === 1 ? "1 error" : `${c.tested.errors} errors`}` : "Tested, no new errors" }), ...(c.tested.list || []).map((t) => el("small", { text: t.slice(0, 240) }))) : "",
    el("h3", { text: c.state === "in" ? "What changed" : "What changes" }),
    el("p", { text: wordsOf(c) }),
    ...(card ? card.risks : []).map((k) => el("div", { class: "risky" }, el("b", { text: k.title }), el("small", { text: `${k.text} It's in ${k.names.join(", ")}.` }))),
    list.length ? el("h3", { text: "Scripts" }) : "",
    ...list.map((y) => el("button", { type: "button", class: "line clipb" + (y === now ? " on" : ""), title: y.path, "aria-pressed": String(y === now), onclick: () => ((script = y.id), face.work()) }, el("span", { text: y.name }), el("small", { text: placeOf(y) }), el("span", { class: "n" }, y.plus ? el("em", { text: `+${y.plus}` }) : "", y.minus ? el("s", { text: `-${y.minus}` }) : ""))),
    el("small", { text: seen }));
  const body = !card ? el("p", { class: "soft", text: "Getting the lines" }) : card.lost ? el("p", { class: "soft", text: "The lines of this change are gone from this PC, so it can't be put in. Ask for it again in the chat." }) : !now ? el("p", { class: "soft", text: "Nothing to show here." }) : isText(now) ? diffOf(now.rows) : el("p", { class: "soft", text: `${placeOf(now)}. It has no lines in it.` });
  const view = el("section", { id: "change", class: "glass", tabindex: "-1" },
    el("header", {}, el("h3", { text: now ? now.path : "Scripts" }), el("div", { class: "key" }, now && now.minus ? el("span", { class: "old", text: "Old lines" }) : "", now && now.plus ? el("span", { class: "new", text: "New lines" }) : "")),
    body,
    el("footer", { text: c.state === "in" ? "It's in Studio now. Look at it, then save with Ctrl+S. Players get it when you publish." : c.state === "left" ? "You left this out. It isn't in the game." : "Nothing is changed yet. After Put it in you look at it in Studio and save it yourself with Ctrl+S." }));
  view.of = `${x.key}${now ? now.id : 0}`;
  box.replaceChildren(what, view, head, changing ? el("div", { class: "glass foot" }, ...changeRow(x, "full")) : "");
  if (scroll && view.querySelector(".diff")) view.querySelector(".diff").scrollTop = scroll;
  if (!changing && (!document.activeElement || document.activeElement === document.body)) view.focus();
}
const shrink = () => square("minus", "Minimize the big screen (M)", () => face.mini(true), 24);
function drawScreen() {
  const mini = Boolean(hq.settings.mini);
  root.classList.toggle("mini", mini);
  if (app.full) return;
  const g = app.game;
  if (mini) {
    closeStage();
    $("screen").sign = "";
    app.tray = false;
    return $("screen").replaceChildren();
  }
  app.reel = "wait";
  const { items, at, item: x } = current();
  const box = $("screen");
  const left = x && x.room.state.job.items ? x.room.state.job.items.filter((y) => y.state === "wait").length : 0;
  const card = x && x.change ? cardOf(x.room) : null;
  const sign = [g.id, items.length, at, app.key, app.mode, x && [x.mark, x.f && x.f.at, canUndo(x), x.change, x.room.working, card && card.sign], left, x ? "" : [isNew(g), g.notes, g.name, g.jobs.map((j) => [j.busy, j.state.job.done])]];
  if ((x && x.change && !card && box.childElementCount) || same(box, sign)) return;
  const key = x && x.f ? x.key + x.f.at : x && x.change ? `${x.key}${card ? card.sign : ""}` : "";
  const keep = $("show") && $("show").key === key && key ? $("show") : null;
  if (!keep) closeStage();
  if (!x) {
    setStage(null);
    return box.replaceChildren(calm(g), shrink());
  }
  const old = $("show");
  let show = keep;
  if (!show) {
    show = el("div", { id: "show", class: x.f && is3d(x.f) ? "deep" : "" });
    show.key = key;
    if (x.change) {
      show = el("button", { id: "show", type: "button", "aria-label": `Read the change "${nameOf(x)}"`, title: "Read the change", onclick: () => face.big(current().item, "wait") }, scriptCard(x));
      show.key = key;
    } else if (!x.f) show.append(el("p", { class: "soft", text: "This job made no pictures or models. Open it to see its files." }));
    else if (is3d(x.f)) {
      show.title = "Press it to open it full screen, drag to turn it";
      let from = null;
      show.onpointerdown = (e) => (from = [e.clientX, e.clientY]);
      show.onclick = (e) => from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6 && face.big(current().item, "wait");
      put3d(x.room, x.f, show, { home: true });
    }
    else {
      show = el("button", { id: "show", type: "button", "aria-label": `See ${nameOf(x)} full screen`, title: "See the whole picture full screen", onclick: () => face.big(current().item, "wait") }, wholePic(x.room, x.f, nameOf(x)));
      show.key = key;
      const after = items[(at + 1) % items.length];
      if (after && after.f && !is3d(after.f)) picture(`${after.room.P.work}/${after.f.name}`, String(after.f.at || "")).catch(() => {});
    }
  }
  const words = el("div", { class: "words" }, el("h1", { text: nameOf(x) }), el("p", { text: x.change ? x.room.working || x.change.note || (x.change.state === "in" ? "It's in Studio. Look at it, then save with Ctrl+S" : "Scripting. Nothing changes until you put it in") : `${x.room.state.job.title}${left ? `, ${left} more being made` : x.mark && !x.mark.ok ? `. ${x.mark.note || "You drew on it"}` : ""}` }));
  const bar = el("div", { id: "say" }, ...(app.mode === "change" ? changeRow(x) : [words, items.length > 1 ? el("div", { class: "pager alt" }, act("left", "Previous", () => go(-1)), el("button", { type: "button", id: "count", title: "See all of them", "aria-expanded": String(app.tray), onclick: () => face.tray(!app.tray) }, `${at + 1} of ${items.length}`), act("right", "Next", () => go(1))) : "", ...(x.change ? [act("expand", "Read the change (Enter)", () => face.big(x, "wait"), "main", x.change.state === "in" ? "Open the change" : "Read the change")] : [x.f ? (is3d(x.f) ? act("expand", "See it full screen, with its animations", () => face.big(x, "wait")) : "") : button("Open the job", () => face.room(x.room)), ...choicesFor(x)]), shrink()]));
  const shadow = x.f && is3d(x.f) ? el("div", { id: "under3d" }) : "";
  if (!keep) {
    box.replaceChildren(show, el("div", { id: "scan" }), shadow, bar);
    swapShow(old, show);
    setStage(x);
  } else {
    for (const n of [...box.children]) if (n !== show) n.remove();
    box.append(el("div", { id: "scan" }), shadow, bar);
    setStage(x);
  }
}
let had = null;
function arrive() {
  const g = app.game;
  const list = open(g).filter((x) => x.f);
  const keys = new Set(list.map((x) => x.key + x.f.at));
  const was = had && had.game === g ? had.keys : null;
  had = { game: g, keys };
  const x = was && !app.starting && list.find((y) => !was.has(y.key + y.f.at));
  if (!x || !moving() || app.full || app.panel || hq.settings.mini || document.hidden || root.classList.contains("small") || $("fly")) return;
  const team = (deptOfJob(x.room) || {}).id;
  const desk = $("desks").querySelector(`[data-team="${team}"]`) || $("dock").querySelector(`[data-team="${team}"]`);
  if (!desk) return;
  const a = desk.getBoundingClientRect();
  const b = $("screen").getBoundingClientRect();
  const z = b.width / $("screen").offsetWidth;
  const ghost = el("div", { id: "fly", class: "come" }, is3d(x.f) ? el("b", { text: "3D" }) : "");
  $("home").append(ghost);
  const go = () => {
    const c = ghost.getBoundingClientRect();
    const from = `translate(${(a.left + a.width / 2 - c.left - c.width / 2) / z}px,${(a.top + a.height / 2 - c.top - c.height / 2) / z}px)`;
    ghost.animate([{ transform: `${from} scale(.06)`, opacity: 0 }, { transform: `${from} translateY(-60px) scale(.3)`, opacity: 1, offset: 0.25 }, { transform: "none", opacity: 1, offset: 0.8 }, { transform: "scale(1.06)", opacity: 0 }], { duration: 900, easing: "cubic-bezier(.3,0,.2,1)" }).onfinish = () => {
      ghost.remove();
      const hit = $("count");
      if (!hit) return;
      hit.classList.add("hit");
      setTimeout(() => hit.classList.remove("hit"), 900);
    };
  };
  if (is3d(x.f)) return go();
  const img = el("img", { alt: "" });
  ghost.append(img);
  img.onload = go;
  preview(img, x.room, x.f);
  setTimeout(() => ghost.isConnected && !ghost.getAnimations().length && ghost.remove(), 4000);
}
function drawTiles() {
  const { items } = current();
  const box = $("tiles");
  if (!items.length || app.full) app.tray = false;
  box.hidden = !app.tray;
  root.classList.toggle("tray", app.tray);
  if ($("count")) $("count").setAttribute("aria-expanded", String(app.tray));
  if (!app.tray) return (box.sign = "");
  if (same(box, [app.game.id, app.key, items.map((x) => [x.key, x.mark, x.f && x.f.at])])) return;
  const fresh = !box.childElementCount || box.dataset.game !== app.game.id || box.dataset.shut === "yes";
  box.dataset.game = app.game.id;
  box.dataset.shut = "no";
  const at = box.scrollTop;
  const tile = (x, i) => {
    const b = el("button", { type: "button", class: "tile" + (x.key === app.key ? " on" : "") + (x.mark ? (x.mark.ok ? " is-good" : " is-change") : ""), title: x.as || x.room.state.job.title, "aria-pressed": String(x.key === app.key), onclick: () => (reset(), (app.key = x.key), (app.tray = false), face.work(), $("screen").focus({ preventScroll: true })) }, x.f ? thumbPic(x.room, x.f) : el("span", { class: "pic solid", text: x.change ? "Code" : "Files" }), el("span", { class: "under" }, el("span", { text: nameOf(x) }), x.mark ? el("span", { text: x.mark.ok ? "Done" : "Change" }) : ""));
    b.style.setProperty("--i", fresh ? Math.min(i, 14) : 0);
    return b;
  };
  let n = 0;
  const jobs = [...new Set(items.map((x) => x.room))];
  box.classList.toggle("opening", fresh);
  box.replaceChildren(el("div", { class: "ends" }, el("h2", { text: `${items.filter((x) => !x.mark).length} to look at` }), square("x", "Close", () => face.tray(false))), ...jobs.flatMap((room) => {
    const list = items.filter((x) => x.room === room);
    return [el("div", { class: "ends" }, el("h3", { text: room.state.job.title }), list.filter((x) => !x.mark).length > 1 ? button("All look good", () => approveAll(room), "quiet", "check") : ""), el("div", { class: "row" }, ...list.map((x) => tile(x, n++)))];
  }));
  box.scrollTop = at;
}
const SEATS = { head: [652, 572, 620, 262], art: [56, 584, 272, 172], modeling: [1590, 584, 108, 172], animation: [1738, 584, 116, 172] };
const FACES = { head: [0, 1], art: [2, 3], modeling: [4], animation: [5], vfx: [6], ui: [7] };
const faceOf = (id) => FACES[id] || [8 + (Math.max(0, teams(app.game).filter((d) => !FACES[d.id]).findIndex((d) => d.id === id)) % 4)];
const faces = (id) => el("span", { class: "faces", "aria-hidden": "true" }, ...faceOf(id).map((n) => {
  const f = el("i", { class: n < 2 ? "hero" : n > 5 ? "more" : "" });
  f.style.setProperty("--f", n > 5 ? n - 6 : n);
  return f;
}));
const openChat = (id) => (id === "head" ? face.room(app.game) : face.team(id));
function chatsOf(g) {
  const asks = (list) => list.reduce((n, x) => n + x.state.needs.filter((y) => !/^(look|approve)$/.test(y.kind || "")).length, 0);
  const note = (list, calm) => {
    const q = asks(list);
    const n = list.reduce((sum, x) => sum + (x.news || 0), 0);
    return q ? (q === 1 ? "Has a question" : `Has ${q} questions`) : n ? `${n} new` : calm;
  };
  return [{ id: "head", name: "Head developer", on: Boolean(g.busy), loud: asks([g]) > 0 || g.news > 0, text: g.busy ? (g.live && g.live.text ? "Writing" : "Thinking") : note([g], "Claude and Codex"), part: 0 }, ...teams(g).map((d) => {
    const t = teamState(g, d.id);
    const list = jobsOf(g, d.id);
    const on = t.kind === "busy";
    return { id: d.id, name: d.name, on, loud: asks(list) > 0 || list.some((x) => x.news), text: on ? cap(t.count || t.text) : note(list, t.kind === "stopped" ? t.text : "Free"), part: on ? t.part : 0 };
  })];
}
function chatTab(c, i, now) {
  const b = el("button", { type: "button", class: "chattab" + (c.on ? " is-on" : "") + (c.loud ? " is-loud" : "") + (now ? " on" : ""), "data-team": c.id, title: i < 9 ? `${c.name} (${i + 1})` : c.name, "aria-current": now ? "true" : null, onclick: () => openChat(c.id) }, faces(c.id), el("span", { class: "who" }, el("b", { text: c.name }), el("small", { text: c.text })), c.on ? el("span", { class: "live", "aria-label": "Working" }) : c.loud ? el("span", { class: "dot", "aria-label": "Something new" }) : "", c.part ? meter(c.part, `${c.name}: ${c.text}`) : "");
  return b;
}
const slid = {};
function chatRow(spot, now) {
  const [head, ...list] = chatsOf(app.game);
  const run = el("div", { class: "run" }, ...list.map((c, i) => chatTab(c, i + 1, c.id === now)), el("button", { type: "button", class: "chattab add", title: "Add a team", "aria-label": "Add a team", onclick: () => openNewDept(app.game) }, ico("plus", 26)));
  const slide = (n) => run.scrollBy({ left: n * Math.max(220, run.clientWidth * 0.7), behavior: moving() ? "smooth" : "auto" });
  const before = square("left", "Teams before these", () => slide(-1));
  const after = square("right", "More teams", () => slide(1));
  const ends = () => {
    slid[spot] = run.scrollLeft;
    before.hidden = run.scrollLeft < 6;
    after.hidden = run.scrollLeft + run.clientWidth > run.scrollWidth - 6;
  };
  run.onscroll = ends;
  run.addEventListener("wheel", (e) => {
    if (run.scrollWidth <= run.clientWidth) return;
    e.preventDefault();
    run.scrollLeft += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  }, { passive: false });
  let set = false;
  new ResizeObserver(() => {
    if (!set && run.clientWidth) {
      set = true;
      run.scrollLeft = slid[spot] || 0;
      const on = run.querySelector(".on");
      if (on && (on.offsetLeft < run.scrollLeft + 40 || on.offsetLeft + on.offsetWidth > run.scrollLeft + run.clientWidth - 40)) run.scrollLeft = on.offsetLeft - (run.clientWidth - on.offsetWidth) / 2;
    }
    ends();
  }).observe(run);
  return [chatTab(head, 0, now === "head"), el("div", { class: "slide" }, run, before, after)];
}
function drawDesks() {
  const g = app.game;
  const list = chatsOf(g);
  if (same($("dock"), [g.id, list])) return;
  $("dock").replaceChildren(...chatRow("home" + g.id, ""));
  $("desks").replaceChildren(...list.filter((c) => SEATS[c.id]).map((c) => {
    const [x, y, w, h] = SEATS[c.id];
    const b = el("button", { type: "button", class: "seat", "data-team": c.id, tabindex: "-1", "aria-label": `Open the ${c.name} chat`, onclick: () => openChat(c.id) }, el("span", { text: c.name }));
    Object.assign(b.style, { left: `calc(var(--left) + ${x}px)`, top: y + "px", width: w + "px", height: h + "px" });
    b.onpointerenter = b.onpointerleave = (e) => $("dock").querySelector(`[data-team="${c.id}"]`)?.classList.toggle("hint", e.type === "pointerenter");
    return b;
  }));
}
function bubbleText(g) {
  if (g.busy && g.live) return g.live.text ? "One second, I'm writing you back." : "Thinking about it.";
  if (greeting) return greeting;
  if (g.jobs.some((j) => j.busy)) return "The crew is on it. I'll show you when something is done.";
  return "Ready when you are. What are we making?";
}
let greeting = "";
let quiet = 0;
function drawBubble() {
  const g = app.game;
  $("bubble").hidden = !look.bubbles;
  const text = bubbleText(g);
  if (text !== greeting) greeting = "";
  if (!look.bubbles || same($("bubble"), [g.id, text])) return;
  $("bubble").replaceChildren(el("b", { text: "Head developer" }), text);
  $("bubble").classList.remove("gone");
  clearTimeout(quiet);
  if (!/writing|Thinking/.test(text)) quiet = setTimeout(() => $("bubble").classList.add("gone"), 9000);
}
function fly(kind) {
  const from = $("show");
  if (!from || !moving() || app.full || root.classList.contains("small")) return;
  app.flew = true;
  const ghost = from.cloneNode(true);
  ghost.id = "fly";
  if (from.classList.contains("deep")) ghost.replaceChildren(el("img", { alt: "", src: viewer.stage ? viewer.stage.shot() : "" }));
  ghost.className = "";
  const [left, top, wide, tall] = [$("screen").offsetLeft + from.offsetLeft, $("screen").offsetTop + from.offsetTop, from.offsetWidth, from.offsetHeight];
  Object.assign(ghost.style, { left: left + "px", top: top + "px", width: wide + "px", height: tall + "px" });
  $("home").append(ghost);
  const tube = $("tube").firstChild;
  const team = current().item && (deptOfJob(current().item.room) || {}).id;
  const desk = $("desks").querySelector(`[data-team="${team}"]`) || $("desks").querySelector("[data-team=art]");
  const x = (kind === "good" ? 36 + tube.offsetWidth : desk.offsetLeft + desk.offsetWidth / 2) - left - wide / 2;
  const y = (kind === "good" ? 68 : desk.offsetTop + desk.offsetHeight / 2) - top - tall / 2;
  const path = [{ transform: "none", opacity: 1, filter: "none" }, { transform: kind === "good" ? "scale(.94)" : "rotate(-1.5deg) scale(.94)", opacity: 1, offset: 0.22 }, { transform: `translate(${x}px,${y}px) scale(.03)`, opacity: 0.9 }];
  const run = ghost.animate(path, { duration: kind === "good" ? 620 : 680, easing: "cubic-bezier(.5,0,.3,1)" });
  const hit = kind === "good" ? $("tube") : $("dock").querySelector(`[data-team="${desk.dataset.team}"]`);
  run.onfinish = () => {
    ghost.remove();
    if (!hit) return;
    hit.classList.remove("hit");
    void hit.offsetWidth;
    hit.classList.add("hit");
    setTimeout(() => hit.classList.remove("hit"), 900);
  };
}
$("bubble").onclick = () => face.room(app.game);
$("tube").onclick = () => openCount(app.game);

const zoom = { by: 1, x: 0, y: 0, img: null };
function place() {
  const { img } = zoom;
  if (!img || !img.naturalWidth) return;
  img.style.transform = `translate(${zoom.x - (img.naturalWidth * zoom.by) / 2}px,${zoom.y - (img.naturalHeight * zoom.by) / 2}px) scale(${zoom.by})`;
  if ($("zoomAt")) $("zoomAt").textContent = Math.round(zoom.by * unit() * 100) + "%";
}
const unit = () => Number($("app").style.zoom) || 1;
const fitBy = () => {
  const b = $("look");
  return Math.min((b.clientWidth - 88) / zoom.img.naturalWidth, (b.clientHeight - 290) / zoom.img.naturalHeight);
};
const zoomFit = () => (Object.assign(zoom, { by: fitBy(), x: 0, y: -12 }), place());
function zoomTo(by, x = 0, y = 0) {
  const next = Math.min(8, Math.max(0.05, by));
  const k = next / zoom.by;
  Object.assign(zoom, { by: next, x: x - (x - zoom.x) * k, y: y - (y - zoom.y) * k });
  place();
}
function drawFull() {
  const box = $("full");
  if (box.hidden !== !app.full) {
    box.hidden = !app.full;
    closeStage();
    $("screen").sign = box.sign = "";
    if ($("show")) $("show").remove();
    if (scene) scene.wake();
  }
  if (!app.full) return;
  const { items, at, item: x } = current();
  if (!x || (!x.f && !x.change)) {
    app.full = false;
    return face.work();
  }
  if (x.change) return drawChange(x, items, at);
  const key = x.key + x.f.at + (app.mode === "draw" ? "draw" : "");
  if (same(box, [key, app.mode, app.reel, x.mark, canUndo(x), items.length, at])) return;
  const old = $("look");
  const deep = is3d(x.f);
  const keep = old && old.key === key ? old : null;
  const name = nameOf(x);
  const foot = el("div", { class: "glass foot" });
  let view = keep;
  if (!keep) {
    closeStage();
    view = el("div", { id: "look", tabindex: "-1" });
    view.key = key;
  }
  const side = deep && app.mode !== "draw" ? (keep && $("clips")) || el("div", { id: "clips", class: "glass" }) : "";
  const more = side ? (keep && $("parts")) || el("details", { id: "parts", class: "glass", hidden: true }) : "";
  const changing = app.mode === "change" || app.mode === "draw";
  const head = el("div", { class: "head" }, act("left", "Back (Esc)", () => face.small(), "", "Back"), el("div", { class: "words" }, el("h2", { text: name }), el("span", { id: "about", text: `${at + 1} of ${items.length}. ${x.room.state.job.title}${x.mark && x.mark.note ? `. ${x.mark.note}` : ""}` })), ...(items.length > 1 ? [act("left", "Previous", () => go(-1)), act("right", "Next", () => go(1))] : []), ...(changing ? [] : choicesFor(x)));
  if (changing) foot.append(...changeRow(x, "full"));
  else if (!deep) foot.append(el("span", { class: "name", id: "fileInfo", text: x.as || x.f.name }), square("minus", "Zoom out", () => zoomTo(zoom.by / 1.3), 24), el("b", { class: "at", id: "zoomAt" }), square("plus", "Zoom in", () => zoomTo(zoom.by * 1.3), 24), button("Fit", zoomFit), button("Actual size", () => (Object.assign(zoom, { by: 1 / unit(), x: 0, y: 0 }), place())), x.mark ? "" : button("Draw on it", () => startDraw(x)));
  else foot.append(el("span", { class: "name", id: "fileInfo", text: x.as || x.f.name }), x.mark ? "" : button("Draw on it", () => startDraw(x)));
  box.replaceChildren(view, side, more, head, foot);
  const info = (text) => $("fileInfo") && ($("fileInfo").textContent = `${(x.as || x.f.name).split("/").pop()}, ${text}`);
  if (keep) {
    if (zoom.img && zoom.img.naturalWidth && !deep) {
      place();
      info(`${zoom.img.naturalWidth} x ${zoom.img.naturalHeight}`);
    }
    if (viewer.stage && deep) info(viewer.stage.facts);
    return;
  }
  zoom.img = null;
  if (app.mode === "draw") {
    view.append(el("p", { class: "soft", text: "Loading the picture" }));
    (app.shot ? Promise.resolve(app.shot) : picture(`${x.room.P.work}/${x.f.name}`, String(x.f.at || ""))).then(async (url) => {
      const sheet = drawOver(url);
      app.sheet = sheet;
      await sheet.ready;
      view.replaceChildren(sheet.node);
    }).catch((err) => view.replaceChildren(el("p", { class: "soft", text: "This can't be drawn on: " + hide(err.message) })));
    return;
  }
  if (deep) {
    put3d(x.room, x.f, view).then((stage) => {
      if (!stage) return;
      drawClips(stage, side);
      drawParts(stage, more);
      info(stage.facts);
    });
    return;
  }
  const img = wholePic(x.room, x.f, name);
  zoom.img = img;
  img.draggable = false;
  img.onload = () => {
    zoomFit();
    info(`${img.naturalWidth} x ${img.naturalHeight}`);
  };
  view.append(img);
  view.onwheel = (e) => {
    const b = view.getBoundingClientRect();
    const u = b.width / view.clientWidth;
    zoomTo(zoom.by * Math.exp(-e.deltaY * 0.0014), (e.clientX - b.left - b.width / 2) / u, (e.clientY - b.top - b.height / 2) / u);
  };
  view.onpointerdown = (e) => {
    const u = view.getBoundingClientRect().width / view.clientWidth;
    const from = [e.clientX, e.clientY, zoom.x, zoom.y];
    view.setPointerCapture(e.pointerId);
    view.onpointermove = (m) => {
      Object.assign(zoom, { x: from[2] + (m.clientX - from[0]) / u, y: from[3] + (m.clientY - from[1]) / u });
      place();
    };
    view.onpointerup = view.onpointercancel = () => (view.onpointermove = null);
  };
  if (!document.activeElement || document.activeElement === document.body) view.focus();
}
const seconds = (n) => n.toFixed(2) + " s";
function drawClips(stage, side) {
  const now = stage.now();
  const at = el("span");
  const play = button("Play", () => (stage.pause(), follow()), "", "play");
  const step = (way) => (stage.nudge(way), follow());
  const bar = el("input", { type: "range", id: "time", min: 0, max: now.long, step: 0.001, "aria-label": "Time", oninput: () => (stage.seek(Number(bar.value)), follow()), onpointerup: () => bar.blur(), onkeydown: (e) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!way) return;
    e.preventDefault();
    step(way);
  } });
  let was = null;
  const follow = () => {
    const n = stage.now();
    bar.value = n.time;
    bar.style.setProperty("--v", (n.time / (n.long || 1)) * 100 + "%");
    at.textContent = seconds(n.time);
    if (was === n.playing) return;
    was = n.playing;
    play.replaceChildren(ico(was ? "pause" : "play", 22), was ? "Pause" : "Play");
  };
  side.replaceChildren(
    el("h3", { text: "Animations" }),
    stage.clips.length ? el("div", { class: "list" }, ...stage.clips.map((c) => el("button", { type: "button", class: "line clipb" + (c.name === now.clip ? " on" : ""), "aria-pressed": String(c.name === now.clip), onclick: () => (stage.play(c.name), drawClips(stage, side)) }, ico("play", 26), el("span", { text: c.name }), el("small", { text: c.long.toFixed(1) + " s" })))) : el("small", { text: "This model has no animations in it." }),
    ...(now.clip ? [
      el("div", { class: "ends" }, at, el("small", { text: seconds(now.long) })),
      bar,
      el("div", { class: "playing" }, square("before", "One frame back (,)", () => step(-1)), play, square("after", "One frame forward (.)", () => step(1))),
      seg("Speed", [[0.25, "0.25x"], [0.5, "0.5x"], [1, "Normal"]], now.rate, (v) => stage.speed(v)),
      pages.flip("Keep looping", "", now.again, (on) => stage.loops(on))
    ] : []),
    el("h3", { text: "Angle" }),
    el("div", { class: "angles" }, ...stage.angles.map((a) => button(a, () => stage.turn(a))))
  );
  stage.tell(now.clip ? follow : null);
  if (now.clip) follow();
}
function drawParts(stage, box) {
  let lit = -1;
  const list = el("div", { class: "list" });
  const fill = () => list.replaceChildren(...stage.parts.map((p, i) => el("button", { type: "button", class: "line partb", title: p.name, "aria-pressed": "false", onclick: () => {
    lit = i === lit ? -1 : i;
    stage.light(lit);
    [...list.children].forEach((b, n) => {
      b.classList.toggle("on", n === lit);
      b.setAttribute("aria-pressed", String(n === lit));
    });
  } }, el("span", { text: p.name }), el("small", { text: p.triangles.toLocaleString() }))));
  box.replaceChildren(el("summary", {}, el("h3", { text: "Details" }), ico("down", 24)), el("div", { class: "inside" },
    stage.bones ? pages.flip("Rig", stage.bones === 1 ? "1 bone" : `${stage.bones} bones`, false, (on) => stage.showBones(on)) : el("small", { text: "This model has no rig." }),
    pages.flip("Wireframe", "", false, (on) => stage.showWire(on)),
    el("div", { class: "ends" }, el("h3", { text: "Parts" }), el("small", { text: "Triangles" })),
    list
  ));
  box.ontoggle = () => {
    app.details = box.open;
    if (box.open && !list.firstChild) fill();
  };
  box.hidden = false;
  box.open = Boolean(app.details);
}

const nearEnd = () => !$("feed") || $("feed").scrollHeight - $("feed").scrollTop - $("feed").clientHeight < 140;
const toEnd = () => $("feed") && ($("feed").scrollTop = $("feed").scrollHeight);
function shots(g, list, small) {
  return el("div", { class: "shots" + (small ? " small" : "") }, ...list.map((p) => {
    const img = preview(el("img", { alt: "Picture you added" }), { P: { work: g.P.pics, data: g.P.data } }, { name: p, at: 1, size: 0 });
    const stay = nearEnd();
    img.onload = () => stay && toEnd();
    return el("button", { type: "button", class: "shot", title: "Open it", onclick: () => {
      const big = el("img", { alt: "Picture you added" });
      picture(g.P.pics + "/" + p).then((src) => (big.src = src), () => (big.alt = "This picture is gone"));
      dialog("noteBox", "Picture", el("div", { class: "mid big" }, big), [button("Show in folder", () => hq.desktop.shell.showItemInFolder(back(g.P.pics + "/" + p)).catch(() => {}))]);
    } }, img);
  }));
}
const clips = (g, list) => el("div", {}, ...list.map((v) => el("div", { class: "clip" }, el("div", { class: "ends" }, el("b", { text: v.name }), v.file ? button("Play", () => hq.desktop.shell.openPath(back(g.P.pics + "/" + v.file)).catch(() => {}), "quiet") : ""), el("small", { text: `${stamp(v.length)} long, ${v.count} frames` }), shots(g, v.sheets, true))));
function stepsOf(list, openNow) {
  if (!list || !list.length) return "";
  if (openNow) return el("div", { class: "steps" }, ...list.slice(-6).map((s) => el("div", { text: s })));
  return el("details", { class: "steps" }, el("summary", { text: list.length === 1 ? list[0] : `${list.length} steps` }), ...(list.length > 1 ? list.map((s) => el("div", { text: s })) : []));
}
const bubble = (kind, name, role, ...inner) => el("article", { class: "msg " + kind }, el("b", {}, name, role ? el("span", { text: " " + role }) : ""), ...inner.filter(Boolean));
function workCard(g, entry) {
  const room = g.jobs.find((j) => j.id === entry.room);
  const last = [...g.log].reverse().find((e) => e.room === entry.room) === entry;
  const card = el("div", { class: "body" }, el("p", { text: entry.text }));
  if (!room || !last) return card;
  const j = room.state.job;
  const names = new Map((room.state.saved || []).map((x) => [x.as, x.file]));
  const files = (entry.made || []).map((as) => room.files.find((f) => f.name === names.get(as))).filter((f) => f && seen(f));
  if (files.length) card.append(el("div", { class: "thumbs" }, ...files.slice(0, 12).map((f) => thumb(room, f, j.done && !j.ok ? () => face.looks(looksOf(room).find((x) => x.f === f) || room) : null))));
  if (!entry.look) return card;
  if (codes(room) && j.done && j.change) {
    const c = j.change;
    if (j.ok) card.append(el("small", { text: c.state === "in" ? "You put this in and said it's good." : "You left this out." }));
    else card.append(el("div", { class: "choices" }, button(c.state === "in" ? "Open the change" : "Read the change", () => face.big(looksOf(room)[0], "wait"), "main"), el("small", { text: c.state === "in" ? "It's in Studio. Save it there with Ctrl+S." : "It isn't in Studio yet." })));
    return card;
  }
  if (j.ok) card.append(el("small", { text: "You approved this." }));
  else if (!j.done && !(paints(room) && waitingLooks(g).includes(room))) card.append(el("div", { class: "ends" }, el("small", { text: room.busy ? "Being changed right now." : "Being changed." }), button("Open the job", () => face.room(room))));
  else card.append(el("div", { class: "choices" }, button("Looks good", () => approve(room), "main"), button("Go through them", () => face.looks(room)), button("Ask for changes", () => face.write(g, `Change this in "${j.title}": `, "head"))));
  return card;
}
const drawCards = once(() => {
  const g = feedRoom();
  if (g && !g.job) for (const old of $("feed").querySelectorAll(".work")) {
    const card = workCard(g, old.entry);
    const now = old.querySelector(".body");
    if (card.textContent !== now.textContent || card.querySelectorAll(".thumb").length !== now.querySelectorAll(".thumb").length) now.replaceWith(card);
  }
}, 150);
const ORDERS = /^[ \t]*\**@(Approve|Goal|Count|Reached|Stop|Agree)\b.*$/gim;
function planText(text) {
  const goal = (text.match(/^[ \t]*\**@Goal\**:?[ \t]+(.+)$/im) || [])[1];
  const blocks = text.match(/^(`{3,}|~{3,})(?:plan|job)[ \t]*\n[\s\S]*?\n\1[ \t]*$/gm) || [];
  return [goal ? `**Goal:** ${goal}` : "", ...blocks].filter(Boolean).join("\n\n");
}
const without = (text) => text.replace(/^(`{3,}|~{3,})(?:plan|job)[ \t]*\n[\s\S]*?\n\1[ \t]*$/gm, "").trim();
function nodesOf(g, entry, before) {
  if (entry.quiet) return [];
  const wiki = (t) => openWiki(t, homeOf(g));
  const out = !before || dayOf(before.at) !== dayOf(entry.at) ? [el("div", { class: "day", text: dayOf(entry.at) })] : [];
  const time = clock(entry.at);
  if (entry.who === "app") {
    const box = el("div", { class: "note" });
    if (entry.note) box.append(el("details", {}, el("summary", { text: entry.text }), el("pre", { text: entry.note })));
    else box.append(entry.text);
    if (entry.signIn && hq.signed[entry.signIn] === false) box.append(el("br"), button(`Sign in to ${NAMES[entry.signIn]}`, () => face.show("settings", "links"), "", "spark"));
    out.push(box);
  } else if (entry.who === "job") {
    if (entry.frames) out.push(el("div", { class: "note" }, entry.text, entry.pics ? shots(g, entry.pics, true) : ""));
    else if (entry.room) {
      const card = bubble("work", "Ready", time, workCard(g, entry));
      card.entry = entry;
      out.push(card);
    } else if (g.job) out.push(bubble("job", "Job", time, el("div", { class: "body" }, el("details", { open: entry.text.length < 260 }, el("summary", { text: "What to do" }), rich(entry.text, wiki)))));
    else out.push(el("div", { class: "note", text: entry.text }));
  } else if (entry.who === "plan") {
    out.push(bubble("plan", "The plan", entry.by, el("div", { class: "body" }, rich(planText(entry.text), wiki))));
  } else if (entry.who === "cayden" || entry.who === "test") {
    const own = (entry.pics || []).filter((p) => !(entry.videos || []).some((v) => v.sheets.includes(p)));
    out.push(bubble(entry.who === "test" ? "mine check" : "mine", entry.who === "test" ? "Check-up" : "You", time + (entry.to && !/^(both|head)$/.test(entry.to) && !paints(g) ? `, to ${NAMES[entry.to]}` : ""), el("div", { class: "body" }, own.length ? shots(g, own) : "", entry.videos ? clips(g, entry.videos) : "", entry.text ? rich(entry.text, wiki) : "")));
  } else {
    const more = !out.length && before && before.who === entry.who && entry.at - before.at < 3e5 && !entry.draft;
    const plainText = g.job ? entry.text.replace(/^[ \t]*\**@Done\**\.?[ \t]*$/gim, "") : entry.text.replace(ORDERS, "").replace(/^([ \t]*\**)@Rest\**:?[ \t]+/gim, "$1");
    const shown = (entry.draft ? without(plainText) : entry.stopped && plainText.length > 1200 ? plainText.slice(0, 1200) + " ..." : plainText).trim();
    const files = g.job ? (entry.files || []).filter((f) => seen({ name: f })) : [];
    const find = (name) => (g.files || []).find((f) => f.name === name) || { name };
    const whole = files.length === 1 && !is3d({ name: files[0] });
    const body = el("div", { class: "body" }, stepsOf(entry.steps), shown ? rich(shown, wiki) : whole && !entry.text ? el("p", { text: `${files[0].split("/").pop().replace(/\.[^.]+$/, "")} is done.` }) : entry.draft ? el("p", { text: "I wrote a first plan." }) : "", files.length && !whole ? el("div", { class: "thumbs" }, ...files.slice(0, 12).map((name) => thumb(g, find(name)))) : "");
    const pic = whole ? el("button", { type: "button", class: "wholepic", title: files[0], onclick: () => {
      const x = looksOf(g).find((y) => y.f && y.f.name === files[0]);
      if (x && waiting(homeOf(g)).some((y) => y.key === x.key)) face.looks(x);
      else thumb(g, find(files[0])).click();
    } }, wholePic(g, find(files[0]), files[0])) : "";
    const node = bubble(entry.who + (more ? " more" : ""), NAMES[entry.who], `${time}${entry.draft ? ", first draft" : ""}${entry.stopped ? ", stopped" : ""}`, pic, body.childElementCount ? body : "", entry.text ? copyButton(() => entry.text) : "");
    if (more) node.firstChild.remove();
    out.push(node);
  }
  return out;
}
function liveNode(g) {
  const l = g.live;
  if (!l) return null;
  const doing = g.job && paints(g) && /making (.+), \d+ of/.exec(g.doing || "");
  return el("article", { id: "live", class: "msg " + l.who }, el("b", { text: NAMES[l.who] }), l.text || l.steps.length ? el("div", { class: "body" }, stepsOf(l.steps, true), l.text ? rich(l.text, openWiki) : "") : "", el("div", { class: "now" }, el("span", { class: "bars" }, el("i"), el("i"), el("i")), doing ? `Codex is drawing the ${doing[1]}` : g.doing && g.doing !== "Working" ? g.doing : `${NAMES[l.who]} is ${l.text ? "writing" : "thinking"}`));
}
const drawLive = once(() => {
  const g = feedRoom();
  if (!g || !$("feed")) return;
  const stay = nearEnd();
  const old = $("live");
  const next = liveNode(g);
  if (old && next) old.replaceWith(next);
  else if (next) $("feed").append(next);
  else if (old) old.remove();
  if (stay) toEnd();
}, 60);
function hello(g) {
  if (g === hq.test) return el("p", { class: "soft", text: "What they say during the check-up shows up here." });
  if (g.job) return el("p", { class: "soft", text: "Nothing here yet." });
  const picks = commands().flatMap((c) => c.list).filter((c) => c.start);
  return el("div", { id: "hello" }, el("h2", { text: "What are we working on?" }), el("p", { class: "soft", text: g.notes ? "Claude and Codex plan together and give the teams their jobs. They can read this game's notes, so you don't have to explain where things are." : "This game has no notes folder yet. Pick one, so Claude and Codex know what they're working on." }), g.notes ? "" : el("p", {}, button("Pick its notes folder", () => openGame(g), "main")), el("div", { id: "starters" }, ...picks.map((c) => el("button", { type: "button", class: "alt", onclick: c.run }, el("b", { text: c.name }), el("small", { text: c.text })))));
}
function studioBox(g, kind, list, again) {
  const help = studioHelp(g, kind);
  const keys = list.map((w) => JSON.stringify(w));
  const apart = list.filter((w, i) => keys.indexOf(keys[i]) === i);
  return el("section", { class: "card", id: "studioHelp" }, el("h3", { text: "Roblox Studio" }), el("p", { text: help.text }), help.steps.length > 1 ? el("ol", {}, ...help.steps.map((t) => el("li", { text: t }))) : help.steps.length ? el("p", { text: help.steps[0] }) : "", /pick|two/.test(kind) && apart.length === list.length ? el("div", { class: "choices" }, ...list.map((w) => button(w.name, () => pickWindow(g, w).then(again)))) : "", el("div", { class: "choices" }, button("Try again", again, /pick|two/.test(kind) ? "" : "main"), button("Connection settings", () => face.show("settings", "app"), "quiet")));
}
function freeTeam(d) {
  if (d.kind === "script" && !hq.links.Roblox_Studio) return el("div", { id: "free" }, faces(d.id), el("h2", { text: `${d.name} needs Roblox Studio` }), studioBox(app.game, "off", [], () => findStudio(true).then(() => fillFeed())));
  return el("div", { id: "free" }, faces(d.id), el("h2", { text: `${d.name} is free` }), el("p", { class: "soft", text: `${d.does}. Write below what you need, and the head developer gives it to this team.` }), el("div", { class: "choices" }, button("New job here", () => openJob(app.game, { title: "", kind: d.kind, dept: d.id, save: "", brief: "" }, null, true), "main", "plus"), button("Rules and models", () => openDept(app.game, d.id))));
}
function fillFeed() {
  const g = feedRoom();
  const box = $("feed");
  if (box && app.panel === "chat" && app.teamOpen) return box.replaceChildren(freeTeam(deptOf(app.game, app.teamOpen)));
  if (!g || !box) return;
  const list = g.log;
  const from = all ? 0 : Math.max(0, list.length - SHOWN);
  const nodes = [];
  if (from) nodes.push(button(`Show ${from} earlier messages`, () => ((all = true), fillFeed()), "quiet"));
  if (!list.length) nodes.push(hello(g));
  for (let i = from; i < list.length; i++) nodes.push(...nodesOf(g, list[i], list[i - 1]));
  const live = liveNode(g);
  if (live) nodes.push(live);
  box.replaceChildren(...nodes);
  toEnd();
}
const feedBox = () => el("div", { id: "feed", tabindex: "0", "aria-label": "Chat" });

function chatHead() {
  const g = app.chat;
  const game = app.game;
  const team = g.job ? deptOfJob(g) || { id: "", name: "Job" } : app.teamOpen ? deptOf(game, app.teamOpen) : null;
  const tabs = chatRow("chat" + game.id, team ? team.id : "head");
  const top = el("div", { class: "ends" }, el("div", { id: "rooms" }, ...tabs), square("x", "Close", () => face.close()));
  if (!team) return [top, el("div", { class: "top" }, el("small", { id: "roomNote", text: g.busy ? g.doing || "Working" : "Claude and Codex plan together here and give the teams their jobs." }))];
  const jobs = jobsOf(game, team.id);
  const pickable = jobs.filter((j) => !isClosed(j) || j.news || j === g).reverse();
  const pick = pickable.length > 1 ? el("div", { class: "jobpick", role: "group", "aria-label": "Jobs of this team" }, ...pickable.map((j) => el("button", { type: "button", class: "alt btn" + (j === g ? " on" : ""), title: j.state.job.title, onclick: () => face.room(j) }, j.state.job.title, j.news && j !== g ? el("span", { class: "count", text: j.news }) : ""))) : "";
  if (!g.job) return [top];
  const j = g.state.job;
  const note = g.resting ? g.doing : g.busy ? "Working right now. You can watch or tell them something." : codes(g) && j.done && j.change ? { ready: "Written. Read the change, then put it in.", in: j.ok ? "In Studio, and you said it's good." : "In Studio. Look at it there, then say if it's good.", left: "You left this out." }[j.change.state] : j.ok ? "Done, and you approved it." : j.done ? (waitingLooks(game).includes(g) ? "Done. It's waiting for your yes." : "Done.") : j.studio ? "Waiting for your game in Studio." : "Stopped. Press Carry on when you're ready.";
  return [top, el("div", { class: "top" }, el("small", { id: "roomNote", text: note }), pick), jobBox(g)];
}
const BITS = { wait: ["next", ""], look: ["ready", "is-look"], ok: ["approved", "is-done"], failed: ["didn't work", "is-bad"] };
function jobBox(g) {
  const j = g.state.job;
  const list = j.items || [];
  const made = list.filter((x) => !/wait|failed/.test(x.state)).length;
  const now = g.busy && !g.resting ? j.now : "";
  const bits = list.length ? list.map((x) => {
    const on = x.state === "wait" && x.name === now;
    const [text, kind] = on ? ["drawing", "is-on"] : x.state === "wait" && !g.busy ? ["not made", ""] : BITS[x.state];
    return el("span", { class: kind }, x.name, el("small", { text }));
  }) : codes(g) ? (j.scripts || []).map((x) => el("span", { class: x.now && !x.want ? "is-done" : "is-look" }, x.name, el("small", { text: x.now && !x.want ? "in Studio" : x.made ? "new" : "in work" }))) : [...new Set((g.state.saved || []).map((x) => x.as.split("/")[0]))].map((name) => el("span", { class: j.ok ? "is-done" : "is-look" }, name, el("small", { text: j.ok ? "approved" : "saved" })));
  const count = list.length ? `${made} of ${list.length}` : savedCount(g);
  const toggle = g.busy ? button("Stop", () => stopOne(g)) : list.some((x) => x.state === "failed") ? button("Try again", () => resume(g), "main") : j.done || j.studio ? "" : button("Carry on", () => resume(g), "main");
  if (toggle) toggle.id = "jobStop";
  return el("div", { id: "job", class: "glass" }, el("div", { class: "ends" }, el("b", { class: "name", id: "jobName", text: j.title }), el("span", { class: "soft", text: count }), toggle), list.length ? meter((made + (now ? 0.4 : 0)) / list.length, `${made} of ${list.length} made`) : "", bits.length && (g.busy || list.some((x) => x.state === "failed")) ? el("div", { class: "bits" }, ...bits) : "", el("div", { class: "choices" }, waitingLooks(app.game).includes(g) ? (codes(g) ? button(j.change && j.change.state === "in" ? "Open the change" : "Read the change", () => face.big(looksOf(g)[0], "wait"), "main") : button("Go through them", () => face.looks(g), "main")) : "", codes(g) ? "" : button("Files", () => ((filesNow = openFiles(g)), refreshFiles(g)), "quiet"), button("What to do", () => openBrief(g), "quiet")), !g.busy && j.studio ? studioBox(g, j.studio.kind, j.studio.list, () => resume(g)) : "");
}
const signOf = (g) => [g.id, g.busy, g.doing, g.resting, g.job && [g.state.job.items, g.state.job.done, g.state.job.ok, g.state.job.hold, g.state.job.now, (g.state.saved || []).length, g.state.job.studio, g.state.job.scripts, g.state.job.change], app.teamOpen, chatsOf(app.game), app.game.jobs.map((j) => [j.id, j.busy, j.news, isClosed(j)])];
function drawChat(fresh) {
  let box = $("chat");
  if (!box || fresh) {
    box = el("aside", { id: "chat", class: "side", role: "dialog", "aria-label": "Chat" }, el("div", { id: "chatHead" }), feedBox(), el("div", { id: "say2" }));
    const form = $("composer");
    form.remove();
    $("panel").replaceChildren(box);
    $("say2").append(form);
    $("chatHead").replaceChildren(...chatHead());
    $("chatHead").sign = JSON.stringify(signOf(app.chat));
    fillFeed();
    $("message").focus();
    return;
  }
  if (!same($("chatHead"), signOf(app.chat))) $("chatHead").replaceChildren(...chatHead());
}

const PANELS = { guide: pages.guide, usage: pages.usage, needs: pages.needs, settings: pages.settings, jobs: pages.jobs, work: pages.allWork, notes: pages.notesPage };
const LIVE = { guide: () => hq.games.map((g) => [g.id, g.name, Boolean(g.icon), g.pixel, bellCount(g), g.news, Boolean(g.busy) || g.jobs.some((j) => j.busy)]), usage: () => [meterOf("claude"), meterOf("codex"), app.game.busy, app.game.live && app.game.live.who, app.game.state.agents, app.game.state.models], needs: () => [needsOf(app.game).map((n) => [n.id, n.text]), update.ready && update.ready.version, update.bad, update.busy, update.waiting, update.saved, hq.settings.later], jobs: () => [app.game.state.goal, auto(app.game), app.game.state.plans, app.game.state.depts, app.game.jobs.map((j) => [j.id, jobState(j), j.busy, j.state.job, j.files.length, (j.state.saved || []).length])], work: () => [app.game.jobs.map((j) => [j.id, j.state.job.ok, looksOf(j).map((x) => [x.key, x.mark, x.at, x.change && x.change.state])])], check: () => [hq.test.busy, hq.test.doing, hq.test.state.checks, app.starting], settings: () => [], notes: () => [] };
function drawPanel(force) {
  const name = app.panel;
  $("shade").hidden = !name;
  root.dataset.panel = name === "guide" ? "left" : name ? "right" : "";
  if (name) app.tray = false;
  else rouse();
  if (name !== "chat" && $("composer").parentNode !== $("bar")) $("bar").replaceChildren($("composer"));
  if (!name) return $("panel").replaceChildren();
  if (name === "chat") return drawChat(force);
  const sign = JSON.stringify([name, app.game.id, app.page[name], LIVE[name]()]);
  if (!force && $("panel").sign === sign && $("panel").childElementCount) return;
  const again = $("panel").last === name && $("panel").childElementCount;
  $("panel").sign = sign;
  $("panel").last = name;
  const scroll = again ? [".mid", ".float", "#games"].map((s) => [s, ($("panel").querySelector(s) || {}).scrollTop]) : [];
  const label = (d) => (d.querySelector("summary") || { textContent: "" }).textContent.replace(/\d+/g, "");
  const opened = again ? [...$("panel").querySelectorAll("details[open]")].map(label) : [];
  if (name === "check") {
    const feed = $("feed") && again ? $("feed") : feedBox();
    $("panel").replaceChildren(pages.check(feed));
    if (!again) fillFeed();
    else toEnd();
  } else $("panel").replaceChildren(PANELS[name]());
  const box = $("panel").firstElementChild;
  if (again) {
    box.style.animation = "none";
    for (const d of box.querySelectorAll("details")) if (opened.includes(label(d))) d.open = true;
    for (const [s, y] of scroll) if (y && box.querySelector(s)) box.querySelector(s).scrollTop = y;
    if (box.matches(".float")) for (const [s, y] of scroll) if (s === ".float" && y) box.scrollTop = y;
  } else {
    const first = box.querySelector(name === "guide" ? ".tile.on" : "button");
    if (first) first.focus({ preventScroll: true });
  }
}

const drawHome = () => {
  if (!app.game) return;
  drawTop();
  drawFull();
  drawScreen();
  drawTiles();
  drawDesks();
  drawBubble();
  arrive();
};
const soon = once(() => {
  if (!app.game) return;
  drawHome();
  drawPanel();
  if (filesNow) filesNow();
}, 70);
function drawStatus() {
  const g = target();
  if (!g) return;
  const busy = Boolean(g.busy);
  document.body.dataset.busy = busy ? "yes" : "no";
  $("stop").hidden = !busy || Boolean(g.job);
  const n = needsOf(g).length;
  const text = busy ? g.doing || "Working" : app.starting ? "Getting ready" : g.job ? jobState(g) : n ? `${n} waiting on you` : "Ready";
  if ($("status").textContent !== text) $("status").textContent = text;
}

function keepDraft() {
  const g = $("composer").room;
  if (g) drafts[g.id] = { text: $("message").value, pics };
}
function aim() {
  const g = target();
  const box = $("composer");
  if (box.room !== g) {
    keepDraft();
    box.room = g;
    const had = drafts[g.id] || { text: "", pics: [] };
    $("message").value = had.text;
    pics = had.pics;
    drawPics();
    closeMenu();
  }
  if (g.job) g.news = 0;
  if (app.panel === "chat" && !app.teamOpen) g.news = 0;
  const team = g.job ? (deptOfJob(g) || { name: "job" }).name : "";
  const to = toOf(g);
  $("message").placeholder = g.job ? `Tell the ${team} team something` : app.panel === "chat" && app.teamOpen ? `Tell the ${deptOf(g, app.teamOpen).name} team what you need` : to === "head" ? "Tell the head developer what you want" : `Message ${to === "both" ? "Claude and Codex" : NAMES[to]}`;
  const usual = to === (g.job ? (paints(g) ? "codex" : "claude") : "head");
  $("to").hidden = usual;
  $("to").replaceChildren(to === "both" ? "To both" : `To ${NAMES[to] || ""}`, " ", ico("x", 16));
  $("to").onclick = () => setTo(g, "");
  $("to").setAttribute("aria-label", "Send to the usual one again");
  grow();
  drawStatus();
}
const toOf = (g) => (paints(g) ? "codex" : codes(g) ? "claude" : app.to[g.id] || (g.job ? "claude" : "head"));
function setTo(g, value) {
  app.to[g.id] = value;
  if (!g.job) {
    hq.settings.to = { ...hq.settings.to, [g.id]: value };
    saveSettings();
  }
  aim();
  $("message").focus();
}

function morph(change) {
  if (!document.startViewTransition || !moving()) return change();
  const t = document.startViewTransition(async () => {
    change();
    const img = document.querySelector("#look>img") || document.querySelector("#show img");
    if (img && !(img.complete && img.naturalWidth)) await Promise.race([new Promise((r) => img.addEventListener("load", r, { once: true })), new Promise((r) => setTimeout(r, 400))]);
  });
  for (const p of [t.ready, t.finished, t.updateCallbackDone]) p.catch(() => {});
}
let still = 0;
const stir = () => {
  root.classList.remove("idle");
  rouse();
  clearTimeout(still);
  still = setTimeout(() => moving() && !app.panel && !app.full && !app.tray && !app.mode && !$("message").value && !document.querySelector("dialog[open]") && root.classList.add("idle"), 60000);
};
for (const n of ["pointermove", "pointerdown", "keydown", "wheel"]) addEventListener(n, stir, { passive: true });
stir();
Object.assign(face, {
  work() {
    drawHome();
    if (app.panel === "work") drawPanel();
  },
  cheer: () => scene && scene.cheer(),
  fly,
  tray(on) {
    app.tray = on;
    if (!on) $("tiles").dataset.shut = "yes";
    drawTiles();
    (on ? $("tiles").querySelector(".on, .tile") : $("screen"))?.focus({ preventScroll: true });
  },
  mini(on) {
    if (Boolean(hq.settings.mini) === on) return;
    const to = () => $("mini").getBoundingClientRect();
    const parts = () => [$("stage"), $("screen")].filter((n) => n.offsetWidth);
    const shrunk = (n, b) => {
      const a = n.getBoundingClientRect();
      const z = a.width / n.offsetWidth;
      return { transform: `translate(${(b.left + b.width / 2 - a.left - a.width / 2) / z}px,${(b.top + b.height / 2 - a.top - a.height / 2) / z}px) scale(.12)`, opacity: 0 };
    };
    const done = () => {
      hq.settings.mini = on;
      saveSettings();
      miniHad = 1e9;
    };
    reset();
    if (!moving()) return done(), drawHome();
    const opt = { duration: 420, easing: "cubic-bezier(.5,0,.2,1)" };
    if (!on) {
      const from = to();
      done();
      drawHome();
      root.classList.add("coming");
      setTimeout(() => root.classList.remove("coming"), opt.duration);
      for (const n of parts()) n.animate([shrunk(n, from), { transform: "none", opacity: 1 }], opt);
      return;
    }
    const list = parts();
    const was = $("screen").cloneNode(true);
    const shade = $("stage").cloneNode(true);
    const show = [shade, was].slice(2 - list.length);
    done();
    for (const n of show) {
      n.classList.add("leaving");
      n.inert = true;
    }
    $("screen").after(...show);
    drawHome();
    const b = to();
    for (const n of show) n.animate([{ transform: "none", opacity: 1 }, shrunk(n, b)], opt).onfinish = () => n.remove();
    $("mini").animate([{ opacity: 0, transform: "scale(.8)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 260, fill: "backwards", easing: "cubic-bezier(.2,.8,.3,1.2)" });
  },
  chime: () => chime().catch(() => {}),
  panel: (force) => drawPanel(force),
  files: pages.files,
  full: () => full(),
  show(name, page) {
    const was = app.panel;
    if (page) app.page[name] = page;
    if (was !== name && name === "jobs" && !page) app.page.jobs = "";
    if (was !== name && name === "work" && !page) app.page.work = "";
    app.panel = name;
    if (name === "notes" && was !== "notes") pages.forgetNotes();
    app.from = "";
    if (app.full) face.small();
    drawPanel(true);
    aim();
  },
  close() {
    const was = app.panel;
    app.panel = "";
    drawPanel();
    aim();
    const from = { guide: "#gameButton", needs: "#bell", usage: "#usage" }[was];
    if (from && document.querySelector(from)) document.querySelector(from).focus({ preventScroll: true });
  },
  game(g) {
    if (app.game !== g) {
      app.game = app.chat = g;
      app.key = "";
      app.full = false;
      app.teamOpen = "";
      reset();
      g.news = 0;
      hq.settings.last = g.id;
      saveSettings();
    }
    drawHome();
    if (app.panel) drawPanel(true);
    aim();
  },
  room(g) {
    if (homeOf(g) !== app.game) face.game(homeOf(g));
    const changed = app.chat !== g || app.panel !== "chat" || app.teamOpen;
    app.teamOpen = "";
    app.chat = g;
    all = false;
    app.from = "";
    if (app.full) face.small();
    app.panel = "chat";
    if (changed) drawPanel(true);
    else drawPanel();
    aim();
    if (g.job) refreshFiles(g);
  },
  team(id) {
    const t = teamState(app.game, id);
    const job = t.kind === "free" ? jobsOf(app.game, id).find((j) => j.news) : t.job;
    if (job) return face.room(job);
    app.chat = app.game;
    app.teamOpen = id;
    app.panel = "chat";
    app.from = "";
    if (app.full) face.small();
    drawPanel(true);
    aim();
  },
  write(g, text, to) {
    face.room(g);
    if (to) app.to[g.id] = to === (g.job ? "claude" : "head") ? "" : to;
    $("message").value = text;
    aim();
    grow();
    $("message").focus();
  },
  big(x, kind, mode) {
    app.reel = kind;
    reset();
    app.key = x.key;
    app.full = Boolean(x.f || x.change);
    app.mode = mode || "";
    app.from = app.panel;
    script = 0;
    if (!x.f && !x.change) return face.room(x.room);
    if (app.panel) face.close();
    morph(() => drawHome());
  },
  small() {
    app.full = false;
    reset();
    morph(() => drawHome());
    if (app.from === "work") face.show("work", app.page.work);
    app.from = "";
  },
  looks(target) {
    const x = target && target.key ? target : target ? looksOf(target).find((y) => !y.mark) || looksOf(target)[0] : null;
    const g = x ? homeOf(x.room) : app.game;
    if (app.panel) face.close();
    if (g !== app.game) face.game(g);
    face.mini(false);
    app.from = "";
    if (app.full) face.small();
    reset();
    app.reel = "wait";
    if (x) app.key = x.key;
    drawHome();
    $("screen").focus({ preventScroll: true });
  },
  async testAlert() {
    await allowAlerts();
    const rang = chime();
    return { out: await popup("This is a test from Game HQ. Alerts work."), rang: await rang };
  },
  allow: () => allowAlerts(),
  ring(text, go, no = () => {}) {
    missed = null;
    $("alert").replaceChildren(ico("bell", 38), el("span", { text }), button("Not now", () => (dropAlert(), no()), "quiet"), button("Open", () => (dropAlert(), go()), "main"));
    $("alert").hidden = false;
  }
});

function commands() {
  const g = target();
  const a = g.state.agents;
  const run = (f) => () => (closeMenu(), f());
  const ask = (name, text, message, who, start) => ({ name, text, start, run: run(() => (send(g, message, who), g.job || app.panel === "chat" || face.room(g))) });
  const connected = (key) => hq.links[key];
  const useful = hq.skills.filter((x) => !(hq.settings.skillsOff || []).includes(x.name) && (!x.game || x.game === homeOf(g).id));
  const put = (text) => run(() => {
    $("message").value = text + $("message").value;
    grow();
    $("message").focus();
  });
  const skills = useful.length ? [{ name: "Use a skill", list: useful.map((x) => ({ name: x.name, text: x.about.slice(0, 90) + (x.about.length > 90 ? "..." : ""), run: put(`Use the skill ${x.name}: `) })) }] : [];
  const every = rooms().some((x) => x !== g && x.busy) ? [{ name: "Stop", list: [{ name: "Stop everything", text: "Every chat and every job", run: run(stopAll) }] }] : [];
  const usual = g.job ? "claude" : "head";
  const who = paints(g) || codes(g) ? [] : [{ name: "Who answers", list: (g.job ? [["claude", "Claude", "The usual one in a job, it checks the work"], ["codex", "Only Codex", "It makes the files"]] : [["head", "The head developer", "They sort it out, one of them answers"], ["both", "Both of them", "One after the other"], ["claude", "Only Claude", ""], ["codex", "Only Codex", ""]]).map(([id, name, text]) => ({ name, text, run: run(() => setTo(g, id === usual ? "" : id)) })) }];
  const swaps = AGENTS.filter((x) => g.job && a[x].started && !g.busy && !(paints(g) && x === "claude"));
  const chats = swaps.length ? [{ name: "Chats", list: swaps.map((x) => ({ name: `Fresh ${NAMES[x]} chat`, text: "Hands over a checked note, so nothing is lost", run: run(() => work(g, "swap", () => swap(g, x))) })) }] : [];
  if (g.job) return [
    ...(paints(g) || codes(g) ? [] : [{ name: "This job", list: [{ name: "Check everything again", text: "Claude looks at every file once more", run: run(() => send(g, "Check every file of this job again, closely, and save or fix what's left.", "claude")) }] }]),
    ...who, ...chats, ...skills, ...every
  ];
  const writer = (([...g.log].reverse().find((e) => AGENTS.includes(e.who)) || {}).who === "codex" ? "codex" : "claude");
  return [
    { name: "Make something", list: [
      ask("Make a plan", "Splits it up between the teams", "Turn the work we just talked about into a plan for the departments. Put everything each step needs in its brief, including what we already decided.", "head"),
      ask("Turn this into one job", "For one team only", "Turn the work we just talked about into one job I can start. Put everything it needs in the brief, including what we already decided and any fixes.", "head")
    ] },
    { name: "Ask the head developer", list: [
      ask("Catch me up", "What's done, what's going on and what's next", "Catch me up from the notes. In short bullets: what's done, what's in progress, and what's next.", "head", true),
      ask("Plan the next step", "Claude plans it, Codex says what it would change", "Plan the next step for this game from the notes. Claude, keep the plan short and say who does what. Codex, say what you would change.", "both", true),
      ask("What's waiting on me?", "Only the decisions that are really yours", `Go through the notes and find what is waiting on me. Put each real decision on its own @${NAMES.cayden} line, the most important first, at most five.`, "head", true),
      ask("Find problems", "Both look for risks in the plan so far", "Look at where this game stands in the notes. What is most likely to go wrong, and what would you fix first? Give at most three points each, and don't repeat each other.", "both", true)
    ] },
    ...who,
    ...(g.log.some((e) => AGENTS.includes(e.who)) ? [{ name: "About the last message", list: [
      ask("Get a second opinion", "Whoever didn't write it checks it", "Check the last message. Say what's right, what's wrong or missing, and what you would do instead.", writer === "codex" ? "claude" : "codex"),
      ask("Make it simpler", "The same thing in fewer, plainer words", "Say that again in fewer, plainer words.", writer)
    ] }] : []),
    ...(connected("Roblox_Studio") || connected("Blender") ? [{ name: "Look", list: [
      ...(connected("Roblox_Studio") ? [ask("What's open in Studio", "Looks only, changes nothing", "Look at Roblox Studio without changing anything. Which places are open, and is this game one of them?", "claude")] : []),
      ...(connected("Blender") ? [ask("What's open in Blender", "Looks only, changes nothing", "Look at Blender without changing anything. What is in the open file?", "claude")] : [])
    ] }] : []),
    ...chats, ...skills, ...every
  ];
}
function openMenu(find = "") {
  const box = el("div", { class: "groups" });
  const fill = (text) => {
    const t = text.toLowerCase();
    const groups = commands().map((c) => ({ ...c, list: c.list.filter((x) => !t || (x.name + " " + x.text).toLowerCase().includes(t)) })).filter((c) => c.list.length);
    box.replaceChildren(...(groups.length ? groups.map((c) => el("div", { class: "group" }, el("h3", { text: c.name }), ...c.list.map((x) => el("button", { type: "button", onclick: x.run }, el("span", { text: x.name }), x.text ? el("small", { text: x.text }) : "")))) : [el("p", { class: "soft", text: "No action has that name." })]));
  };
  const input = el("input", { type: "search", placeholder: "Find an action", "aria-label": "Find an action", oninput: () => fill(input.value) });
  input.value = find;
  fill(find);
  $("menu").replaceChildren(input, box);
  $("menu").hidden = false;
  $("actions").setAttribute("aria-expanded", "true");
  input.focus();
}
function closeMenu() {
  $("menu").hidden = true;
  $("actions").setAttribute("aria-expanded", "false");
}
$("menu").onkeydown = (e) => {
  const list = [...$("menu").querySelectorAll(".group button")];
  const at = list.indexOf(document.activeElement);
  if (e.key === "Escape") {
    closeMenu();
    $("message").focus();
  } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    const next = at + (e.key === "ArrowDown" ? 1 : -1);
    if (next < 0) $("menu").querySelector("input").focus();
    else if (list[next]) list[next].focus();
  } else if (e.key === "Enter" && at < 0) {
    if (list[0]) list[0].click();
  } else return;
  e.preventDefault();
  e.stopPropagation();
};
addEventListener("pointerdown", (e) => {
  if (!$("menu").hidden && !e.target.closest("#menu,#actions")) closeMenu();
});
$("shade").onclick = () => face.close();
for (const d of document.querySelectorAll("dialog")) d.onclick = (e) => {
  if (e.target === d) d.close();
};
$("noteBox").onclose = () => {
  filesNow = null;
  if (viewer.stage && !viewer.stage.node.closest("#screen,#look")) {
    closeStage();
    $("screen").sign = "";
    if ($("show")) $("show").remove();
  }
  soon();
};

function grow() {
  const m = $("message");
  m.style.height = "auto";
  m.style.height = Math.min(220, m.scrollHeight) + "px";
}
function drawPics() {
  $("pics").hidden = !pics.length;
  $("pics").replaceChildren(...pics.map((p) => el("div", { class: p.video ? "film" : "" }, p.url ? el("img", { src: p.url, alt: p.file.name || "Picture" }) : "", p.video ? el("small", { text: p.note }) : "", button("Remove", () => ((pics = pics.filter((x) => x !== p)), drawPics()), "quiet"))));
}
const hint = (text) => {
  $("hint").textContent = text;
  $("hint").hidden = !text;
};
function addVideo(file) {
  if (pics.filter((p) => p.video).length >= 2) return hint("Two videos at a time is the most.");
  const p = { file, video: true, note: "Opening the video" };
  pics.push(p);
  const tell = (note) => {
    p.note = note;
    const box = $("pics").children[pics.indexOf(p)];
    if (box && box.querySelector("small")) box.querySelector("small").textContent = note;
  };
  p.got = watchVideo(file, { onStep: (n, every) => tell(`Reading the video, ${n} of ${every}`) }).then((got) => {
    p.url = URL.createObjectURL(new Blob([got.sheets[0]], { type: "image/jpeg" }));
    p.note = `${stamp(got.length)}, ${got.count} frames`;
    hint("");
    drawPics();
    return got;
  }, (err) => {
    pics = pics.filter((x) => x !== p);
    drawPics();
    hint(`${file.name}: ${err.message}`);
    return null;
  });
  drawPics();
}
function addPics(files) {
  for (const file of files) {
    if (/^video\//.test(file.type) || /\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name || "")) {
      addVideo(file);
      continue;
    }
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || pics.length >= 6) continue;
    const read = new FileReader();
    read.onload = () => {
      pics.push({ file, url: read.result });
      drawPics();
    };
    read.readAsDataURL(file);
  }
}
$("composer").onsubmit = async (e) => {
  e.preventDefault();
  const g = target();
  const text = $("message").value.trim();
  const list = pics;
  const to = toOf(g);
  const free = app.panel === "chat" && app.teamOpen && !g.job && text ? `For the ${deptOf(g, app.teamOpen).name} team: ` : "";
  if ((!text && !list.length) || app.panel === "check") return;
  if (app.panel !== "chat" || app.teamOpen) face.room(g);
  face.cheer();
  $("message").value = "";
  pics = [];
  grow();
  drawPics();
  try {
    const kept = [];
    const films = [];
    for (const p of list.filter((x) => x.video)) {
      $("status").textContent = "Reading the video";
      const got = await p.got;
      if (!got) continue;
      const v = await keepVideo(g, p.file.name || "video.mp4", p.file, got);
      films.push(v);
      kept.push(...v.sheets);
      URL.revokeObjectURL(p.url);
    }
    if (list.length && !text && !kept.length && !list.some((x) => !x.video)) return drawStatus();
    for (const p of list.filter((x) => !x.video)) kept.push(await keepPicture(g, p.file.name || "." + p.file.type.split("/")[1], new Uint8Array(await p.file.arrayBuffer())));
    send(g, free + text, to, kept, films);
  } catch (err) {
    $("message").value = text;
    pics = list;
    drawPics();
    hint("Couldn't save it: " + hide(err.message));
  }
};
$("message").oninput = () => {
  hint("");
  if ($("message").value === "/") {
    $("message").value = "";
    openMenu();
  }
  grow();
};
$("message").onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $("composer").requestSubmit();
  }
};
$("message").onpaste = (e) => {
  const files = [...e.clipboardData.files];
  if (files.length) {
    e.preventDefault();
    addPics(files);
  }
};
const dropping = () => !app.panel || app.panel === "chat";
addEventListener("dragover", (e) => {
  if (![...e.dataTransfer.types].includes("Files") || !dropping()) return;
  e.preventDefault();
  $("composer").classList.add("drop");
});
addEventListener("dragleave", (e) => {
  if (!e.relatedTarget) $("composer").classList.remove("drop");
});
addEventListener("drop", (e) => {
  e.preventDefault();
  $("composer").classList.remove("drop");
  if (dropping()) addPics(e.dataTransfer.files);
});
$("attach").append(ico("image", 25), el("span", { text: "Picture or video" }));
$("actions").append(ico("grid", 24), el("span", { text: "Actions" }));
$("attach").title = "Add a picture or video";
$("actions").title = "Actions";
$("send").append(ico("up", 26));
$("attach").onclick = () => $("file").click();
$("file").onchange = () => {
  addPics($("file").files);
  $("file").value = "";
};
$("stop").onclick = () => stopOne(target());
$("actions").onclick = () => ($("menu").hidden ? openMenu() : closeMenu());

addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("button,summary,label");
  if (!b) return;
  const [from, to] = b.matches(".go") ? [560, 1120] : b.matches(".tile") ? [460, 920] : b.matches("[aria-label=Close]") ? [600, 420] : b.matches("#top button,.chattab,#links button") ? [400, 640] : [520, 640];
  beep(from, to);
}, true);
let tabbed = false;
addEventListener("pointerdown", () => (tabbed = false), true);
addEventListener("keydown", (e) => {
  if (e.key === "Tab") tabbed = true;
  if (!app.game) return;
  if (e.key === "F11") {
    e.preventDefault();
    return full();
  }
  if (document.querySelector("dialog[open]")) return;
  const typing = e.target.closest && e.target.closest("input,textarea,select,[contenteditable]");
  if (e.key === "Escape") {
    if (!$("menu").hidden) closeMenu();
    else if (app.tray && !app.panel) face.tray(false);
    else if (app.mode) {
      reset();
      face.work();
    } else if (app.full) face.small();
    else if (app.panel) face.close();
    else return;
    return e.preventDefault();
  }
  const g = (e.ctrlKey || e.metaKey) && /^[1-9]$/.test(e.key) && hq.games[+e.key - 1];
  if (g) {
    e.preventDefault();
    return face.game(g);
  }
  if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && !app.mode && !app.full && /^[1-9]$/.test(e.key) && (!app.panel || app.panel === "chat")) {
    const c = chatsOf(app.game)[+e.key - 1];
    if (!c) return;
    e.preventDefault();
    return openChat(c.id);
  }
  if (viewer.stage && app.full && !app.mode && !e.ctrlKey && !e.metaKey && !e.altKey && (!typing || e.target.id === "time") && !(e.key === " " && tabbed && e.target.closest("button,summary"))) {
    const does = { " ": () => viewer.stage.pause(), ",": () => viewer.stage.nudge(-1), ".": () => viewer.stage.nudge(1) }[e.key];
    if (does) {
      e.preventDefault();
      return does();
    }
  }
  if (typing || e.ctrlKey || e.metaKey || e.altKey || app.panel || app.mode) return;
  if (e.key.toLowerCase() === "m" && !app.full) {
    e.preventDefault();
    return face.mini(!hq.settings.mini);
  }
  const near = app.full || (e.target.closest && e.target.closest("#screen,#tiles"));
  const { item: x } = current();
  if (!near || !x) return;
  const onButton = e.target.closest("button,summary") && !e.target.closest(".tile,#show");
  const does = { ArrowRight: () => go(1), ArrowLeft: () => go(-1), Enter: onButton || x.mark ? null : x.change ? (app.full ? null : () => face.big(x, "wait")) : () => judge(x, { ok: true }), c: (x.f || x.change) && !x.mark && !x.room.working ? () => ((app.mode = "change"), face.work()) : null, d: x.f && !x.mark ? () => startDraw(x) : null }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!does || (e.target.closest("canvas") && /^Arrow/.test(e.key))) return;
  e.preventDefault();
  const tile = e.target.closest("#tiles");
  does();
  if (!app.mode && !app.full) (tile ? $("tiles").querySelector(".on") || $("screen") : $("screen")).focus({ preventScroll: true });
});

hooks.note = (g, text) => {
  if (g !== app.game) return;
  greeting = text;
  drawBubble();
};
hooks.signed = () => pages.signed();
const tells = (g, entry) => AGENTS.includes(entry.who) && Boolean(entry.text) && !entry.quiet && !(paints(g) && entry.only !== "cayden");
hooks.entry = (g, entry) => {
  if (g !== feedRoom()) {
    if (tells(g, entry)) g.news += 1;
    return soon();
  }
  const stay = nearEnd() || entry.who === "cayden";
  if (g.log.length === 1) $("feed").replaceChildren();
  const live = $("live");
  const nodes = nodesOf(g, entry, g.log[g.log.length - 2]);
  if (live) live.before(...nodes);
  else $("feed").append(...nodes);
  if (stay) toEnd();
  soon();
};
hooks.live = (g) => {
  if (g === feedRoom()) {
    if (!g.live && $("live")) $("live").remove();
    drawLive();
  }
  if (homeOf(g) === app.game) soon();
};
hooks.status = (g) => {
  if (g === target()) drawStatus();
  if (g === feedRoom()) drawLive();
  soon();
};
hooks.jobs = () => {
  drawCards();
  soon();
};
hooks.needs = () => {
  drawCards();
  drawStatus();
  soon();
};
hooks.files = hooks.agents = hooks.checks = hooks.games = hooks.usage = soon;
hooks.links = () => {
  const g = feedRoom();
  if (g && !g.log.length) fillFeed();
};

let rung = "";
hooks.update = () => {
  soon();
  const n = update.ready;
  if (!n || app.starting || update.after || update.busy || update.saved || rung === n.version || hq.settings.later === n.version || !$("alert").hidden) return;
  rung = n.version;
  face.ring(`Game HQ ${n.version} is ready.`, openUpdate, notNow);
};

let touched = Date.now();
let missed = null;
let wanted = false;
const ALERT = 15000;
let hands = false;
const touch = () => (touched = Date.now());
for (const name of ["pointerdown", "keydown"]) addEventListener(name, () => (hands = true), { passive: true });
for (const name of ["pointermove", "pointerdown", "keydown", "wheel"]) addEventListener(name, touch, { passive: true });
addEventListener("pointerdown", () => {
  if (wanted || !hq.settings || !hq.settings.notify || app.starting) return;
  wanted = true;
  allowAlerts();
});
let asking = null;
function allowAlerts() {
  asking ||= (async () => {
    const now = await hq.desktop.permissions.state("notifications");
    return now === "prompt" ? (await hq.desktop.permissions.request(["notifications"])).notifications : now;
  })().catch((err) => hide(err.message)).finally(() => (asking = null));
  return asking;
}
async function popup(body) {
  try {
    await hq.desktop.notification.show({ body: body.slice(0, 280) });
    return "shown";
  } catch (err) {
    const now = await hq.desktop.permissions.state("notifications").catch(() => "");
    return now === "denied" ? "popups are turned off for Game HQ. Right now only its own Permissions window can turn them on." : now === "prompt" ? "Game HQ hasn't been allowed to show popups yet. Press the button again and choose Allow." : hide(err.message);
  }
}
const looking = (x, kind) => document.hasFocus() && !document.hidden && Date.now() - touched < 60000 && Boolean(app.game) && (kind === "ask" ? feedRoom() === x || (app.panel === "needs" && homeOf(x) === app.game) : homeOf(x) === app.game);
function openAlert() {
  const m = missed;
  dropAlert();
  if (!m) return;
  for (const d of document.querySelectorAll("dialog[open]")) d.close();
  if (m.kind === "look") return face.looks(m.from.job ? m.from : null);
  face.game(homeOf(m.from));
  if (m.kind === "goal") return openCount(app.game);
  face.show("needs");
}
function dropAlert() {
  missed = null;
  $("alert").hidden = true;
}
hooks.tell = (from, { kind, text }) => {
  if (!hq.settings.notify || from === hq.test || looking(from, kind)) return;
  missed = { from, kind, text, at: Date.now() };
  $("alert").replaceChildren(ico("bell", 38), el("span", { text: `${homeOf(from).name}: ${text}` }), button("Not now", dropAlert, "quiet"), button("Open", openAlert, "main"));
  $("alert").hidden = false;
  chime().catch(() => {});
  popup(`${homeOf(from).name}: ${text}`).then((out) => {
    hq.settings.lastAlert = { at: Date.now(), text, out };
    saveSettings();
  });
};
addEventListener("focus", () => {
  touch();
  if (missed && Date.now() - missed.at < ALERT) openAlert();
});

const AWAY = 20 * 60000;
function welcome() {
  const since = hq.settings.seenAt || 0;
  const away = Date.now() - since;
  hq.settings.seenAt = Date.now();
  saveSettings();
  if (!since || away < AWAY || document.querySelector("dialog[open]")) return;
  const fresh = open(app.game).filter((x) => x.f && x.at > since);
  const n = fresh.length;
  if (!n) return;
  const [one, many] = fresh.every((x) => is3d(x.f)) ? ["model", "models"] : fresh.some((x) => is3d(x.f)) ? ["thing", "things"] : ["picture", "pictures"];
  greeting = `Welcome back. ${n === 1 ? `One new ${one}` : `${n} new ${many}`} came in while you were away.`;
  drawBubble();
}
function keepSeen() {
  if (!hq.settings || app.starting) return;
  hq.settings.seenAt = Date.now();
  saveSettings();
}

const gate = (text, label, action) => {
  $("gateText").textContent = text;
  $("gateButton").hidden = !label;
  if (label) $("gateButton").textContent = label;
  $("gateButton").onclick = action;
};
const full = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(fillScreen);
const fillScreen = () => hq.desktop.window.setBounds({ x: screen.availLeft || 0, y: screen.availTop || 0, width: screen.availWidth, height: screen.availHeight }).catch(() => {});
const badge = once(() => appIcon(color()[0]).then((url) => hq.desktop.app.dock.setIcon(url)).catch(() => {}), 800);
async function meet() {
  readLook();
  fit();
  const box = $("gameBox");
  $("gate").style.zoom = $("app").style.zoom;
  if (!hq.settings.you) await new Promise((next) => {
    const name = el("input", { type: "text", id: "youName", maxlength: 24, "aria-label": "Your name", placeholder: "Your name", onkeydown: (e) => {
      if (e.key === "Enter") $("gateButton").click();
    } });
    gate("Claude and Codex are your team here. What should they call you?", "Next", () => {
      const you = nameFrom(name.value);
      if (!you) {
        if (name.value.trim()) $("gateText").textContent = "That name doesn't work here. Try another one.";
        return name.focus();
      }
      name.remove();
      setYou(you).then(next);
    });
    $("gateButton").before(name);
    name.focus();
  });
  if (!hq.games.length) await new Promise((next) => {
    $("gate").append(box);
    gate(`Hi ${NAMES.cayden}. Add the first game you want to work on. You can add more later from the game menu.`, "Add a game", () => openGame(null, next));
  });
  $("reportBox").before(box);
  $("gate").style.zoom = "";
}
async function enter(desktop) {
  await boot(desktop);
  if (!hq.settings.you || !hq.games.length) await meet();
  if (hq.settings.fill !== false) fillScreen();
  readLook();
  Object.assign(app.to, hq.settings.to);
  fit();
  addEventListener("resize", fit);
  $("gate").hidden = true;
  $("app").hidden = false;
  root.classList.add("waking");
  setTimeout(() => root.classList.remove("waking"), 2600);
  scene = makeRoom({ sky: $("sky"), crew: $("crew"), shown: () => !app.full, calm: resting, busy: () => {
    const g = app.game;
    const on = (id) => Boolean(g) && jobsOf(g, id).some((j) => j.busy && !j.resting);
    const says = g && g.live && g.live.who;
    return [says === "claude", says === "codex", on("art"), on("art"), on("modeling"), on("animation")];
  } });
  onLook(() => (soon(), badge()));
  document.addEventListener("visibilitychange", () => root.toggleAttribute("data-asleep", document.hidden));
  badge();
  const held = hotData || {};
  Object.assign(drafts, held.drafts || {});
  const first = rooms().find((g) => g.id === (held.view || hq.settings.last)) || hq.games[0];
  $("bar").append($("composer"));
  face.game(homeOf(first));
  document.fonts.ready.then(grow);
  if (held.panel === "chat") face.room(first);
  else if (PANELS[held.panel]) face.show(held.panel, (held.page || {})[held.panel]);
  startSound().catch(() => {});
  findSounds().then(() => app.panel === "settings" && drawPanel(true));
  await ready();
  app.starting = false;
  if (!hands) app.key = "";
  drawStatus();
  drawHome();
  drawPanel();
  welcome();
  startUpdates().then(afterUpdate, () => {});
  addEventListener("focus", welcome);
  addEventListener("blur", keepSeen);
  setInterval(() => document.hasFocus() && keepSeen(), 120000);
  for (const who of AGENTS) if (!hq.apps[who]) hint(`${NAMES[who]} wasn't found on this PC. Open Settings, Claude and Codex.`);
}
const PATIENCE = 9000;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function reach() {
  for (const end = Date.now() + PATIENCE; ; await pause(600)) {
    const desktop = window.claude && (await Promise.race([window.claude.use("desktop").catch(() => null), pause(Math.max(600, end - Date.now()))]));
    if ((desktop && desktop.fs) || Date.now() > end) return desktop;
    if (desktop && desktop.install && (await desktop.install.state().catch(() => "")) === "available") return desktop;
  }
}
async function access(desktop) {
  for (const end = Date.now() + PATIENCE; ; await pause(600)) {
    const now = await Promise.race([desktop.permissions.state("full-access").catch(() => ""), pause(Math.max(600, end - Date.now()))]);
    if ((now && now !== "unavailable") || Date.now() > end) return now;
  }
}
const reload = () => location.reload();
async function begin() {
  const desktop = await reach();
  if (!desktop || !desktop.fs) {
    const install = desktop && desktop.install;
    const now = install ? await install.state() : "unavailable";
    if (now === "available") gate("This runs as its own app on your PC, because it starts Claude Code and Codex. Installing it changes nothing yet. The app asks you before it can run anything.", "Install as app", () => install.request().then(start, (err) => gate(err.message, "Try again", reload)));
    else if (now === "installed") gate("The app is installed.", "Open it", () => install.open && install.open());
    else gate("This only works as an app on your PC. Open it inside the Claude desktop app and install it there.", "Try again", reload);
    return;
  }
  const allowed = await access(desktop);
  if (!allowed) return gate("Claude didn't answer yet, so Game HQ can't start.", "Try again", reload);
  if (allowed === "granted") return enter(desktop).catch((err) => ($("gate").hidden = false, $("app").hidden = true, gate("Couldn't start: " + err.message, "Try again", reload)));
  if (allowed === "denied") return gate("The app was told it can't run programs, so it can't start Claude or Codex.", "Change that", () => desktop.permissions.manage().then(start, (err) => gate(err.message, "Try again", reload)));
  gate("Game HQ starts Claude Code and Codex on your PC. Claude Code uses the sign-in it already has. Codex gets its own sign-in here, so its chats stay out of your Codex app. They can read your games' notes and the pictures you add, and look at Blender. Claude can also look at Roblox Studio. Neither can change your games. When Claude writes a script, you see every old and new line first, and nothing changes in Studio until you press Put it in. The app never saves or publishes a game. In a job that you start, Codex and Claude may write files in that job's own folder, and the app copies finished ones to the notes folder you picked. The app itself keeps chats in Dev\\GameHQ and Codex's part of them in .codex-studio, both in your user folder, finds and tests the Studio and Blender connections that Claude or Codex already use, and gets your game icons from Roblox.", "Turn on", () => desktop.permissions.request(["full-access", "notifications"]).then(start, (err) => gate(err.message, "Try again", reload)));
}
const start = () => begin().catch((err) => gate("Couldn't start: " + err.message, "Try again", reload));
let hotData = null;
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => {
  keepDraft();
  return { panel: app.panel, page: app.page, view: target() && target().id, drafts: Object.fromEntries(Object.entries(drafts).map(([k, v]) => [k, { text: v.text, pics: [] }])) };
});
if (hot && hot.ready) hot.ready((d) => {
  hotData = d;
  start();
});
else start();
window.gameHQ = { sound: soundNow };

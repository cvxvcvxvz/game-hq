import { hq, hooks, askUsage, nameFrom, setYou, NAMES, AGENTS, CHECKS, VERSION, paints, codes, deptOf, deptsOf, settle, startJob, startPlan, endPlan, dropPlan, dropJob, lockedStep, auto, setAuto, isClosed, deliver, currentPick, modelName, work, swap, send, meterOf, notesOf, readText, runChecks, stopOne, refind, findBlender, findStudio, findSkills, updateClaude, signIn, whySignIn, signingIn, checkSignIn, saveSettings, short, hide, back } from "./engine.js";
import { el, rich } from "./text.js";
import { ico } from "./icons.js";
import { look, setLook, pcStill, NEON, NORMAL } from "./look.js";
import { keepMusic, here } from "./sound.js";
import { update, look as lookUp, notNow, working } from "./update.js";
import { app, face, clock, dayOf, cap, needsOf, seen, picked, jobState, deptOfJob, jobsOf, stepState, savedCount, resume, savedAs, open, approved, nameOf, bellCount, teamState } from "./state.js";
import { button, square, meter, tick, seg, thumb, thumbPic, cover } from "./parts.js";
import { openModels, openGoal, openReport, openPlan, openDept, openNewDept, openJob, openGame, openWiki, openUpdate, openSend, openBack } from "./boxes.js";

const shut = () => square("x", "Close", () => face.close());
function sheet(title, tabs, now, main, { rows, last } = {}) {
  const tab = ([id, name, icon, count]) => el("button", { type: "button", class: "line tab" + (id === now ? " on" : ""), "data-tab": id, "aria-current": id === now ? "true" : null, onclick: () => face.show(app.panel, id) }, ico(icon, 28), name, count ? el("span", { class: "count", text: count }) : "");
  return el("section", { class: "sheetbox", role: "dialog", "aria-label": title }, el("nav", { "aria-label": title }, el("h2", { text: title }), ...tabs.map(tab), last || ""), el("div", { class: "main" }, el("div", { class: "ends" }, el("h3", { text: (tabs.find((t) => t[0] === now) || tabs[0])[1] }), shut()), el("div", { class: "mid" + (rows ? " rows" : "") }, ...[main].flat())));
}

export function guide() {
  const links = [["Finished work", "image", () => face.show("work")], ["Jobs", "jobs", () => face.show("jobs")], ["Notes", "note", () => face.show("notes")], ["Usage", "gauge", () => face.show("usage")], ["Settings", "gear", () => face.show("settings")]];
  const tile = (g) => {
    const n = bellCount(g);
    const on = g.jobs.some((j) => j.busy) || g.busy;
    const b = el("button", { type: "button", class: "tile" + (g === app.game ? " on" : ""), title: g.name, "aria-current": g === app.game ? "true" : null, onclick: () => (face.game(g), face.close()) }, cover(g, "cover"), el("span", { class: "under" }, el("span", { text: g.name }), el("span", { text: on ? "Working" : n ? (n === 1 ? "1 question" : `${n} questions`) : open(g).length ? `${open(g).length} to look at` : g.news ? `${g.news} unread` : "" })));
    const edit = el("button", { type: "button", class: "glass line edit", "aria-label": `Edit ${g.name}`, title: `Edit ${g.name}`, onclick: () => openGame(g) }, ico("pen", 22));
    return el("div", {}, b, edit);
  };
  return el("nav", { id: "guide", class: "side", "aria-label": "Menu" }, el("div", { class: "ends" }, el("h2", { text: "Your games" }), button("Add a game", () => openGame(null), "main", "plus"), shut()), el("div", { id: "games" }, ...hq.games.map(tile)), el("div", { id: "links" }, ...links.map(([name, icon, go]) => el("button", { type: "button", class: "line", onclick: go }, ico(icon, 28), name))));
}

const windowName = (x) => (x.only ? `Weekly limit for ${x.only}` : x.mins === 10080 ? "Weekly limit" : x.mins === 300 ? "5 hour limit" : x.mins ? `${Math.round(x.mins / 60)} hour limit` : "Plan limit");
const backAt = (at) => (dayOf(at) === "Today" ? clock(at) : `${new Date(at).toLocaleDateString([], { weekday: "long" })} at ${clock(at)}`);
const fresh = (g, who) => work(g, "swap", () => swap(g, who));
export function crew(g) {
  return AGENTS.map((who) => {
    const a = g.state.agents[who];
    const pick = currentPick(g, who);
    const full = a.size ? a.used / a.size : 0;
    const list = meterOf(who);
    const limit = rooms(g).map((x) => x.state.agents[who]).find((x) => x.limit && x.back > Date.now());
    return el("section", { class: "card is-" + who },
      el("div", { class: "ends" }, el("h3", { text: NAMES[who] }), el("small", { text: g.live && g.live.who === who ? "Working now" : `Chat ${a.part}` })),
      ...list.map((x) => el("div", {}, el("div", { class: "ends" }, el("span", { text: windowName(x) }), el("span", { text: `${x.used}% used` })), meter(x.used / 100, `${NAMES[who]}, ${x.used}% of the ${windowName(x).toLowerCase()} used`, `var(--${who})`), x.back ? el("small", { text: `Resets ${dayOf(x.back) === "Today" ? "at " : ""}${backAt(x.back)}` }) : "")),
      limit ? el("small", { text: `The plan limit is used up. It's back ${dayOf(limit.back) === "Today" ? "at " : ""}${backAt(limit.back)}.` }) : list.length ? "" : el("small", { text: who === "claude" ? "Claude doesn't tell the app how much is used yet. Its own app shows it." : "Shows up after Codex works the next time." }),
      el("div", {}, el("div", { class: "ends" }, el("span", { text: g.job ? "This job's chat" : "Head developer chat" }), el("span", { text: a.size ? `${(full * 100).toFixed(full < 0.1 ? 1 : 0)}% full` : "Nothing in it yet" })), meter(full, `${NAMES[who]}'s chat is ${Math.round(full * 100)}% full`), el("small", { text: a.size ? `${short(a.used)} of ${short(a.size)}${a.compacted ? ", shortened itself" : ""}` : "" })),
      el("div", { class: "ends" }, el("span", { text: "Model" }), el("span", { text: cap(modelName(g, who)) + (pick.effort ? `, ${pick.effort} effort` : "") })),
      (() => {
        const b = button("Fresh chat", () => fresh(g, who));
        b.disabled = Boolean(g.busy) || !a.started;
        return el("div", { class: "choices" }, b);
      })());
  });
}
const rooms = (g) => [g, ...(g.job ? [g.job.parent] : []), ...hq.games.flatMap((x) => [x, ...x.jobs])];
export function usage() {
  AGENTS.forEach(askUsage);
  return el("section", { class: "float", role: "dialog", "aria-label": "Usage" }, el("div", { class: "ends" }, el("h2", { text: "Usage" }), shut()), ...crew(app.game), el("small", { text: "Jobs wait when a limit runs out and start again by themselves when it resets." }));
}

export function needs() {
  const list = needsOf(app.game).filter((n) => !/^(look|approve)$/.test(n.kind || ""));
  return el("section", { class: "float", id: "needs", role: "dialog", "aria-label": "Needs you" }, el("div", { class: "ends" }, el("h2", { text: "Needs you" }), shut()), ...fresher(), ...(list.length ? list.map(need) : update.ready || update.bad ? [] : [el("p", { class: "soft", text: "Nothing is waiting on you. When Claude or Codex needs a decision, it shows up here with buttons to answer." })]));
}
function fresher() {
  if (update.bad) return [el("section", { class: "card need" }, el("div", { class: "ends" }, el("small", { text: "Game HQ" }), button("Dismiss", () => ((update.bad = false), hooks.update()), "quiet")), el("p", { text: "There is an update without the right seal, so it wasn't downloaded. Your app stays as it is. Ask the person you got Game HQ from." }))];
  const n = update.ready;
  if (!n) return [];
  const jobs = working().length;
  const note = update.busy || (update.saved ? "It's in. It starts after a restart." : update.waiting ? "It goes in when the jobs are done." : jobs ? (jobs === 1 ? "One job is running." : `${jobs} jobs are running.`) : "");
  return [el("section", { class: "card need", id: "update" }, el("small", { text: `Game HQ ${n.version}` }), el("p", { text: "Update ready" }), rich(n.news.map((x) => "- " + x).join("\n")), note ? el("small", { text: note }) : "", update.busy ? "" : el("div", { class: "choices" }, button(update.saved ? "Restart" : "Update", openUpdate, "main"), update.saved || hq.settings.later === n.version ? "" : button("Later", () => (notNow(), face.close()), "quiet")))];
}
export function answer(g, n, text) {
  settle(g, n.id);
  if (n.kind === "stuck" && (paints(g) || codes(g))) return resume(g);
  send(g, `About "${n.text}": ${text}`, g.job ? n.who : "head");
}
function need(n) {
  const g = n.from;
  const top = el("div", { class: "ends" }, el("small", { text: `${g.job ? g.state.job.title : "Head developer"}, ${clock(n.at)}` }), button(n.kind === "job" || n.kind === "plan" ? "Not now" : "Dismiss", () => settle(g, n.id), "quiet"));
  const card = (...more) => el("section", { class: "card need" }, top, el("p", { text: n.text }), ...more);
  if (n.kind === "job") {
    const j = n.job;
    const where = !g.notes ? "This game has no notes folder, so nothing can be saved." : j.save ? `Finished files are saved in ${back(j.save)} as new files. Nothing there is replaced.` : "No folder was picked, so finished files stay in the job.";
    return card(el("small", { text: where }), el("div", { class: "choices" }, button("Start", () => {
      settle(g, n.id);
      startJob(g, j).then(face.room);
    }, "main"), button("Read or change it", () => openJob(g, j, n.id))));
  }
  if (n.kind === "plan") return card(n.plan.goal ? el("small", { text: n.plan.goal }) : "", (n.plan.left || []).length ? el("small", { text: `Left out: ${n.plan.left.join(", ")}.` }) : "", el("ol", { class: "track" }, ...n.plan.steps.map((x) => el("li", {}, el("div", {}, el("b", { text: (deptOf(g, x.dept) || { name: "Team" }).name }), el("span", { text: x.title }), el("small", { text: lockedStep(g, n.plan, x) ? "Its team is closed" : x.kind === "script" ? "You read it and put it in" : x.look ? "You approve this one" : "Checked by Claude" }))))), el("div", { class: "choices" }, button("Start plan", () => {
    settle(g, n.id);
    startPlan(g, n.plan);
    face.show("jobs", "plans");
  }, "main"), button("Read it all", () => openPlan(g, n))));
  return card(el("div", { class: "choices" }, ...n.options.map((o) => button(o, () => answer(g, n, o))), n.kind === "stuck" && !n.options.length ? "" : button(n.options.length ? "Something else" : "Answer", () => {
    settle(g, n.id);
    face.write(g, `About "${n.text}": `, g.job ? n.who : "head");
  }, n.options.length ? "quiet" : "main")));
}

let ending = "";
function planCard(g, plan) {
  const done = plan.steps.filter((x) => x.status === "done").length;
  const end = button(ending === plan.id ? "Press again to stop it" : "Stop plan", () => {
    if (ending !== plan.id) {
      ending = plan.id;
      end.textContent = "Press again to stop it";
      return;
    }
    ending = "";
    endPlan(g, plan);
  }, "quiet");
  return el("section", { class: "card plan" },
    el("div", { class: "ends" }, el("div", {}, el("h3", { text: plan.title }), el("small", { text: plan.goal || "" })), plan.status === "running" ? end : button("Take off the list", () => dropPlan(g, plan), "quiet")),
    el("small", { text: plan.status === "running" ? `${done} of ${plan.steps.length} steps done` : plan.status === "done" ? "Finished" : "Stopped" }),
    el("ol", { class: "track" }, ...plan.steps.map((step) => {
      const room = g.jobs.find((x) => x.id === step.room);
      const d = deptOf(g, step.dept);
      const kind = { done: "is-done", look: "is-look", running: "is-on" }[step.status] || "";
      const looks = step.status === "look";
      return el("li", { class: kind }, el("div", {}, el("b", { text: d ? d.name : "Team" }), el("span", { text: step.title }), el("small", { text: stepState(g, plan, step) })), room ? button(looks ? "Look" : "Open", () => (looks ? face.looks(room) : face.room(room)), looks ? "main" : "") : "", room && step.status === "running" && plan.status === "running" && !room.busy ? button("Carry on", () => resume(room), "main") : "");
    })));
}
function jobCard(g, j) {
  const part = (g.state.plans || []).some((p) => p.id === j.state.job.plan && p.status === "running");
  return el("section", { class: "card job", "data-job": j.state.job.title }, el("div", { class: "words" }, el("h3", { text: j.state.job.title }), el("small", { text: `${(deptOfJob(j) || { name: "Job" }).name}. ${jobState(j)}. ${paints(j) && j.state.job.items ? picked(j) : savedCount(j)}` })), el("div", { class: "choices" }, part ? el("small", { text: "Part of a plan" }) : button("Take off the list", () => dropJob(j), "quiet"), j.busy ? button("Stop", () => stopOne(j)) : "", button("Open", () => face.room(j)), !j.busy && !j.state.job.done ? button("Carry on", () => resume(j), "main") : ""));
}
export function jobs() {
  const g = app.game;
  const now = app.page.jobs || "jobs";
  const live = g.jobs.filter((j) => !isClosed(j)).reverse();
  const closed = g.jobs.filter(isClosed).reverse();
  const plans = [...(g.state.plans || [])].reverse();
  const a = auto(g);
  const body = {
    jobs: () => [el("div", { class: "choices" }, button("New job", () => openJob(g, null), "main", "plus"), button("What happened today", () => openReport(new Date().setHours(0, 0, 0, 0), "Today"))), ...(live.length ? live.map((j) => jobCard(g, j)) : [el("p", { class: "soft", text: "No open jobs. A job is work that makes files, like pet sheets. Tell the head developer what you want, or press New job." })]), closed.length ? el("details", { class: "folder" }, el("summary", { text: `Closed (${closed.length})` }), ...closed.map((j) => el("div", { class: "ends" }, el("span", { text: j.state.job.title }), button("Open", () => face.room(j), "quiet")))) : "", el("small", { text: "Finished jobs close by themselves once you approve them. Their files stay." })],
    plans: () => (plans.length ? plans.map((p) => planCard(g, p)) : [el("p", { class: "soft", text: "No plans yet. Tell the head developer something big, and Claude and Codex split it into steps for the teams. You approve the looks." })]),
    teams: () => [el("div", { class: "teams" }, ...deptsOf(g).map((d) => {
      const t = teamState(g, d.id);
      return el("button", { type: "button", class: "alt team" + (d.locked ? " closed" : ""), "data-team": d.id, onclick: () => openDept(g, d.id) }, el("b", { text: d.name }), el("span", { text: d.does }), el("small", { text: d.locked ? "Closed for now" : jobsOf(g, d.id).length ? [t.text, t.count].filter(Boolean).join(", ") : "No jobs yet" }));
    }), el("button", { type: "button", class: "alt team add", onclick: () => openNewDept(g) }, el("b", { text: "Add a team" }), el("span", { text: "Like Map, Sound or Marketing" })))],
    goal: () => [
      el("section", { class: "card" }, el("div", { class: "ends" }, el("div", {}, el("h3", { text: "Goal" }), el("p", { class: g.state.goal ? "" : "soft", text: g.state.goal || "None yet. Tell the head developer something big, like all pet sheets zone by zone." })), el("div", { class: "choices" }, button(g.state.goal ? "Change" : "Set a goal", () => openGoal(g))))),
      el("section", { class: "card auto" }, el("div", { class: "ends" }, el("div", {}, el("h3", { text: "Autopilot" }), el("small", { text: a.on ? "The head developer starts the next work by itself. Pictures come straight to you, Claude checks the rest first. Only you can put scripts in Studio." : "Off. You start every plan and job yourself." })), button(a.on ? "Turn off" : "Turn on", () => setAuto(g, { on: !a.on }), a.on ? "" : "main")), a.on ? tick("Wait for my OK before building on a new look", "For example, no model from a sheet you haven't approved. Other work goes on.", a.ask, (v) => setAuto(g, { ask: v })) : "")
    ]
  };
  return sheet("Jobs", [["jobs", "Jobs", "jobs", live.filter((j) => j.busy).length], ["plans", "Plans", "note", plans.filter((p) => p.status === "running").length], ["teams", "Teams", "grid"], ["goal", "Goal and autopilot", "spark"]], now, (body[now] || body.jobs)());
}

export function allWork() {
  const good = approved(app.game);
  const piece = (x) => el("div", { class: "piece", "data-name": nameOf(x) }, el("button", { type: "button", class: "tile", title: x.as || x.room.state.job.title, onclick: () => face.big(x, "done") }, x.f ? thumbPic(x.room, x.f) : el("span", { class: "pic solid", text: x.change ? "Code" : "Files" }), el("span", { class: "under" }, el("span", { text: nameOf(x) }))));
  return el("section", { class: "sheetbox", role: "dialog", "aria-label": "Finished work" }, el("div", { class: "main" }, el("div", { class: "ends" }, el("h3", { text: "Finished work" }), shut()), el("div", { class: "mid" }, good.length ? el("div", { class: "worklist" }, ...good.map(piece)) : el("p", { class: "soft", text: "Nothing yet. What you approve shows up here." }))));
}

const notes = { game: null, list: null, find: "", now: null };
export function notesPage() {
  const g = app.game;
  if (notes.game !== g) {
    Object.assign(notes, { game: g, list: null, find: "", now: null });
    notesOf(g).then((list) => {
      if (notes.game !== g) return;
      notes.list = list;
      if (app.panel === "notes") face.panel(true);
    });
  }
  const text = el("div", { id: "noteText" }, el("p", { class: "soft", text: "Pick a note to read it." }));
  const box = el("div", { class: "list" });
  const read = async (n) => {
    notes.now = n;
    for (const b of box.querySelectorAll("button")) b.classList.toggle("on", b.title === n.path);
    const body = await readText(n.path);
    if (notes.now !== n) return;
    text.replaceChildren(el("div", { class: "ends" }, el("h2", { text: n.name }), button("Ask about this note", () => face.write(g, `About the note "${n.name}": `), "main")), body.trim() ? rich(body, jump) : el("p", { class: "soft", text: "This note is empty." }));
    text.scrollTop = 0;
  };
  const jump = (target) => {
    const want = target.split("#")[0].split("/").pop().trim().toLowerCase().replace(/\.md$/, "");
    const found = notes.list.find((n) => n.name.toLowerCase() === want);
    if (found) read(found);
    else openWiki(target, g);
  };
  const fill = () => {
    const find = notes.find.toLowerCase();
    const groups = new Map();
    for (const n of notes.list || []) if (!find || (n.group + " " + n.name).toLowerCase().includes(find)) groups.set(n.group, [...(groups.get(n.group) || []), n]);
    box.replaceChildren(...(!notes.list ? [el("p", { class: "soft", text: "Looking for notes" })] : groups.size ? [...groups].map(([name, list], i) => el("details", { class: "folder", open: Boolean(find) || i === 0 }, el("summary", { text: name || g.name }), ...list.map((n) => {
      const b = button(n.name, () => read(n), "quiet");
      b.title = n.path;
      return b;
    }))) : [el("p", { class: "soft", text: !notes.list.length ? (g.notes ? "There are no notes in this game's folder yet." : "This game has no notes folder yet.") : "No note has that in its name." }), g.notes ? "" : button("Pick its notes folder", () => openGame(g), "main")]));
  };
  const input = el("input", { type: "search", id: "noteFind", placeholder: "Find a note", "aria-label": "Find a note", oninput: () => ((notes.find = input.value), fill()) });
  input.value = notes.find;
  fill();
  if (notes.now) read(notes.now);
  return el("section", { class: "sheetbox", role: "dialog", "aria-label": "Notes" }, el("div", { class: "main" }, el("div", { class: "ends" }, el("h3", { text: `Notes of ${g.name}` }), shut()), el("div", { class: "mid" }, el("div", { class: "notesplit" }, el("div", { id: "noteList" }, input, box), text))));
}
export const forgetNotes = () => (notes.game = null);

export function check(feed) {
  const t = hq.test;
  const list = el("div", { class: "checks" },
    el("p", { class: "soft", text: "This runs in its own chats, so it never mixes with your games. It sends about 10 short messages to Claude and 2 to Codex. Open Roblox Studio and Blender first." }),
    el("div", { class: "choices" }, t.busy ? button("Stop", () => stopOne(t)) : button("Run everything", () => runChecks(CHECKS.map(([id]) => id)), "main"), el("small", { text: t.busy ? t.doing || "Working" : "" })),
    ...CHECKS.map(([id, name]) => {
      const c = t.state.checks[id];
      const run = button(c ? "Again" : "Run", () => runChecks([id]));
      run.disabled = Boolean(t.busy) || app.starting;
      run.setAttribute("aria-label", `${c ? "Run again" : "Run"}: ${name}`);
      return el("div", { class: "checkrow" }, el("span", {}, name, " ", c ? el("span", { class: c.ok ? "ok" : "no", text: c.ok ? "Passed" : "Failed" }) : ""), run, c ? el("small", { text: c.text }) : "");
    }),
    el("small", { text: "It only looks at Studio and Blender. The results are saved, so Claude can read them in your other chat." }));
  return el("section", { class: "sheetbox", role: "dialog", "aria-label": "Check-up" }, el("div", { class: "main" }, el("div", { class: "ends" }, el("h3", { text: "Check-up" }), shut()), el("div", { class: "mid" }, el("div", { class: "checksplit" }, list, feed))));
}

export function files(g, { j, main, raw, refs }) {
  const loose = [...main, ...raw].filter((f) => /^(Not saved|Changed)/.test(savedAs(g, f)));
  const can = j.save && g.notes;
  const row = (f) => el("div", { class: "file" }, seen(f) ? thumb(g, f) : "", el("div", {}, el("span", { text: f.name }), el("small", { text: savedAs(g, f) })), can && loose.includes(f) ? button("Save", () => deliver(g, [f.name])) : "");
  return [
    el("div", { class: "ends" }, el("small", { text: j.save ? `Saves to ${back(j.save)}` : "No folder to save to" }), loose.filter((f) => main.includes(f)).length > 1 && can ? button("Save all", () => deliver(g, loose.filter((f) => main.includes(f)).map((f) => f.name))) : ""),
    ...(main.length ? main.map(row) : [el("p", { class: "soft", text: g.busy ? "Files show up here as Codex makes them." : "No files yet." })]),
    raw.length ? el("details", { class: "folder" }, el("summary", { text: `Straight from the image tool (${raw.length})` }), ...raw.map(row)) : "",
    refs.length ? el("details", { class: "folder" }, el("summary", { text: `References it used (${refs.length})` }), ...refs.map((f) => el("div", { class: "file" }, seen(f) ? thumb(g, f) : "", el("span", { text: f.name })))) : ""
  ];
}

const row = (name, help, ...control) => el("div", { class: "setrow" }, el("div", { class: "words" }, el("b", { text: name }), help ? el("small", { text: help }) : ""), ...control);
export const flip = (name, help, on, set) => {
  const b = el("button", { type: "button", class: "flip", role: "switch", "aria-checked": String(on), "aria-label": name, onclick: () => {
    on = !on;
    b.setAttribute("aria-checked", String(on));
    set(on);
  } });
  return row(name, help, b);
};
const slide = (name, help, value, [min, max, step = 1], show, set, kind) => {
  const out = el("output", { text: show(value) });
  const input = el("input", { type: "range", class: kind, min, max, step, "aria-label": name, oninput: () => {
    const v = Number(input.value);
    out.textContent = show(v);
    input.style.setProperty("--v", ((v - min) / (max - min)) * 100 + "%");
    set(v);
  } });
  input.value = value;
  input.style.setProperty("--v", ((value - min) / (max - min)) * 100 + "%");
  if (kind === "sat") input.style.setProperty("--hue", look.hue);
  return row(name, help, el("div", { class: "value" }, input, out));
};
const pick = (name, help, list, value, set) => row(name, help, seg(name, list.map((x) => [x, x]), value, set));
const percent = (v) => v + "%";
const keep = (key) => (v) => setLook({ [key]: v });
const keepS = (key) => (v) => {
  hq.settings[key] = v;
  saveSettings();
};
const again = () => face.panel(true);
const SETTINGS = {
  look: () => {
    const mine = !NEON[look.neon];
    const swatches = el("div", { class: "swatches", role: "group", "aria-label": "Neon color" }, ...Object.entries(NEON).map(([id, [c]]) => {
      const b = el("button", { type: "button", "aria-label": { xmas: "red and green" }[id] || id, title: { xmas: "Red and green" }[id] || cap(id), "aria-pressed": String(look.neon === id), onclick: () => (setLook({ neon: id }), again()) });
      b.style.setProperty("--c", id === "xmas" ? "linear-gradient(135deg,#ff4b5e 50%,#35d98f 50%)" : c);
      return b;
    }), el("button", { type: "button", class: "mix", "aria-label": "your own color", title: "Your own color", "aria-pressed": String(mine), onclick: () => (setLook({ neon: "custom" }), again()) }));
    const tint = (v) => {
      setLook(v);
      const strength = document.querySelector("input.sat");
      if (strength) strength.style.setProperty("--hue", look.hue);
    };
    return [row("Neon color", "Lights, buttons and the progress bar", swatches),
      ...(mine ? [slide("Your own color", "", look.hue, [0, 359], () => "", (v) => tint({ hue: v }), "hue"), slide("Color strength", "All the way left is pure white", look.sat, [0, 100], (v) => (v ? v + "%" : "White"), (v) => tint({ sat: v }), "sat")] : []),
      slide("Glow", "", look.glow, [0, 100], percent, keep("glow")),
      slide("Room brightness", "", look.light, [30, 100], percent, keep("light")),
      pick("Movement", pcStill() ? "Windows has animations turned off, so nothing moves here either. Turn them on in Windows Settings, Accessibility, Visual effects." : "Room, menus and animations", ["Off", "Calm", "Full"], look.motion, keep("motion")),
      pick("Outside the window", "", ["Rain", "Snow", "Clear"], look.scene, keep("scene")),
      pick("Christmas decorations", "", ["Off", "In December", "Always"], look.season, keep("season")),
      pick("Chat text size", "", ["Small", "Medium", "Large"], look.text, keep("text")),
      flip("Speech bubbles", "", look.bubbles, keep("bubbles"))];
  },
  sound: () => {
    const note = el("small", { id: "musicNote", role: "status", text: look.musicFile || (here.music ? "Relaxing Christmas Music with Fireplace" : "Pick a song") });
    const file = el("input", { type: "file", accept: "audio/*", hidden: true, id: "musicFile", onchange: async () => {
      const f = file.files[0];
      file.value = "";
      if (!f) return;
      note.textContent = "Getting it ready";
      try {
        setLook({ musicFile: await keepMusic(f), music: true });
        again();
      } catch (err) {
        note.textContent = hide(err.message);
      }
    } });
    const rain = look.scene === "Rain" && (here.light || here.window);
    const song = Boolean(look.musicFile) || here.music;
    return [flip("Music", "", look.music, (v) => (setLook({ music: v }), again())),
      ...(look.music ? [song ? slide("Music volume", "", look.musicVol, [0, 100], percent, keep("musicVol")) : "",
        el("div", { class: "setrow" }, el("div", { class: "words" }, el("b", { text: "Song" }), note), el("div", { class: "choices" }, file, look.musicFile && here.music ? button("Use the Christmas song", () => (setLook({ musicFile: "" }), again()), "quiet") : "", button("Pick your own", () => file.click())))] : []),
      ...(here.fire && !(look.music && song) ? [slide("Fireplace", "", look.fire, [0, 100], percent, keep("fire"))] : []),
      ...(rain ? [slide("Rain", "", look.rain, [0, 100], percent, keep("rain")), here.light && here.window ? pick("Rain sound", "", ["Light rain", "On the window"], look.rainKind, keep("rainKind")) : "", slide("Muffled", "Like you're inside", look.muffle, [0, 100], percent, keep("muffle"))] : []),
      slide("Menu sounds", "", look.menu ? look.menuVol : 0, [0, 100], (v) => (v ? v + "%" : "Off"), (v) => setLook({ menuVol: v, menu: v > 0 }))];
  },
  alerts: () => {
    const note = el("small", { role: "status", text: "" });
    const test = button("Send a test alert", async () => {
      test.disabled = true;
      note.textContent = "Sending it";
      const { out, rang } = await face.testAlert();
      note.textContent = `${out === "shown" ? "Windows took the popup. If you don't see it, Do not disturb is on, or Windows has popups for this app turned off under Settings, System, Notifications. Full screen can turn Do not disturb on by itself." : `No popup: ${out}`} ${rang === "off" ? "The alert sound is off." : rang ? "The sound played." : "The sound couldn't play."}`;
      test.disabled = false;
    });
    const on = hq.settings.notify;
    return [flip("Tell me when I'm needed", "When something is ready, has a question, gets stuck, or the goal is done", on, (v) => {
      keepS("notify")(v);
      if (v) face.allow();
      again();
    }), ...(on ? [pick("Alert sound", "", ["Off", "Soft", "Bright"], look.chime, (v) => (setLook({ chime: v }), face.chime())), el("div", { class: "setrow" }, el("div", { class: "words" }, el("b", { text: "Try it" }), note), test)] : [])];
  },
  crew: () => {
    const s = hq.settings;
    return [accounts(),
      row("Models", `${cap(modelName(app.game, "claude"))} and ${modelName(app.game, "codex")}`, el("div", { class: "choices" }, button("Teams", () => face.show("jobs", "teams"), "quiet"), button("Change", () => openModels(app.game)))),
      slide("Jobs at the same time", "More is faster and uses your limits quicker", s.atOnce || 2, [1, 5], String, keepS("atOnce")),
      flip("Fresh chats by themselves", "When a chat gets full, a new one takes over with a checked note", s.autoSwap, (v) => (keepS("autoSwap")(v), again())),
      ...(s.autoSwap ? [slide("Counts as full at", "", s.swapAt, [0.2, 0.9, 0.05], (v) => Math.round(v * 100) + "%", keepS("swapAt"))] : []),
      slide("Messages between them", "How many before they wait for you. Only in the chat, jobs go on.", s.replies, [2, 20], String, keepS("replies")),
      skills()];
  },
  app: () => [yourName(), programs(),
    row("Check-up", "Tests Claude, Codex, Studio and Blender", button("Open it", () => face.show("check"))),
    flip("Fill the screen when it opens", "", hq.settings.fill !== false, keepS("fill")),
    row("Full screen", "F11 does the same", button("Switch", () => face.full())),
    version(),
    update.owner ? sending() : "",
    row("Credits", [here.music ? "Music: Relaxing Christmas Music with Fireplace, by Soft Harmonize, youtube.com/watch?v=DHzoFqDQRns." : "", here.light || here.window || here.fire ? "Rain and fire: recordings from the open source app Moodist." : "", "Font: Saira by the Saira Project Authors, under the SIL Open Font License."].filter(Boolean).join(" "))]
};
export function settings() {
  const now = { links: "crew" }[app.page.settings] || app.page.settings || "look";
  const parts = { look: ["neon", "hue", "sat", "glow", "light", "scene", "motion", "text", "bubbles", "season"], sound: ["rainKind", "rain", "muffle", "fire", "menu", "menuVol", "music", "musicVol", "musicFile"] }[now];
  const last = parts ? el("button", { type: "button", class: "line btn last", text: `Put ${now === "look" ? "the look" : "the sounds"} back to normal`, onclick: () => (setLook(Object.fromEntries(parts.map((k) => [k, NORMAL[k]]))), face.panel(true)) }) : "";
  return sheet("Settings", [["look", "Look", "palette"], ["sound", "Sound", "sound"], ["alerts", "Alerts", "bell"], ["crew", "Claude and Codex", "spark"], ["app", "App", "gear"]], now, SETTINGS[now](), { rows: true, last });
}
const LOOKED = { newest: "You have the newest version.", away: "GitHub couldn't be reached. Try again later.", seal: "The newest one doesn't have the right seal, so it wasn't downloaded. It may still be on its way up. Look again in a few minutes.", none: "This copy can't look for updates yet." };
function version() {
  const note = el("small", { role: "status", text: `Its files are in ${back(hide(hq.root))}` });
  const find = button("Look for updates", async () => {
    find.disabled = true;
    note.textContent = "Looking";
    const said = await lookUp().catch(() => "away");
    find.disabled = false;
    note.textContent = LOOKED[said] || `${update.ready.version} is ready.`;
    if (said === "ready") openUpdate();
  });
  return el("div", { class: "setrow", id: "version" }, el("div", { class: "words" }, el("b", { text: "Version" }), note), el("div", { class: "choices" }, el("b", { text: VERSION }), update.owner ? "" : find));
}
function sending() {
  const s = hq.settings.sent;
  return row("Send to friends", s ? `Your friends have ${s.version}, sent ${dayOf(s.at) === "Today" ? `at ${clock(s.at)}` : dayOf(s.at)}` : "Puts the version you're running on GitHub. Their apps find it by themselves.", el("div", { class: "choices" }, s ? button("Take it back", openBack, "quiet") : "", button(`Send ${VERSION}`, openSend, s && s.version === VERSION ? "" : "main")));
}
let drawAccounts = () => {};
export const signed = () => drawAccounts();
function accounts() {
  const box = el("div");
  let note = {};
  let locked = false;
  const draw = (more = {}, hold = locked) => {
    note = { ...note, ...more };
    locked = hold;
    box.replaceChildren(...AGENTS.map((who) => {
      const on = hq.signed[who];
      const name = { claude: "Claude Code", codex: "Codex" }[who];
      const version = hq.versions[who] ? `Version ${hq.versions[who]}` : "";
      const text = !hq.apps[who] ? `Not found on this PC. Install ${name}, then open Game HQ again.` : !on && signingIn(who) ? "Finish it in the window that opened." : note[who] || (on === null ? `Couldn't check if you're signed in. ${version}` : whySignIn(who) || version);
      const enter = button(`Sign in to ${NAMES[who]}`, () => signIn(who).then(() => draw(), (err) => draw({ [who]: "Couldn't open the sign-in window: " + hide(err.message) })), "main");
      const update = button("Update", () => {
        draw({ claude: "Updating. This can take a few minutes." }, true);
        updateClaude().then((r) => draw({ claude: r.ok ? `${r.text || "Updated."} It's on version ${hq.versions.claude}.` : "It didn't update: " + r.text }, false), (err) => draw({ claude: "It didn't update: " + hide(err.message) }, false));
      }, "quiet");
      update.disabled = locked;
      return row(name, text, el("div", { class: "choices" }, who === "claude" && hq.apps.claude ? update : "", !hq.apps[who] ? "" : on ? el("span", { class: "okay small" }, ico("check", 22), on === true ? "Signed in" : `Signed in, ${on}`) : on === undefined ? el("small", { text: "Checking" }) : enter));
    }));
  };
  draw();
  drawAccounts = () => box.isConnected && draw();
  for (const who of AGENTS) checkSignIn(who);
  return box;
}
function yourName() {
  const note = el("small", { role: "status", text: "What Claude and Codex call you" });
  const box = el("input", { type: "text", id: "yourName", maxlength: 24, "aria-label": "Your name", onchange: () => {
    const name = nameFrom(box.value);
    note.textContent = name ? `Claude and Codex call you ${name} from the next message on` : "That name doesn't work here. Try another one.";
    if (name) setYou((box.value = name));
  } });
  box.value = hq.settings.you;
  return el("div", { class: "setrow" }, el("div", { class: "words" }, el("b", { text: "Your name" }), note), el("div", { class: "value" }, box));
}
function programs() {
  const box = el("div");
  const link = (key, name) => {
    const l = hq.links[key];
    return !l ? (key === "Roblox_Studio" ? "No connection found. Open your game in Studio, then Assistant, the three dots, Manage MCP Servers, and turn on \"Enable Studio as MCP server\"." : "No connection found.") : l.live === true ? "Working" : l.live === false ? `Connected, but ${name} isn't answering. Is it open?` : `Connected through ${l.from}.`;
  };
  const draw = (note = "", locked = false) => {
    const test = button("Test both", () => {
      draw("Testing. This can take a minute.", true);
      refind().then(() => Promise.all([findStudio(true), findBlender()])).then(() => draw(), (err) => draw(hide(err.message)));
    });
    test.disabled = locked;
    box.replaceChildren(row("Roblox Studio", note || link("Roblox_Studio", "Studio"), test), row("Blender", link("Blender", "Blender")));
  };
  draw();
  return box;
}
function skills() {
  const box = el("section", { class: "skills card" });
  const count = () => `${hq.skills.length - (hq.settings.skillsOff || []).filter((n) => hq.skills.some((x) => x.name === n)).length} of ${hq.skills.length} on. Claude and Codex both get the list and open the one that fits the work.`;
  const draw = (note = "") => {
    const off = new Set(hq.settings.skillsOff || []);
    const head = el("small", { text: hq.skills.length ? count() : "None found yet. Put skill folders, or .zip and .skill files, in the skills folder." });
    box.replaceChildren(el("h3", { text: "Skills" }), head,
      hq.skills.length ? el("details", {}, el("summary", { text: "Pick which ones they may use" }), el("div", { class: "options" }, ...hq.skills.map((x) => tick(el("b", { text: x.name }), x.about, !off.has(x.name), (on) => {
        if (on) off.delete(x.name);
        else off.add(x.name);
        keepS("skillsOff")([...off]);
        head.textContent = count();
      })))) : "",
      el("div", { class: "choices" }, button("Open the skills folder", () => hq.desktop.shell.openPath(back(hq.root + "/skills")).catch(() => {})), button("Look again", () => {
        head.textContent = "Looking";
        const had = new Set(hq.skills.map((x) => x.name));
        findSkills().then((list) => {
          const n = list.filter((x) => !had.has(x.name)).length;
          draw(n ? `Found ${n} new.` : "Nothing new.");
        }, (err) => draw(hide(err.message)));
      })), note ? el("small", { text: note }) : "");
  };
  draw();
  return box;
}

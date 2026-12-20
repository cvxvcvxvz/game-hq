import { hq, NAMES, AGENTS, KINDS, codes, isRef, deptOf, deptsOf, setDept, addDept, dropDept, departmentModel, models, setModel, currentPick, settle, startJob, startPlan, folders, inside, back, hide, readText, notesOf, keepGame, dropGame, universeOf, report, send, keepPicture, setGoal, auto, progress, pretty, VERSION } from "./engine.js";
import { el, rich, copyButton } from "./text.js";
import { picture } from "./pictures.js";
import { drawOver } from "./draw.js";
import { update, PASTE, PAGE, canSave, install, whenDone, stopWaiting, notNow, working, prepare, sendOut, takeBack } from "./update.js";
import { app, face, clock, dayOf, cap, is3d, seen, savedAs, deptOfJob, jobState, looksOf, resume, homeOf } from "./state.js";
import { $, button, dialog, tick, seg, thumb, put3d, cover } from "./parts.js";

const ROLE = { claude: "Head developer with Codex, and checks models", codex: "Head developer with Claude, and makes the files" };
export function openModels(g, target) {
  const now4 = target ? target.pick : (who) => currentPick(g, who);
  const choice = {};
  const crew = target && target.crew ? target.crew : AGENTS;
  const part = (who) => {
    const now = now4(who);
    choice[who] = { model: now.model || "", effort: now.effort || "" };
    const box = el("section", { class: "is-" + who }, el("div", {}, el("h3", { text: NAMES[who] }), el("small", { text: target && target.role ? target.role[who] : ROLE[who] })));
    const body = el("div", { class: "options" }, el("p", { class: "soft", text: `Asking ${who === "claude" ? "Claude Code" : "Codex"} which models you have` }));
    box.append(body);
    const load = (again) => models(who, again).then((list) => {
      const draw = () => {
        const c = choice[who];
        const usual = list.find((m) => m.usual);
        const isOwn = c.own || (c.model && !list.some((m) => m.value === c.model));
        const chosen = isOwn ? null : list.find((m) => m.value === c.model) || usual;
        const efforts = chosen ? chosen.efforts : ["low", "medium", "high", "xhigh", "max"];
        const option = (checked, name, text, pickIt, extra) => {
          const input = el("input", { type: "radio", name: "model-" + who, onchange: pickIt });
          input.checked = checked;
          return el("label", { class: "option" }, input, el("span", { text: name }), el("small", { text }), extra || "");
        };
        const own = el("input", { type: "text", "aria-label": `Name of another ${NAMES[who]} model`, placeholder: who === "claude" ? "claude-opus-5-5" : "gpt-6.3-astra", oninput: () => (c.model = own.value.trim()) });
        own.value = isOwn ? c.model : "";
        body.replaceChildren(
          ...list.filter((m) => m.usual || m === chosen || !usual || m.name !== usual.name).filter((m, i) => c.more || list.length < 7 || i < 5 || m === chosen).map((m) => option(m === chosen, m.name + (m.usual ? " (usual)" : ""), m.text, () => (Object.assign(c, { own: false, model: m.value, effort: m.efforts.includes(c.effort) ? c.effort : "" }), draw()))),
          option(Boolean(isOwn), "Another model", "Type its exact name", () => ((c.own = true), (c.model = ""), draw(), box.querySelector(".option input[type=text]").focus()), isOwn ? own : null),
          !c.more && list.length >= 7 ? button(`Show ${list.length - 5} more models`, () => ((c.more = true), draw()), "quiet") : "",
          !target && !c.model && !isOwn && usual && g.state.agents[who].started && g.state.agents[who].model && pretty(g.state.agents[who].model) !== usual.name ? el("p", { class: "soft", text: `This chat started on ${pretty(g.state.agents[who].model)} and stays on it. Pick ${usual.name} by name under Another model, or start a fresh chat, to change that.` }) : "",
          efforts.length ? el("div", { class: "effort" }, el("small", { text: "How hard it thinks. More effort is slower and uses more of your plan." }), seg("Effort", ["", ...efforts].map((x) => [x, x ? cap(x === "xhigh" ? "x-high" : x) : "Usual"]), c.effort, (x) => (c.effort = x))) : el("small", { text: "This model has no effort setting." })
        );
      };
      draw();
      choice[who].loaded = true;
    }, (err) => body.replaceChildren(el("p", { class: "soft", text: hide(err.message) }), button("Try again", () => load(true))));
    load(false);
    return box;
  };
  let everywhere = false;
  dialog("modelBox", target ? target.title : `Models for ${g.job ? g.state.job.title : g.name}`, el("div", { class: "mid" }, el("div", { class: "pair" }, ...crew.map(part))), [
    target || g.job ? el("span") : tick("Use these in every game", "", false, (v) => (everywhere = v)),
    button("Cancel", () => $("modelBox").close()),
    button("Save", async () => {
      for (const who of crew) {
        const c = choice[who];
        if (c.loaded) await (target ? target.save(who, { model: c.model, effort: c.effort }) : setModel(g, who, { model: c.model, effort: c.effort }, everywhere));
      }
      $("modelBox").close();
      face.panel();
    }, "main")
  ]);
}

export function openCount(g) {
  const p = progress(g);
  const list = (name, names) => (names.length ? el("details", { class: "folder", open: names.length < 30 }, el("summary", { text: `${name} (${names.length})` }), el("p", { text: names.join(", ") })) : "");
  if (!p) return openGoal(g);
  dialog("noteBox", "Goal", el("div", { class: "mid" }, el("p", { text: g.state.goal }), el("p", { class: "soft", text: p.how }), list(p.counted ? "Approved by you" : "Done", p.names.done), list("Waiting for you", p.names.waiting), p.counted ? el("small", { text: `${p.total - p.done - p.waiting} ${p.unit} still to make. Only what you approve counts as done, and a picture that's made again counts once.` }) : ""), [button("Change the goal", () => ($("noteBox").close(), openGoal(g))), p.waiting ? button("Go through them", () => ($("noteBox").close(), face.looks()), "main") : button("Done", () => $("noteBox").close(), "main")]);
}
export function openGoal(g) {
  const box = el("textarea", { id: "goalText", rows: 5, placeholder: "All 136 pet sheets, zone by zone" });
  box.value = g.state.goal || "";
  dialog("gameBox", "Goal for " + g.name, el("div", { class: "mid" }, el("label", { class: "field" }, el("span", { text: "What the studio works toward" }), box, el("small", { text: "The head developer keeps starting work until this is reached." }))), [button("Cancel", () => $("gameBox").close()), button("Save", () => {
    $("gameBox").close();
    setGoal(g, box.value);
    if (box.value.trim() && auto(g).on) send(g, `This is the goal now: ${box.value.trim()}`, "head");
  }, "main")]);
  box.focus();
}

export function openReport(since, title) {
  const list = report(since);
  const shut = () => $("reportBox").close();
  const line = (text, ...more) => el("div", { class: "ends" }, el("span", { text }), ...more);
  const card = (r) => {
    const fresh = r.done.flatMap((d) => (d.room ? d.made.map((as) => ({ room: d.room, f: d.room.files.find((f) => f.name === ((d.room.state.saved || []).find((s) => s.as === as) || {}).file) })) : [])).filter((x) => x.f && seen(x.f));
    const looks = r.looks.flatMap(looksOf).filter((x) => !x.mark).length;
    return el("section", { class: "card" }, el("div", { class: "who" }, cover(r.game), el("h3", { text: r.game.name })),
      r.done.length ? el("div", {}, el("b", { text: "Finished" }), ...r.done.map((d) => line(`${d.title}${d.made.length ? `, ${d.made.length} file${d.made.length === 1 ? "" : "s"} saved` : d.room && codes(d.room) ? "" : ", nothing saved"}`))) : "",
      fresh.length ? el("div", { class: "thumbs" }, ...fresh.slice(0, 8).map((x) => thumb(x.room, x.f, () => (shut(), pictureBox(x.room, x.f))))) : "",
      looks || r.asks.length ? el("div", {}, el("b", { text: "Waiting on you" }), looks ? line(`${looks} to look at`, button("Go through them", () => (shut(), face.game(r.game), face.looks()), "main")) : "", ...r.asks.slice(0, 4).map((n) => line(n.text, button("Answer", () => (shut(), face.game(homeOf(n.from)), face.show("needs")))))) : "",
      r.running.length ? el("div", {}, el("b", { text: "Running now" }), ...r.running.map((j) => line(`${j.state.job.title}: ${jobState(j)}`, button("Open", () => (shut(), face.room(j)), "quiet")))) : "",
      r.stopped.length ? el("div", {}, el("b", { text: "Stopped" }), ...r.stopped.map((j) => line(j.state.job.title, button("Carry on", () => (resume(j), openReport(since, title)), "main")))) : "");
  };
  dialog("reportBox", title, el("div", { class: "mid" }, ...(list.length ? list.map(card) : [el("p", { class: "soft", text: "Nothing happened yet." })])), [el("small", { text: since ? `Since ${dayOf(since) === "Today" ? clock(since) : dayOf(since)}` : "" }), button("Done", shut, "main")]);
}

export async function pictureBox(g, f) {
  const path = `${g.P.work}/${f.name}`;
  const name = f.name.split("/").pop();
  const img = el("img", { alt: f.name });
  const mid = el("div", { class: "mid big" }, img);
  const shut = () => $("noteBox").close();
  const draw = g.job && !is3d(f) ? button("Draw on it", async () => {
    const sheet = drawOver(await picture(path, String(f.at || "")));
    await sheet.ready;
    const note = el("textarea", { rows: 2, placeholder: "What should be different there?", "aria-label": "What should be different" });
    dialog("noteBox", name, el("div", { class: "mid" }, sheet.node, note), [button("Cancel", shut), button("Send to the job", async () => {
      if (!sheet.used() && !note.value.trim()) return;
      const pic = sheet.used() ? [await keepPicture(g, "drawn.png", sheet.png())] : [];
      shut();
      send(g, `${f.name}: ${note.value.trim() || "see what I drew"}${pic.length ? "\n\nI drew on the picture to show where." : ""}`, "claude", pic);
    }, "main")]);
  }) : "";
  dialog("noteBox", name, mid, [el("small", { text: savedAs(g, f) }), draw, button("Show in folder", () => hq.desktop.shell.showItemInFolder(back(path)).catch(() => {})), button("Ask for a change", () => {
    shut();
    face.write(g, `${name}: `);
  }, "main")].filter(Boolean));
  if (is3d(f)) {
    const bar = el("div", { class: "choices" });
    const box = el("div", { class: "mid" });
    mid.replaceChildren(box, bar);
    const stage = await put3d(g, f, box);
    if (stage) clipButtons(stage, bar);
  } else picture(path, String(f.at || "")).then((src) => (img.src = src), () => (img.alt = f.name + " can't be shown"));
}
export function clipButtons(stage, bar) {
  const draw = () => {
    const now = stage.now();
    bar.replaceChildren(...(stage.clips.length ? stage.clips.map((c) => el("button", { type: "button", class: "alt btn", "aria-pressed": String(c.name === now.clip), text: c.name, onclick: () => (stage.play(c.name), draw()) })) : [el("small", { text: "This model has no animations in it." })]), ...(now.clip ? [button(now.playing ? "Pause" : "Play", () => (stage.pause(), draw()))] : []), el("small", { text: stage.facts }));
  };
  draw();
}

export function openPlan(g, n) {
  const shut = () => ($("noteBox").close(), settle(g, n.id));
  dialog("noteBox", n.plan.title, el("div", { class: "mid" }, n.plan.goal ? el("p", { text: n.plan.goal }) : "", ...n.plan.steps.map((x) => el("details", { class: "folder" }, el("summary", { text: `${x.id}. ${(deptOf(g, x.dept) || { name: "Department" }).name}: ${x.title}` }), el("small", { text: `${x.save ? "Saves to " + back(x.save) : "Has no folder to save to"}. ${x.look ? "You approve it." : "Goes on by itself."}` }), rich(x.brief, openWiki)))), [button("Not now", shut), button("Change something", () => {
    shut();
    face.write(g, `Change the plan "${n.plan.title}" and send it again: `);
  }), button("Start plan", () => {
    shut();
    startPlan(g, n.plan);
    face.show("jobs", "plans");
  }, "main")]);
}
function deptForm(v) {
  const rules = el("textarea", { id: "deptRules", rows: 6, placeholder: "Rules every job here follows. For example: at most 5.5 studs long, never smooth the edges.", oninput: () => (v.rules = rules.value) });
  rules.value = v.rules || "";
  return el("label", { class: "field" }, el("span", { text: "Rules for this team" }), rules, el("small", { text: "Codex and Claude both get these in every job here." }));
}
function tasteList(g, id) {
  const box = el("div", { class: "field taste" });
  const draw = () => {
    const list = deptOf(g, id).taste || [];
    box.replaceChildren(el("span", { text: "What it learned from you" }), ...(list.length ? list.map((x, i) => el("div", { class: "ends" }, el("small", { text: x.text }), button("Forget", () => setDept(g, id, { taste: list.filter((_, n) => n !== i) }).then(draw), "quiet"))) : [el("small", { text: "Nothing yet. When you say what you like or don't like, it's kept here and every later job follows it." })]));
  };
  draw();
  return box;
}
export function openDept(g, id) {
  const d = deptOf(g, id);
  if (!d) return;
  const v = { rules: d.rules || "" };
  const shut = () => $("gameBox").close();
  const jobs = g.jobs.filter((j) => (deptOfJob(j) || {}).id === id).reverse();
  const label = (who) => {
    const m = departmentModel(g, d, who);
    const found = (hq.lists[who] || []).find((x) => x.value === m.model);
    return (found ? found.name : m.model ? pretty(m.model) : "Same as the main chat") + (m.effort ? `, ${m.effort} effort` : "");
  };
  let sure = false;
  const drop = d.own ? button("Remove team", () => {
    if (!sure) {
      sure = true;
      drop.textContent = "Press again to remove it";
      return;
    }
    shut();
    dropDept(g, id);
  }, "quiet") : el("span");
  dialog("gameBox", d.name, el("div", { class: "mid" }, el("p", { class: "soft", text: d.does + "." + (d.locked ? " This one is closed for now. You can already write its rules." : d.kind === "script" ? " You read every old and new line first, and nothing changes in Studio until you press Put it in." : "") }),
    deptForm(v),
    tasteList(g, id),
    d.locked ? "" : el("div", { class: "field" }, el("span", { text: "Who works here" }), el("div", { class: "ends" }, ...(d.kind === "script" ? [el("small", { text: `Claude writes it: ${label("claude")}` }), el("small", { text: `Codex gives it a second look: ${label("codex")}` })] : [el("small", { text: `Codex makes it: ${label("codex")}` }), d.kind === "picture" ? "" : el("small", { text: `Claude checks it: ${label("claude")}` })])), button("Change models", () => {
      shut();
      setDept(g, id, { rules: v.rules });
      openModels(g, { title: `Models for ${d.name}`, crew: d.kind === "picture" ? ["codex"] : AGENTS, ...(d.kind === "script" ? { role: { claude: "Writes the scripts", codex: "Gives them a second look" } } : {}), pick: (who) => departmentModel(g, d, who), save: (who, pick) => setDept(g, id, { [who]: pick }) });
    })),
    d.locked ? "" : el("div", { class: "field" }, el("span", { text: "Jobs" }), ...(jobs.length ? jobs.map((j) => el("div", { class: "ends" }, el("span", { text: `${j.state.job.title}: ${jobState(j)}` }), button("Open", () => (shut(), face.room(j))))) : [el("small", { text: "No jobs here yet." })]))
  ), [drop, d.locked ? "" : button("New job here", () => (shut(), setDept(g, id, { rules: v.rules }), openJob(g, { title: "", kind: d.kind, dept: id, save: "", brief: "" }, null, true))), button("Save", () => (shut(), setDept(g, id, { rules: v.rules })), "main")].filter(Boolean));
}
export function openNewDept(g) {
  const v = { name: "", does: "", kind: "other", rules: "" };
  const check = () => (go.disabled = !v.name.trim() || !v.does.trim());
  const name = el("input", { type: "text", id: "deptName", maxlength: 30, placeholder: "Sound", oninput: () => ((v.name = name.value), check()) });
  const does = el("input", { type: "text", id: "deptDoes", maxlength: 80, placeholder: "Sound effect lists and music notes", oninput: () => ((v.does = does.value), check()) });
  const go = button("Add team", () => ($("gameBox").close(), addDept(g, { ...v, name: v.name.trim(), does: v.does.trim().replace(/\.$/, "") })), "main");
  go.disabled = true;
  dialog("gameBox", "Add a team", el("div", { class: "mid" }, el("label", { class: "field" }, el("span", { text: "Name" }), name), el("label", { class: "field" }, el("span", { text: "What it does" }), does), el("div", { class: "field" }, el("span", { text: "What it makes" }), seg("What it makes", Object.entries(KINDS), v.kind, (id) => (v.kind = id))), deptForm(v), el("small", { text: "It can make files. It can't change your game in Studio." })), [button("Cancel", () => $("gameBox").close()), go]);
  name.focus();
}

export function openJob(g, from, needId, blank) {
  const depts = deptsOf(g).filter((d) => !d.locked);
  const first = from && deptOf(g, from.dept) && !deptOf(g, from.dept).locked ? from.dept : (depts.find((d) => d.kind === (from ? from.kind : "picture")) || depts[0]).id;
  const v = { title: from ? from.title : "", kind: from ? from.kind : "picture", dept: first, save: from ? from.save : "", brief: from ? from.brief : "", names: from ? from.names : undefined };
  const check = () => (go.disabled = !v.title.trim() || !v.brief.trim());
  const title = el("input", { type: "text", id: "jobTitle", maxlength: 80, placeholder: "Zone 2 pet sheets", oninput: () => ((v.title = title.value), check()) });
  title.value = v.title;
  const brief = el("textarea", { id: "jobBrief", rows: 10, placeholder: "What to make, the file names, the rules, and which notes and pictures to look at.", oninput: () => ((v.brief = brief.value), (v.names = undefined), check()) });
  brief.value = v.brief;
  const where = el("small");
  const browse = el("div", { class: "browse" });
  const look = async (rel) => {
    where.textContent = !g.notes ? "This game has no notes folder, so the files stay in the job." : v.save ? `Finished files go to ${back(v.save)}. They're added as new files and never replace one.` : "No folder picked. Finished files stay in the job.";
    if (!g.notes) return;
    const list = await folders(g.notes + (rel ? "/" + rel : "")).catch(() => []);
    const up = rel.split("/").slice(0, -1).join("/");
    browse.replaceChildren(...(rel ? [button(`Save here: ${back(rel)}`, () => ((v.save = inside(rel)), look(rel))), button(up ? `Go up to ${back(up)}` : "Go up", () => look(up), "quiet")] : []), ...list.map((n) => button(n, () => look(rel ? `${rel}/${n}` : n), "quiet")));
  };
  look(v.save);
  const folder = el("div", { class: "field" }, el("span", { text: "Save finished files in" }), where, browse);
  const limit = el("small");
  const kind = () => {
    folder.hidden = v.kind === "script";
    limit.textContent = v.kind === "script" ? "You read the change before anything happens in Studio." : "Codex can only write in the job's own folder.";
    brief.placeholder = v.kind === "script" ? "What should happen in the game, and which scripts it's in if you know that." : "What to make, the file names, the rules, and which notes and pictures to look at.";
  };
  kind();
  const go = button("Start job", () => {
    if (needId) settle(g, needId);
    $("gameBox").close();
    startJob(g, { title: v.title.trim(), kind: v.kind, dept: v.dept, save: v.save, brief: v.brief.trim(), names: v.names }).then(face.room);
  }, "main");
  check();
  dialog("gameBox", from && !blank ? "Check the job" : "New job", el("div", { class: "mid" }, el("label", { class: "field" }, el("span", { text: "Name" }), title), el("div", { class: "field" }, el("span", { text: "Team" }), seg("Team", depts.map((d) => [d.id, d.name]), v.dept, (id) => (Object.assign(v, { dept: id, kind: depts.find((d) => d.id === id).kind }), kind()))), el("label", { class: "field" }, el("span", { text: "What to do" }), brief), folder), [limit, button("Cancel", () => $("gameBox").close()), go]);
}

export function openGame(g, then = face.game) {
  const v = { name: g ? g.name : "", art: g ? g.art : "pad", notes: g ? g.notes : "", roblox: (g && g.roblox) || "", pixel: Boolean(g && g.pixel) };
  const name = el("input", { type: "text", id: "newName", maxlength: 60, placeholder: "What's it called?", oninput: () => ((v.name = name.value), (save.disabled = !v.name.trim())) });
  name.value = v.name;
  const linkBox = el("input", { type: "text", id: "newLink", placeholder: "https://www.roblox.com/games/..." });
  const linkNote = el("small", { text: v.roblox ? "This game is linked to its Roblox page. Paste another link to change it." : "Paste the game's link to use its real picture. Without one it shows its first letter." });
  const where = el("small");
  const browse = el("div", { class: "browse" });
  const look = async (dir) => {
    where.textContent = v.notes ? "Using " + back(hide(v.notes)) : "No folder picked. Claude and Codex won't have notes to read.";
    const list = await folders(dir).catch(() => []);
    const up = dir.split("/").slice(0, -1).join("/");
    browse.replaceChildren(
      button(`Use this folder: ${dir.split("/").pop()}`, () => ((v.notes = dir), look(dir))),
      ...(up.startsWith(hq.home) ? [button("Go up to " + up.split("/").pop(), () => look(up), "quiet")] : []),
      ...list.map((n) => button(n, () => look(dir + "/" + n), "quiet")));
  };
  const docs = hq.games.map((x) => x.notes).filter(Boolean).map((n) => n.split("/").slice(0, -1).join("/"))[0] || hq.docs;
  look(v.notes || docs);
  const save = button(g ? "Save" : "Add game", async () => {
    if (linkBox.value.trim()) {
      linkNote.textContent = "Looking it up on Roblox";
      try {
        v.roblox = await universeOf(linkBox.value);
      } catch (err) {
        linkNote.textContent = hide(err.message);
        linkBox.focus();
        return;
      }
    }
    const kept = await keepGame({ name: v.name.trim(), art: v.art, notes: v.notes, roblox: v.roblox, pixel: v.pixel }, g);
    $("gameBox").close();
    then(kept);
  }, "main");
  save.disabled = !v.name.trim();
  let sure = false;
  const drop = g && hq.games.length > 1 ? button("Take off the list", () => {
    if (!sure) {
      sure = true;
      drop.textContent = "Press again to take it off";
      return;
    }
    dropGame(g).then(() => ($("gameBox").close(), face.game(hq.games.includes(app.game) ? app.game : hq.games[0])));
  }, "quiet") : el("span");
  dialog("gameBox", g ? `Edit ${g.name}` : "Add a game", el("div", { class: "mid" }, el("label", { class: "field" }, el("span", { text: "Name" }), name), el("div", { class: "field" }, el("span", { text: "Roblox link" }), linkBox, linkNote, v.roblox ? tick("Use the real game picture", "", !v.pixel, (on) => (v.pixel = !on)) : ""), el("div", { class: "field" }, el("span", { text: "Notes folder" }), where, browse), g ? el("small", { text: "Taking a game off the list deletes nothing. Its notes and chats stay on your PC." }) : ""), [drop, button("Cancel", () => $("gameBox").close()), save]);
  if (!g) name.focus();
}

export async function openNote(g, n) {
  const text = await readText(n.path);
  const mid = el("div", { class: "mid" }, text.trim() ? rich(text, (t) => openWiki(t, g)) : el("p", { class: "soft", text: "This note is empty." }));
  dialog("noteBox", n.name, mid, [el("small", { text: n.group }), button("Ask about this note", () => {
    $("noteBox").close();
    face.write(g, `About the note "${n.name}": `);
  }, "main")]);
  mid.scrollTop = 0;
}
export async function openWiki(target, from) {
  const g = from || app.game;
  const want = target.split("#")[0].split("/").pop().trim().toLowerCase().replace(/\.md$/, "");
  const found = (await notesOf(g)).find((n) => n.name.toLowerCase() === want);
  if (found) openNote(g, found);
  else dialog("noteBox", target, el("div", { class: "mid" }, el("p", { class: "soft", text: "There is no note with this name in the game's folder." })));
}
export function openFiles(g) {
  const draw = () => {
    const j = g.state.job;
    const main = g.files.filter((f) => !isRef(g, f));
    const raw = g.files.filter((f) => f.name.startsWith("raw pictures/"));
    const refs = g.files.filter((f) => isRef(g, f) && !f.name.startsWith("raw pictures/"));
    return face.files(g, { j, main, raw, refs });
  };
  dialog("noteBox", `Files of ${g.state.job.title}`, el("div", { class: "mid", id: "fileList" }, ...draw()), [button("Open the job's folder", () => hq.desktop.shell.openPath(back(g.P.work)).catch(() => {})), button("Done", () => $("noteBox").close(), "main")]);
  return () => $("fileList") && $("fileList").replaceChildren(...draw());
}
export function openBrief(g) {
  const j = g.state.job;
  dialog("noteBox", j.title, el("div", { class: "mid" }, el("small", { text: `${KINDS[j.kind] || "Job"}, started ${dayOf(j.at)} at ${clock(j.at)}` }), rich(j.brief, openWiki)), [button("Done", () => $("noteBox").close(), "main")]);
}

const pasteLine = () => [el("p", { text: "Paste this line in the Claude chat where you set up your app. Claude puts the new version in for you." }), el("div", { class: "rich" }, el("blockquote", { text: PASTE })), el("div", { class: "choices" }, Object.assign(copyButton(() => PASTE, "Copy the line"), { className: "alt btn" }))];
const newsOf = (n) => rich(n.news.map((x) => "- " + x).join("\n"));
const shutNote = () => $("noteBox").close();
function openFault(title, err, again) {
  dialog("noteBox", title, el("div", { class: "mid" }, el("p", { role: "status", text: hide(err.message) }), el("p", { class: "soft", text: `You're on ${VERSION}. Your chats, jobs and settings weren't touched.` }), ...pasteLine()), [button("Close", shutNote), err.paste ? "" : button("Try again", again, "main")].filter(Boolean));
}
function openRestart() {
  dialog("noteBox", `Game HQ ${update.saved} is in`, el("div", { class: "mid" }, el("p", { text: "Game HQ has to restart now." }), el("p", {}, el("b", { text: "Claude will ask for full access again. Press Allow, or Game HQ can't work." })), working().length ? el("p", { class: "soft", text: "Jobs that are running stop for a moment and go on after it." }) : ""), [button("Not yet", shutNote), button("Restart", () => location.reload(), "main")]);
}
async function putIn(calm) {
  const title = `Game HQ ${update.ready.version}`;
  const note = el("p", { role: "status", text: "Getting ready" });
  stopWaiting();
  if (!calm) dialog("noteBox", title, el("div", { class: "mid" }, note, el("p", { class: "soft", text: "Your chats, jobs and settings stay as they are." })));
  try {
    await install((text) => (note.textContent = text));
    if (calm) face.ring(`Game HQ ${update.saved} is in. It starts after a restart.`, openRestart);
    else openRestart();
  } catch (err) {
    const tell = () => openFault(title, err, () => putIn());
    if (calm) face.ring("The update didn't work.", tell);
    else tell();
  }
}
export async function openUpdate() {
  if (update.saved) return openRestart();
  const n = update.ready;
  if (!n || update.busy) return;
  const title = `Game HQ ${n.version}`;
  const top = [el("small", { text: `You're on ${VERSION}` }), newsOf(n)];
  dialog("noteBox", title, el("div", { class: "mid" }, ...top));
  const able = await canSave(n);
  if (!$("noteBox").open || update.ready !== n) return;
  const later = button("Later", () => (notNow(), shutNote()), "quiet");
  if (!able) return dialog("noteBox", title, el("div", { class: "mid" }, ...top, ...pasteLine()), [later]);
  const jobs = working().length;
  dialog("noteBox", title, el("div", { class: "mid" }, ...top, jobs ? el("p", { text: jobs === 1 ? "One job is running. It goes on after the update either way." : `${jobs} jobs are running. They go on after the update either way.` }) : ""), jobs ? [later, button("Now", () => putIn()), button("When the jobs are done", () => (shutNote(), whenDone(() => putIn(true))), "main")] : [later, button("Update", () => putIn(), "main")]);
}
export function afterUpdate() {
  const a = update.after;
  if (!a) return;
  update.after = null;
  const v = a.newest.version;
  if (a.kind === "new") dialog("noteBox", `You're on ${v} now`, el("div", { class: "mid" }, newsOf(a.newest)), [button("Good", shutNote, "main")]);
  else if (a.kind === "old") dialog("noteBox", `Game HQ ${v}`, el("div", { class: "mid" }, el("p", { text: `${v} is saved, but the old version opened. Close Game HQ and open it again.` }), ...pasteLine()), [button("Close", shutNote, "main")]);
  else openFault(`Game HQ ${v}`, new Error(`${a.wrong.length === 1 ? "One file" : `${a.wrong.length} files`} of ${v} didn't arrive right: ${a.wrong.slice(0, 5).join(", ")}.`), () => putIn());
}

export async function openSend() {
  const shut = () => $("gameBox").close();
  const title = `Send ${VERSION} to your friends`;
  const note = el("p", { role: "status", text: "Looking at what's different" });
  const fail = (err) => dialog("gameBox", title, el("div", { class: "mid" }, el("p", { role: "status", text: hide(err.message) })), [button("Close", shut), button("Try again", openSend, "main")]);
  dialog("gameBox", title, el("div", { class: "mid" }, note));
  let p;
  try {
    p = await prepare();
  } catch (err) {
    return fail(err);
  }
  if (!$("gameBox").open) return;
  if (p.was && p.was.version === VERSION) return dialog("gameBox", title, el("div", { class: "mid" }, el("p", { text: `Your friends already have ${VERSION}.` }), newsOf(p.was)), [button("Good", shut, "main")]);
  const news = el("textarea", { id: "newsText", rows: 5, placeholder: "One thing on each line", oninput: () => (go.disabled = !news.value.trim()) });
  const go = button(p.lost ? "Make a new key and send" : "Send", async () => {
    const text = news.value;
    dialog("gameBox", title, el("div", { class: "mid" }, note));
    try {
      const done = await sendOut(p, text, (t) => (note.textContent = t));
      dialog("gameBox", `${VERSION} is on GitHub`, el("div", { class: "mid" }, el("p", { text: `Their apps find it when they open, or within 6 hours.${done.shown ? "" : " GitHub doesn't show it yet, so have a look at the page in a few minutes."}` }), el("small", { text: PAGE }), done.fresh ? el("p", { text: "The key that seals your updates is in your keys folder now. Copy that folder to a USB stick and never send it to anyone. Without it, every friend needs the paste line once." }) : ""), [done.fresh ? button("Open the keys folder", () => hq.desktop.shell.openPath(back(hq.root + "/keys")).catch(() => {})) : "", button("Good", shut, "main")].filter(Boolean));
    } catch (err) {
      fail(err);
    }
    if (app.panel === "settings") face.panel(true);
  }, "main");
  go.disabled = true;
  dialog("gameBox", title, el("div", { class: "mid" },
    el("p", { text: p.was ? `${p.changed} ${p.changed === 1 ? "file" : "files"} changed since ${p.was.version}.` : `This is the first one, with ${p.all} files.` }),
    p.lost ? el("p", { text: "The key your friends' apps know isn't in your keys folder. If you have it on a USB stick, put it back there first. With a new key, every friend needs the paste line once." }) : "",
    el("label", { class: "field" }, el("span", { text: "What's new" }), news, el("small", { text: "Your friends see this. Everyone can read it on GitHub too." }))), [button("Cancel", shut), go]);
  news.focus();
}
export function openBack() {
  const shut = () => $("gameBox").close();
  const note = el("p", { role: "status", text: "Friends who haven't updated yet don't get it any more. Whoever has it already keeps it." });
  const go = button("Take it back", async () => {
    go.disabled = true;
    note.textContent = "Taking it back. Git may ask you to sign in to GitHub";
    try {
      const r = await takeBack();
      note.textContent = r.to ? `${r.from} is gone. The newest one is ${r.to} again.` : `${r.from} is gone. No version is out now.`;
      go.remove();
    } catch (err) {
      note.textContent = hide(err.message);
      go.disabled = false;
    }
    if (app.panel === "settings") face.panel(true);
  }, "main");
  dialog("gameBox", "Take the newest version back", el("div", { class: "mid" }, note), [button("Close", shut), go]);
}

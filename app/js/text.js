import { NAMES } from "./engine.js";

export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e[k] = v;
    else if (k === "text") e.textContent = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return e;
}
const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+?\*\*)|(!?\[\[[^\]\n]+\]\])|(\[[^\]\n]+\]\(https?:\/\/[^)\s]+\))|(https?:\/\/[^\s<>"')\]]+)|(\*[^*\s][^*\n]*?\*)/g;
function inline(text, open) {
  const out = [];
  let at = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    at = m.index + m[0].length;
    const t = m[0];
    if (m[1]) out.push(el("code", { text: t.slice(1, -1) }));
    else if (m[2]) out.push(el("strong", {}, ...inline(t.slice(2, -2), open)));
    else if (m[3]) {
      const [target, name] = t.replace(/^!?\[\[|\]\]$/g, "").split("|");
      out.push(open && t[0] !== "!" ? el("button", { type: "button", class: "wiki", text: name || target, onclick: () => open(target) }) : el("em", { text: name || target }));
    } else if (m[4]) {
      const [, name, url] = t.match(/^\[([^\]]+)\]\((.+)\)$/);
      out.push(el("a", { href: url, target: "_blank", rel: "noopener", text: name }));
    } else if (m[5]) out.push(el("a", { href: t, target: "_blank", rel: "noopener", text: t }));
    else out.push(el("em", {}, ...inline(t.slice(1, -1), open)));
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}
const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
export function copyButton(get, label = "Copy") {
  const b = el("button", { type: "button", class: "copy", text: label });
  b.onclick = () => navigator.clipboard.writeText(get()).then(() => (b.textContent = "Copied"), () => (b.textContent = "Couldn't copy")).then(() => setTimeout(() => (b.textContent = label), 1500));
  return b;
}
export function rich(text, open) {
  const box = el("div", { class: "rich" });
  const rows = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").split(/\r?\n/);
  for (let i = 0; i < rows.length; ) {
    const row = rows[i];
    if (!row.trim()) {
      i += 1;
      continue;
    }
    const fence = row.match(/^\s*(`{3,}|~{3,})\s*([\w-]*)/);
    if (fence) {
      const code = [];
      for (i += 1; i < rows.length && !(rows[i].trim().startsWith(fence[1]) && !rows[i].trim().slice(fence[1].length).trim()); i++) code.push(rows[i]);
      i += 1;
      if (fence[2] === "plan") {
        const [top, ...parts] = code.join("\n").split(/^===+[ \t]*$/m);
        const read = (from, k) => ((from.match(new RegExp(`^${k}:[ \\t]*(.+)$`, "im")) || [])[1] || "").trim();
        box.append(el("div", { class: "offer" }, el("b", { text: "Plan: " + (read(top, "title") || "no name") }), el("ol", { class: "track" }, ...parts.map((p) => p.split(/^---[ \t]*$/m)).filter((p) => p.length > 1).map(([head, ...rest]) => el("li", {}, el("div", {}, el("b", { text: (read(head, "department") || "Department").replace(/^./, (c) => c.toUpperCase()) }), el("span", { text: read(head, "title") }), el("details", {}, el("summary", { text: "Read the brief" }), rich(rest.join("---").trim(), open))))))));
        continue;
      }
      if (fence[2] === "job") {
        const [head, ...rest] = code.join("\n").split(/^---[ \t]*$/m);
        const get = (k) => ((head.match(new RegExp(`^${k}:[ \\t]*(.+)$`, "im")) || [])[1] || "").trim();
        box.append(el("div", { class: "offer" }, el("b", { text: "Job: " + (get("title") || "no name") }), get("save") ? el("small", { text: "Saves to " + get("save").replace(/\//g, "\\") }) : "", el("details", {}, el("summary", { text: "Read the brief" }), rich(rest.join("---").trim(), open))));
        continue;
      }
      box.append(el("div", { class: "code" }, copyButton(() => code.join("\n"), "Copy code"), el("pre", {}, el("code", { text: code.join("\n") }))));
      continue;
    }
    const head = row.match(/^(#{1,6})\s+(.*)$/);
    if (head) {
      box.append(el("h" + Math.min(6, head[1].length + 2), {}, ...inline(head[2], open)));
      i += 1;
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(row)) {
      box.append(el("hr"));
      i += 1;
      continue;
    }
    if (/^\s*\|/.test(row) && /^\s*\|?[\s:|-]+$/.test(rows[i + 1] || "")) {
      const cells = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const body = el("tbody");
      const top = el("tr", {}, ...cells(row).map((c) => el("th", {}, ...inline(c, open))));
      for (i += 2; i < rows.length && /^\s*\|/.test(rows[i]); i++) body.append(el("tr", {}, ...cells(rows[i]).map((c) => el("td", {}, ...inline(c, open)))));
      box.append(el("div", { class: "wide" }, el("table", {}, el("thead", {}, top), body)));
      continue;
    }
    if (ITEM.test(row)) {
      const stack = [];
      for (; i < rows.length; i++) {
        const m = rows[i].match(ITEM);
        if (!m) {
          if (rows[i].trim() && /^\s{2,}/.test(rows[i]) && stack.length) {
            stack[stack.length - 1].list.lastChild.append(el("br"), ...inline(rows[i].trim(), open));
            continue;
          }
          break;
        }
        const deep = m[1].replace(/\t/g, "  ").length;
        while (stack.length && deep < stack[stack.length - 1].deep) stack.pop();
        if (!stack.length || deep > stack[stack.length - 1].deep) {
          const list = el(/\d/.test(m[2]) ? "ol" : "ul", /\d/.test(m[2]) ? { start: parseInt(m[2], 10) } : {});
          (stack.length ? stack[stack.length - 1].list.lastChild : box).append(list);
          stack.push({ deep, list });
        }
        const task = m[3].match(/^\[([ xX])\]\s+(.*)$/);
        stack[stack.length - 1].list.append(el("li", {}, ...(task ? [task[1] === " " ? "☐ " : "☑ ", ...inline(task[2], open)] : inline(m[3], open))));
      }
      continue;
    }
    if (/^\s*>/.test(row)) {
      const quote = [];
      for (; i < rows.length && /^\s*>/.test(rows[i]); i++) quote.push(rows[i].replace(/^\s*>\s?/, ""));
      box.append(el("blockquote", {}, rich(quote.join("\n"), open)));
      continue;
    }
    const p = el("p");
    for (let first = true; i < rows.length && rows[i].trim() && !/^(\s*(```|~~~|>)|#{1,6}\s)/.test(rows[i]) && !(ITEM.test(rows[i]) && !first); i++, first = false) {
      if (!first) p.append(el("br"));
      const call = rows[i].match(new RegExp(`^\\s*\\**@(${NAMES.cayden}|Claude|Codex|Save|Done|Agree|Job)(?!\\w)\\**`));
      if (call) p.append(el("span", { class: "call " + (call[1] === NAMES.cayden ? "cayden" : call[1].toLowerCase()), text: "@" + call[1] }), ...inline(rows[i].slice(call[0].length), open));
      else p.append(...inline(rows[i], open));
    }
    box.append(p);
  }
  return box;
}

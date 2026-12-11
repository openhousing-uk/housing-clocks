// The calculator. It gets every answer from answer() in @openhousing/clocks, so
// a hosted API built later would return exactly what this page shows. This
// file only reads the form, draws the answer and keeps the link up to date.
// Nothing entered here leaves the browser.
import {
  FAMILIES, HAZARD_CATEGORIES, LANDLORD_TYPES, SITUATIONS, AnswerInputError, answer, answerText, londonClock, londonDate, londonInstant,
  ruleById, situationById, type AnswerResult, type Deadline, type Situation,
} from "@openhousing/clocks";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>("calc");
const situationSelect = $<HTMLSelectElement>("situation");
const hazardField = $("hazard-field");
const hazardSelect = $<HTMLSelectElement>("hazard");
const landlordField = $("landlord-field");
const landlordOptions = $("landlord-options");
const dateInput = $<HTMLInputElement>("date");
const timeInput = $<HTMLInputElement>("time");
const whenLegend = $("when-legend");
const result = $("result");
const announce = $("announce");

/** An element with text and children. Text is always set as text, never as HTML. */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: (Node | string | null | false)[]) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const c of children) if (c !== null && c !== false) node.append(c);
  return node;
}

// ---------------------------------------------------------------- the form

const familyOf = (s: Situation) => ruleById(s.rule).family;
for (const f of FAMILIES) {
  const group = el("optgroup", { label: f.title });
  for (const s of SITUATIONS.filter((x) => familyOf(x) === f.family)) group.append(el("option", { value: s.id }, s.label));
  situationSelect.append(group);
}
for (const c of HAZARD_CATEGORIES) hazardSelect.append(el("option", { value: c.id }, c.label));
for (const l of LANDLORD_TYPES) {
  const id = `landlord-${l.id}`;
  landlordOptions.append(el("div", { class: "radio" }, el("input", { type: "radio", name: "landlord", id, value: l.id }), el("label", { for: id }, l.label)));
}

const current = () => situationById(situationSelect.value);
const asks = (q: "hazard" | "landlord") => current()?.asks?.includes(q) ?? false;
const chosenLandlord = () => (form.querySelector<HTMLInputElement>('input[name="landlord"]:checked')?.value ?? "") as string;

function setNow() {
  // The page may read the clock; the engine never does.
  const now = new Date();
  dateInput.value = londonDate(now);
  timeInput.value = londonClock(now);
}

function showFields() {
  const s = current();
  hazardField.hidden = !asks("hazard");
  landlordField.hidden = !asks("landlord");
  whenLegend.textContent = s?.when ?? "When did it start?";
}

// ---------------------------------------------------------------- errors

const ERRORS = ["situation", "hazard", "landlord", "when"] as const;
type Field = (typeof ERRORS)[number];

function clearErrors() {
  for (const f of ERRORS) {
    const e = $(`${f}-error`);
    e.hidden = true;
    e.textContent = "";
  }
  for (const c of [situationSelect, hazardSelect, dateInput, timeInput]) c.removeAttribute("aria-invalid");
}

function showError(field: Field, message: string) {
  const e = $(`${field}-error`);
  e.textContent = message;
  e.hidden = false;
  const control = { situation: situationSelect, hazard: hazardSelect, landlord: null, when: dateInput }[field];
  control?.setAttribute("aria-invalid", "true");
}

/** The first missing answer, if any, so the page can say what to fill in. */
function missing(): { field: Field; message: string } | null {
  if (!current()) return { field: "situation", message: "Choose what happened." };
  if (asks("hazard") && !hazardSelect.value) return { field: "hazard", message: "Choose the type of hazard." };
  if (asks("landlord") && !chosenLandlord()) return { field: "landlord", message: "Choose the type of landlord." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateInput.value) || !/^\d{2}:\d{2}/.test(timeInput.value)) {
    return { field: "when", message: "Enter the date and time it started." };
  }
  return null;
}

// ---------------------------------------------------------------- the link

function shareLink(): string {
  const p = new URLSearchParams();
  p.set("situation", situationSelect.value);
  p.set("reported", `${dateInput.value}T${timeInput.value.slice(0, 5)}`);
  if (asks("hazard") && hazardSelect.value) p.set("hazard", hazardSelect.value);
  if (asks("landlord") && chosenLandlord()) p.set("landlord", chosenLandlord());
  return `${location.origin}${location.pathname}?${p.toString()}`;
}

/** Fills the form from a link. `reported` is London time (2026-12-24T16:55) or an instant with an offset. */
function readLink(): boolean {
  const p = new URLSearchParams(location.search);
  const id = p.get("situation");
  if (!id || !situationById(id)) return false;
  situationSelect.value = id;
  const hazard = p.get("hazard");
  if (hazard && HAZARD_CATEGORIES.some((c) => c.id === hazard)) hazardSelect.value = hazard;
  const landlord = p.get("landlord");
  const radio = landlord ? form.querySelector<HTMLInputElement>(`input[name="landlord"][value="${CSS.escape(landlord)}"]`) : null;
  if (radio) radio.checked = true;
  const reported = p.get("reported") ?? "";
  const local = reported.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/);
  if (local) {
    dateInput.value = local[1]!;
    timeInput.value = local[2]!;
  } else if (reported && !Number.isNaN(Date.parse(reported))) {
    const instant = new Date(reported);
    dateInput.value = londonDate(instant);
    timeInput.value = londonClock(instant);
  }
  return true;
}

// ---------------------------------------------------------------- the answer

let lastText = "";

function deadlineBlock(d: Deadline, big: boolean) {
  return el("div", { class: big ? "deadline" : "deadline also" },
    el("p", { class: "rule-label" }, d.rule.label),
    el("p", { class: "due", "data-due": d.due.at, "data-rule": d.rule.id, "data-version": String(d.rule.version) }, el("span", { class: "due-label" }, "Due by "), el(big ? "strong" : "b", {}, d.due.text)),
    el("p", { class: d.overdue ? "from-now overdue" : "from-now" }, d.fromNow),
    el("p", { class: "limit" }, `${d.timeLimit}. ${d.starts}.`),
  );
}

function lawBlock(a: AnswerResult) {
  return [
    el("h3", {}, "The law behind it"),
    el("ul", { class: "sources" }, ...a.sources.map((s) => el("li", {}, el("a", { href: s.url }, s.title), s.section ? `, ${s.section}` : ""))),
  ];
}

function shareBlock(link: string) {
  const linkId = "share-link";
  return [
    el("h3", {}, "Copy or share"),
    el("div", { class: "field" },
      el("label", { for: linkId }, "Link to this calculation"),
      el("input", { id: linkId, type: "text", readonly: "", value: link, class: "share" }),
    ),
    el("div", { class: "ctas" },
      el("button", { type: "button", class: "btn ghost small", "data-copy": "link" }, "Copy the link"),
      el("button", { type: "button", class: "btn ghost small", "data-copy": "text" }, "Copy as text"),
    ),
    el("p", { class: "copied", id: "copied", role: "status" }),
  ];
}

function draw(a: AnswerResult, link: string) {
  const disclaimer = el("p", { class: "advice" }, el("strong", {}, "This isn’t legal advice. "), a.disclaimer.replace(/^This isn’t legal advice\.\s*/, ""));
  const parts: (Node | null)[] = [];
  if (a.status === "not_covered") {
    parts.push(
      el("h2", { id: "result-h", tabindex: "-1", "data-reason": a.reason }, "No deadline under this rule"),
      el("p", { class: "rule-label" }, a.rule.label),
      el("p", { class: "explain" }, a.explanation),
      disclaimer,
      a.hazard?.note ? el("p", { class: "note" }, a.hazard.note) : null,
      ...lawBlock(a),
      ...shareBlock(link),
    );
  } else {
    const review = el("p", { class: a.review.checked ? "review" : "review unchecked" }, a.review.text);
    parts.push(
      el("h2", { id: "result-h", tabindex: "-1" }, "The deadline"),
      deadlineBlock(a.deadline, true),
      disclaimer,
      review,
      el("h3", {}, "How it was worked out"),
      el("ol", { class: "steps" }, ...a.deadline.steps.map((s) => el("li", {}, s))),
    );
    if (a.alsoDue.length) {
      parts.push(el("h3", {}, "Also due from the same start"), ...a.alsoDue.map((d) => deadlineBlock(d, false)));
    }
    if (a.followOn.length) {
      parts.push(
        el("h3", {}, "What may come next"),
        el("p", {}, "These start when this step is done, and each applies only if it fits what the landlord found. The latest dates assume this step is done at the last moment."),
        el("ul", { class: "follow" }, ...a.followOn.map((f) => el("li", {},
          el("b", {}, f.rule.label), el("br"),
          `${f.timeLimit}. ${f.starts}.`,
          f.latestDue ? el("span", { class: "latest" }, ` At the latest: ${f.latestDue.text}.`) : null,
        ))),
      );
    }
    parts.push(
      el("h3", {}, "Can more time be given?"),
      el("p", {}, el("b", {}, a.extension.allowed ? "Yes. " : "No. "), a.extension.condition),
      a.extension.usualLatestDue ? el("p", {}, `With the most extra time usually allowed, the latest date is ${a.extension.usualLatestDue.text}.`) : null,
    );
    const notes = [...(a.hazard?.note ? [a.hazard.note] : []), ...a.notes.filter((n) => !n.startsWith("The next deadlines start"))];
    if (notes.length) parts.push(el("h3", {}, "Good to know"), el("ul", { class: "notes" }, ...notes.map((n) => el("li", {}, n))));
    parts.push(
      ...lawBlock(a),
      el("p", { class: "meta" }, `Rule ${a.deadline.rule.id}, version ${a.deadline.rule.version}.`),
      ...shareBlock(link),
    );
  }
  result.replaceChildren(...parts.filter((p): p is Node => p !== null));
  result.hidden = false;
}

function summary(a: AnswerResult): string {
  if (a.status === "not_covered") return `No deadline under this rule. ${a.explanation}`;
  return `${a.deadline.rule.label}. Due by ${a.deadline.due.text}. ${a.deadline.fromNow}.`;
}

/** Works out and shows the answer. `focus` moves focus to it, after the button is pressed. */
function update(focus: boolean) {
  clearErrors();
  const gap = missing();
  if (gap) {
    if (focus) {
      showError(gap.field, gap.message);
      const target = gap.field === "landlord" ? form.querySelector<HTMLInputElement>('input[name="landlord"]') : { situation: situationSelect, hazard: hazardSelect, when: dateInput }[gap.field];
      target?.focus();
    }
    result.hidden = true;
    announce.textContent = "";
    return;
  }
  const s = current()!;
  const startedAt = londonInstant(dateInput.value, timeInput.value.slice(0, 5));
  let a: AnswerResult;
  try {
    a = answer(s.id, startedAt, {
      now: new Date(),
      hazard: asks("hazard") && hazardSelect.value ? hazardSelect.value : undefined,
      landlord: asks("landlord") ? (chosenLandlord() as "private_registered_providers" | "local_authorities") : undefined,
    });
  } catch (e) {
    if (!(e instanceof AnswerInputError)) throw e;
    showError(e.code.startsWith("landlord") ? "landlord" : e.code.includes("hazard") ? "hazard" : e.code === "invalid_time" ? "when" : "situation", e.message);
    result.hidden = true;
    return;
  }
  const link = shareLink();
  history.replaceState(null, "", link);
  draw(a, link);
  lastText = answerText(a, link);
  announce.textContent = summary(a);
  if (focus) $("result-h").focus();
}

// ---------------------------------------------------------------- copying

async function copy(text: string, done: string) {
  const status = document.getElementById("copied");
  try {
    await navigator.clipboard.writeText(text);
    if (status) status.textContent = done;
  } catch {
    if (status) status.textContent = "Your browser didn’t let the page copy. Select the link and copy it yourself.";
    document.getElementById("share-link")?.focus();
  }
}

result.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-copy]");
  if (!button) return;
  if (button.dataset.copy === "link") void copy((document.getElementById("share-link") as HTMLInputElement).value, "Link copied.");
  else void copy(lastText, "Copied as text.");
});

// ---------------------------------------------------------------- start

form.addEventListener("submit", (e) => {
  e.preventDefault();
  update(true);
});
form.addEventListener("change", (e) => {
  if (e.target === situationSelect) showFields();
  if (!result.hidden || missing() === null) update(false);
});
$("now").addEventListener("click", () => {
  setNow();
  if (!result.hidden || missing() === null) update(false);
});

setNow();
const linked = readLink();
showFields();
if (linked) update(false);
